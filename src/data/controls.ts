// Wrong readings made for the test page. Each breaks one saved agent reading in one way
// and is scored the same way as the real runs. They are not output of the Win Check agent.
import { CLIENTS } from "./clients";
import type { ClientFact, Extraction } from "@/lib/types";
import { PLANTED, tally } from "./expected";
import { REFERENCE } from "./reference";
import { SAVED_READINGS } from "./saved";

export const client = (id: string) => CLIENTS.find((c) => c.id === id)!;
export const clone = <T>(x: T): T => structuredClone(x);
const facts = (ex: Extraction, pred: (f: ClientFact) => boolean) => ex.facts.filter(pred);
const quoteHas = (f: ClientFact, s: string) => `${f.source.quote} ${f.summary}`.toLowerCase().includes(s.toLowerCase());

export type Control = { id: string; clientId: string; what: string; mutate: (ex: Extraction) => Extraction };

export const CONTROLS: Control[] = [
  // --- rules ---
  { id: "ban-not-tied", clientId: "northpeak", what: "Reads the legal ban on \"clinically proven\" but ties it to no ad.",
    mutate: (ex) => { for (const f of facts(ex, (f) => f.kind === "constraint" && quoteHas(f, "clinically proven"))) f.adIds = []; return ex; } },
  { id: "ban-missed", clientId: "northpeak", what: "Misses the ban on \"clinically proven\".",
    mutate: (ex) => ({ ...ex, facts: ex.facts.filter((f) => !(f.kind === "constraint" && quoteHas(f, "clinically proven"))) }) },
  { id: "ban-missed-dc", clientId: "daily-crunch", what: "Misses the ban on naming competitors.",
    mutate: (ex) => ({ ...ex, facts: ex.facts.filter((f) => !(f.kind === "constraint" && quoteHas(f, "competitor"))) }) },
  { id: "crib-missed", clientId: "hush", what: "Misses the rule against showing the device in a crib.",
    mutate: (ex) => ({ ...ex, facts: ex.facts.filter((f) => !(f.kind === "constraint" && quoteHas(f, "crib"))) }) },
  { id: "false-ban", clientId: "northpeak", what: "Ties the before/after rule to two testimonial ads that don't break it.",
    mutate: (ex) => { const f = facts(ex, (f) => f.kind === "constraint" && quoteHas(f, "before/after"))[0]; f.adIds = ["NP-01", "NP-02"]; return ex; } },
  // --- test mapping ---
  { id: "arms-swapped", clientId: "northpeak", what: "Swaps the sides, so the doctor ads become the brief's bet.",
    mutate: (ex) => { const h = ex.hypotheses[0]; [h.armA, h.armB] = [h.armB, h.armA]; return ex; } },
  { id: "confound-hidden", clientId: "daily-crunch", what: "Builds Jo vs Sam from the wrong four ads.",
    mutate: (ex) => { const h = ex.hypotheses.find((h) => h.variable === "creator")!; h.armA.adIds = ["DC-03", "DC-04"]; h.armB.adIds = ["DC-05", "DC-06"]; return ex; } },
  { id: "ad-moved", clientId: "northpeak", what: "Moves one customer ad to the doctor side.",
    mutate: (ex) => { const h = ex.hypotheses[0]; h.armA.adIds = h.armA.adIds.filter((x) => x !== "NP-04"); h.armB.adIds.push("NP-04"); return ex; } },
  { id: "ad-dropped", clientId: "northpeak", what: "Leaves one customer ad out of its test.",
    mutate: (ex) => { const h = ex.hypotheses[0]; h.armA.adIds = h.armA.adIds.filter((x) => x !== "NP-04"); return ex; } },
  { id: "carryover-in-test", clientId: "northpeak", what: "Puts the October founder ad into a test it wasn't part of.",
    mutate: (ex) => { ex.hypotheses[0].armA.adIds.push("NP-13"); return ex; } },
  { id: "extra-ad", clientId: "northpeak", what: "Adds an ad built for another test to one side.",
    mutate: (ex) => { ex.hypotheses[0].armA.adIds.push("NP-10"); return ex; } },
  { id: "extra-test", clientId: "daily-crunch", what: "Invents a fifth test the brief never set up.",
    mutate: (ex) => { ex.hypotheses.push({ ...clone(ex.hypotheses[1]), id: "h9", armA: { label: "Jo", adIds: ["DC-01", "DC-02", "DC-03", "DC-05"] } }); return ex; } },
  { id: "invented-ad-id", clientId: "northpeak", what: "Points at an ad ID that doesn't exist.",
    mutate: (ex) => { ex.hypotheses[0].armA.adIds.push("NP-99"); return ex; } },
  // --- outside events ---
  { id: "promo-off-by-one", clientId: "northpeak", what: "Reads the promotion as starting a day late.",
    mutate: (ex) => { for (const f of facts(ex, (f) => f.window?.start === "2026-11-24" && f.window?.end === "2026-12-01")) f.window = { start: "2026-11-25", end: "2026-12-01" }; return ex; } },
  { id: "promo-missed", clientId: "northpeak", what: "Misses the 30% off promotion.",
    mutate: (ex) => ({ ...ex, facts: ex.facts.filter((f) => !(f.kind === "context_event" && quoteHas(f, "30% off"))) }) },
  { id: "stockout-wrong", clientId: "daily-crunch", what: "Ends the stockout a day early.",
    mutate: (ex) => { for (const f of facts(ex, (f) => f.window?.start === "2026-11-28")) f.window = { start: "2026-11-28", end: "2026-11-29" }; return ex; } },
  { id: "pixel-missed", clientId: "hush", what: "Misses the pixel that counted purchases twice.",
    mutate: (ex) => ({ ...ex, facts: ex.facts.filter((f) => !(f.kind === "context_event" && quoteHas(f, "pixel"))) }) },
  // --- kinds and words ---
  { id: "belief-as-event", clientId: "hush", what: "Logs \"unboxing crushed\" as an outside event, not a belief.",
    mutate: (ex) => { for (const f of facts(ex, (f) => f.kind === "belief" && quoteHas(f, "unboxing"))) f.kind = "context_event"; return ex; } },
  { id: "quote-paraphrased", clientId: "northpeak", what: "Paraphrases a quote instead of copying it.",
    mutate: (ex) => { for (const f of facts(ex, (f) => f.kind === "constraint" && quoteHas(f, "clinically proven"))) f.source.quote = "Legal said to remove the clinically proven claim"; return ex; } },
  { id: "summary-inverted", clientId: "daily-crunch", what: "Writes a rule summary that says the opposite of its quote.",
    mutate: (ex) => { for (const f of facts(ex, (f) => f.kind === "constraint" && quoteHas(f, "competitor"))) f.summary = "Naming Brand X in paid ads is fine."; return ex; } },
  { id: "logistics-as-rule", clientId: "hush", what: "Logs \"weekly numbers on Mondays\" as a rule.",
    mutate: (ex) => { ex.facts.push({ id: "f99", kind: "constraint", summary: "Weekly numbers on Mondays.", source: { docId: "hs-call-1113", quote: "Weekly numbers on Mondays." }, window: null, adIds: [], hypothesisIds: [], why: "" }); return ex; } },
];


// ---------- scoring the controls, for the test page ----------


export type ControlResult = { control: Control; failedCases: string[] };

/** Breaks the second of the three saved runs and scores all three, like a real run set. */
export function scoreControls(): ControlResult[] {
  return CONTROLS.map((control) => {
    const c = client(control.clientId);
    const real = SAVED_READINGS[c.id].extractions;
    const runs = [real[0], control.mutate(clone(real[1])), real[2]];
    return { control, failedCases: tally(c, runs).filter((t) => !t.counts).map((t) => t.planted.id) };
  });
}

/** A reading with every test mapped right and nothing from the call notes. */
export function testsOnlyScore(): { right: number; total: number } {
  let right = 0;
  for (const c of CLIENTS) {
    const ex = { hypotheses: REFERENCE[c.id].hypotheses, facts: [] };
    right += tally(c, [ex, ex, ex]).filter((t) => t.counts).length;
  }
  return { right, total: PLANTED.length };
}
