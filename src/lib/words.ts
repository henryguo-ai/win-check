// Plain-language wording for computed results. The interface and the prompt for
// the plan both read from here, so the strategist and the model see the same
// sentences about the same numbers.

import type { Client, ClientFact, Flag, Hypothesis, HypothesisResult, Plan, PlanAction, TargetStatus } from "./types";
import { ALPHA, SAME_HIGH, SAME_LOW } from "./stats";
import { adsUnderTarget, CLIENT_PAYS_ROUNDS, dashboardDiff, paybackRounds, type Funding, type LineCost, type MoveReason } from "./money";
import { daysBetween } from "./analysis";

export function money(x: number | null, opts: { cents?: boolean } = {}): string {
  if (x === null || !Number.isFinite(x)) return "n/a";
  const digits = opts.cents ? 2 : 0;
  return `$${x.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function int(x: number): string {
  return Math.round(x).toLocaleString("en-US");
}

export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

/** Side names are written to sit mid-sentence ("customer testimonials"). This starts a sentence with one. */
export function cap(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function adsCount(n: number): string {
  return n === 0 ? "no new ads" : n === 1 ? "1 ad" : `${int(n)} ads`;
}

const ABBREVIATIONS = /\b(Dr|Mr|Mrs|Ms|vs|approx|e\.g|i\.e)\.$/;

/** The first sentence of a summary, for places with room for one line. */
export function firstSentence(text: string): string {
  const ends = /[.!?]["”']?(?=\s+["“'(]?[A-Z0-9])/g;
  let match: RegExpExecArray | null;
  while ((match = ends.exec(text)) !== null) {
    const candidate = text.slice(0, match.index + match[0].length);
    if (!ABBREVIATIONS.test(candidate)) return candidate.trim();
  }
  return text.trim();
}

export const ACTION_LABEL: Record<PlanAction, string> = {
  scale: "Make more",
  retest: "Test again",
  rework: "Remake",
  stop: "Stop",
  new_bet: "Client ask",
};

export const ACTION_MEANING: Record<PlanAction, string> = {
  scale: "Make more of the winner.",
  retest: "Run it again so it can be read.",
  rework: "Keep the idea, change what cannot be reused.",
  stop: "Stop spending test budget on this question.",
  new_bet: "Something the client asked for that has no result yet.",
};

export const TARGET_WORDS: Record<TargetStatus, string> = {
  beats: "Beats target",
  misses: "Misses target",
  unclear: "Unclear vs target",
  no_data: "No spend",
};

/** The same, for a narrow table column. */
export const TARGET_SHORT: Record<TargetStatus, string> = {
  beats: "Beats it",
  misses: "Misses it",
  unclear: "Unclear",
  no_data: "No spend",
};

/** The same, as the end of a sentence about one side. */
export function targetSentence(status: TargetStatus, target: number): string {
  switch (status) {
    case "beats":
      return `That beats the ${money(target)} target.`;
    case "misses":
      return `That misses the ${money(target)} target.`;
    case "unclear":
      return `That could land either side of the ${money(target)} target.`;
    case "no_data":
      return "";
  }
}

/** One ad or group of ads outside any test, in a sentence. */
export function adSentence(s: { label: string; adIds: string[]; cpa: number | null; cpaLow: number | null; cpaHigh: number | null; purchases: number; targetStatus: TargetStatus }, target: number): string {
  const range = s.cpaLow !== null && s.cpaHigh !== null ? `, likely ${money(s.cpaLow)} to ${money(s.cpaHigh)}` : "";
  return `${s.adIds.join(", ")}, ${s.label}, came in at ${money(s.cpa)} per purchase on ${int(s.purchases)} purchases${range}. ${targetSentence(s.targetStatus, target)}`.trim();
}

export type Tone = "good" | "caution" | "serious" | "neutral" | "accent";

export type Reading = {
  key: "held_up" | "other_way" | "check_rule" | "blocked" | "not_clean" | "same" | "thin" | "untestable" | "overruled";
  /** One of four plain verdicts, or the strategist's own call. */
  label: string;
  tone: Tone;
  /** One sentence that names both sides and says what happened. */
  headline: string;
};

/** Flags that fail "A fair test". */
const NOT_FAIR: Flag["type"][] = ["confounded_design", "uneven_context", "different_dates", "uneven_spend"];

function hasFlag(r: HypothesisResult, ...types: Flag["type"][]): boolean {
  return r.flags.some((f) => types.includes(f.type));
}

/** The verdict a strategist reads. Combines the statistics with the flags, then any call the strategist made. */
export function reading(r: HypothesisResult): Reading {
  if (!r.override) return computedReading(r);

  const computed = computedReading({ ...r, override: undefined });
  const said = `The numbers alone said: ${computed.label.toLowerCase()}.`;
  switch (r.override.call) {
    case "treat_as_proven": {
      const winner = r.winner === "b" ? r.b : r.a;
      return {
        key: "overruled",
        label: "Your call: proven",
        tone: "neutral",
        headline: `You are treating ${winner.label} as the winner. ${said}`,
      };
    }
    case "treat_as_unproven":
      return { key: "overruled", label: "Your call: not proven", tone: "neutral", headline: `You set this result aside. ${said}` };
    case "stop_testing":
      return { key: "overruled", label: "Your call: stop", tone: "neutral", headline: `You stopped this test. ${said}` };
  }
}

function computedReading(r: HypothesisResult): Reading {
  const a = r.a.label;
  const b = r.b.label;

  if (r.verdict === "not_testable") {
    return {
      key: "untestable",
      label: "Can't be tested",
      tone: "neutral",
      headline: `Nothing to compare between ${a} and ${b}: one side has no ads or no spend.`,
    };
  }

  if (r.verdict === "too_thin") {
    return { key: "thin", label: "Not proven yet", tone: "caution", headline: `Too early to call between ${a} and ${b}.` };
  }

  if (r.verdict === "no_difference") {
    return { key: "same", label: "No difference", tone: "neutral", headline: `No real difference between ${a} and ${b}.` };
  }

  const won = r.winner === "a" ? a : b;
  const lost = r.winner === "a" ? b : a;

  if (hasFlag(r, ...NOT_FAIR)) {
    return {
      key: "not_clean",
      label: "Not proven yet",
      tone: "caution",
      headline: `${cap(won)} beat ${lost}, but the test can't say why.`,
    };
  }

  if (hasFlag(r, "constraint_on_winner")) {
    return {
      key: "blocked",
      label: "Proven, but blocked",
      tone: "serious",
      headline: `${cap(won)} beat ${lost}, but it can't be reused as it is.`,
    };
  }

  if (hasFlag(r, "rule_unplaced")) {
    return {
      key: "check_rule",
      label: "Proven, check a rule",
      tone: "caution",
      headline: `${cap(won)} beat ${lost}, but a client rule may cover it.`,
    };
  }

  if (r.verdict === "supported") {
    return { key: "held_up", label: "Proven", tone: "good", headline: `${cap(won)} beat ${lost}.` };
  }
  return {
    key: "other_way",
    label: "Proven",
    tone: "good",
    headline: `${cap(won)} beat ${lost}. The brief expected the opposite.`,
  };
}

