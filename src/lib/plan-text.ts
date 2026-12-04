import type { Client, Plan } from "./types";
import { ACTION_LABEL, adsCount } from "./words";

/** The plan as plain text, for pasting into a brief or a message. */
export function planAsText(client: Client, plan: Plan): string {
  const lines = [`${client.name}: plan for the round after ${client.round.label}`, "", plan.headline, ""];
  plan.items.forEach((item, i) => {
    lines.push(`${i + 1}. ${ACTION_LABEL[item.action]}: ${item.title} (${adsCount(item.slots)})`);
    lines.push(`   Make: ${item.whatToMake}`);
    lines.push(`   Why: ${item.why}`);
    lines.push("");
  });
  if (plan.openQuestions.length > 0) {
    lines.push("Ask the client first");
    for (const q of plan.openQuestions) lines.push(`- ${q}`);
  }
  return lines.join("\n");
}
