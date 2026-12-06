// Step 1. The model reads the briefs and call notes. It is not given any
// performance numbers. Code then checks every quote and every reference.

import * as z from "zod";
import { checkExtraction } from "@/lib/checks";
import { EXTRACT_SYSTEM, extractUser } from "@/lib/prompts";
import { ExtractionSchema } from "@/lib/schemas";
import { allow } from "@/lib/server/limit";
import { askModel, MODEL, ModelError } from "@/lib/server/model";
import { errorResponse, NoteSchema, readBody, resolveClient } from "@/lib/server/request";

export const maxDuration = 300;

const Body = z.object({ clientId: z.string(), note: NoteSchema });

export async function POST(request: Request) {
  try {
    if (!allow(request)) throw new ModelError("Too many runs from here in a short time. Try again in a few minutes.", 429);
    const body = Body.parse(await readBody(request, 8_000));
    const client = resolveClient(body.clientId, body.note);

    const extraction = await askModel({
      system: EXTRACT_SYSTEM,
      user: extractUser(client),
      schema: ExtractionSchema,
      effort: "medium",
    });

    return Response.json({
      extraction,
      checks: checkExtraction(client, extraction),
      meta: { model: MODEL, ranAt: new Date().toISOString(), source: "live" },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
