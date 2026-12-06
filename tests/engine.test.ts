// Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { CLIENTS, getClient } from "../src/data/clients";
import { evaluate, EXAM_CLIENT_ID, PLANTED, RUNS_PER_CASE, tally } from "../src/data/expected";
import { REFERENCE } from "../src/data/reference";
import { REFERENCE_PLANS } from "../src/data/reference-plans";
import { analyze, findConfounds, shareInWindow } from "../src/lib/analysis";
import { checkExtraction, enforcePlan, quoteIsVerbatim } from "../src/lib/checks";
import { binomialTwoSidedP, poissonRange, purchasesNeeded, wilson } from "../src/lib/stats";
import { checksFor, headlineSentence, reading } from "../src/lib/words";
import { scoreControls, testsOnlyScore } from "../src/data/controls";

const near = (got: number, want: number, tol = 0.001) => assert.ok(Math.abs(got - want) < tol, `${got} is not ${want}`);

test("exact binomial test matches textbook values", () => {
  near(binomialTwoSidedP(11, 16, 0.5), 0.2101);
  near(binomialTwoSidedP(5, 10, 0.5), 1);
  near(binomialTwoSidedP(9, 10, 0.5), 0.0215);
});

test("Wilson interval matches a known case", () => {
  const w = wilson(50, 100, 1.96);
  near(w.low, 0.4038);
  near(w.high, 0.5962);
});

test("exact Poisson range matches published values", () => {
  near(poissonRange(0).low, 0);
  near(poissonRange(0).high, 2.9957);
  near(poissonRange(10).low, 5.4254);
  near(poissonRange(10).high, 16.9622);
});

test("a 2x gap needs about 54 purchases to call", () => {
  assert.equal(purchasesNeeded(2, 0.5), 54);
  assert.equal(purchasesNeeded(0.5, 0.5), 54);
});

test("a second tag that splits cleanly between the sides is a confound; a balanced one is not", () => {
  const dc = getClient("daily-crunch")!;
  const pick = (ids: string[]) => dc.ads.filter((a) => ids.includes(a.id));
  const creator = findConfounds(pick(["DC-03", "DC-05"]), pick(["DC-04", "DC-06"]), "creator");
  assert.deepEqual(creator.map((f) => f.type === "confounded_design" && f.tagKey), ["length"]);
  assert.equal(findConfounds(pick(["DC-03", "DC-04"]), pick(["DC-05", "DC-06"]), "open").length, 0);
});

test("promo exposure is computed from flight dates", () => {
  const np = getClient("northpeak")!;
  const promo = { start: "2026-11-24", end: "2026-12-01" };
  near(shareInWindow(np.ads.filter((a) => a.id === "NP-11"), promo), 0.8);
  near(shareInWindow(np.ads.filter((a) => a.id === "NP-12"), promo), 0);
});

test("every planted situation is caught when the documents are read correctly", () => {
  for (const client of CLIENTS) {
    for (const { planted, outcome } of evaluate(client, REFERENCE[client.id])) {
      assert.ok(outcome.pass, `${planted.id}: ${outcome.got}`);
    }
  }
});

test("the answer key itself passes every check on a reading", () => {
  for (const client of CLIENTS) {
    for (const c of checkExtraction(client, REFERENCE[client.id])) {
      assert.deepEqual(c.failures, [], `${client.id} / ${c.id}`);
    }
  }
});

test("the example plans pass every check on a plan", () => {
  for (const client of CLIENTS) {
    const ex = REFERENCE[client.id];
    const { results, otherAds } = analyze(client, ex);
    const { checks } = enforcePlan(client, ex, results, otherAds, REFERENCE_PLANS[client.id]);
    for (const c of checks) assert.deepEqual(c.failures, [], `${client.id} / ${c.id}`);
  }
});

test("a paraphrased quote is rejected", () => {
  const np = getClient("northpeak")!;
  assert.equal(quoteIsVerbatim(np, { docId: "np-call-1118", quote: "Legal said to remove the clinically proven claim" }), false);
  assert.equal(quoteIsVerbatim(np, { docId: "np-call-1118", quote: '"Dermatologist recommended" is still fine.' }), true);
});

