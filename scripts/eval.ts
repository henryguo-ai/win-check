// Runs the AI on the sample clients and scores it on the planted cases.
// A case counts only if it is right on every run. Needs an API key.
//
//   ANTHROPIC_API_KEY=... npx tsx scripts/eval.ts practice    the two clients the prompt is adjusted on
//   ANTHROPIC_API_KEY=... npx tsx scripts/eval.ts exam        the client kept out of that loop
//   ANTHROPIC_API_KEY=... npx tsx scripts/eval.ts all

import { CLIENTS } from "../src/data/clients";
import { EXAM_CLIENT_ID, RUNS_PER_CASE, tally } from "../src/data/expected";
import { checkExtraction } from "../src/lib/checks";
import { EXTRACT_SYSTEM, extractUser } from "../src/lib/prompts";
import { ExtractionSchema } from "../src/lib/schemas";
import { askModel, liveAvailable, MODEL } from "../src/lib/server/model";
import type { Extraction } from "../src/lib/types";

const GROUPS = {
  practice: CLIENTS.filter((c) => c.id !== EXAM_CLIENT_ID),
  exam: CLIENTS.filter((c) => c.id === EXAM_CLIENT_ID),
  all: CLIENTS,
};

async function main() {
  const group = (process.argv[2] ?? "practice") as keyof typeof GROUPS;
  if (!GROUPS[group]) {
    console.error("Say which clients to run: practice, exam or all.");
    process.exit(1);
  }
  if (!liveAvailable()) {
    console.error("Set ANTHROPIC_API_KEY to run this. The code is tested without a key by `npm test`.");
    process.exit(1);
  }
  console.log("Model: " + MODEL + ". " + group + ", " + RUNS_PER_CASE + " runs per client.\n");

  let right = 0;
  let total = 0;

  for (const client of GROUPS[group]) {
    const readings: Extraction[] = [];
    let quotesFound = 0;
    let quotesTotal = 0;
    for (let i = 0; i < RUNS_PER_CASE; i++) {
      const extraction = await askModel({
        system: EXTRACT_SYSTEM,
        user: extractUser(client),
        schema: ExtractionSchema,
        effort: "medium",
      });
      readings.push(extraction);
      const quotes = checkExtraction(client, extraction).find((c) => c.id === "quotes");
      quotesFound += quotes?.passed ?? 0;
      quotesTotal += quotes?.total ?? 0;
    }
    const cases = tally(client, readings);
    const counted = cases.filter((c) => c.counts).length;
    right += counted;
    total += cases.length;
    console.log(
      client.name + ": " + counted + " of " + cases.length + " cases right on all " + RUNS_PER_CASE + " runs, " +
        quotesFound + " of " + quotesTotal + " quotes found word for word",
    );
    for (const c of cases) {
      if (!c.counts) console.log("  " + c.planted.id + " wrong on " + (c.runs - c.right) + " of " + c.runs + ": " + c.firstMiss);
    }
  }

  console.log("\n" + group + ": " + right + " of " + total + " cases right on all " + RUNS_PER_CASE + " runs");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
