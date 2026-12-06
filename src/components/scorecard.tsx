import { dashboardLead } from "@/lib/money";
import type { Hypothesis, HypothesisResult } from "@/lib/types";
import { int, money, reading } from "@/lib/words";
import { ReadingChip } from "./finding-row";
import { GAP_WIDTH, GapAxis, GapBar, gapOf, signedPct } from "./range-mark";

const bare = (s: string) => s.replace(/^the /i, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Last round's tests in one table, the way experiment tools lay out a readout:
 * one row per test, the cost on each side, how much cheaper with its likely
 * range, and the verdict. Each test links to its line in the plan.
 */
export function Scorecard({ results, hypotheses }: { results: HypothesisResult[]; hypotheses: Hypothesis[] }) {
  const rows = results
    .map((r) => ({ r, h: hypotheses.find((h) => h.id === r.hypothesisId) }))
    .filter((x): x is { r: HypothesisResult; h: Hypothesis } => Boolean(x.h));
  if (rows.length === 0) return null;

  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-surface">
      <table className="w-full min-w-[860px] border-collapse text-small">
        <caption className="sr-only">Last round&apos;s tests, one per row</caption>
        <thead>
          <tr className="border-b border-border text-left align-bottom text-label text-text-muted">
            <th scope="col" className="px-4 py-2 font-medium">
              Test
            </th>
            <th scope="col" className="px-3 py-2 font-medium whitespace-nowrap">
              Cost per purchase
            </th>
            <th scope="col" className="px-3 py-2 font-medium" style={{ width: GAP_WIDTH + 80 }}>
              <span className="block">How much cheaper the first side was</span>
              <span className="mt-1 flex items-center gap-3">
                <GapAxis />
              </span>
            </th>
            <th scope="col" className="px-3 py-2 font-medium whitespace-nowrap">
              Ad platform alone
            </th>
            <th scope="col" className="px-4 py-2 font-medium whitespace-nowrap">
              Win Check
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ r, h }) => {
            const read = reading(r);
            const flip = r.winner === "b";
            const first = flip ? h.armB.label : h.armA.label;
            const second = flip ? h.armA.label : h.armB.label;
            const firstStats = flip ? r.b : r.a;
            const secondStats = flip ? r.a : r.b;
            const gap = r.override ? null : gapOf(r);
            const total = r.a.purchases + r.b.purchases;
            const lead = dashboardLead(r);
            const leadIsFirst = lead === (flip ? "b" : "a");
            return (
              <tr key={r.hypothesisId} className="border-b border-border last:border-0">
                <td className="px-4 py-3 align-middle">
                  <a href={`#test-${r.hypothesisId}`} className="font-medium text-text hover:text-accent hover:underline">
                    {cap(bare(first))} <span className="font-normal text-text-muted">vs</span> {bare(second)}
                  </a>
                </td>
                <td className="px-3 py-3 align-middle whitespace-nowrap">
                  <span className="font-medium tabular-nums text-text">
                    {money(firstStats.cpa)} vs {money(secondStats.cpa)}
                  </span>
                  <span className="block text-label text-text-muted tabular-nums">
                    {int(total)} {total === 1 ? "purchase" : "purchases"}
                  </span>
                </td>
                <td className="px-3 py-3 align-middle">
                  {gap ? (
                    <span className="flex items-center gap-3">
                      <GapBar gap={gap} tone={read.tone} />
                      <span className="w-12 font-medium tabular-nums text-text" aria-hidden="true">
                        {signedPct(gap.cheaper)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-text-muted">{r.override ? "Your call" : "No purchases on one side"}</span>
                  )}
                </td>
                <td className="px-3 py-3 align-middle whitespace-nowrap text-text-secondary">
                  {lead ? (leadIsFirst ? "Make more" : "Make more of the second") : <span className="text-text-muted">No winner</span>}
                </td>
                <td className="px-4 py-3 align-middle">
                  <ReadingChip read={read} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-4 py-2 text-label text-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <svg width="10" height="10" aria-hidden="true">
            <circle cx="5" cy="5" r="4" fill="var(--text-muted)" />
          </svg>
          what showed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="22" height="10" aria-hidden="true">
            <rect x="0" y="1" width="22" height="8" rx="4" fill="var(--text-muted)" opacity="0.3" />
          </svg>
          likely range
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg width="4" height="12" aria-hidden="true">
            <line x1="2" x2="2" y1="0" y2="12" stroke="var(--text-muted)" strokeWidth="1" />
          </svg>
          0: a bar across it could be no gap
        </span>
        <span>Ad platform alone: make more of any side 20%+ cheaper.</span>
      </p>
    </div>
  );
}
