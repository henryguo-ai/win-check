// Step 3. The model drafts the plan from an evidence sheet that code computed.
// The numbers are recomputed here from the ad data, never taken from the
// browser, and the draft is checked and repaired before it is returned.

import * as z from "zod";
import { analyze } from "@/lib/analysis";
import { enforcePlan } from "@/lib/checks";
import { buildEvidence } from "@/lib/evidence";
import { PLAN_SYSTEM, planUser } from "@/lib/prompts";
import { ExtractionSchema, OverrideSchema, PlanSchema } from "@/lib/schemas";
import { cleanText, REASON_MAX } from "@/lib/note";
import { allow } from "@/lib/server/limit";
import { askModel, MODEL, ModelError } from "@/lib/server/model";
import { errorResponse, NoteSchema, readBody, readingInBounds, resolveClient } from "@/lib/server/request";

export const maxDuration = 300;

const Body = z.object({
  clientId: z.string(),
  note: NoteSchema,
  extraction: ExtractionSchema,
  overrides: z.record(z.string(), OverrideSchema).default({}),
});

export async function POST(request: Request) {
  try {
    if (!allow(request)) throw new ModelError("Too many runs from here in a short time. Try again in a few minutes.", 429);
    const body = Body.parse(await readBody(request, 64_000));
    if (!readingInBounds(body.extraction)) throw new ModelError("The reading sent back is larger than a real one.", 413);
    const client = resolveClient(body.clientId, body.note);

    // The strategist's reasons are typed text that reaches the model, so they are fenced like a note.
    const overrides = Object.fromEntries(
      Object.entries(body.overrides).map(([id, o]) => [id, { ...o, reason: cleanText(o.reason, REASON_MAX) }]),
    );
    const { results, otherAds } = analyze(client, body.extraction, overrides);
    const evidence = buildEvidence(client, body.extraction, results, otherAds);

    const draft = await askModel({
      system: PLAN_SYSTEM,
      user: planUser(evidence),
      schema: PlanSchema,
      effort: "medium",
    });

    const { plan, checks } = enforcePlan(client, body.extraction, results, otherAds, draft);

    return Response.json({
      plan,
      checks,
      meta: { model: MODEL, ranAt: new Date().toISOString(), source: "live" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