test("a plan that scales a thin result is changed, and the change is recorded", () => {
  const hush = getClient("hush")!;
  const ex = REFERENCE.hush;
  const { results, otherAds } = analyze(hush, ex);
  const bad = structuredClone(REFERENCE_PLANS.hush);
  bad.items[0].action = "scale";
  const { plan, checks } = enforcePlan(hush, ex, results, otherAds, bad);
  assert.equal(plan.items[0].action, "retest");
  assert.equal(plan.items[0].changedFrom, "scale");
  assert.equal(checks.find((c) => c.id === "actions")!.failures.length, 1);
});

test("an invented number in a plan is caught", () => {
  const np = getClient("northpeak")!;
  const ex = REFERENCE.northpeak;
  const { results, otherAds } = analyze(np, ex);
  const bad = structuredClone(REFERENCE_PLANS.northpeak);
  bad.items[0].why = "Customers came in at $29 a purchase.";
  const { checks } = enforcePlan(np, ex, results, otherAds, bad);
  assert.equal(checks.find((c) => c.id === "numbers")!.failures.length, 1);
});

test("a strategist can overrule the statistics but not the client's legal team", () => {
  const np = getClient("northpeak")!;
  const { results } = analyze(np, REFERENCE.northpeak, {
    h3: { call: "treat_as_proven", reason: "test" },
    h1: { call: "treat_as_unproven", reason: "test" },
  });
  assert.deepEqual(results.find((r) => r.hypothesisId === "h3")!.allowedActions, ["rework", "stop"]);
  assert.deepEqual(results.find((r) => r.hypothesisId === "h1")!.allowedActions, ["retest", "stop"]);
});

test("a case counts only when it is right on every one of the three runs", () => {
  const np = getClient("northpeak")!;
  const good = REFERENCE.northpeak;
  // A reading that lost every test: each case that depends on a test comes out wrong.
  const bad = { ...good, hypotheses: [] };

  const allGood = tally(np, [good, good, good]);
  assert.equal(allGood.filter((c) => c.counts).length, allGood.length);

  const oneBad = tally(np, [good, bad, good]);
  const concept = oneBad.find((c) => c.planted.id === "np-concept")!;
  assert.equal(concept.right, 2);
  assert.equal(concept.counts, false);
  assert.ok(concept.firstMiss);

  // Right twice is not enough runs to count.
  assert.equal(tally(np, [good, good]).some((c) => c.counts), false);
  assert.equal(RUNS_PER_CASE, 3);
});

test("the exam client holds 5 of the 17 cases and practice holds 12", () => {
  const exam = PLANTED.filter((p) => p.clientId === EXAM_CLIENT_ID).length;
  assert.equal(exam, 5);
  assert.equal(PLANTED.length - exam, 12);
});

test("a ban the reading ties to no ad turns Still allowed into a question, not a tick", () => {
  const np = getClient("northpeak")!;
  const ex = structuredClone(REFERENCE.northpeak);
  for (const f of ex.facts) if (f.kind === "constraint") f.adIds = [];
  const r = analyze(np, ex).results.find((x) => x.hypothesisId === "h3")!;
  assert.equal(reading(r).key, "check_rule");
  assert.equal(checksFor(r)[2], "look");
  assert.ok(r.allowedActions.includes("rework"));
  // Today's pages are unchanged: the saved readings tie both bans to their ads.
  assert.equal(headlineSentence(analyze(np, REFERENCE.northpeak).results), "1 of 4 tests gave a win you can build on.");
});

test("the scoring fails readings broken by hand", () => {
  const results = scoreControls();
  const caught = results.filter((c) => c.failedCases.length > 0).map((c) => c.control.id);
  assert.ok(caught.includes("ban-not-tied"));
  assert.ok(caught.includes("quote-paraphrased"));
  assert.ok(caught.includes("extra-ad"));
  assert.equal(caught.length, 19);
  assert.equal(testsOnlyScore().right, 8);
});
