import type { LineCost } from "./money";
import type { Client, Extraction, HypothesisResult, Plan } from "./types";
import { ACTION_LABEL, adsCount, CHECK_NAMES, checksFor, finding, headlineSentence, reading } from "./words";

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
    const rerun = costs.find((c) => c.item === item)?.rerunAds ?? [];
    const count = rerun.length > 0 ? `rerun ${rerun.join(", ")}, no new ads` : adsCount(item.slots);
    lines.push(`${i + 1}. ${ACTION_LABEL[item.action]}: ${item.title} (${count})`);
    const h = item.hypothesisId ? extraction.hypotheses.find((x) => x.id === item.hypothesisId) : undefined;
    const r = h ? results.find((x) => x.hypothesisId === h.id) : undefined;
    if (h && r) {
      const f = finding(r, h, extraction.facts);
      const failed = CHECK_NAMES.filter((_, k) => checksFor(r)[k] === "fail").map((n) => n.toLowerCase());
      lines.push(`   Result: ${reading(r).label}. ${f.pair ? `${f.pair} ${f.basis}` : f.basis}.${failed.length ? ` Failed: ${failed.join(", ")}.` : ""}`);
    }
    lines.push(`   Make: ${item.whatToMake}`);
    lines.push(`   Why: ${item.why}`);
    const factDocs = extraction.facts.filter((f) => item.factIds.includes(f.id)).map((f) => f.source.docId);
    const from = cite([...(h ? [h.source.docId] : []), ...factDocs]);
    if (from) lines.push(`   From: ${from}`);
    lines.push("");
  });
  if (plan.openQuestions.length > 0) {
    lines.push("Ask the client first");
    for (const q of plan.openQuestions) lines.push(`- ${q}`);
  }
  return lines.join("\n");
}