/** "a", "a or b", "a, b or c". */
export function orList(xs: string[]): string {
  return xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} or ${xs[xs.length - 1]}`;
}

/** "look": a rule may apply and the code could not place it. A person has to check. */
export type CheckState = "pass" | "fail" | "look" | "na";

/** The three checks every test goes through, in the order the page names them. */
export const CHECK_NAMES = ["Enough purchases", "A fair test", "Still allowed"] as const;

/** What each check is called once it has a result, so a mark never reads as a double negative. */
const CHECK_SAYS: Record<CheckState, readonly [string, string, string]> = {
  pass: CHECK_NAMES,
  fail: ["Too few purchases", "Not a fair test", "Banned by the client"],
  look: ["Enough purchases", "A fair test", "A client rule may apply"],
  na: ["Enough purchases", "A fair test", "No winner to check"],
};
export function checkSays(i: 0 | 1 | 2, state: CheckState): string {
  return CHECK_SAYS[state][i];
}

/**
 * How one test did on each of the three checks. "na" means the check has
 * nothing to look at: with no winner, there is nothing to ban.
 */
export function checksFor(r: HypothesisResult): [CheckState, CheckState, CheckState] {
  if (r.verdict === "not_testable") return ["na", "na", "na"];
  const enough: CheckState = r.verdict === "too_thin" ? "fail" : "pass";
  const fair: CheckState = hasFlag(r, ...NOT_FAIR) ? "fail" : "pass";
  const hasWinner = r.verdict === "supported" || r.verdict === "contradicted";
  const allowed: CheckState = !hasWinner
    ? "na"
    : hasFlag(r, "constraint_on_winner")
      ? "fail"
      : hasFlag(r, "rule_unplaced")
        ? "look"
        : "pass";
  return [enough, fair, allowed];
}

/** The order the page lists tests in: what you can build on first, what to leave alone last. */
const ORDER: Record<Reading["key"], number> = {
  held_up: 0,
  other_way: 0,
  overruled: 1,
  check_rule: 1,
  blocked: 2,
  not_clean: 3,
  thin: 4,
  same: 5,
  untestable: 6,
};

export function readingOrder(r: HypothesisResult): number {
  return ORDER[reading(r).key];
}

/** One precise sentence about chance, in "1 time in N" terms. */
export function chanceSentence(r: HypothesisResult): string {
  if (r.pValue === null) return "";
  const p = r.pValue;
  if (r.verdict === "no_difference") {
    return `Any true gap in cost per purchase is likely under ${pct(widestGap(r))} either way.`;
  }
  if (p < 0.001) return "If the two were truly equal, a gap this big would show up less than 1 time in 1,000.";
  if (p < 0.1) return `If the two were truly equal, a gap this big would show up about 1 time in ${int(1 / p)}.`;
  if (p > 0.9) return "A split like this is what two equal ads would produce.";
  return `If the two were truly equal, a gap this big would still show up about ${pct(p)} of the time. Too common to call a winner.`;
}

function widestGap(r: HypothesisResult): number {
  const low = r.cpaRatioLow ?? 1;
  const high = r.cpaRatioHigh ?? 1;
  return Math.max(1 / low - 1, high - 1);
}

/** What it would take to read a thin test. */
export function sizingSentence(r: HypothesisResult): string {
  if (r.verdict !== "too_thin" || r.morePurchasesNeeded === null || r.sizedForRatio === null) return "";
  const total = r.a.purchases + r.b.purchases;
  const need = total + r.morePurchasesNeeded;
  const gap =
    r.sizedForRatio >= 1.99 ? "one side costing twice the other" : `a ${pct(r.sizedForRatio - 1)} gap in cost per purchase`;
  const spend = r.moreSpendNeeded !== null ? `, roughly ${money(r.moreSpendNeeded)} more spend at this round's rate` : "";
  return `To tell ${gap} from chance takes about ${int(need)} purchases across the pair. This pair has ${int(total)}. That is about ${int(r.morePurchasesNeeded)} more${spend}.`;
}

