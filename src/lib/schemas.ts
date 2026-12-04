// The shapes the model must return. The API enforces them (structured outputs),
// so the app never has to parse free text.

import * as z from "zod";

const sourceRef = z.object({
  docId: z.string().describe("The id of the document the quote comes from."),
  quote: z
    .string()
    .describe("One continuous span copied character for character from that document. Under 200 characters."),
});

const arm = z.object({
  label: z
    .string()
    .describe(
      "A short name for this side that reads naturally in the sentence '<armA> beat <armB>'. Lower case unless it is a proper name. E.g. 'customer testimonials', 'the 30-second cut', 'Jo'.",
    ),
  adIds: z.array(z.string()).describe("Ids of the ads on this side."),
});

export const ExtractionSchema = z.object({
  hypotheses: z.array(
    z.object({
      id: z.string().describe("h1, h2, ... in the order the briefs raise them."),
      statement: z.string().describe("The bet in one sentence, expected winner first."),
      source: sourceRef,
      variable: z.string().describe("The ad tag key the two sides are meant to differ on, or 'other'."),
      armA: arm.describe("The side the brief expected to win."),
      armB: arm.describe("The other side."),
      mappingNote: z.string().describe("How ads were matched to sides, which ads were left out and why, and any doubt."),
    }),
  ),
  facts: z.array(
    z.object({
      id: z.string().describe("f1, f2, ..."),
      kind: z.enum(["constraint", "context_event", "request", "belief"]),
      summary: z.string().describe("One or two plain sentences."),
      source: sourceRef,
      window: z
        .object({ start: z.string().describe("ISO yyyy-mm-dd"), end: z.string().describe("ISO yyyy-mm-dd") })
        .nullable()
        .describe("For context events: the dates covered, inclusive. Null when the notes give no dates or for other kinds."),
      adIds: z.array(z.string()).describe("Ads this fact touches directly. Empty when none are singled out."),
      hypothesisIds: z.array(z.string()).describe("Tests whose reading this could change."),
      why: z.string().describe("One sentence on why this matters for the next round."),
    }),
  ),
});

export const PlanSchema = z.object({
  headline: z.string().describe("One sentence that gives the shape of the next round."),
  items: z.array(
    z.object({
      hypothesisId: z.string().nullable().describe("The test this decision is about, or null for a client ask with no test."),
      factIds: z.array(z.string()).describe("Client facts this item relies on or has to respect."),
      action: z.enum(["scale", "retest", "rework", "stop", "new_bet"]),
      title: z.string().describe("What to do, under ten words."),
      whatToMake: z.string().describe("Concrete enough to brief from: which ads, how many, what changes."),
      why: z.string().describe("Two or three sentences. Evidence first, with the number of purchases it rests on."),
      slots: z.number().describe("Whole number of next-round ad slots this takes. 0 for stop."),
    }),
  ),
  openQuestions: z.array(z.string()).describe("Up to four questions whose answers would change the plan."),
});

export const OverrideSchema = z.object({
  call: z.enum(["treat_as_proven", "treat_as_unproven", "stop_testing"]),
  reason: z.string().max(400),
});
