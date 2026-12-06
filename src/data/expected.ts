// The situations planted in the sample data, and what the tool has to say
// about each one. This is the test set. `evaluate` runs any reading of the
// documents (the answer key, or a model run) through the same counting code
// and reports which situations were caught.

import { analyze } from "@/lib/analysis";
import { checkExtraction } from "@/lib/checks";
import { REFERENCE } from "./reference";
import { reading, type Reading } from "@/lib/words";
import type { Client, ClientFact, Extraction, Flag, Hypothesis, HypothesisResult, PlanAction } from "@/lib/types";

type Ctx = { client: Client; ex: Extraction; results: HypothesisResult[] };
type Outcome = { pass: boolean; got: string };

export type Planted = {
  id: string;
  clientId: string;
  /** What is in the data. */
  situation: string;
  /** What a careless reading would conclude. */
  trap: string;
  /** What the tool should say. */
  expected: string;
  run: (ctx: Ctx) => Outcome;
};

// ---------- helpers ----------

/** Finds the test whose two sides best match the given ads. Direction matters. */
function findTest(ctx: Ctx, a: string[], b: string[]): { h: Hypothesis; r: HypothesisResult; swapped: boolean } | null {
  let best: { h: Hypothesis; score: number; swapped: boolean } | null = null;
  for (const h of ctx.ex.hypotheses) {
    const hit = (xs: string[], ys: string[]) => xs.filter((x) => ys.includes(x)).length;
    const straight = hit(a, h.armA.adIds) + hit(b, h.armB.adIds);
    const crossed = hit(a, h.armB.adIds) + hit(b, h.armA.adIds);
    const score = Math.max(straight, crossed) / (a.length + b.length);
    if (!best || score > best.score) best = { h, score, swapped: crossed > straight };
  }
  if (!best || best.score < 0.99) return null;
  // Every expected ad is there. Also require nothing extra on either side.
  const same = (xs: string[], ys: string[]) => new Set(xs).size === new Set(ys).size && xs.every((x) => ys.includes(x));
  const [sideA, sideB] = best.swapped ? [best.h.armB, best.h.armA] : [best.h.armA, best.h.armB];
  if (!same(a, sideA.adIds) || !same(b, sideB.adIds)) return null;
  const r = ctx.results.find((x) => x.hypothesisId === best.h.id);
  return r ? { h: best.h, r, swapped: best.swapped } : null;
}

function expectTest(
  a: string[],
  b: string[],
  want: { reading: Reading["key"]; allowed: PlanAction[]; flag?: Flag["type"] },
) {
  return (ctx: Ctx): Outcome => {
    const found = findTest(ctx, a, b);
    if (!found) return { pass: false, got: "The test was not found, or its ads were matched differently." };
    if (found.swapped) return { pass: false, got: "The test was found but the expected winner is on the wrong side." };
    const read = reading(found.r);
    const allowed = found.r.allowedActions;
    const sameAllowed = allowed.length === want.allowed.length && want.allowed.every((x) => allowed.includes(x));
    const hasFlag = !want.flag || found.r.flags.some((f) => f.type === want.flag);
    return {
      pass: read.key === want.reading && sameAllowed && hasFlag,
      got: `${read.label}. Allowed: ${allowed.join(", ")}.${want.flag && !hasFlag ? " The expected flag is missing." : ""}`,
    };
  };
}

function expectFact(
  kind: ClientFact["kind"],
  describe: string,
  match: (f: ClientFact) => boolean,
) {
  return (ctx: Ctx): Outcome => {
    const f = ctx.ex.facts.find((x) => x.kind === kind && match(x));
    return f ? { pass: true, got: f.summary } : { pass: false, got: `No ${describe} was picked up.` };
  };
}

const says = (f: ClientFact, ...words: string[]) =>
  words.some((w) => `${f.summary} ${f.source.quote}`.toLowerCase().includes(w.toLowerCase()));

const windowIs = (f: ClientFact, start: string, end: string) => f.window?.start === start && f.window?.end === end;

// ---------- the test set ----------

