// Plain-language wording for computed results. The interface and the prompt for
// the plan both read from here, so the strategist and the model see the same
// sentences about the same numbers.

import type { ClientFact, Flag, Hypothesis, HypothesisResult, PlanAction, TargetStatus } from "./types";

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

/** "$38 to $47", or "$40 to over $450" when the top of the range is far off the scale. */
export function rangeWords(low: number | null, high: number | null, cap: number): string {
  if (low === null) return "n/a";
  if (high === null || high > cap) return `${money(low)} to over ${money(cap)}`;
  return `${money(low)} to ${money(high)}`;
}

export const ACTION_LABEL: Record<PlanAction, string> = {
  scale: "Scale",
  retest: "Retest",
  rework: "Rework",
  stop: "Stop testing",
  new_bet: "New bet",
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

export type Tone = "good" | "caution" | "serious" | "neutral" | "accent";

export type Reading = {
  key: "held_up" | "other_way" | "blocked" | "not_clean" | "same" | "thin" | "untestable" | "overruled";
  label: string;
  tone: Tone;
  /** One sentence, verdict in words first. */
  headline: string;
};

function hasFlag(r: HypothesisResult, ...types: Flag["type"][]): boolean {
  return r.flags.some((f) => types.includes(f.type));
}

/** The verdict a strategist reads. Combines the statistics with the flags, then any call the strategist made. */
export function reading(r: HypothesisResult): Reading {
  if (!r.override) return computedReading(r);

  const computed = computedReading({ ...r, override: undefined });
  const said = `On their own the numbers said: ${computed.label.toLowerCase()}.`;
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
  const total = r.a.purchases + r.b.purchases;

  if (r.verdict === "not_testable") {
    return {
      key: "untestable",
      label: "Not testable",
      tone: "neutral",
      headline: "One side of this test has no ads or no spend, so there is nothing to compare.",
    };
  }

  if (r.verdict === "too_thin") {
    const level = r.pValue !== null && r.pValue > 0.9;
    const leader =
      !level && r.a.cpa !== null && r.b.cpa !== null && r.a.cpa !== r.b.cpa ? (r.a.cpa < r.b.cpa ? r.a : r.b) : null;
    return {
      key: "thin",
      label: "Can't tell yet",
      tone: "caution",
      headline: leader
        ? `${leader.label} is ahead, but on ${int(total)} purchases in total. That is not enough to call.`
        : `Level so far on ${int(total)} purchases in total. That is not enough to call.`,
    };
  }

  if (r.verdict === "no_difference") {
    return {
      key: "same",
      label: "No real difference",
      tone: "neutral",
      headline: `About the same, on ${int(total)} purchases. Enough data to stop testing this.`,
    };
  }

  const winner = r.winner === "a" ? r.a : r.b;

  if (hasFlag(r, "confounded_design", "uneven_context", "different_dates")) {
    return {
      key: "not_clean",
      label: "Not a clean test",
      tone: "caution",
      headline: `${winner.label} is ahead and the gap is real, but the test cannot say what caused it.`,
    };
  }

  if (hasFlag(r, "constraint_on_winner")) {
    return {
      key: "blocked",
      label: "Won, but blocked",
      tone: "serious",
      headline: `${winner.label} won. A client rule stops you from reusing it as it is.`,
    };
  }

  if (r.verdict === "supported") {
    return { key: "held_up", label: "Held up", tone: "good", headline: `${winner.label} won. The bet held up.` };
  }
  return {
    key: "other_way",
    label: "Went the other way",
    tone: "accent",
    headline: `${winner.label} won. The bet in the brief was wrong.`,
  };
}

/** One sentence about chance, in "1 time in N" terms. */
export function chanceSentence(r: HypothesisResult): string {
  if (r.pValue === null) return "";
  const p = r.pValue;
  if (r.verdict === "no_difference") {
    const low = r.cpaRatioLow ?? 1;
    const high = r.cpaRatioHigh ?? 1;
    const widest = Math.max(1 / low - 1, high - 1);
    return `Any true gap in cost per purchase is likely under ${pct(widest)} either way.`;
  }
  if (p < 0.001) return "If the two were truly equal, a gap this big would show up less than 1 time in 1,000.";
  if (p < 0.1) return `If the two were truly equal, a gap this big would show up about 1 time in ${int(1 / p)}.`;
  if (p > 0.9) return "A split like this is what two equal ads would produce.";
  return `If the two were truly equal, a gap this big would still show up about ${pct(p)} of the time. Too common to call a winner.`;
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

export function flagSentence(flag: Flag, r: HypothesisResult, h: Hypothesis | undefined): string {
  const a = r.a.label;
  const b = r.b.label;
  switch (flag.type) {
    case "confounded_design":
      return `The two sides also differ on ${flag.tagKey}: ${a} is all ${flag.a.join(" and ")}, ${b} is all ${flag.b.join(" and ")}. The gap could come from ${h?.variable && h.variable !== "other" ? h.variable : "what the brief meant to test"} or from ${flag.tagKey}.`;
    case "different_dates":
      return flag.overlap === 0
        ? "The two sides never ran on the same days, so anything that changed between those weeks is mixed into the gap."
        : `The two sides shared only ${pct(flag.overlap)} of their flight, so anything that changed over time is mixed into the gap.`;
    case "uneven_context":
      return `${pct(flag.shareA)} of ${a}'s spend ran during this, against ${pct(flag.shareB)} for ${b}.`;
    case "shared_context":
      return `Both sides ran through this for about ${pct(flag.share)} of their spend. It does not favour either side, but it moves the absolute numbers.`;
    case "constraint_on_winner":
      return `${flag.adIds.join(", ")} falls under this rule.`;
  }
}

export const FLAG_TITLE: Record<Flag["type"], string> = {
  confounded_design: "Two things changed at once",
  different_dates: "Ran at different times",
  uneven_context: "Something outside the ads hit one side more",
  shared_context: "Something outside the ads hit both sides",
  constraint_on_winner: "A client rule covers the winner",
};

export const FACT_KIND_LABEL: Record<ClientFact["kind"], string> = {
  constraint: "Rule",
  context_event: "Outside event",
  request: "Client ask",
  belief: "Belief, no data",
};

export const FACT_GROUP_TITLE: Record<ClientFact["kind"], string> = {
  constraint: "Rules the next round has to follow",
  context_event: "Things that happened outside the ads",
  request: "What the client asked for",
  belief: "Beliefs with no data behind them",
};
