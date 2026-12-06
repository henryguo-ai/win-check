import * as z from "zod";
import { getClient } from "@/data/clients";
import type { Client } from "@/lib/types";
import { cleanNote, NOTE_ID, NOTE_MAX } from "@/lib/note";
import type { Extraction } from "@/lib/types";
import { ModelError } from "./model";

export { NOTE_ID, NOTE_MAX };

export const NoteSchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), text: z.string().max(NOTE_MAX) }).nullish();

/** The sample client, plus the one call note a visitor may add to see the reading change. */
export function resolveClient(clientId: string, note: { date: string; text: string } | null | undefined): Client {
  const client = getClient(clientId);
  if (!client) throw new ModelError("Unknown client.", 404);
  const text = note ? cleanNote(note.text) : "";
  if (!note || !text) return client;
  return {
    ...client,
    docs: [...client.docs, { id: NOTE_ID, kind: "call_note", title: "Note added in this session", date: note.date, text }],
  };
}

/**
 * Reads the JSON body of a call that will reach the model. Refuses calls from
 * another website's pages, and bodies far bigger than the page ever sends, so
 * the endpoint can't be used to push long text through the model.
 */
export async function readBody(request: Request, maxBytes: number): Promise<unknown> {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) throw new ModelError("Runs can only start from this site.", 403);
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) throw new ModelError("The request is too large.", 413);
  try {
    return JSON.parse(text);
  } catch {
    throw new ModelError("The request was not in the expected shape.", 400);
  }
}

/** The plan step takes the reading back from the browser. Real readings are a few KB; this bounds anything else. */
const LIMITS = { tests: 20, facts: 40, ids: 60, chars: 1200 };
export function readingInBounds(ex: Extraction): boolean {
  const strings: string[] = [];
  const ids: string[][] = [];
  for (const h of ex.hypotheses) {
    strings.push(h.id, h.statement, h.variable, h.mappingNote, h.source.docId, h.source.quote, h.armA.label, h.armB.label);
    ids.push(h.armA.adIds, h.armB.adIds);
  }
  for (const f of ex.facts) {
    strings.push(f.id, f.summary, f.why, f.source.docId, f.source.quote);
    ids.push(f.adIds, f.hypothesisIds);
  }
  return (
    ex.hypotheses.length <= LIMITS.tests &&
    ex.facts.length <= LIMITS.facts &&
    ids.every((list) => list.length <= LIMITS.ids && list.every((id) => id.length <= 40)) &&
    strings.every((s) => s.length <= LIMITS.chars)
  );
}

export function errorResponse(err: unknown): Response {
  if (err instanceof ModelError) return Response.json({ error: err.message }, { status: err.status });
  if (err instanceof z.ZodError) return Response.json({ error: "The request was not in the expected shape." }, { status: 400 });
  console.error(err);
  return Response.json({ error: "Something went wrong." }, { status: 500 });
}
