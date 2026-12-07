// What the verdicts change in the next round, in ads and in dollars. Code only:
// it reads the computed results, the ad data and the plan the AI drafted.
//
// 1. dashboardDiff: the same plan with one rule changed (make more of any side
//    20%+ cheaper per purchase). Which ads move because of Win Check.
// 2. lineCost: per plan line, new ads to make and spend to run them. A rerun of
//    last round's ads, unchanged, takes a slot and money but no shoot.
// 3. fundingOrder: with a budget, which lines get money first and what waits.
//    A slot is one ad in the next round, new or rerun, as the AI is told.
//    Open slots are counted and priced. Code never invents what goes in them.

import { SAME_HIGH, SAME_LOW } from "./stats";
import type { Client, ClientFact, HypothesisResult, Plan, PlanAction, PlanItem } from "./types";

/**
 * Rounds of this client's spend it takes for knowing a too-thin answer to repay
 * the extra spend that proves it. Null when the test is not too thin.
 */
export function paybackRounds(r: HypothesisResult): number | null {
  return r.moreSpendNeeded !== null && r.worthPerRound !== null && r.worthPerRound > 0 ? r.moreSpendNeeded / r.worthPerRound : null;
}

/**
 * From this many rounds, proving a thin result is not worth it on the
 * account's own money. A rerun then needs the client to pay for the proof.
 */
export const CLIENT_PAYS_ROUNDS = 6;

/** A rerun the account's own money doesn't justify: it goes ahead only if the client adds budget for the proof. */
export function clientPays(r: HypothesisResult | undefined, action: PlanAction): boolean {
  if (!r || action !== "retest") return false;
  const rounds = paybackRounds(r);
  return rounds !== null && rounds >= CLIENT_PAYS_ROUNDS;
}

const has = (r: HypothesisResult, ...types: string[]) => r.flags.some((f) => types.includes(f.type));

/** This round's average spend per ad, carry-overs left out. Every cost here is priced in it. */
export function spendPerAd(client: Client): number {
  const fresh = client.ads.filter((a) => !a.carryOver);
  return fresh.reduce((s, a) => s + a.spend, 0) / Math.max(1, fresh.length);
}

export function roundSpend(client: Client): number {
  return client.ads.reduce((s, a) => s + a.spend, 0);
}

/** Ads this round under target on the platform's own count. */
export function adsUnderTarget(client: Client): number {
  return client.ads.filter((a) => a.purchases > 0 && a.spend / a.purchases < client.targetCpa).length;
}

/** The side the ad platform alone would call the winner: 20%+ cheaper per purchase. The bar platformSentence uses. */
export function dashboardLead(r: HypothesisResult): "a" | "b" | null {
  if (r.a.cpa === null || r.b.cpa === null || r.b.cpa === 0) return null;
  const ratio = r.a.cpa / r.b.cpa;
  if (ratio <= SAME_LOW) return "a";
  if (ratio >= SAME_HIGH) return "b";
  return null;
}

export type MoveReason = "banned" | "unfair" | "thin";

export type Moved = {
  hypothesisId: string;
  lead: string;
  leadCpa: number;
  otherCpa: number;
  /** The plan's ads on this line. The dashboard plan puts the same number on more of the lead. */
  slots: number;
  winCheck: PlanItem["action"];
  why: MoveReason;
};

/**
 * The dashboard plan is this plan with one rule changed: on every test, make
 * more of any side 20%+ cheaper per purchase. Ads per line stay the same, so
 * the only difference is the verdict. A line moves when Win Check does
 * anything other than "make more" with those ads.
 */
export function dashboardDiff(results: HypothesisResult[], plan: Plan) {
  const moved: Moved[] = [];
  for (const r of results) {
    const lead = dashboardLead(r);
    if (!lead) continue;
    const item = plan.items.find((i) => i.hypothesisId === r.hypothesisId);
    if (!item || item.action === "scale") continue;
    const won = lead === "a" ? r.a : r.b;
    const lost = lead === "a" ? r.b : r.a;
    const why: MoveReason = has(r, "constraint_on_winner")
      ? "banned"
      : has(r, "confounded_design", "different_dates", "uneven_context", "uneven_spend")
        ? "unfair"
        : "thin";
    moved.push({ hypothesisId: r.hypothesisId, lead: won.label, leadCpa: won.cpa!, otherCpa: lost.cpa!, slots: item.slots, winCheck: item.action, why });
  }
  return { leads: results.filter((r) => dashboardLead(r)).length, moved, movedSlots: moved.reduce((s, m) => s + m.slots, 0) };
}

export type LineCost = {
  item: PlanItem;
  /** Ads to shoot or cut. */
  newAds: number;
  /** Last round's ads that run again unchanged. */
  rerunAds: string[];
  /** Spend the line needs, at this round's rate. */
  spend: number;
  /** Retests only. The side in front came in under target on its face. */
  leaderBeatTarget: boolean | null;
  /** Retests only. A client ask is tied to this test and nothing else. */
  clientWaiting: boolean;
  /** Retests only. The proof doesn't pay back on the account's own money, so the rerun needs the client's yes. */
  clientPays: boolean;
  /** Reruns sized by the stats only. */
  thin: {
    lead: string;
    /** Purchases the spend buys at the pair's own rate, and the spend above what they are worth at target. */
    buys: number;
    overTarget: number;
    /** Rounds it takes at last round's spend on this pair. */
    rounds: number;
    /** If the lead is real at the gap the rerun is sized for, purchases given up by splitting the money instead of making more of it. */
    givenUp: number;
  } | null;
};

