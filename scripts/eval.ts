// Runs the model on each sample client and reports how many of the planted
// situations its reading catches. Needs an API key.
//
//   ANTHROPIC_API_KEY=... npx tsx scripts/eval.ts        one run per client
//   ANTHROPIC_API_KEY=... npx tsx scripts/eval.ts 3      three runs per client

import { CLIENTS } from "../src/data/clients";
import { evaluate } from "../src/data/expected";
import { checkExtraction } from "../src/lib/checks";
import { EXTRACT_SYSTEM, extractUser } from "../src/lib/prompts";
import { ExtractionSchema } from "../src/lib/schemas";
import { askModel, liveAvailable, MODEL } from "../src/lib/server/model";

async function main() {
  if (!liveAvailable()) {
    console.error("Set ANTHROPIC_API_KEY to run this. The counting code is tested without a key by `npm test`.");
    process.exit(1);
  }
  const runs = Math.max(1, Number(process.argv[2]) || 1);
  console.log("Model: " + MODEL + ", " + runs + " run(s) per client\n");

  let caught = 0;
  let total = 0;

  for (const client of CLIENTS) {
    const misses = new Map<string, string[]>();
    for (let i = 0; i < runs; i++) {
      const extraction = await askModel({
        system: EXTRACT_SYSTEM,
        user: extractUser(client),
        schema: ExtractionSchema,
        effort: "medium",
      });
      const quotes = checkExtraction(client, extraction).find((c) => c.id === "quotes");
      const results = evaluate(client, extraction);
      const passed = results.filter((r) => r.outcome.pass).length;
      caught += passed;
      total += results.length;
      console.log(
        client.name + " run " + (i + 1) + ": " + passed + " of " + results.length + " situations caught, " +
          (quotes?.passed ?? 0) + " of " + (quotes?.total ?? 0) + " quotes word for word",
      );
      for (const r of results) {
        if (!r.outcome.pass) misses.set(r.planted.id, [...(misses.get(r.planted.id) ?? []), r.outcome.got]);
      }
    }
    for (const [id, got] of misses) console.log("  missed " + id + " in " + got.length + " run(s): " + got[0]);
  }

  console.log("\nTotal: " + caught + " of " + total + " caught");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
