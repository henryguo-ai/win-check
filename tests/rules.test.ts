// New rules: spend split, minimum purchases, one bar for the round. Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";

import { analyze } from "../src/lib/analysis";
import { minPurchases, roundAdjusted } from "../src/lib/stats";
import { checksFor, reading } from "../src/lib/words";
import type { Ad, Client, Extraction } from "../src/lib/types";

const FLIGHT = { start: "2026-11-09", end: "2026-11-22" };
function round(pairs: [number, number, number, number][]): { client: Client; ex: Extraction } {
  const ads: Ad[] = [];
  const ex: Extraction = { hypotheses: [], facts: [] };
  pairs.forEach(([sa, pa, sb, pb], i) => {
    for (const [id, spend, purchases] of [[`A${i}`, sa, pa], [`B${i}`, sb, pb]] as const) {
      ads.push({ id, name: id, tags: { concept: id }, ...FLIGHT, spend, impressions: 0, hookRate: 0, purchases });
    }
    ex.hypotheses.push({
      id: `h${i + 1}`,
      statement: "",
      source: { docId: "x", quote: "" },
      variable: "concept",
      armA: { label: `A${i}`, adIds: [`A${i}`] },
      armB: { label: `B${i}`, adIds: [`B${i}`] },
      mappingNote: "",
    });
  });
  const client: Client = {
    id: "t",
    name: "t",
    category: "",
    stage: "",
    targetCpa: 60,
    round: { label: "R", ...FLIGHT },
    nextRoundSlots: 12,
    ads,
    docs: [],
  };
  return { client, ex };
}
const labels = (pairs: [number, number, number, number][]) => {
  const { client, ex } = round(pairs);
  return analyze(client, ex).results.map((r) => reading(r).key);
};

test("7 vs 1 clears 1 in 10 but is under the minimum, so it is not proven yet", () => {
  assert.equal(minPurchases(0.5), 54);
  assert.deepEqual(labels([[300, 7, 300, 1]]), ["thin"]);
});

test("the same pair double counted (20 vs 8 instead of 10 vs 4) is still not a win", () => {
  assert.deepEqual(labels([[240, 20, 230, 8]]), ["thin"]);
});

test("a pair where the platform put $4,000 on one side and $300 on the other is not a fair test", () => {
  const { client, ex } = round([[4000, 80, 300, 12]]);
  const r = analyze(client, ex).results[0];
  assert.ok(r.flags.some((f) => f.type === "uneven_spend"));
  assert.equal(checksFor(r)[1], "fail");
  assert.equal(reading(r).label, "Not proven yet");
  assert.deepEqual(r.allowedActions, ["retest", "stop"]);
});

test("a gap that clears 1 in 10 alone does not survive a round of level pairs", () => {
  const alone = labels([[2400, 85, 2400, 63]]);
  const inRound = labels([[2400, 85, 2400, 63], [2400, 70, 2400, 70], [2400, 66, 2400, 68], [2400, 71, 2400, 69]]);
  assert.equal(alone[0], "held_up");
  assert.equal(inRound[0], "thin");
});

test("Benjamini-Hochberg matches a hand-worked case", () => {
  const adj = roundAdjusted([0.01, 0.04, 0.03, 0.5]);
  assert.deepEqual(adj.map((x) => Number(x.toFixed(4))), [0.04, 0.0533, 0.0533, 0.5]);
});