/**
 * Rule: a retest with no second variable reruns the same ads, so it makes no
 * new ads. Its spend is the extra spend the stats asked for (too few
 * purchases) or the pair's spend last round (a rerun on the same dates).
 * Every other line makes new ads, priced at this round's spend per ad.
 */
export function lineCost(client: Client, results: HypothesisResult[], facts: ClientFact[], item: PlanItem): LineCost {
  const r = item.hypothesisId ? results.find((x) => x.hypothesisId === item.hypothesisId) : undefined;
  const base: LineCost = {
    item,
    newAds: item.slots,
    rerunAds: [],
    spend: item.slots * spendPerAd(client),
    leaderBeatTarget: null,
    clientWaiting: false,
    clientPays: false,
    thin: null,
  };
  if (!r || item.action !== "retest") return base;

  const leadSide = dashboardLead(r) ?? (r.a.cpa !== null && r.b.cpa !== null && r.b.cpa < r.a.cpa ? "b" : "a");
  const lead = leadSide === "a" ? r.a : r.b;
  const leaderBeatTarget = lead.cpa !== null && lead.cpa < client.targetCpa;
  const clientWaiting = facts.some((f) => f.kind === "request" && f.hypothesisIds.length === 1 && f.hypothesisIds[0] === r.hypothesisId);
  const pays = clientPays(r, item.action);
  if (item.slots === 0 || has(r, "confounded_design")) return { ...base, leaderBeatTarget, clientWaiting, clientPays: pays };

  const pairSpend = r.a.spend + r.b.spend;
  const rate = Math.max(1, r.a.purchases + r.b.purchases) / pairSpend;
  const spend = r.moreSpendNeeded ?? pairSpend;
  let thin: LineCost["thin"] = null;
  if (r.moreSpendNeeded !== null && r.sizedForRatio !== null) {
    const g = r.sizedForRatio;
    // Lead at g times the other's rate, same overall rate: an even split gives up spend * rate * (g - 1) / (g + 1).
    thin = {
      lead: lead.label,
      buys: spend * rate,
      overTarget: spend - spend * rate * client.targetCpa,
      rounds: r.moreSpendNeeded / pairSpend,
      givenUp: (spend * rate * (g - 1)) / (g + 1),
    };
  }
  return { item, newAds: 0, rerunAds: [...r.a.adIds, ...r.b.adIds], spend, leaderBeatTarget, clientWaiting, clientPays: pays, thin };
}

/**
 * Who gets money first when it is short: proven wins, remakes, client asks,
 * retests (the one a client is waiting on first, then cheapest), new ideas,
 * and last any retest whose leader missed target, because confirming it would
 * not give an ad that earns.
 */
function rank(c: LineCost): number {
  if (c.item.action === "scale") return 0;
  if (c.item.action === "rework") return 1;
  if (c.item.action === "new_bet") return 2;
  if (c.item.action === "retest") return c.leaderBeatTarget === false ? 5 : 3;
  return 9;
}
const NEW_IDEAS_RANK = 4;

export type Funded = { kind: "line"; cost: LineCost } | { kind: "ideas"; count: number; spend: number };

export function fundingOrder(client: Client, results: HypothesisResult[], facts: ClientFact[], plan: Plan, budget = roundSpend(client)) {
  const per = spendPerAd(client);
  const costs = plan.items.map((i) => lineCost(client, results, facts, i));
  const made = costs.reduce((s, c) => s + c.newAds, 0);
  const used = plan.items.reduce((s, i) => s + i.slots, 0);
  const open = Math.max(0, client.nextRoundSlots - used);

  const queue = costs
    .filter((c) => c.item.slots > 0 && c.item.action !== "stop")
    .sort((x, y) => rank(x) - rank(y) || Number(y.clientWaiting) - Number(x.clientWaiting) || x.spend - y.spend);

  let left = budget;
  // Slots not yet given to a funded line. A line that waits leaves its slots free for new ideas.
  let slotsLeft = client.nextRoundSlots;
  const funded: Funded[] = [];
  const waits: LineCost[] = [];
  let ideasDone = false;
  const fundIdeas = () => {
    if (ideasDone) return;
    ideasDone = true;
    const count = Math.min(slotsLeft, Math.floor((left + 0.5) / per));
    if (count > 0) {
      funded.push({ kind: "ideas", count, spend: count * per });
      left -= count * per;
      slotsLeft -= count;
    }
  };
  for (const c of queue) {
    if (rank(c) > NEW_IDEAS_RANK) fundIdeas();
    if (c.spend <= left + 0.5 && c.item.slots <= slotsLeft) {
      funded.push({ kind: "line", cost: c });
      left -= c.spend;
      slotsLeft -= c.item.slots;
    } else waits.push(c);
  }
  fundIdeas();

  return {
    per,
    budget,
    costs,
    made,
    used,
    /** Slots that rerun last round's ads: they need money, not a shoot. */
    rerun: costs.reduce((s, c) => s + (c.rerunAds.length > 0 ? c.item.slots : 0), 0),
    /** Rerun slots that go ahead only if the client adds budget for the proof. */
    clientPays: costs.reduce((s, c) => s + (c.rerunAds.length > 0 && c.clientPays ? c.item.slots : 0), 0),
    open,
    planSpend: costs.reduce((s, c) => s + c.spend, 0),
    funded,
    waits,
  };
}

export type Funding = ReturnType<typeof fundingOrder>;
