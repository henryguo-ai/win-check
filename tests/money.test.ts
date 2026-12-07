// Run: npm test. The money lines on the page, on the three saved runs. No model calls.
import assert from "node:assert/strict";
import { test } from "node:test";

import { CLIENTS } from "../src/data/clients";
import { SAVED } from "../src/data/saved";
import { analyze } from "../src/lib/analysis";
import { enforcePlan } from "../src/lib/checks";
import { buildEvidence } from "../src/lib/evidence";
import { dashboardDiff, fundingOrder } from "../src/lib/money";
import { dashboardCostSentence } from "../src/lib/words";

function setup(id: string) {
  const client = CLIENTS.find((c) => c.id === id)!;
  const run = SAVED[id];
  const { results, otherAds } = analyze(client, run.extraction);
  const plan = enforcePlan(client, run.extraction, results, otherAds, run.plan).plan;
  return { client, results, plan, facts: run.extraction.facts };
}

test("the ad platform alone moves 4 of 12, 6 of 10 and 4 of 8 ads", () => {
  for (const [id, want] of [["northpeak", 4], ["daily-crunch", 6], ["hush", 4]] as const) {
    const { results, plan } = setup(id);
    assert.equal(dashboardDiff(results, plan).movedSlots, want, id);
  }
});

test("a rerun of unchanged ads takes a slot and money, but no shoot", () => {
  const { client, results, plan, facts } = setup("hush");
  const f = fundingOrder(client, results, facts, plan);
  assert.equal(f.made, 2);
  assert.equal(f.used, 6);
  assert.equal(f.rerun, 4);
  assert.equal(f.open, 2);
  assert.equal(Math.round(f.planSpend), 7367);
});

test("at Round 1's budget, Hush shoots the gifting ads and new ideas, and both reruns wait", () => {
  const { client, results, plan, facts } = setup("hush");
  const f = fundingOrder(client, results, facts, plan);
  assert.deepEqual(
    f.funded.map((x) => (x.kind === "ideas" ? `ideas:${x.count}` : x.cost.item.action)),
    ["new_bet", "ideas:4"],
  );
  assert.deepEqual(f.waits.map((c) => c.item.hypothesisId), ["h1", "h3"]);
  assert.match(dashboardCostSentence(client, results, plan), /4 of the next 8 ads would make more of a win that is not proven\./);
});

test("a retest that changes a second variable needs new ads", () => {
  const { client, results, plan, facts } = setup("daily-crunch");
  const f = fundingOrder(client, results, facts, plan);
  const jo = f.costs.find((c) => c.item.hypothesisId === "h2")!;
  assert.equal(jo.newAds, 2);
  assert.equal(jo.rerunAds.length, 0);
});

test("reruns that don't pay back on the account's money wait on the client", () => {
  const want = { northpeak: 0, "daily-crunch": 0, hush: 4 } as const;
  for (const id of ["northpeak", "daily-crunch", "hush"] as const) {
    const { client, results, plan, facts } = setup(id);
    const f = fundingOrder(client, results, facts, plan);
    assert.equal(f.clientPays, want[id], id);
    // Only reruns can wait on the client, and only thin ones.
    assert.ok(f.clientPays <= f.rerun, id);
    for (const c of f.costs) if (c.clientPays) assert.equal(c.item.action, "retest", id);
  }
});

test("the agent's sheet marks the same reruns the page does", () => {
  const marked = (id: string) => {
    const client = CLIENTS.find((c) => c.id === id)!;
    const run = SAVED[id];
    const { results, otherAds } = analyze(client, run.extraction);
    return buildEvidence(client, run.extraction, results, otherAds).tests.filter((t) => t.retestOnlyIfClientPays).length;
  };
  assert.equal(marked("northpeak"), 0);
  assert.equal(marked("daily-crunch"), 0);
  assert.equal(marked("hush"), 3);
});
