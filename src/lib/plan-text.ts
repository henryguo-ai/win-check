import type { LineCost } from "./money";
import type { Client, Plan } from "./types";
import { ACTION_LABEL, adsCount } from "./words";

/** The plan as plain text, for pasting into a brief or a message. */
export function planAsText(client: Client, plan: Plan, costs: LineCost[] = []): string {
  const lines = [`${client.name}: plan for the round after ${client.round.label}`, "", plan.headline, ""];
  plan.items.forEach((item, i) => {
    const rerun = costs.find((c) => c.item === item)?.rerunAds ?? [];
    const count = rerun.length > 0 ? `rerun ${rerun.join(", ")}, no new ads` : adsCount(item.slots);
    lines.push(`${i + 1}. ${ACTION_LABEL[item.action]}: ${item.title} (${count})`);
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
