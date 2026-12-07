// Builds the sheet the plan is drafted from. Numbers are rounded here, once, the
// way the interface shows them, so the model and the strategist quote the same
// figures and the number check has something exact to match against.

import { CLIENT_PAYS_ROUNDS, paybackRounds } from "./money";
import { ACTION_MEANING, chanceSentence, flagSentence, reading, sizingSentence, TARGET_WORDS } from "./words";
import type { ArmStats, Client, Extraction, HypothesisResult, PlanAction } from "./types";

const round = (x: number | null) => (x === null ? null : Math.round(x));

function side(s: ArmStats) {
  return {
    label: s.label,
    ads: s.adIds,
    spend: Math.round(s.spend),
    purchases: s.purchases,
    cpa: round(s.cpa),
    cpaLikelyRange: s.cpaLow === null ? null : { low: round(s.cpaLow), high: round(s.cpaHigh) },
    vsTarget: TARGET_WORDS[s.targetStatus],
  };
}

export function buildEvidence(
  client: Client,
  extraction: Extraction,
  results: HypothesisResult[],
  otherAds: ArmStats[],
) {
  const factById = new Map(extraction.facts.map((f) => [f.id, f]));

  const tests = extraction.hypotheses.map((h) => {
    const r = results.find((x) => x.hypothesisId === h.id);
    if (!r) return null;
    const read = reading(r);
    return {
      id: h.id,
      bet: h.statement,
      expectedToWin: side(r.a),
      otherSide: side(r.b),
      totalPurchases: r.a.purchases + r.b.purchases,
      verdict: read.label,
      verdictInWords: read.headline,
      chance: chanceSentence(r) || null,
      whatItTakesToRead: sizingSentence(r) || null,
      flags: r.flags.map((f) => ({
        type: f.type,
        factId: "factId" in f ? f.factId : null,
        inWords:
          ("factId" in f && factById.get(f.factId) ? `${factById.get(f.factId)!.summary} ` : "") + flagSentence(f, r, h),
      })),
      strategistOverruled: r.override
        ? { call: r.override.call.replaceAll("_", " "), reason: r.override.reason }
        : null,
      allowedActions: r.allowedActions,
      // Same rule the page marks with "only if the client adds budget". Said in words,
      // with no new number, so the draft has nothing to round.
      retestOnlyIfClientPays: (paybackRounds(r) ?? 0) >= CLIENT_PAYS_ROUNDS,
    };
  });

  return {
    client: {
      name: client.name,
      category: client.category,
      stage: client.stage,
      lastRound: `${client.round.label}, ${client.round.start} to ${client.round.end}`,
      targetCpa: client.targetCpa,
      nextRoundSlots: client.nextRoundSlots,
    },
    actionMeanings: ACTION_MEANING satisfies Record<PlanAction, string>,
    tests: tests.filter((t): t is NonNullable<typeof t> => t !== null),
    adsOutsideAnyTest: otherAds.map(side),
    clientFacts: extraction.facts.map((f) => ({
      id: f.id,
      kind: f.kind,
      summary: f.summary,
      quote: f.source.quote,
      dates: f.window,
      ads: f.adIds,
      tests: f.hypothesisIds,
      whyItMatters: f.why,
    })),
  };
}

export type Evidence = ReturnType<typeof buildEvidence>;
