import { money } from "@/lib/words";
import type { ArmStats } from "@/lib/types";

export const MARK_WIDTH = 208;
const HEIGHT = 24;
const PAD = 7;

/** Both sides of a test share one axis so their positions can be compared. */
export function axisMax(a: ArmStats, b: ArmStats, target: number): number {
  const seen = [target * 1.5, a.cpa, b.cpa, a.cpaHigh, b.cpaHigh].filter(
    (x): x is number => typeof x === "number" && Number.isFinite(x),
  );
  return Math.min(Math.max(...seen) * 1.08, target * 3);
}

function xAt(value: number, max: number): number {
  // Rounded so the server and the browser draw the same coordinates.
  return Math.round((PAD + (Math.min(value, max) / max) * (MARK_WIDTH - 2 * PAD)) * 10) / 10;
}

/**
 * One side's cost per purchase: a dot at the observed value, a line across the
 * likely range, and a thin vertical line at the client's target.
 */
export function RangeMark({ stats, target, max }: { stats: ArmStats; target: number; max: number }) {
  if (stats.cpaLow === null) return <span className="text-small text-text-muted">No spend</span>;

  const offScale = stats.cpaHigh === null || stats.cpaHigh > max;
  const x1 = xAt(stats.cpaLow, max);
  const x2 = offScale ? MARK_WIDTH - PAD : xAt(stats.cpaHigh as number, max);
  const dot = stats.cpa !== null && stats.cpa <= max ? xAt(stats.cpa, max) : null;
  const mid = HEIGHT / 2;

  const label = `Cost per purchase ${money(stats.cpa)}. Likely range ${money(stats.cpaLow)} to ${
    offScale && (stats.cpaHigh === null || stats.cpaHigh > max * 2) ? "well past the end of this scale" : money(stats.cpaHigh)
  }. Target ${money(target)}.`;

  return (
    <svg width={MARK_WIDTH} height={HEIGHT} viewBox={`0 0 ${MARK_WIDTH} ${HEIGHT}`} role="img" aria-label={label} className="block">
      <title>{label}</title>
      <line x1={xAt(target, max)} x2={xAt(target, max)} y1={1} y2={HEIGHT - 1} stroke="var(--text-muted)" strokeWidth={1} />
      <line x1={x1} x2={x2} y1={mid} y2={mid} stroke="var(--mark)" strokeWidth={2} strokeLinecap="round" />
      {offScale && (
        <path
          d={`M ${x2 - 4} ${mid - 4} L ${x2 + 1} ${mid} L ${x2 - 4} ${mid + 4}`}
          fill="none"
          stroke="var(--mark)"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {dot !== null && <circle cx={dot} cy={mid} r={5} fill="var(--mark)" stroke="var(--surface)" strokeWidth={2} />}
    </svg>
  );
}

/** The scale under a pair of range marks. */
export function RangeAxis({ target, max }: { target: number; max: number }) {
  return (
    <svg width={MARK_WIDTH} height={16} viewBox={`0 0 ${MARK_WIDTH} 16`} aria-hidden="true" className="block">
      <text x={PAD} y={12} className="fill-text-muted text-[11px]">
        $0
      </text>
      <text x={xAt(target, max)} y={12} textAnchor="middle" className="fill-text-muted text-[11px]">
        target {money(target)}
      </text>
      <text x={MARK_WIDTH - PAD} y={12} textAnchor="end" className="fill-text-muted text-[11px]">
        {money(max)}
      </text>
    </svg>
  );
}
