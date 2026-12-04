// Turns what the model read (hypotheses, client facts) plus the raw ad numbers
// into verdicts, flags and the set of actions the evidence allows.
// Everything here is deterministic. The model never sees or sets these fields.

import { armStats, compare } from "./stats";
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

  if (has("confounded_design") || has("uneven_context") || has("different_dates")) return ["retest", "stop"];
  if (blocked) return ["rework", "stop"];

  const winner = result.winner === "a" ? result.a : result.b;
  if (winner.targetStatus === "beats") return ["scale"];
  if (winner.targetStatus === "misses") return ["rework", "stop"];
  return ["scale", "retest"];
}

function analyzeHypothesis(
  client: Client,
  h: Hypothesis,
  facts: ClientFact[],
  override: Override | undefined,
): HypothesisResult {
  const byId = new Map(client.ads.map((a) => [a.id, a]));
  const pick = (ids: string[]) => [...new Set(ids)].map((id) => byId.get(id)).filter((a): a is Ad => Boolean(a));
  const adsA = pick(h.armA.adIds);
  const adsB = pick(h.armB.adIds);

  const a = armStats(h.armA.label, adsA, client.targetCpa);
  const b = armStats(h.armB.label, adsB, client.targetCpa);
  const cmp = compare(a, b);

  const flags: Flag[] = [];
  if (adsA.length > 0 && adsB.length > 0) {
    flags.push(...findConfounds(adsA, adsB, h.variable));

    const overlap = flightOverlap(adsA, adsB);
    if (overlap < MIN_FLIGHT_OVERLAP) flags.push({ type: "different_dates", overlap });

    for (const f of facts) {
      if (f.kind !== "context_event" || !f.window) continue;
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
    for (const f of facts) {
      if (f.kind !== "constraint") continue;
      const hit = f.adIds.filter((id) => winnerIds.includes(id));
      if (hit.length > 0) flags.push({ type: "constraint_on_winner", factId: f.id, adIds: hit });
    }
  }

  const partial = { hypothesisId: h.id, a, b, ...cmp, winner, flags, override };
  return { ...partial, allowedActions: allowedActions(partial) };
}

export type Overrides = Record<string, Override | undefined>;

export function analyze(
  client: Client,
  extraction: Extraction,
  overrides: Overrides = {},
): { results: HypothesisResult[]; otherAds: ArmStats[] } {
  const results = extraction.hypotheses.map((h) => analyzeHypothesis(client, h, extraction.facts, overrides[h.id]));

  const tested = new Set(extraction.hypotheses.flatMap((h) => [...h.armA.adIds, ...h.armB.adIds]));
  const otherAds = client.ads
    .filter((a) => !tested.has(a.id))
    .map((a) => armStats(a.name, [a], client.targetCpa));

  return { results, otherAds };
}