// ---------- Page only. Not used by evidence.ts, so the plan prompt and the saved plans do not change. ----------

/** What a set of ads has been spending per day, from each ad's own flight. Even pacing, as elsewhere. */
export function dailySpend(client: Client, adIds: string[]): number {
  return client.ads
    .filter((a) => adIds.includes(a.id))
    .reduce((s, a) => s + (daysBetween(a.start, a.end) > 0 ? a.spend / daysBetween(a.start, a.end) : 0), 0);
}

function span(days: number): string {
  if (days <= 13) return `${days} ${days === 1 ? "day" : "days"}`;
  if (days <= 89) return `about ${Math.round(days / 7)} weeks`;
  if (days < 365) return `about ${Math.round(days / 30)} months`;
  const years = Math.floor(days / 365);
  return years === 1 ? "more than a year" : `more than ${years} years`;
}

/**
 * For a test too thin to read: how long it takes at the pace it has been getting, and what a one-week read costs.
 * "At least", because cost per purchase usually rises when spend goes up.
 */
export function readTimeSentence(client: Client, r: HypothesisResult): string {
  if (r.verdict !== "too_thin" || r.moreSpendNeeded === null) return "";
  const perDay = dailySpend(client, [...r.a.adIds, ...r.b.adIds]);
  if (perDay <= 0) return "";
  const days = Math.ceil(r.moreSpendNeeded / perDay);
  return `At this pair's ${money(perDay)} a day, that is ${span(days)}. A one-week read needs at least ${money(r.moreSpendNeeded / 7)} a day.`;
}

/** Share of impressions that watched 3 seconds, across a set of ads. */
export function hookRate(client: Client, adIds: string[]): number | null {
  const ads = client.ads.filter((a) => adIds.includes(a.id));
  const shown = ads.reduce((s, a) => s + a.impressions, 0);
  return shown > 0 ? ads.reduce((s, a) => s + a.impressions * a.hookRate, 0) / shown : null;
}

/** Hook rate, for tests of the opening only. Shown under the numbers. Never used for the verdict. */
export function hookSentence(client: Client, r: HypothesisResult, h: Hypothesis): string {
  if (h.variable !== "open") return "";
  const a = hookRate(client, r.a.adIds);
  const b = hookRate(client, r.b.adIds);
  if (a === null || b === null) return "";
  return `Hook rate: ${pct(a)} watched past 3 seconds on ${r.a.label}, ${pct(b)} on ${r.b.label}. It shows which open stops people, not which one sells. The verdict rests on purchases.`;
}

