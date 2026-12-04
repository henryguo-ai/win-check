import * as z from "zod";
import { getClient } from "@/data/clients";
import type { Client } from "@/lib/types";
import { ModelError } from "./model";

export const NOTE_ID = "added-note";
export const NOTE_MAX = 1500;

export const NoteSchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), text: z.string().max(NOTE_MAX) }).nullish();

/** The sample client, plus the one call note a visitor may add to see the reading change. */
export function resolveClient(clientId: string, note: { date: string; text: string } | null | undefined): Client {
  const client = getClient(clientId);
  if (!client) throw new ModelError("Unknown client.", 404);
  const text = note?.text.trim();
  if (!note || !text) return client;
  return {
    ...client,
    docs: [...client.docs, { id: NOTE_ID, kind: "call_note", title: "Note added in this session", date: note.date, text }],
  };
}

export function errorResponse(err: unknown): Response {
  if (err instanceof ModelError) return Response.json({ error: err.message }, { status: err.status });
  if (err instanceof z.ZodError) return Response.json({ error: "The request was not in the expected shape." }, { status: 400 });
  console.error(err);
  return Response.json({ error: "Something went wrong." }, { status: 500 });
}
