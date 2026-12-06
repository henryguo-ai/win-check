// The counting. No model is involved in anything in this file.
//
// The question for every test is the same: two arms spent money and got
// purchases. Is the gap in cost per purchase bigger than chance would give us?
//
// Method. If the two arms were truly equal, each purchase would land in arm A
// with probability spendA / (spendA + spendB). We ask how surprising the real
// split is under that assumption (an exact binomial test). The same split gives
// a likely range for the CPA ratio (Wilson interval on the share).

import type { ArmStats, TargetStatus, Verdict } from "./types";

/** Call a gap real when a split this lopsided would happen less than 1 time in 10 by chance. */
export const ALPHA = 0.1;
/** z for a 90% two-sided range. */
const Z = 1.6448536269514722;
/** z for 80% power. */
const Z_POWER = 0.8416212335729143;
/** "About the same" means the CPA ratio's whole range sits inside these bounds. */
export const SAME_LOW = 0.8;
export const SAME_HIGH = 1.25;
/**
 * When sizing a retest we assume the true gap is the one showing, held between
 * 1.25x and 2x. Thin samples exaggerate gaps, so a 4x lead on five purchases is
 * sized as if it were 2x.
 */
const MIN_DETECTABLE_RATIO = 1.25;
const MAX_ASSUMED_RATIO = 2;
/**
 * A fair test needs a fair split of the money: the smaller side got at least a
 * third of the pair's spend (no worse than 2 to 1). Past that, the platform chose
 * who got the money, and spend level alone can move cost per purchase by about
 * as much as the gaps we call "no difference".
 */
export const MIN_SPEND_SHARE = 1 / 3;

// ---------- small numeric helpers ----------

const LOG_FACT_CACHE: number[] = [0, 0];
function logFactorial(n: number): number {
  for (let i = LOG_FACT_CACHE.length; i <= n; i++) {
    LOG_FACT_CACHE[i] = LOG_FACT_CACHE[i - 1] + Math.log(i);
  }
  return LOG_FACT_CACHE[n];
}

function binomLogPmf(k: number, n: number, p: number): number {
  if (p <= 0) return k === 0 ? 0 : -Infinity;
  if (p >= 1) return k === n ? 0 : -Infinity;
  return (
    logFactorial(n) - logFactorial(k) - logFactorial(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p)
  );
}

/**
 * Two-sided exact binomial test: the total probability of every outcome that is
 * no more likely than the one we saw.
 */
export function binomialTwoSidedP(k: number, n: number, p: number): number {
  if (n === 0) return 1;
  const observed = binomLogPmf(k, n, p);
  let total = 0;
  for (let i = 0; i <= n; i++) {
    const lp = binomLogPmf(i, n, p);
    if (lp <= observed + 1e-9) total += Math.exp(lp);
  }
  return Math.min(1, total);
}

