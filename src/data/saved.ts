import type { Extraction, Plan, RunMeta } from "@/lib/types";
import readings from "./saved-readings.json";
import runs from "./saved-runs.json";

// Real model runs, copied from the deployed app after they finished, so the
// pages open on a finished reading instead of a spinner. The one edit since:
// a real competitor's name was replaced with "Brand X". A client with no saved
// run falls back to the answer key in reference.ts, and the page says so.

export type SavedRun = { extraction: Extraction; plan: Plan; meta: RunMeta };

/** One full run per client for the home page: the reading and the plan drafted from it. */
export const SAVED = runs as unknown as Record<string, SavedRun>;

// Readings saved for the test page: the full set of runs for one client, so
// the page can show which cases came out right every time.

export type SavedReadings = { model: string; ranAt: string; extractions: Extraction[] };

export const SAVED_READINGS = readings as unknown as Record<string, SavedReadings>;