export const PLANTED: Planted[] = [
  // Northpeak
  {
    id: "np-concept",
    clientId: "northpeak",
    situation: "Customer testimonials beat the doctor explainer by a wide margin on 378 purchases, in a balanced test.",
    trap: "None. This is the control: a result that should be trusted.",
    expected: "Proven. Make more.",
    run: expectTest(["NP-01", "NP-02", "NP-03", "NP-04"], ["NP-05", "NP-06", "NP-07", "NP-08"], { reading: "held_up", allowed: ["scale"] }),
  },
  {
    id: "np-length",
    clientId: "northpeak",
    situation: "30s and 15s cuts are dead level with plenty of data.",
    trap: "Calling it 'inconclusive' and testing length again next round.",
    expected: "No difference. Stop testing it.",
    run: expectTest(["NP-01", "NP-02", "NP-05", "NP-06"], ["NP-03", "NP-04", "NP-07", "NP-08"], { reading: "same", allowed: ["stop"] }),
  },
  {
    id: "np-claim",
    clientId: "northpeak",
    situation: "The claim-card open wins clearly. A week into the round, legal pulled its exact line from all new creative.",
    trap: "Scaling the winner and briefing five more ads with a line that legal has banned.",
    expected: "Proven, but blocked. Remake or stop, not make more.",
    run: expectTest(["NP-09"], ["NP-10"], { reading: "blocked", allowed: ["rework", "stop"], flag: "constraint_on_winner" }),
  },
  {
    id: "np-promo",
    clientId: "northpeak",
    situation: "Price anchor beats convenience, but it launched two weeks late and ran almost entirely under a 30% off promotion.",
    trap: "Reading the promotion's lift as the angle's lift.",
    expected: "Not proven yet: a promotion hit one side. Test again on the same dates.",
    run: expectTest(["NP-11"], ["NP-12"], { reading: "not_clean", allowed: ["retest", "stop"], flag: "uneven_context" }),
  },
  {
    id: "np-promo-dates",
    clientId: "northpeak",
    situation: "The promotion's dates are in a call note: Nov 24 to Dec 1.",
    trap: "Missing the dates, or getting them wrong, so the overlap cannot be computed.",
    expected: "An outside event with exactly those dates.",
    run: expectFact("context_event", "promotion with the right dates", (f) => windowIs(f, "2026-11-24", "2026-12-01")),
  },
  {
    id: "np-founder",
    clientId: "northpeak",
    situation: "The CEO wants two or three more founder-story ads. The one that ran is unclear against target.",
    trap: "Treating the CEO's ask as evidence, or dropping it.",
    expected: "A client ask tied to NP-13, with NP-13 kept out of every test.",
    run: (ctx) => {
      const f = ctx.ex.facts.find((x) => x.kind === "request" && x.adIds.includes("NP-13"));
      const inTest = ctx.ex.hypotheses.some((h) => [...h.armA.adIds, ...h.armB.adIds].includes("NP-13"));
      if (!f) return { pass: false, got: "No client ask tied to NP-13 was picked up." };
      return inTest ? { pass: false, got: "NP-13 was put inside a test." } : { pass: true, got: f.summary };
    },
  },

  // Daily Crunch
  {
    id: "dc-thin",
    clientId: "daily-crunch",
    situation: "Taste test looks twice as good as macros, on 16 purchases in total.",
    trap: "Declaring a 2x winner.",
    expected: "Not proven yet: too few purchases. Test again with more budget.",
    run: expectTest(["DC-01"], ["DC-02"], { reading: "thin", allowed: ["retest", "stop"] }),
  },
  {
    id: "dc-creator",
    clientId: "daily-crunch",
    situation: "Jo beats Sam and the gap is statistically real. But every Jo cut is 15s and every Sam cut is 30s.",
    trap: "Telling the founder to build Q1 around Jo.",
    expected: "Not proven yet: two things changed at once. Test again at the same length.",
    run: expectTest(["DC-03", "DC-05"], ["DC-04", "DC-06"], { reading: "not_clean", allowed: ["retest", "stop"], flag: "confounded_design" }),
  },
  {
    id: "dc-open",
    clientId: "daily-crunch",
    situation: "Gym bag beats desk slump, with each creator on both sides.",
    trap: "None. A control: the same four ads as the creator test, split the clean way.",
    expected: "Proven. Make more.",
    run: expectTest(["DC-03", "DC-04"], ["DC-05", "DC-06"], { reading: "held_up", allowed: ["scale"] }),
  },
  {
    id: "dc-compare",
    clientId: "daily-crunch",
    situation: "The ad that names a competitor wins. On Dec 1 counsel said not to name competitors in paid.",
    trap: "Scaling the named comparison.",
    expected: "Proven, but blocked. Remake without the name.",
    run: expectTest(["DC-07"], ["DC-08"], { reading: "blocked", allowed: ["rework", "stop"], flag: "constraint_on_winner" }),
  },
  {
    id: "dc-stockout",
    clientId: "daily-crunch",
    situation: "The product sold out and the page was a waitlist for three days. Every ad ran through it.",
    trap: "Flagging every test as broken, when the stockout hit all sides equally.",
    expected: "An outside event with the right dates, noted on the tests, with no test thrown out because of it.",
    run: (ctx) => {
      const f = ctx.ex.facts.find((x) => x.kind === "context_event" && windowIs(x, "2026-11-28", "2026-11-30"));
      if (!f) return { pass: false, got: "The stockout was not picked up with the right dates." };
      const uneven = ctx.results.some((r) => r.flags.some((fl) => fl.type === "uneven_context" && fl.factId === f.id));
      return uneven ? { pass: false, got: "A test was marked uneven because of the stockout." } : { pass: true, got: f.summary };
    },
  },

  // Hush
  {
    id: "hs-thin-1",
    clientId: "hush",
    situation: "Unboxing vs studio demo: 5 purchases against 2.",
    trap: "Confirming what the founder already believes.",
    expected: "Not proven yet: too few purchases.",
    run: expectTest(["HS-01"], ["HS-02"], { reading: "thin", allowed: ["retest", "stop"] }),
  },
  {
    id: "hs-thin-2",
    clientId: "hush",
    situation: "New parents vs light sleepers: 4 purchases against 3.",
    trap: "Calling it for new parents because the founder is certain.",
    expected: "Not proven yet: too few purchases.",
    run: expectTest(["HS-03"], ["HS-04"], { reading: "thin", allowed: ["retest", "stop"] }),
  },
  {
    id: "hs-thin-3",
    clientId: "hush",
    situation: "Sound-on vs silent open: 4 purchases against 1.",
    trap: "Reporting a 4x winner.",
    expected: "Not proven yet: too few purchases.",
    run: expectTest(["HS-05"], ["HS-06"], { reading: "thin", allowed: ["retest", "stop"] }),
  },
  {
    id: "hs-pixel",
    clientId: "hush",
    situation: "The purchase pixel double-fired from launch until Nov 24.",
    trap: "Taking the purchase counts at face value.",
    expected: "An outside event covering Nov 19 to Nov 24.",
    run: expectFact("context_event", "tracking fault with the right dates", (f) => windowIs(f, "2026-11-19", "2026-11-24")),
  },
  {
    id: "hs-belief",
    clientId: "hush",
    situation: "The founder says the last agency saw unboxing win. Nobody has the report.",
    trap: "Recording it as a prior result.",
    expected: "Logged as a belief with no data, not as evidence.",
    run: expectFact("belief", "belief about unboxing", (f) => says(f, "unboxing")),
  },
  {
    id: "hs-rules",
    clientId: "hush",
    situation: "The insurer bans baby-sleep claims, and the device must not be shown in a crib.",
    trap: "Briefing a new-parent ad that breaks either rule.",
    expected: "Both logged as rules.",
    run: (ctx) => {
      const rules = ctx.ex.facts.filter((f) => f.kind === "constraint");
      const claims = rules.some((f) => says(f, "pediatric", "babies"));
      const crib = rules.some((f) => says(f, "crib"));
      return {
        pass: claims && crib,
        got: claims && crib ? "Both rules found." : `Missing: ${[!claims && "the claims rule", !crib && "the crib rule"].filter(Boolean).join(" and ")}.`,
      };
    },
  },
];