/** Wilson score interval for a share k/n. */
export function wilson(k: number, n: number, z = Z): { low: number; high: number } {
  if (n === 0) return { low: 0, high: 1 };
  const p = k / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return { low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}

function poissonCdf(k: number, lambda: number): number {
  if (k < 0) return 0;
  let sum = 0;
  for (let i = 0; i <= k; i++) sum += Math.exp(-lambda + i * Math.log(lambda) - logFactorial(i));
  return Math.min(1, sum);
}

function bisect(f: (x: number) => number, lo: number, hi: number): number {
  // f is decreasing in x and crosses zero between lo and hi.
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Exact 90% range for the true average count behind an observed count
 * (Garwood interval for a Poisson mean).
 */
export function poissonRange(n: number): { low: number; high: number } {
  const tail = ALPHA / 2;
  const top = Math.max(20, n * 3 + 20);
  const high = bisect((lambda) => poissonCdf(n, lambda) - tail, n, top);
  const low = n === 0 ? 0 : bisect((lambda) => poissonCdf(n - 1, lambda) - (1 - tail), 0, n);
  return { low, high };
}

// ---------- one arm ----------

export function armStats(
  label: string,
  ads: { id: string; spend: number; purchases: number }[],
  targetCpa: number,
): ArmStats {
  const spend = ads.reduce((s, a) => s + a.spend, 0);
  const purchases = ads.reduce((s, a) => s + a.purchases, 0);
  const adIds = ads.map((a) => a.id);

  if (ads.length === 0 || spend <= 0) {
    return { label, adIds, spend, purchases, cpa: null, cpaLow: null, cpaHigh: null, targetStatus: "no_data" };
  }

  const range = poissonRange(purchases);
  const cpa = purchases > 0 ? spend / purchases : null;
  const cpaLow = spend / range.high;
  const cpaHigh = range.low > 0 ? spend / range.low : null; // null = no upper bound

  let targetStatus: TargetStatus = "unclear";
  if (cpaHigh !== null && cpaHigh < targetCpa) targetStatus = "beats";
  else if (cpaLow > targetCpa) targetStatus = "misses";

  return { label, adIds, spend, purchases, cpa, cpaLow, cpaHigh, targetStatus };
}

// ---------- two arms against each other ----------

export type Comparison = {
  verdict: Verdict;
  winner: "a" | "b" | null;
  pValue: number | null;
  cpaRatio: number | null;
  cpaRatioLow: number | null;
  cpaRatioHigh: number | null;
  morePurchasesNeeded: number | null;
  moreSpendNeeded: number | null;
  /** The gap (as a ratio) the retest was sized to detect. */
  sizedForRatio: number | null;
  /** Purchases the pair needs before a win can be called. */
  minPurchases: number | null;
};

const EMPTY: Comparison = {
  verdict: "not_testable",
  winner: null,
  pValue: null,
  cpaRatio: null,
  cpaRatioLow: null,
  cpaRatioHigh: null,
  morePurchasesNeeded: null,
  moreSpendNeeded: null,
  sizedForRatio: null,
  minPurchases: null,
};

/**
 * How many purchases (both arms together) a test needs to have an 80% chance of
 * calling a true gap of `rateRatio`, at the same 1-in-10 bar used above.
 */
export function purchasesNeeded(rateRatio: number, shareIfEqual: number): number {
  const rr = Math.max(rateRatio, 1 / rateRatio);
  const p0 = shareIfEqual;
  const p1 = (p0 * rr) / (p0 * rr + (1 - p0));
  const top = Z * Math.sqrt(p0 * (1 - p0)) + Z_POWER * Math.sqrt(p1 * (1 - p1));
  return Math.ceil((top / (p1 - p0)) ** 2);
}

/**
 * The fewest purchases a pair needs before a win is called: what it takes to
 * catch a 2x gap 4 times in 5 (54 at an even split). The page already tells
 * people a thin test needs this many, so a win on fewer would contradict it.
 * Below it, wins that clear the bar are often luck and overstate the gap.
 */
export function minPurchases(shareIfEqual: number): number {
  return purchasesNeeded(MAX_ASSUMED_RATIO, shareIfEqual);
}

/** What a retest would take, sized to the gap showing (held between 1.25x and 2x). */
export function sizeRetest(
  a: ArmStats,
  b: ArmStats,
): Pick<Comparison, "morePurchasesNeeded" | "moreSpendNeeded" | "sizedForRatio"> {
  const n = a.purchases + b.purchases;
  const shareIfEqual = a.spend / (a.spend + b.spend);
  if (n === 0) {
    return { morePurchasesNeeded: purchasesNeeded(MIN_DETECTABLE_RATIO, shareIfEqual), moreSpendNeeded: null, sizedForRatio: MIN_DETECTABLE_RATIO };
  }
  const oddsIfEqual = shareIfEqual / (1 - shareIfEqual);
  const share = a.purchases / n;
  const rr = share >= 1 ? Infinity : share / (1 - share) / oddsIfEqual;
  const showing = Number.isFinite(rr) && rr > 0 ? Math.max(rr, 1 / rr) : MAX_ASSUMED_RATIO;
  const sizedForRatio = Math.min(MAX_ASSUMED_RATIO, Math.max(showing, MIN_DETECTABLE_RATIO));
  const needed = purchasesNeeded(sizedForRatio, shareIfEqual);
  // If the count already clears the bar on paper, half as much again is still the honest ask.
  const morePurchasesNeeded = needed > n ? needed - n : Math.ceil(n * 0.5);
  const moreSpendNeeded = Math.round((morePurchasesNeeded * (a.spend + b.spend)) / n);
  return { morePurchasesNeeded, moreSpendNeeded, sizedForRatio };
}

/**
 * Benjamini-Hochberg adjusted p-values. Holding these under the bar keeps the
 * share of "Proven" calls that are luck to about 1 in 10, however many tests a round has.
 */
export function roundAdjusted(ps: number[]): number[] {
  const m = ps.length;
  const order = ps.map((p, i) => ({ p, i })).sort((x, y) => x.p - y.p);
  const out = new Array<number>(m);
  let running = 1;
  for (let rank = m; rank >= 1; rank--) {
    const { p, i } = order[rank - 1];
    running = Math.min(running, (p * m) / rank);
    out[i] = Math.min(1, running);
  }
  return out;
}

export function compare(a: ArmStats, b: ArmStats): Comparison {
  if (a.adIds.length === 0 || b.adIds.length === 0 || a.spend <= 0 || b.spend <= 0) return EMPTY;

  const n = a.purchases + b.purchases;
  const shareIfEqual = a.spend / (a.spend + b.spend);

  const minN = minPurchases(shareIfEqual);

  if (n === 0) {
    return { ...EMPTY, verdict: "too_thin", pValue: 1, minPurchases: minN, ...sizeRetest(a, b) };
  }

  const pValue = binomialTwoSidedP(a.purchases, n, shareIfEqual);

  // Purchases per dollar, A relative to B. Above 1 means A is cheaper per purchase.
  const oddsIfEqual = shareIfEqual / (1 - shareIfEqual);
  const toRateRatio = (share: number) => (share >= 1 ? Infinity : share / (1 - share) / oddsIfEqual);
  const w = wilson(a.purchases, n);
  const rr = toRateRatio(a.purchases / n);
  const rrLow = toRateRatio(w.low);
  const rrHigh = toRateRatio(w.high);

  // CPA ratio is the inverse: below 1 means A is cheaper.
  const inv = (x: number) => (x === 0 ? null : Number.isFinite(x) ? 1 / x : 0);
  const cpaRatio = inv(rr);
  const cpaRatioLow = inv(rrHigh);
  const cpaRatioHigh = inv(rrLow);

  let verdict: Verdict;
  let winner: "a" | "b" | null = null;

  if (pValue < ALPHA && n >= minN) {
    winner = rr > 1 ? "a" : "b";
    verdict = winner === "a" ? "supported" : "contradicted";
  } else if (
    cpaRatioLow !== null &&
    cpaRatioHigh !== null &&
    cpaRatioLow >= SAME_LOW &&
    cpaRatioHigh <= SAME_HIGH
  ) {
    verdict = "no_difference";
  } else {
    verdict = "too_thin";
  }

  const sizing =
    verdict === "too_thin" ? sizeRetest(a, b) : { morePurchasesNeeded: null, moreSpendNeeded: null, sizedForRatio: null };

  return {
    verdict,
    winner,
    pValue,
    cpaRatio,
    cpaRatioLow,
    cpaRatioHigh,
    ...sizing,
    minPurchases: minN,
  };
}
