// Run: npm test. The in-memory limit on live runs. No model calls.
import assert from "node:assert/strict";
import { test } from "node:test";

import { DAY_USED, refuse, TOO_FAST } from "../src/lib/server/limit";

const from = (ip: string) => new Request("https://example.test/api/plan", { headers: { "x-forwarded-for": ip } });

test("one address gets three runs in ten minutes, then waits; others are not held up", () => {
  for (let i = 0; i < 6; i++) assert.equal(refuse(from("10.0.0.1")), null);
  assert.equal(refuse(from("10.0.0.1")), TOO_FAST);
  assert.equal(refuse(from("10.0.0.2")), null);
});

test("an instance stops at about twenty runs a day, whoever asks", () => {
  // 7 calls used above. Fill the rest of the 40 from fresh addresses, two calls each.
  let used = 7;
  for (let n = 3; used < 40; n++) {
    assert.equal(refuse(from(`10.0.1.${n}`)), null);
    used++;
  }
  assert.equal(refuse(from("10.0.9.9")), DAY_USED);
});