export function flagSentence(flag: Flag, r: HypothesisResult, h: Hypothesis | undefined): string {
  const a = r.a.label;
  const b = r.b.label;
  switch (flag.type) {
    case "confounded_design": {
      const meant = h?.variable && h.variable !== "other" ? `the ${h.variable}` : "what the brief meant to test";
      return `${cap(a)} ran only as ${flag.a.join(" and ")}, and ${b} only as ${flag.b.join(" and ")}. The gap could come from ${meant} or from the ${flag.tagKey}.`;
    }
    case "uneven_spend":
      return `${cap(a)} got ${pct(flag.shareA)} of the pair's spend and ${b} got ${pct(1 - flag.shareA)}. Past 2 to 1, the side that got less can look cheaper only because it reached the easiest buyers.`;
    case "different_dates":
      return flag.overlap === 0
        ? "The two sides never ran on the same days, so anything that changed between those weeks is mixed into the gap."
        : `The two sides shared only ${pct(flag.overlap)} of their flight, so anything that changed over time is mixed into the gap.`;
    case "uneven_context":
      return `${pct(flag.shareA)} of the spend on ${a} ran during it, against ${pct(flag.shareB)} for ${b}.`;
    case "shared_context":
      return `Both sides ran through it for about ${pct(flag.share)} of their spend. It does not favour either side, but it moves the absolute numbers.`;
    case "constraint_on_winner":
      return `${flag.adIds.join(", ")} falls under this rule.`;
    case "rule_unplaced": {
      const ids = (r.winner === "b" ? r.b : r.a).adIds.join(", ");
      return flag.how === "test"
        ? `The notes tie this rule to this test but name no ad. Check ${ids} against it before making more.`
        : `"${flag.word}" from the rule matches a word in ${flag.adId}'s name or tags. Check it before making more.`;
    }
  }
}

export const FLAG_TITLE: Record<Flag["type"], string> = {
  confounded_design: "Two things changed at once",
  different_dates: "Ran at different times",
  uneven_spend: "The platform split the money unevenly",
  uneven_context: "Something outside the ads hit one side more",
  shared_context: "Something outside the ads hit both sides",
  constraint_on_winner: "A client rule covers the winner",
  rule_unplaced: "A client rule may cover the winner",
};

export type Finding = {
  /** What happened, naming both sides. */
  headline: string;
  /** The two costs, winner first. Null when a side has no purchases. */
  pair: string | null;
  /** What the costs rest on. */
  basis: string;
  /** The one thing that decides the verdict. */
  reason: string;
};

/** The three lines a test shows before anyone opens the evidence. */
export function finding(r: HypothesisResult, h: Hypothesis | undefined, facts: ClientFact[]): Finding {
  const read = reading(r);
  const total = r.a.purchases + r.b.purchases;
  const first = r.winner === "b" ? r.b : r.a;
  const second = r.winner === "b" ? r.a : r.b;

  const hasPair = first.cpa !== null && second.cpa !== null;
  const pair = hasPair ? `${money(first.cpa!)} vs ${money(second.cpa!)}` : null;
  const count = `${int(total)} ${total === 1 ? "purchase" : "purchases"}`;
  const basis = hasPair ? `per purchase, on ${count}` : total === 0 ? "No purchases yet" : `${count} so far`;

  if (r.override) return { headline: read.headline, pair, basis, reason: `Your reason: ${r.override.reason}` };

  const factOf = (flag: Flag | undefined) =>
    flag && "factId" in flag ? facts.find((f) => f.id === flag.factId) : undefined;
  const flagOf = (type: Flag["type"]) => r.flags.find((f) => f.type === type);

  let reason = "";
  switch (read.key) {
    case "thin": {
      // A gap that clears the bar on its own can still be held back. Say which rule did it.
      const clearsAlone = r.pValue !== null && r.pValue < ALPHA;
      const split = r.flags.find((f) => f.type === "uneven_spend");
      const why = split
        ? `${flagSentence(split, r, h)} `
        : clearsAlone && r.minPurchases !== null && total < r.minPurchases
          ? `The gap clears 1 in 10, but under ${int(r.minPurchases)} purchases gaps this size are often luck. `
          : clearsAlone && r.pRound !== null && r.pRound >= ALPHA
            ? `On its own the gap clears 1 in 10. Counted with the round's other ${int(r.roundTests - 1)} tests, it does not. `
            : "";
      // Say what a real answer costs, on the row, so "test again" comes with a price.
      if (r.morePurchasesNeeded !== null && r.sizedForRatio !== null) {
        const gap = r.sizedForRatio >= 1.99 ? "a 2x gap" : `a ${pct(r.sizedForRatio - 1)} gap`;
        const spend = r.moreSpendNeeded !== null ? `, roughly ${money(r.moreSpendNeeded)} of spend,` : "";
        reason = `${why}It takes about ${int(r.morePurchasesNeeded)} more purchases${spend} to tell ${gap} from luck.`;
      } else {
        reason = `${why}That is too few to tell a real gap from luck.`;
      }
      break;
    }
    case "same":
      reason = `That is enough to say any real gap is under ${pct(widestGap(r))}.`;
      break;
    case "not_clean": {
      const flag = flagOf("confounded_design") ?? flagOf("uneven_context") ?? flagOf("different_dates") ?? flagOf("uneven_spend");
      const fact = factOf(flag);
      reason = flag ? `${fact ? `${firstSentence(fact.summary)} ` : ""}${flagSentence(flag, r, h)}` : "";
      break;
    }
    case "blocked": {
      const fact = factOf(flagOf("constraint_on_winner"));
      reason = fact ? firstSentence(fact.summary) : "A client rule covers the winning ad.";
      break;
    }
    case "check_rule": {
      const flag = flagOf("rule_unplaced");
      const fact = factOf(flag);
      reason = flag ? `${fact ? `${firstSentence(fact.summary)} ` : ""}${flagSentence(flag, r, h)}` : "";
      break;
    }
    case "held_up":
    case "other_way": {
      const p = r.pValue ?? 1;
      reason =
        p < 0.001
          ? "A gap this big would come up by luck less than 1 time in 1,000."
          : `A gap this big would come up by luck about 1 time in ${int(1 / p)}.`;
      if (r.roundTests > 1) reason += ` It still clears with all ${int(r.roundTests)} of this round's tests counted.`;
      break;
    }
    default:
      reason = "";
  }
  return { headline: read.headline, pair, basis, reason };
}

