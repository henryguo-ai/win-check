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

/**
 * How much cheaper per purchase the side named first was, with its 90% range,
 * the way experiment tools draw a lift: a bar for the likely range, a dot for
 * what showed, and a line at zero. A bar that crosses the line could be no gap.
 */
export const GAP_WIDTH = 200;
const GAP_HEIGHT = 20;
const GAP_PAD = 8;
const GAP_MIN = -0.5;
const GAP_MAX = 1;
const GAP_TICKS = [-0.5, 0, 0.5, 1];

const GAP_COLOR: Record<string, string> = {
  good: "var(--good)",
  caution: "var(--caution)",
  serious: "var(--serious)",
  neutral: "var(--text-muted)",
  accent: "var(--accent)",
};

export type Gap = { cheaper: number; low: number; high: number };

/** The first side is the winner, or side A when there is none: the same order as the "$42 vs $64" pair. */
export function gapOf(r: {
  winner: "a" | "b" | null;
  a: ArmStats;
  b: ArmStats;
  cpaRatio: number | null;
  cpaRatioLow: number | null;
  cpaRatioHigh: number | null;
}): Gap | null {
  if (r.a.cpa === null || r.b.cpa === null || r.cpaRatio === null || r.cpaRatioLow === null || r.cpaRatioHigh === null) return null;
  if (r.winner === "b") {
    return { cheaper: 1 - 1 / r.cpaRatio, low: 1 - 1 / r.cpaRatioLow, high: 1 - 1 / r.cpaRatioHigh };
  }
  return { cheaper: 1 - r.cpaRatio, low: 1 - r.cpaRatioHigh, high: 1 - r.cpaRatioLow };
}

export const signedPct = (x: number) => `${x < -0.005 ? "\u2212" : x > 0.005 ? "+" : ""}${Math.round(Math.abs(x) * 100)}%`;

function gx(v: number): number {
  const c = Math.max(GAP_MIN, Math.min(GAP_MAX, v));
  return Math.round((GAP_PAD + ((c - GAP_MIN) / (GAP_MAX - GAP_MIN)) * (GAP_WIDTH - 2 * GAP_PAD)) * 10) / 10;
}

export function GapBar({ gap, tone }: { gap: Gap; tone: string }) {
  const color = GAP_COLOR[tone] ?? "var(--mark)";
  const mid = GAP_HEIGHT / 2;
  const x1 = gx(gap.low);
  const x2 = gx(gap.high);
  const cutLow = gap.low < GAP_MIN;
  const label = `${signedPct(gap.cheaper)} cheaper per purchase. Likely ${signedPct(gap.low)} to ${signedPct(gap.high)}.${
    gap.low < 0 && gap.high > 0 ? " The range crosses 0, so it could be no gap at all." : ""
  }`;
  return (
    <svg width={GAP_WIDTH} height={GAP_HEIGHT} viewBox={`0 0 ${GAP_WIDTH} ${GAP_HEIGHT}`} role="img" aria-label={label} className="block shrink-0">
      <title>{label}</title>
      {GAP_TICKS.filter((t) => t !== 0).map((t) => (
        <line key={t} x1={gx(t)} x2={gx(t)} y1={4} y2={GAP_HEIGHT - 4} stroke="var(--border)" strokeWidth={1} />
      ))}
      <line x1={gx(0)} x2={gx(0)} y1={0} y2={GAP_HEIGHT} stroke="var(--text-muted)" strokeWidth={1} />
      <rect x={x1} y={mid - 4} width={Math.max(2, x2 - x1)} height={8} rx={4} fill={color} opacity={0.28} />
      {cutLow && (
        <path
          d={`M ${x1 + 5} ${mid - 4} L ${x1} ${mid} L ${x1 + 5} ${mid + 4}`}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <circle cx={gx(gap.cheaper)} cy={mid} r={5} fill={color} stroke="var(--surface)" strokeWidth={2} />
    </svg>
  );
}

/** The scale above a column of gap bars. */
export function GapAxis() {
  return (
    <svg width={GAP_WIDTH} height={14} viewBox={`0 0 ${GAP_WIDTH} 14`} aria-hidden="true" className="block">
      {GAP_TICKS.map((t, i) => (
        <text
          key={t}
          x={gx(t)}
          y={11}
          textAnchor={i === 0 ? "start" : i === GAP_TICKS.length - 1 ? "end" : "middle"}
          className={t === 0 ? "fill-text-secondary text-[11px] font-medium" : "fill-text-muted text-[11px]"}
        >
          {t === 0 ? "0" : signedPct(t)}
        </text>
      ))}
    </svg>
  );
}
