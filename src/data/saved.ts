import type { Extraction, Plan, RunMeta } from "@/lib/types";

// Real model runs, saved so the page opens on a finished reading instead of a
// spinner. Empty until the app has run once with an API key. Until then the app
// shows the hand-written answer key and says so.

export type SavedRun = { extraction: Extraction; plan: Plan; meta: RunMeta };

export const SAVED: Record<string, SavedRun> = {};
