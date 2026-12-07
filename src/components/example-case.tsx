import { ArrowRight, BarChart3, ShieldCheck, Clapperboard } from "lucide-react";
import { dashboardLead } from "@/lib/money";
import type { Client, ClientFact, Hypothesis, HypothesisResult, PlanItem } from "@/lib/types";
import { about, cap, FLAG_TITLE, int, money, reading } from "@/lib/words";
import { ReadingChip } from "./finding-row";
import { shortDate } from "./quote";

type Case = {
  hypothesis: Hypothesis;
  result: HypothesisResult;
  item: PlanItem | null;
  lead: "a" | "b";
};

/** Which test to show first: one the ad platform alone would get wrong, the plainest kind first. */
const ORDER: Record<string, number> = { blocked: 0, not_clean: 1, check_rule: 2, thin: 3, held_up: 4, other_way: 4 };

export function pickCase(results: HypothesisResult[], hypotheses: Hypothesis[], items: PlanItem[]): Case | null {
  const cases = results
    .map((r) => {
      const hypothesis = hypotheses.find((h) => h.id === r.hypothesisId);
      const lead = dashboardLead(r);
      const key = reading(r).key;
      if (!hypothesis || !lead || r.override || !(key in ORDER)) return null;
      return { hypothesis, result: r, item: items.find((i) => i.hypothesisId === r.hypothesisId) ?? null, lead, rank: ORDER[key] };
    })
    .filter((c): c is Case & { rank: number } => c !== null)
    .sort((x, y) => x.rank - y.rank);
  return cases[0] ?? null;
}

const bare = (s: string) => s.replace(/^the /i, "");

/**
 * One test from last round, told in three steps: what the ad platform shows,
 * what Win Check found in the files, and what that means for next round.
 */
export function ExampleCase({ client, facts, c }: { client: Client; facts: ClientFact[]; c: Case }) {
  const { hypothesis: h, result: r, item, lead } = c;
  const won = lead === "a" ? h.armA.label : h.armB.label;
  const lost = lead === "a" ? h.armB.label : h.armA.label;
  const wonStats = lead === "a" ? r.a : r.b;
  const lostStats = lead === "a" ? r.b : r.a;
  const read = reading(r);

  const factFlag = r.flags.find((f) => f.type === "constraint_on_winner" || f.type === "uneven_context" || f.type === "rule_unplaced");
  const fact = factFlag && "factId" in factFlag ? facts.find((f) => f.id === factFlag.factId) : undefined;
  const doc = fact ? client.docs.find((d) => d.id === fact.source.docId) : undefined;
  const total = r.a.purchases + r.b.purchases;
  const roundSpend = client.ads.reduce((s, a) => s + a.spend, 0);

  let found: { title: string; detail: string; source?: string } = { title: "", detail: "" };
  if (read.key === "thin") {
    found = {
      title: `Only ${int(total)} ${total === 1 ? "purchase" : "purchases"} between them`,
      detail:
        r.morePurchasesNeeded !== null && r.moreSpendNeeded !== null
          ? `About ${int(r.morePurchasesNeeded)} more, roughly ${about(r.moreSpendNeeded)}, before a gap this size means anything. Last round spent ${money(roundSpend)} in all.`
          : "Too few to tell a real gap from luck.",
    };
  } else if (read.key === "held_up" || read.key === "other_way") {
    found = { title: "It holds up", detail: `${int(total)} purchases, a fair test, and nothing in the notes against it.` };
  } else if (fact) {
    const share = factFlag?.type === "uneven_context" ? factFlag : null;
    found = {
      title: factFlag?.type === "constraint_on_winner" ? "The client has since banned it" : factFlag ? FLAG_TITLE[factFlag.type] : "",
      detail: share
        ? `"${fact.source.quote}" ${Math.round(share.shareA * 100)}% of ${bare(h.armA.label)}'s spend ran during it, ${Math.round(share.shareB * 100)}% of ${bare(h.armB.label)}'s.`
        : `"${fact.source.quote}"`,
      source: doc ? `${doc.title}, ${shortDate(doc.date)}` : undefined,
    };
  } else {
    const flag = r.flags.find((f) => f.type === "confounded_design" || f.type === "different_dates" || f.type === "uneven_spend");
    found = { title: flag ? FLAG_TITLE[flag.type] : read.label, detail: "" };
  }

  return (
    <section aria-labelledby="case-title" className="mt-7">
      <p id="case-title" className="text-small font-medium text-accent">
        One test from last round
      </p>
      <div className="mt-2 grid items-stretch gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <Panel icon={<BarChart3 size={18} aria-hidden="true" />} label="The ad platform shows">
          <p className="text-lead font-normal tracking-[-0.015em] text-text">{cap(bare(won))} won</p>
          <p className="mt-1 text-small text-text-secondary tabular-nums">
            {money(wonStats.cpa)} vs {money(lostStats.cpa)} a purchase, against {bare(lost)}
          </p>
        </Panel>
        <Arrow />
        <Panel icon={<ShieldCheck size={18} aria-hidden="true" />} label="Win Check finds" tone={read.tone}>
          <p className="text-lead font-normal tracking-[-0.015em] text-text">{found.title}</p>
          {found.detail && <p className="mt-1 text-small text-text-secondary">{found.detail}</p>}
          {found.source && <p className="mt-1 text-label text-text-muted">{found.source}</p>}
        </Panel>
        <Arrow />
        <Panel icon={<Clapperboard size={18} aria-hidden="true" />} label="So next round">
          <p className="text-lead font-normal tracking-[-0.015em] text-text">{item ? item.title : read.label}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-small text-text-secondary">
            <span className="text-text-muted">Last round&apos;s test:</span>
            <ReadingChip read={read} />
            {item && (
              <a href={`#test-${h.id}`} className="text-accent hover:underline">
                See it in the plan
              </a>
            )}
          </p>
        </Panel>
      </div>
    </section>
  );
}

const PANEL_TONE: Record<string, string> = {
  good: "border-good/40",
  caution: "border-caution/50",
  serious: "border-serious/50",
  neutral: "border-border",
  accent: "border-accent/40",
};

function Panel({ icon, label, tone, children }: { icon: React.ReactNode; label: string; tone?: string; children: React.ReactNode }) {
  return (
    <div className={`rounded-lg border bg-surface p-4 ${tone ? PANEL_TONE[tone] : "border-border"}`}>
      <p className="flex items-center gap-1.5 text-label font-medium text-text-muted">
        <span className="text-accent">{icon}</span>
        {label}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function Arrow() {
  return (
    <span aria-hidden="true" className="hidden items-center justify-center text-border-strong md:flex">
      <ArrowRight size={20} />
    </span>
  );
}
