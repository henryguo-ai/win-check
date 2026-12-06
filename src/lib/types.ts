// Shared types. Sample data, the stats engine, the AI schemas and the UI all use these.

export type Ad = {
  id: string;
  name: string;
  /** Creative attributes as the production team tagged them. Keys vary by client. */
  tags: Record<string, string>;
  /** Flight dates, inclusive, ISO yyyy-mm-dd. */
  start: string;
  end: string;
  spend: number;
  impressions: number;
  /** Share of impressions that watched 3 seconds. */
  hookRate: number;
  purchases: number;
  /** Carried over from an earlier round, not part of this round's tests. */
  carryOver?: boolean;
};

export type SourceDoc = {
  id: string;
  kind: "brief" | "call_note";
  title: string;
  date: string;
  text: string;
};

export type Client = {
  id: string;
  name: string;
  category: string;
  stage: string;
  /** The CPA the client pays against. Ads that beat it earn budget. */
  targetCpa: number;
  round: { label: string; start: string; end: string };
  /** Ad slots in the next round. New ads and reruns each take one. */
  nextRoundSlots: number;
  ads: Ad[];
  docs: SourceDoc[];
};

// ---------- Stage 1: what the model reads out of the documents ----------

export type SourceRef = { docId: string; quote: string };

export type Arm = { label: string; adIds: string[] };

export type Hypothesis = {
  id: string;
  /** One sentence, in the brief's own terms. */
  statement: string;
  source: SourceRef;
  /** The tag key the two arms are meant to differ on, or "other". */
  variable: string;
  /** The arm the brief expected to win. */
  armA: Arm;
  armB: Arm;
  mappingNote: string;
};

export type FactKind = "constraint" | "context_event" | "request" | "belief";

export type ClientFact = {
  id: string;
  kind: FactKind;
  summary: string;
  source: SourceRef;
  /** For context events: the dates it covers. Null when the note gives none. */
  window: { start: string; end: string } | null;
  /** Ads this fact touches directly, e.g. the ad that uses a banned claim. */
  adIds: string[];
  hypothesisIds: string[];
  why: string;
};

export type Extraction = {
  hypotheses: Hypothesis[];
  facts: ClientFact[];
};

// ---------- Stage 2: what code computes ----------

export type TargetStatus = "beats" | "misses" | "unclear" | "no_data";

export type ArmStats = {
  label: string;
  adIds: string[];
  spend: number;
  purchases: number;
  cpa: number | null;
  cpaLow: number | null;
  cpaHigh: number | null;
  targetStatus: TargetStatus;
};

export type Verdict =
  | "supported" // the predicted arm won and the gap is unlikely to be chance
  | "contradicted" // the other arm won and the gap is unlikely to be chance
  | "no_difference" // enough data to say the two are about the same
  | "too_thin" // cannot tell yet
  | "not_testable"; // an arm has no ads or no spend

export type Flag =
  | { type: "confounded_design"; tagKey: string; a: string[]; b: string[] }
  | { type: "different_dates"; overlap: number }
  | { type: "uneven_spend"; shareA: number }
  | { type: "uneven_context"; factId: string; shareA: number; shareB: number }
  | { type: "shared_context"; factId: string; share: number }
  | { type: "constraint_on_winner"; factId: string; adIds: string[] }
  /**
   * A rule may cover the winner but the reading did not tie it to a winning ad.
   * "test": the rule names this test and no ad. "words": a word the rule quotes
   * appears in a winning ad's name or tags.
   */
  | { type: "rule_unplaced"; factId: string; how: "test" | "words"; word?: string; adId?: string };

export type PlanAction = "scale" | "retest" | "rework" | "stop" | "new_bet";

export type HypothesisResult = {
  hypothesisId: string;
  a: ArmStats;
  b: ArmStats;
  verdict: Verdict;
  /** "a", "b" or null when there is no reliable winner. */
  winner: "a" | "b" | null;
  /** Two-sided probability of a split this lopsided if the arms were truly equal. */
  pValue: number | null;
  /** CPA of arm A divided by CPA of arm B, with a 90% range. */
  cpaRatio: number | null;
  cpaRatioLow: number | null;
  cpaRatioHigh: number | null;
  /** Rough extra purchases needed to trust a gap of the size showing. */
  morePurchasesNeeded: number | null;
  moreSpendNeeded: number | null;
  /** The gap (as a ratio) the retest was sized to detect. */
  sizedForRatio: number | null;
  /** The p-value after allowing for every test in the round (Benjamini-Hochberg). */
  pRound: number | null;
  /** How many tests the round's bar was shared across. */
  roundTests: number;
  /** Purchases a pair needs before a win can be called. */
  minPurchases: number | null;
  /** Purchases the winner could lose (double counts, wrong credit) and still win. */
  holdsIfLost: number | null;
  /** Ad by ad: pairs where the winning side's ad was cheaper. */
  adPairs: { cheaper: number; pairs: number } | null;
  /** For a tag both sides share (creator, length): the winner's lead inside each value. */
  within: { key: string; parts: { value: string; cpaWon: number; cpaLost: number }[] }[];
  /** Thin results only: what knowing the answer is worth per round at this client's spend. */
  worthPerRound: number | null;
  flags: Flag[];
  allowedActions: PlanAction[];
  /** Set when the strategist overruled the computed verdict. */
  override?: Override;
};

export type OverrideCall = "treat_as_proven" | "treat_as_unproven" | "stop_testing";

export type Override = { call: OverrideCall; reason: string };

// ---------- Stage 3: what the model drafts ----------

export type PlanItem = {
  hypothesisId: string | null;
  factIds: string[];
  action: PlanAction;
  /** Set by code when the model proposed an action the evidence does not allow. */
  changedFrom?: PlanAction;
  title: string;
  whatToMake: string;
  why: string;
  slots: number;
};

export type Plan = {
  headline: string;
  items: PlanItem[];
  openQuestions: string[];
};

// ---------- Checks that run on every model output ----------

export type Check = {
  id: string;
  label: string;
  passed: number;
  total: number;
  failures: string[];
};

export type RunMeta = {
  model: string;
  ranAt: string;
  source: "live" | "saved" | "placeholder";
};

export type Analysis = {
  clientId: string;
  extraction: Extraction;
  results: HypothesisResult[];
  /** Ads that ran this round outside any test, e.g. carry-overs. */
  otherAds: ArmStats[];
  plan: Plan | null;
  checks: Check[];
  meta: RunMeta;
};
