// Turns what the model read (hypotheses, client facts) plus the raw ad numbers
// into verdicts, flags and the set of actions the evidence allows.
// Everything here is deterministic. The model never sees or sets these fields.

import {
  ALPHA,
  armStats,
  binomialTwoSidedP,
  compare,
  MIN_SPEND_SHARE,
  roundAdjusted,
  sizeRetest,
  type Comparison,
} from "./stats";
import type {
  Ad,
  ArmStats,
  Client,
  ClientFact,
  Extraction,
  Flag,
  Hypothesis,
  HypothesisResult,
  Override,
  PlanAction,
} from "./types";

const DAY = 86_400_000;

function day(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`);
}

/** Inclusive number of days between two ISO dates. Zero when the range is empty. */
export function daysBetween(start: string, end: string): number {
  const d = Math.round((day(end) - day(start)) / DAY) + 1;
  return Math.max(0, d);
}

function overlapDays(aStart: string, aEnd: string, bStart: string, bEnd: string): number {
  const start = Math.max(day(aStart), day(bStart));
  const end = Math.min(day(aEnd), day(bEnd));
  return end < start ? 0 : Math.round((end - start) / DAY) + 1;
}

/** Share of an arm's spend that ran inside a date window, assuming even daily spend. */
export function shareInWindow(ads: Ad[], window: { start: string; end: string }): number {
  const spend = ads.reduce((s, a) => s + a.spend, 0);
  if (spend <= 0) return 0;
  let inside = 0;
  for (const a of ads) {
    const flight = daysBetween(a.start, a.end);
    if (flight === 0) continue;
    inside += a.spend * (overlapDays(a.start, a.end, window.start, window.end) / flight);
  }
  return inside / spend;
}

/** How much of the two arms' combined flight they were both live. 1 = same dates. */
export function flightOverlap(adsA: Ad[], adsB: Ad[]): number {
  if (adsA.length === 0 || adsB.length === 0) return 0;
  const span = (ads: Ad[]) => ({
    start: ads.map((a) => a.start).sort()[0],
    end: ads.map((a) => a.end).sort().slice(-1)[0],
  });
  const a = span(adsA);
  const b = span(adsB);
  const both = overlapDays(a.start, a.end, b.start, b.end);
  const either = daysBetween(a.start < b.start ? a.start : b.start, a.end > b.end ? a.end : b.end);
  return either === 0 ? 0 : both / either;
}

/** Arms differ by at least this much exposure to an event before we call it uneven. */
export const UNEVEN_GAP = 0.25;
/** Ignore events that touched less than this share of both arms. */
const MIN_EXPOSURE = 0.05;
/** Arms that shared less than this much of their flight ran at different times. */
export const MIN_FLIGHT_OVERLAP = 0.5;

function tagValues(ads: Ad[], key: string): string[] {
  return [...new Set(ads.map((a) => a.tags[key]).filter((v): v is string => Boolean(v)))].sort();
}

/**
 * A test is meant to change one thing. If a second tag also splits cleanly
 * between the arms, the result cannot say which of the two caused the gap.
 */
export function findConfounds(adsA: Ad[], adsB: Ad[], variable: string): Flag[] {
  const keys: string[] = [];
  for (const a of [...adsA, ...adsB]) for (const k of Object.keys(a.tags)) if (!keys.includes(k)) keys.push(k);

  const split = keys
    .map((key) => ({ key, a: tagValues(adsA, key), b: tagValues(adsB, key) }))
    .filter(({ a, b }) => a.length > 0 && b.length > 0 && !a.some((v) => b.includes(v)));

  if (split.length <= 1) return [];
  const tested = split.some((s) => s.key === variable) ? variable : split[0].key;
  return split
    .filter((s) => s.key !== tested)
    .map((s) => ({ type: "confounded_design" as const, tagKey: s.key, a: s.a, b: s.b }));
}

export function allowedActions(result: Omit<HypothesisResult, "allowedActions">): PlanAction[] {
  const has = (t: Flag["type"]) => result.flags.some((f) => f.type === t);
  const blocked = has("constraint_on_winner");

  if (result.override) {
    switch (result.override.call) {
      case "stop_testing":
        return ["stop"];
      case "treat_as_unproven":
        return ["retest", "stop"];
      case "treat_as_proven":
        // A strategist can overrule the statistics. They cannot overrule the client's legal team.
        return blocked ? ["rework", "stop"] : ["scale", "rework"];
    }
  }

  switch (result.verdict) {
    case "not_testable":
    case "too_thin":
      return ["retest", "stop"];
    case "no_difference":
      return ["stop"];
  }

  if (has("confounded_design") || has("uneven_context") || has("different_dates") || has("uneven_spend")) return ["retest", "stop"];
  if (blocked) return ["rework", "stop"];

  // A rule may cover the winner: making more stays allowed, remaking it is allowed too.
  const unsure = has("rule_unplaced");
  const winner = result.winner === "a" ? result.a : result.b;
  if (winner.targetStatus === "beats") return unsure ? ["scale", "rework"] : ["scale"];
  if (winner.targetStatus === "misses") return ["rework", "stop"];
  return unsure ? ["scale", "retest", "rework"] : ["scale", "retest"];
}

// ---------- rules the reading did not tie to an ad ----------

/** Plain English words that carry no rule content. Generic, not tuned to the sample clients. */
const STOP_WORDS = new Set([
  "about", "after", "again", "already", "always", "anything", "around", "before", "being", "between", "cannot",
  "could", "during", "either", "every", "everything", "nothing", "please", "really", "should", "something",
  "still", "their", "there", "these", "thing", "things", "those", "through", "until", "where", "which", "while",
  "without", "would",
]);
const MIN_RULE_WORD = 6;

function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  return s.length >= MIN_RULE_WORD - 1 && (l === `${s}s` || l === `${s}es`);
}

/**
 * A phrase the rule quotes ("clinically proven") or a long word from it
 * ("competitors") that also appears in the ad's name or tags. Words come from
 * the verbatim quote only: the model's summary often names the allowed
 * alternative, which would match ads the rule does not touch.
 */
export function ruleWordIn(rule: ClientFact, ad: Ad): string | null {
  const adText = `${ad.name} ${Object.values(ad.tags).join(" ")}`.toLowerCase();
  for (const m of rule.source.quote.matchAll(/["“]([^"”]{4,60})["”]/g)) {
    const phrase = m[1].toLowerCase().trim();
    if (adText.includes(phrase)) return phrase;
  }
  const adWords = adText.match(/[a-z]+/g) ?? [];
  const ruleWords = (rule.source.quote.toLowerCase().match(/[a-z]+/g) ?? []).filter(
    (w) => w.length >= MIN_RULE_WORD && !STOP_WORDS.has(w),
  );
  return ruleWords.find((w) => adWords.some((x) => sameWord(w, x))) ?? null;
}


/** Share of next round's slots that ride on one answer, as in the sample plans (5 of 12, 3 of 10). */
const SLOTS_ON_ONE_ANSWER = 0.4;

type Prepared = { h: Hypothesis; adsA: Ad[]; adsB: Ad[]; a: ArmStats; b: ArmStats; cmp: Comparison };

function prepare(client: Client, h: Hypothesis): Prepared {
  const byId = new Map(client.ads.map((a) => [a.id, a]));
  const pick = (ids: string[]) => [...new Set(ids)].map((id) => byId.get(id)).filter((a): a is Ad => Boolean(a));
  const adsA = pick(h.armA.adIds);
  const adsB = pick(h.armB.adIds);
  const a = armStats(h.armA.label, adsA, client.targetCpa);
  const b = armStats(h.armB.label, adsB, client.targetCpa);
  return { h, adsA, adsB, a, b, cmp: compare(a, b) };
}

/**
 * How many purchases the winner could lose (double counts, wrong credit) and
 * still clear the bar, with the round's other tests held as they are.
 */
function holdsIfLost(p: Prepared, rawPs: number[], at: number): number | null {
  const { a, b, cmp } = p;
  if (!cmp.winner || at < 0) return null;
  const share = a.spend / (a.spend + b.spend);
  for (let k = 1; ; k++) {
    const wa = cmp.winner === "a" ? a.purchases - k : a.purchases;
    const wb = cmp.winner === "b" ? b.purchases - k : b.purchases;
    if (wa < 0 || wb < 0) return k - 1;
    const n = wa + wb;
    const ahead = cmp.winner === "a" ? wa / n > share : wa / n < share;
    const raw = binomialTwoSidedP(wa, n, share);
    const ps = [...rawPs];
    ps[at] = raw;
    if (!ahead || n < (cmp.minPurchases ?? 0) || raw >= ALPHA || roundAdjusted(ps)[at] >= ALPHA) return k - 1;
  }
}

function cpaOf(ads: Ad[]): number {
  const spend = ads.reduce((s, x) => s + x.spend, 0);
  const purchases = ads.reduce((s, x) => s + x.purchases, 0);
  return purchases > 0 ? spend / purchases : Infinity;
}

/** Ad by ad, and inside every tag value both sides share (each creator, each length). */
function reach(won: Ad[], lost: Ad[]): Pick<HypothesisResult, "adPairs" | "within"> {
  let cheaper = 0;
  for (const x of won) for (const y of lost) if (cpaOf([x]) < cpaOf([y])) cheaper++;
  const keys = [...new Set([...won, ...lost].flatMap((x) => Object.keys(x.tags)))];
  const within: HypothesisResult["within"] = [];
  for (const key of keys) {
    const vw = tagValues(won, key);
    const vl = tagValues(lost, key);
    if (vw.length < 2 || vw.length !== vl.length || !vw.every((v) => vl.includes(v))) continue;
    within.push({
      key,
      parts: vw.map((value) => ({
        value,
        cpaWon: cpaOf(won.filter((x) => x.tags[key] === value)),
        cpaLost: cpaOf(lost.filter((x) => x.tags[key] === value)),
      })),
    });
  }
  return { adPairs: { cheaper, pairs: won.length * lost.length }, within };
}

function finish(
  client: Client,
  p: Prepared,
  round: { pRound: number | null; roundTests: number; rawPs: number[]; at: number; spendPerSlot: number },
  facts: ClientFact[],
  override: Override | undefined,
): HypothesisResult {
  const { h, adsA, adsB, a, b } = p;

  // The bar is held across the round: a win that only clears it when this test is
  // looked at alone goes back to "not proven yet".
  let cmp = p.cmp;
  if (cmp.winner && round.pRound !== null && round.pRound >= ALPHA) {
    cmp = { ...cmp, verdict: "too_thin", winner: null, ...sizeRetest(a, b) };
  }

  const flags: Flag[] = [];
  if (adsA.length > 0 && adsB.length > 0) {
    flags.push(...findConfounds(adsA, adsB, h.variable));

    const overlap = flightOverlap(adsA, adsB);
    if (overlap < MIN_FLIGHT_OVERLAP) flags.push({ type: "different_dates", overlap });

    const total = a.spend + b.spend;
    const shareA = total > 0 ? a.spend / total : 0.5;
    if (total > 0 && Math.min(shareA, 1 - shareA) < MIN_SPEND_SHARE) flags.push({ type: "uneven_spend", shareA });

    for (const f of facts) {
      if (f.kind !== "context_event" || !f.window) continue;
      // An event the notes tie to particular ads only touches tests that include one of them.
      if (f.adIds.length > 0 && ![...adsA, ...adsB].some((x) => f.adIds.includes(x.id))) continue;
      const shareA = shareInWindow(adsA, f.window);
      const shareB = shareInWindow(adsB, f.window);
      if (Math.max(shareA, shareB) < MIN_EXPOSURE) continue;
      if (Math.abs(shareA - shareB) >= UNEVEN_GAP) {
        flags.push({ type: "uneven_context", factId: f.id, shareA, shareB });
      } else {
        flags.push({ type: "shared_context", factId: f.id, share: shareInWindow([...adsA, ...adsB], f.window) });
      }
    }
  }

  // With an override to "proven", the leader on raw CPA stands in as the winner.
  let winner = cmp.winner;
  if (override?.call === "treat_as_proven" && winner === null && a.cpa !== null && b.cpa !== null) {
    winner = a.cpa <= b.cpa ? "a" : "b";
  }

  if (winner) {
    const winnerIds = winner === "a" ? a.adIds : b.adIds;
    const winnerAds = winner === "a" ? adsA : adsB;
    for (const f of facts) {
      if (f.kind !== "constraint") continue;
      const hit = f.adIds.filter((id) => winnerIds.includes(id));
      if (hit.length > 0) {
        flags.push({ type: "constraint_on_winner", factId: f.id, adIds: hit });
        continue;
      }
      // Not tied to a winning ad. Say so when the rule may still cover it, rather than pass it.
      if (f.adIds.length === 0 && f.hypothesisIds.includes(h.id)) {
        flags.push({ type: "rule_unplaced", factId: f.id, how: "test" });
        continue;
      }
      for (const ad of winnerAds) {
        const word = ruleWordIn(f, ad);
        if (word) {
          flags.push({ type: "rule_unplaced", factId: f.id, how: "words", word, adId: ad.id });
          break;
        }
      }
    }
  }

  const n = a.purchases + b.purchases;
  const slots = Math.max(2, Math.round(client.nextRoundSlots * SLOTS_ON_ONE_ANSWER));
  const g = cmp.sizedForRatio;
  const worthPerRound =
    cmp.verdict === "too_thin" && g !== null && n > 0
      ? slots * round.spendPerSlot * (n / (a.spend + b.spend)) * ((g - 1) / (g + 1)) * client.targetCpa
      : null;

  const partial = {
    hypothesisId: h.id,
    a,
    b,
    ...cmp,
    winner,
    flags,
    override,
    pRound: round.pRound,
    roundTests: round.roundTests,
    holdsIfLost: cmp.winner ? holdsIfLost(p, round.rawPs, round.at) : null,
    ...(cmp.winner ? reach(cmp.winner === "a" ? adsA : adsB, cmp.winner === "a" ? adsB : adsA) : { adPairs: null, within: [] }),
    worthPerRound,
  };
  return { ...partial, allowedActions: allowedActions(partial) };
}

export type Overrides = Record<string, Override | undefined>;

export function analyze(
  client: Client,
  extraction: Extraction,
  overrides: Overrides = {},
): { results: HypothesisResult[]; otherAds: ArmStats[] } {
  const prepared = extraction.hypotheses.map((h) => prepare(client, h));

  // One bar for the whole round. Tests that could be compared share it.
  const counted = prepared.map((p, i) => ({ p, i })).filter(({ p }) => p.cmp.verdict !== "not_testable" && p.cmp.pValue !== null);
  const rawPs = counted.map(({ p }) => p.cmp.pValue as number);
  const adjusted = roundAdjusted(rawPs);
  const slotOf = new Map(counted.map(({ i }, k) => [i, k]));

  const tested = new Set(extraction.hypotheses.flatMap((h) => [...h.armA.adIds, ...h.armB.adIds]));
  const testAds = client.ads.filter((a) => tested.has(a.id));
  const spendPerSlot = testAds.length ? testAds.reduce((s, a) => s + a.spend, 0) / testAds.length : 0;

  const results = prepared.map((p, i) => {
    const at = slotOf.get(i) ?? -1;
    return finish(
      client,
      p,
      { pRound: at >= 0 ? adjusted[at] : null, roundTests: counted.length, rawPs, at, spendPerSlot },
      extraction.facts,
      overrides[p.h.id],
    );
  });

  const otherAds = client.ads
    .filter((a) => !tested.has(a.id))
    .map((a) => armStats(a.name, [a], client.targetCpa));

  return { results, otherAds };
}