/**
 * The reason on a plan row, cut to what a strategist needs at a glance. The
 * full reason, the odds and the outside events stay in the evidence.
 */
export function shortReason(r: HypothesisResult, action?: PlanAction): string {
  const read = reading(r);
  const flag = (...types: Flag["type"][]) => r.flags.find((f) => types.includes(f.type));
  switch (read.key) {
    case "overruled":
      return r.override ? `Your reason: ${r.override.reason}` : "";
    case "thin": {
      const split = flag("uneven_spend");
      if (split) return `${FLAG_TITLE.uneven_spend}.`;
      if (r.morePurchasesNeeded !== null && r.moreSpendNeeded !== null) {
        const cost = `About ${int(r.morePurchasesNeeded)} more purchases, roughly ${about(r.moreSpendNeeded)}, to call it.`;
        // When the proof costs more than the answer is worth for a while, say so on the line, not only in the evidence.
        const rounds = paybackRounds(r);
        if (rounds !== null && rounds >= CLIENT_PAYS_ROUNDS) {
          const pays = `Picking the better ad earns that back only after ${rounds > 20 ? "more than 20" : `about ${int(rounds)}`} rounds`;
          if (action === "stop") return `${cost} ${pays}, so it stops here.`;
          if (action === "retest") return `${cost} ${pays}, so it runs only if the client adds budget.`;
          return `${cost} ${pays}, so it's the client's call.`;
        }
        return cost;
      }
      return "Too few purchases to tell a real gap from luck.";
    }
    case "same":
      return `Any gap is under ${pct(widestGap(r))}, too small to plan around.`;
    case "not_clean": {
      const f = flag("confounded_design", "uneven_context", "different_dates", "uneven_spend");
      return f ? `${FLAG_TITLE[f.type]}.` : "";
    }
    case "blocked":
      return `${FLAG_TITLE.constraint_on_winner}. A remake without the banned part is a new test.`;
    case "check_rule":
      return `${FLAG_TITLE.rule_unplaced}. Look before making more.`;
    default:
      return "";
  }
}

/** One line on what the ad platform alone would do, and what it would cost. Empty when it calls no winner. */
export function platformLine(client: Client, results: HypothesisResult[], plan: Plan | null): string {
  const leads = results.filter((r) => {
    if (r.a.cpa === null || r.b.cpa === null || r.b.cpa === 0) return false;
    const ratio = r.a.cpa / r.b.cpa;
    return ratio <= SAME_LOW || ratio >= SAME_HIGH;
  }).length;
  if (leads === 0) return "";
  const call = `The ad platform alone would call ${leads === results.length && leads > 1 ? `all ${leads}` : int(leads)}.`;
  if (!plan) return call;
  const d = dashboardDiff(results, plan);
  if (d.movedSlots === 0) return call;
  const kinds = new Set(d.moved.filter((m) => m.slots > 0).map((m) => (m.why === "banned" ? "banned" : "not proven")));
  const what = kinds.size === 2 ? "banned or not proven" : [...kinds][0];
  return `${call} Following it, ${int(d.movedSlots)} of the next ${int(client.nextRoundSlots)} ads would make more of a win that is ${what}.`;
}

