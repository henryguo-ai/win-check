// Checks that run in code on everything the model returns. A model output is
// never shown without them. Where a check can repair the output safely (an
// action the evidence does not allow), it does, and says so.

import type {
  ArmStats,
  Check,
  Client,
  Extraction,
  HypothesisResult,
  Plan,
  PlanAction,
  PlanItem,
  SourceRef,
} from "./types";

function normalise(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/** True when the quote appears word for word in the document it cites. */
export function quoteIsVerbatim(client: Client, ref: SourceRef): boolean {
  const doc = client.docs.find((d) => d.id === ref.docId);
  if (!doc) return false;
  const quote = normalise(ref.quote);
  return quote.length >= 8 && normalise(doc.text).includes(quote);
}

function isIsoDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

function check(id: string, label: string, total: number, failures: string[]): Check {
  return { id, label, total, passed: Math.max(0, total - failures.length), failures };
}

// ---------- on the reading of the documents ----------

export function checkExtraction(client: Client, ex: Extraction): Check[] {
  const adIds = new Set(client.ads.map((a) => a.id));
  const hypIds = new Set(ex.hypotheses.map((h) => h.id));

  const quoteFailures: string[] = [];
  for (const h of ex.hypotheses) {
    if (!quoteIsVerbatim(client, h.source)) quoteFailures.push(`Test "${h.statement}": quote not found in ${h.source.docId}`);
  }
  for (const f of ex.facts) {
    if (!quoteIsVerbatim(client, f.source)) quoteFailures.push(`"${f.summary}": quote not found in ${f.source.docId}`);
  }

  const refFailures: string[] = [];
  let refTotal = 0;
  for (const h of ex.hypotheses) {
    for (const id of [...h.armA.adIds, ...h.armB.adIds]) {
      refTotal++;
      if (!adIds.has(id)) refFailures.push(`Test "${h.statement}" points at ${id}, which is not in the ad data`);
    }
  }
  for (const f of ex.facts) {
    for (const id of f.adIds) {
      refTotal++;
      if (!adIds.has(id)) refFailures.push(`"${f.summary}" points at ${id}, which is not in the ad data`);
    }
    for (const id of f.hypothesisIds) {
      refTotal++;
      if (!hypIds.has(id)) refFailures.push(`"${f.summary}" points at test ${id}, which does not exist`);
    }
  }

  const armFailures: string[] = [];
  for (const h of ex.hypotheses) {
    const overlap = h.armA.adIds.filter((id) => h.armB.adIds.includes(id));
    if (h.armA.adIds.length === 0 || h.armB.adIds.length === 0) armFailures.push(`Test "${h.statement}" has an empty side`);
    else if (overlap.length > 0) armFailures.push(`Test "${h.statement}" has ${overlap.join(", ")} on both sides`);
  }

  const dated = ex.facts.filter((f) => f.window !== null);
  const dateFailures = dated
    .filter((f) => !f.window || !isIsoDate(f.window.start) || !isIsoDate(f.window.end) || f.window.start > f.window.end)
    .map((f) => `"${f.summary}" has dates that do not parse`);

  return [
    check("quotes", "Every quote appears word for word in the document it cites", ex.hypotheses.length + ex.facts.length, quoteFailures),
    check("references", "Every ad and test the reading points at exists", refTotal, refFailures),
    check("arms", "Every test has two sides with no ad on both", ex.hypotheses.length, armFailures),
    check("dates", "Dates on outside events are valid", dated.length, dateFailures),
  ];
}

// ---------- on the plan ----------

/** When the model picks an action the evidence does not allow, fall back in this order. */
const FALLBACK_ORDER: PlanAction[] = ["retest", "rework", "stop", "scale"];

type Unit = "$" | "%" | "";
type Found = { raw: string; value: number; unit: Unit };

function numbersIn(text: string): Found[] {
  const cleaned = text
    .replace(/\b[A-Z]{2}-\d+\b/g, " ") // ad ids such as NP-09
    .replace(/\b[hf]\d+\b/g, " "); // test and fact ids
  const out: Found[] = [];
  for (const m of cleaned.matchAll(/(\$)?(\d[\d,]*(?:\.\d+)?)(%)?/g)) {
    const value = Number(m[2].replace(/,/g, ""));
    if (Number.isFinite(value)) out.push({ raw: m[0], value, unit: m[1] ? "$" : m[3] ? "%" : "" });
  }
  return out;
}

/** Every number a plan may quote, grouped by what it measures. */
function knownNumbers(client: Client, results: HypothesisResult[], otherAds: ArmStats[], plan: Plan) {
  const dollars: number[] = [client.targetCpa];
  const percents: number[] = [];
  const counts: number[] = [client.nextRoundSlots, 2026, 2027, 1000];
  const push = (into: number[], ...xs: (number | null | undefined)[]) => {
    for (const x of xs) if (typeof x === "number" && Number.isFinite(x)) into.push(x);
  };

  const fromText = (text: string) => {
    for (const n of numbersIn(text)) {
      push(counts, n.value); // dates, durations and so on: any unit may be quoted as a plain number
      if (n.unit === "$") push(dollars, n.value);
      if (n.unit === "%") push(percents, n.value);
    }
  };
  for (const d of client.docs) fromText(`${d.title} ${d.date} ${d.text}`);
  for (const a of client.ads) {
    push(dollars, a.spend);
    push(counts, a.purchases, a.impressions);
    push(percents, a.hookRate * 100);
    fromText(`${a.name} ${Object.values(a.tags).join(" ")}`);
  }

  const arm = (s: ArmStats) => {
    push(dollars, s.spend, s.cpa, s.cpaLow, s.cpaHigh);
    push(counts, s.purchases);
  };
  const ratio = (x: number | null) => {
    if (x === null || x <= 0) return;
    push(counts, x, 1 / x);
    push(percents, x * 100, Math.abs(1 - x) * 100, Math.abs(1 / x - 1) * 100);
  };

  for (const r of results) {
    arm(r.a);
    arm(r.b);
    push(dollars, r.a.spend + r.b.spend, r.moreSpendNeeded);
    if (r.a.cpa !== null && r.b.cpa !== null) push(dollars, Math.abs(r.a.cpa - r.b.cpa));
    push(counts, r.a.purchases + r.b.purchases, r.morePurchasesNeeded, r.sizedForRatio);
    if (r.morePurchasesNeeded !== null) push(counts, r.a.purchases + r.b.purchases + r.morePurchasesNeeded);
    if (r.pValue !== null) {
      push(percents, r.pValue * 100);
      if (r.pValue > 0) push(counts, 1 / r.pValue);
    }
    ratio(r.cpaRatio);
    ratio(r.cpaRatioLow);
    ratio(r.cpaRatioHigh);
    if (r.sizedForRatio !== null) push(percents, (r.sizedForRatio - 1) * 100);
    for (const f of r.flags) {
      if (f.type === "uneven_context") push(percents, f.shareA * 100, f.shareB * 100);
      if (f.type === "shared_context") push(percents, f.share * 100);
      if (f.type === "different_dates") push(percents, f.overlap * 100);
    }
  }
  for (const o of otherAds) arm(o);

  const used = plan.items.reduce((s, i) => s + i.slots, 0);
  push(counts, used, client.nextRoundSlots - used);
  return { dollars, percents, counts };
}

function traceable(n: Found, known: ReturnType<typeof knownNumbers>): boolean {
  // A dollar figure has to match a dollar figure, a percentage a percentage.
  // A bare number may be a count or a dollar amount written without the sign.
  const pool = n.unit === "$" ? known.dollars : n.unit === "%" ? known.percents : [...known.counts, ...known.dollars];
  return pool.some((k) => Math.abs(k - n.value) <= 0.51 || (k !== 0 && Math.abs(k - n.value) / Math.abs(k) <= 0.005));
}

/**
 * Checks the drafted plan against the evidence and repairs what it safely can.
 * Returns the plan to show and the checks that describe what happened.
 */
export function enforcePlan(
  client: Client,
  ex: Extraction,
  results: HypothesisResult[],
  otherAds: ArmStats[],
  draft: Plan,
): { plan: Plan; checks: Check[] } {
  const byHyp = new Map(results.map((r) => [r.hypothesisId, r]));
  const factIds = new Set(ex.facts.map((f) => f.id));
  const actionFailures: string[] = [];

  const items: PlanItem[] = draft.items.map((item) => {
    const slots = Number.isFinite(item.slots) ? Math.max(0, Math.round(item.slots)) : 0;
    const clean: PlanItem = { ...item, slots, factIds: item.factIds.filter((id) => factIds.has(id)) };

    if (clean.hypothesisId === null) {
      if (clean.action !== "new_bet") {
        actionFailures.push(`"${clean.title}": proposed ${clean.action} with no test behind it. Changed to a new bet.`);
        return { ...clean, action: "new_bet", changedFrom: clean.action };
      }
      if (clean.factIds.length === 0) actionFailures.push(`"${clean.title}": a new bet with nothing from the client behind it.`);
      return clean;
    }

    const r = byHyp.get(clean.hypothesisId);
    if (!r) {
      actionFailures.push(`"${clean.title}": points at a test that does not exist.`);
      return { ...clean, hypothesisId: null, action: "new_bet", changedFrom: clean.action };
    }
    if (!r.allowedActions.includes(clean.action)) {
      const fallback = FALLBACK_ORDER.find((a) => r.allowedActions.includes(a)) ?? r.allowedActions[0];
      actionFailures.push(
        `"${clean.title}": proposed ${clean.action}, but the evidence only allows ${r.allowedActions.join(" or ")}. Changed to ${fallback}.`,
      );
      return { ...clean, action: fallback, changedFrom: clean.action, slots: fallback === "stop" ? 0 : clean.slots };
    }
    return clean;
  });

  const plan: Plan = { ...draft, items };

  const covered = new Set(items.map((i) => i.hypothesisId).filter((x): x is string => x !== null));
  const coverageFailures = ex.hypotheses
    .filter((h) => !covered.has(h.id))
    .map((h) => `No decision in the plan for "${h.statement}"`);

  const used = items.reduce((s, i) => s + i.slots, 0);
  const slotFailures: string[] = [];
  if (used > client.nextRoundSlots) slotFailures.push(`The plan uses ${used} ad slots. The budget is ${client.nextRoundSlots}.`);
  for (const i of items) if (i.action === "stop" && i.slots > 0) slotFailures.push(`"${i.title}" stops a test but still takes ${i.slots} slots.`);

  const known = knownNumbers(client, results, otherAds, plan);
  const numberFailures: string[] = [];
  let numberTotal = 0;
  const scan = (where: string, text: string) => {
    for (const n of numbersIn(text)) {
      // Small bare numbers are counts of ads, slots or seconds. They carry no claim.
      if (n.unit === "" && Number.isInteger(n.value) && n.value <= 12) continue;
      numberTotal++;
      if (!traceable(n, known)) numberFailures.push(`${n.raw} in ${where} is not in the results or the documents`);
    }
  };
  scan("the headline", plan.headline);
  for (const i of items) scan(`"${i.title}"`, `${i.title} ${i.whatToMake} ${i.why}`);
  plan.openQuestions.forEach((q, n) => scan(`open question ${n + 1}`, q));

  return {
    plan,
    checks: [
      check("actions", "Every action in the plan is one the evidence allows", items.length, actionFailures),
      check("coverage", "Every test from the last round gets a decision", ex.hypotheses.length, coverageFailures),
      {
        id: "slots",
        label: "The plan fits the next round's ad slots, reruns included",
        total: 1,
        passed: slotFailures.length > 0 ? 0 : 1,
        failures: slotFailures,
      },
      check("numbers", "Numbers in the plan come from the results or the documents", numberTotal, numberFailures),
    ],
  };
}
