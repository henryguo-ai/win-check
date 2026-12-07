import type { LineCost } from "./money";
import type { Client, Extraction, HypothesisResult, Plan } from "./types";
import { ACTION_LABEL, adsCount, checkSays, checksFor, finding, headlineSentence, money, nameTests, reading } from "./words";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}`;
};

/**
 * The plan as plain text, for pasting into a brief or a message. Each line carries its result and the files it
 * came from, so the person who reads the paste (the Lead, the client, whoever covers the account) can check it
 * without opening the tool or the call notes.
 */
export function planAsText(
  client: Client,
  plan: Plan,
  extraction: Extraction,
  results: HypothesisResult[],
  costs: LineCost[] = [],
  /** Lines last round's budget does not cover, and that budget. */
  waits: LineCost[] = [],
  budget?: number,
): string {
  const cite = (docIds: string[]) =>
    [...new Set(docIds)]
      .map((id) => client.docs.find((d) => d.id === id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((d) => `${d.title}, ${day(d.date)}`)
      .join("; ");

  const lines = [
    `${client.name}: plan for the round after ${client.round.label}`,
    `Checked by Win Check: ${headlineSentence(results)}`,
    "",
    plan.headline,
    "",
  ];
  plan.items.forEach((item, i) => {
    const cost = costs.find((c) => c.item === item);
    const rerun = cost?.rerunAds ?? [];
    const count =
      rerun.length > 0 ? `rerun ${rerun.join(", ")}, ${cost?.clientPays ? "only if the client adds budget" : "no shoot"}` : adsCount(item.slots);
    lines.push(`${i + 1}. ${ACTION_LABEL[item.action]}: ${item.title} (${count})`);
    const h = item.hypothesisId ? extraction.hypotheses.find((x) => x.id === item.hypothesisId) : undefined;
    const r = h ? results.find((x) => x.hypothesisId === h.id) : undefined;
    if (h && r) {
      const f = finding(r, h, extraction.facts);
      const failed = checksFor(r).flatMap((state, k) => (state === "fail" ? [checkSays(k as 0 | 1 | 2, state)] : []));
      lines.push(`   Result: ${reading(r).label}. ${f.pair ? `${f.pair} ${f.basis}` : f.basis}.${failed.length ? ` ${failed.join(". ")}.` : ""}`);
    }
    lines.push(`   Make: ${nameTests(item.whatToMake, extraction.hypotheses)}`);
    lines.push(`   Why: ${nameTests(item.why, extraction.hypotheses)}`);
    if (budget !== undefined && waits.some((c) => c.item === item)) {
      lines.push(`   Budget: not paid for at ${client.round.label}'s ${money(budget)}. It waits unless the budget grows.`);
    }
    const factDocs = extraction.facts.filter((f) => item.factIds.includes(f.id)).map((f) => f.source.docId);
    const from = cite([...(h ? [h.source.docId] : []), ...factDocs]);
    if (from) lines.push(`   From: ${from}`);
    lines.push("");
  });
  const open = Math.max(0, client.nextRoundSlots - plan.items.reduce((s, i) => s + i.slots, 0));
  if (open > 0) {
    lines.push(`${plan.items.length + 1}. Open: ${adsCount(open)} for new ideas. No test or client ask fills them.`);
    lines.push("");
  }
  if (plan.openQuestions.length > 0) {
    lines.push("Ask the client first");
    for (const q of plan.openQuestions) lines.push(`- ${nameTests(q, extraction.hypotheses)}`);
  }
  return lines.join("\n");
}