/** The page's one-line answer: how many of last round's tests gave a win that can be built on. */
export function headlineSentence(results: HypothesisResult[]): string {
  const n = results.length;
  if (n === 0) return "No tests were found in the briefs for this round.";
  const proven = results.filter((r) => ["held_up", "other_way"].includes(reading(r).key)).length;
  const toCheck = results.filter((r) => reading(r).key === "check_rule").length;
  const check = toCheck === 0 ? "" : ` ${toCheck} ${toCheck === 1 ? "win needs" : "wins need"} a client rule checked first.`;
  if (proven === 0)
    return (n === 1 ? "The one test gave no win you can build on yet." : `None of the ${n} tests gave a win you can build on yet.`) + check;
  return `${proven} of ${n} ${n === 1 ? "test" : "tests"} gave a win you can build on.${check}`;
}

/**
 * What the ad platform alone would suggest: how many tests show one side at least 20% cheaper per purchase.
 * The same gap the code uses to tell "no difference" from a lead worth acting on. Empty when no test shows one.
 */
export function platformSentence(results: HypothesisResult[]): string {
  const n = results.length;
  const lead = results.filter((r) => {
    if (r.a.cpa === null || r.b.cpa === null || r.b.cpa === 0) return false;
    const ratio = r.a.cpa / r.b.cpa;
    return ratio <= SAME_LOW || ratio >= SAME_HIGH;
  }).length;
  if (lead === 0) return "";
  const who = lead === n ? (n === 1 ? "the one test shows" : `all ${n} tests show`) : `${lead} of the ${n} tests ${lead === 1 ? "shows" : "show"}`;
  return `In the ad platform, ${who} a winner, one side 20%+ cheaper per purchase.`;
}

/**
 * Under the counts: the bar is shared by the round. Judged one by one, m tests
 * at 1 in 10 would let a fake win through in up to 1 - 0.9^m of rounds.
 */
export function roundBarSentence(results: HypothesisResult[]): string {
  const m = results[0]?.roundTests ?? 0;
  if (m < 2) return "";
  return `The 1-in-10 bar covers the whole round, not each test. ${int(m)} tests judged one by one would let a fake win through in up to 1 round in ${int(1 / (1 - 0.9 ** m))}.`;
}

/** What the win rests on, for the evidence: how solid, how far it reaches, what proof would cost. */
export function solidLines(r: HypothesisResult, h: Hypothesis | undefined): string[] {
  const out: string[] = [];
  const read = reading(r).key;
  const total = r.a.spend + r.b.spend;
  if (total > 0 && !hasFlag(r, "uneven_spend")) {
    const s = r.a.spend / total;
    out.push(`Spend split ${pct(s)} to ${pct(1 - s)}. A split past 2 to 1 would fail "A fair test".`);
  }
  if ((read === "held_up" || read === "other_way" || read === "blocked") && r.winner) {
    const won = r.winner === "a" ? r.a : r.b;
    if (r.holdsIfLost !== null) {
      out.push(
        r.holdsIfLost === 0
          ? "One purchase fewer on the winning side and it would not clear the bar."
          : `Still a win if up to ${int(r.holdsIfLost)} of its ${int(won.purchases)} purchases were not real, such as double counts.`,
      );
    }
    if (r.adPairs && r.adPairs.pairs > 1) {
      out.push(`Ad by ad, the winning side was cheaper in ${int(r.adPairs.cheaper)} of ${int(r.adPairs.pairs)} pairs.`);
    } else if (r.adPairs) {
      const what = h?.variable && h.variable !== "other" ? `the ${h.variable}` : "the idea";
      out.push(`This is 1 ad against 1. It shows this ad beat that one. A second pair would show it was ${what}.`);
    }
    for (const w of r.within) {
      const all = w.parts.every((p) => p.cpaWon < p.cpaLost);
      const parts = w.parts.map((p) => `${p.value} ${money(p.cpaWon)} vs ${money(p.cpaLost)}`).join(", ");
      out.push(all ? `It held inside each ${w.key}: ${parts}.` : `It did not hold inside every ${w.key}: ${parts}.`);
    }
    if (read === "held_up" || read === "other_way") {
      out.push("Proven for these ads and the people in them. Make one of the new ads a change, such as a new face, to see if the win carries.");
    }
  }
  if (read === "thin" && r.moreSpendNeeded !== null && r.worthPerRound !== null && r.worthPerRound > 0) {
    const rounds = r.moreSpendNeeded / r.worthPerRound;
    const pays =
      rounds < 1.5 ? "in about a round" : rounds > 20 ? "in more than 20 rounds" : `in about ${int(rounds)} rounds`;
    out.push(
      `Proof costs about ${money(r.moreSpendNeeded)}. At this client's spend, picking the better ad is worth about ${money(r.worthPerRound)} a round, so it earns the proof back ${pays}.`,
    );
  }
  return out;
}

