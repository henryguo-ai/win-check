// Prints the evidence sheet for each sample client, as the plan prompt sees it.
// Run: npx tsx scripts/print.ts

import { CLIENTS } from "../src/data/clients";
import { REFERENCE } from "../src/data/reference";
import { analyze } from "../src/lib/analysis";
import { buildEvidence } from "../src/lib/evidence";

for (const c of CLIENTS) {
  const { results, otherAds } = analyze(c, REFERENCE[c.id]);
  const e = buildEvidence(c, REFERENCE[c.id], results, otherAds);
  console.log("\n== " + c.name);
  for (const t of e.tests) {
    const s = (x: typeof t.expectedToWin) =>
      [x.label, "$" + x.cpa, "(" + x.cpaLikelyRange?.low + "-" + x.cpaLikelyRange?.high + ")", "n=" + x.purchases, "spend=" + x.spend, x.vsTarget].join(" ");
    console.log(t.id + " [" + t.verdict + "] " + t.verdictInWords);
    console.log("   A " + s(t.expectedToWin));
    console.log("   B " + s(t.otherSide));
    console.log("   " + t.chance);
    if (t.whatItTakesToRead) console.log("   " + t.whatItTakesToRead);
    console.log("   allowed: " + t.allowedActions.join(", "));
    for (const f of t.flags) console.log("   ! " + f.type + ": " + f.inWords);
  }
  for (const o of e.adsOutsideAnyTest) console.log("other " + JSON.stringify(o));
}