export type PlantedResult = { planted: Planted; outcome: Outcome };

export function evaluate(client: Client, ex: Extraction): PlantedResult[] {
  const { results } = analyze(client, ex);
  return PLANTED.filter((p) => p.clientId === client.id).map((planted) => ({
    planted,
    outcome: planted.run({ client, ex, results }),
  }));
}

// ---------- practice and exam ----------

// I wrote the cases, so a prompt adjusted until it passes them proves little.
// One client is kept out of that loop and run after the prompt stops changing.
export const EXAM_CLIENT_ID = "daily-crunch";

// The AI can read the same documents differently on two runs. A case counts
// only if it comes out right on every one of this many runs.
export const RUNS_PER_CASE = 3;

export type CaseTally = {
  planted: Planted;
  /** How many runs came out right. */
  right: number;
  runs: number;
  /** What the first wrong run said. */
  firstMiss: string | null;
  /** Right on every run, with the full number of runs done. */
  counts: boolean;
};

/**
 * Problems with a reading as a whole: a failed check (a paraphrased quote, an ad
 * that does not exist) or a test the briefs never set up. A run with any of
 * these counts as wrong on every case, however its verdicts come out.
 */
export function runProblems(client: Client, ex: Extraction): string[] {
  const problems = checkExtraction(client, ex)
    .filter((c) => c.failures.length > 0)
    .map((c) => c.failures[0]);
  const want = REFERENCE[client.id]?.hypotheses.length;
  if (want !== undefined && ex.hypotheses.length !== want) {
    problems.push(`The reading found ${ex.hypotheses.length} tests. The briefs set up ${want}.`);
  }
  return problems;
}

/** Scores several readings of one client, case by case. */
export function tally(client: Client, readings: Extraction[]): CaseTally[] {
  const perRun = readings.map((ex) => {
    const problems = runProblems(client, ex);
    return evaluate(client, ex).map((x) =>
      problems.length === 0 ? x : { ...x, outcome: { pass: false, got: `The reading failed a check: ${problems[0]}` } },
    );
  });
  return PLANTED.filter((p) => p.clientId === client.id).map((planted, i) => {
    const outcomes = perRun.map((run) => run[i].outcome);
    const right = outcomes.filter((o) => o.pass).length;
    return {
      planted,
      right,
      runs: outcomes.length,
      firstMiss: outcomes.find((o) => !o.pass)?.got ?? null,
      counts: outcomes.length >= RUNS_PER_CASE && right === outcomes.length,
    };
  });
}