export type VerdictCount = { label: string; tone: Tone; count: number; meaning: string };

/** How last round's tests split by verdict. The four main verdicts always show, even at zero. */
export function verdictCounts(results: HypothesisResult[]): VerdictCount[] {
  const count = (...keys: Reading["key"][]) => results.filter((r) => keys.includes(reading(r).key)).length;
  const main: VerdictCount[] = [
    { label: "Proven", tone: "good", count: count("held_up", "other_way"), meaning: "Passed all three checks. Build on it." },
    {
      label: "Proven, but blocked",
      tone: "serious",
      count: count("blocked"),
      meaning: "A real win the client no longer allows as it is.",
    },
    {
      label: "Not proven yet",
      tone: "caution",
      count: count("thin", "not_clean"),
      meaning: "Too few purchases, or not a fair test.",
    },
    { label: "No difference", tone: "neutral", count: count("same"), meaning: "Enough data to say the two are level." },
  ];
  const extra: VerdictCount[] = [
    {
      label: "Proven, check a rule",
      tone: "caution" as Tone,
      count: count("check_rule"),
      meaning: "A client rule may cover the winner. Look before making more.",
    },
    { label: "Your call", tone: "neutral" as Tone, count: count("overruled"), meaning: "You overruled the tool, with a reason." },
    { label: "Can't be tested", tone: "neutral" as Tone, count: count("untestable"), meaning: "One side has no ads or no spend." },
  ].filter((v) => v.count > 0);
  return [...main, ...extra];
}

export const FACT_KIND_LABEL: Record<ClientFact["kind"], string> = {
  constraint: "Rule",
  context_event: "Outside event",
  request: "Client ask",
  belief: "Belief, no data",
};

export const FACT_GROUP_TITLE: Record<ClientFact["kind"], string> = {
  constraint: "Rules",
  context_event: "Things that happened outside the ads",
  request: "What the client asked for",
  belief: "Beliefs with no data behind them",
};

// ---------- what the verdicts change, in ads and dollars (numbers from money.ts) ----------

/** Rounded the way a person says a budget: $10,400, $840. */
/** The AI sometimes calls a test by its id, such as h1. People know a test by its two sides. Display only. */
export function nameTests(text: string, hypotheses: Hypothesis[]): string {
  const bare = (s: string) => s.replace(/^the /i, "");
  return text.replace(/\bh\d+\b/g, (id) => {
    const h = hypotheses.find((x) => x.id === id);
    return h ? `${bare(h.armA.label)} vs ${bare(h.armB.label)}` : id;
  });
}

/** The plan with test ids swapped for names, for the page and the copy. Actions, slots and ids stay as checked. */
export function namePlan(plan: Plan, hypotheses: Hypothesis[]): Plan {
  const n = (t: string) => nameTests(t, hypotheses);
  return {
    ...plan,
    headline: n(plan.headline),
    items: plan.items.map((i) => ({ ...i, title: n(i.title), whatToMake: n(i.whatToMake), why: n(i.why) })),
    openQuestions: plan.openQuestions.map(n),
  };
}

export function about(x: number): string {
  return money(x >= 2000 ? Math.round(x / 100) * 100 : Math.round(x / 10) * 10);
}

/**
 * Follows platformSentence: what building on every platform winner would do to the next round.
 * Empty when the platform shows no winner.
 */
export function dashboardCostSentence(client: Client, results: HypothesisResult[], plan: Plan | null): string {
  const parts: string[] = [];
  if (plan) {
    const d = dashboardDiff(results, plan);
    if (d.leads > 0 && d.movedSlots > 0) {
      const kinds = new Set(d.moved.filter((m) => m.slots > 0).map((m) => (m.why === "banned" ? "banned" : "not proven")));
      const what = kinds.size === 2 ? "banned or not proven" : [...kinds][0];
      const which = d.leads === results.length ? `all ${d.leads}` : `those ${d.leads}`;
      parts.push(
        `Building on ${which}, ${d.movedSlots} of the next ${client.nextRoundSlots} ads would make more of a win that is ${what}.`,
      );
    }
  }
  return parts.join(" ");
}

const MOVE_ACTION: Record<PlanAction, string> = { scale: "Make more", retest: "Test again", rework: "Remake it", stop: "Stop", new_bet: "Client ask" };
const MOVE_WHY: Record<MoveReason, string> = {
  banned: "A client rule bans the winner.",
  unfair: "Not a fair test.",
  thin: "Too few purchases.",
};

/** The rows behind "See which ads": what the platform alone would do, and what Win Check does instead. */
export function movedRows(results: HypothesisResult[], plan: Plan) {
  return dashboardDiff(results, plan).moved.filter((m) => m.slots > 0).map((m) => ({
    id: m.hypothesisId,
    ads: m.slots,
    platform: `Make more of ${m.lead} (${money(m.leadCpa)} vs ${money(m.otherCpa)})`,
    winCheck: MOVE_ACTION[m.winCheck],
    why: MOVE_WHY[m.why],
  }));
}

export const DASHBOARD_RULE =
  "The ad platform column uses one rule: make more of any side 20%+ cheaper per purchase. Ads per line are this plan's, so only the verdict differs.";

/**
 * The plan header. A slot is one ad in the next round, new or rerun, the same
 * count the AI is told and the plan check uses. Reruns are named because they
 * need money but no shoot.
 */
export function planShape(client: Client, f: Funding) {
  const shape = [
    `${f.used} of ${client.nextRoundSlots} ads planned`,
    f.rerun > 0
      ? f.clientPays === f.rerun
        ? `${f.rerun} ${f.rerun === 1 ? "is a rerun" : "are reruns"}, only if the client adds budget`
        : `${f.rerun} ${f.rerun === 1 ? "is a rerun" : "are reruns"}, no shoot`
      : "",
    f.clientPays > 0 && f.clientPays < f.rerun ? `${f.clientPays} only if the client adds budget` : "",
    f.open > 0 ? `${f.open} open` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const rates = f.rerun > 0 ? `new ads at about ${money(Math.round(f.per))} each, reruns at what each needs to be read` : `about ${money(Math.round(f.per))} per ad`;
  const spend = `Needs about ${about(f.planSpend)} · ${client.round.label} spent ${money(f.budget)}`;
  return { shape, spend, rates: `${cap(rates)}.`, over: f.planSpend > f.budget * 1.02 };
}

export const PLAN_PROVENANCE = "Ads per line are the AI's draft. Code checks each action, each number and the total.";

function fundLine(c: LineCost, client: Client): string {
  if (c.rerunAds.length === 0) return `${c.item.title}: ${adsCount(c.newAds)}, about ${about(c.spend)}.`;
  const pace = c.thin ? ` About ${int(c.thin.rounds)} rounds at ${client.round.label}'s pace.` : "";
  return `${c.item.title}: no shoot, about ${about(c.spend)}.${pace}`;
}

/**
 * Shown when the plan costs more than last round. What gets money first at last
 * round's budget, and what waits. Within a quarter over, one line says what waits.
 */
export function budgetLines(client: Client, f: Funding) {
  if (f.planSpend <= f.budget * 1.02) return null;
  if (f.planSpend <= f.budget * 1.25 && f.waits.length > 0 && f.funded.every((x) => x.kind === "line")) {
    return {
      title: `If the budget stays at ${client.round.label}'s ${money(f.budget)}`,
      first: [],
      waits: f.waits.map((c) => fundLine(c, client)),
      rule: "",
    };
  }
  const first = f.funded.map((x) =>
    x.kind === "line"
      ? fundLine(x.cost, client)
      : `${x.count} new ${x.count === 1 ? "idea" : "ideas"}, about ${money(Math.round(f.per))} each.${
          adsUnderTarget(client) === 0 ? ` No ad has beaten the ${money(client.targetCpa)} target yet, so new ideas go before reruns.` : ""
        }`,
  );
  return {
    title: `If the budget stays at ${client.round.label}'s ${money(f.budget)}`,
    first,
    waits: f.waits.map((c) => fundLine(c, client)),
    rule: "Order: proven wins, remakes and client asks, then tests, then new ideas. A test still above target waits behind new ideas.",
  };
}

/** On a rerun sized by the stats: the price of finding out, and the price of being wrong the other way. */
export function rerunTradeSentence(c: LineCost, client: Client): string {
  const t = c.thin;
  if (!t) return "";
  const cost =
    t.overTarget <= 0
      ? `At this pair's rate it buys about ${int(t.buys)} purchases, inside the ${money(client.targetCpa)} target.`
      : `At this pair's rate it buys about ${int(t.buys)} purchases, ${about(t.overTarget)} more than they are worth at the ${money(client.targetCpa)} target.`;
  return `${cost} If ${t.lead} really is ahead, splitting the money instead of making more of it gives up about ${int(t.givenUp)} purchases, about ${about(t.givenUp * client.targetCpa)}.`;
}
