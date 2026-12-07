// A small in-memory limit so a public demo link cannot run up a bill.
// It lives in one server instance and resets when that instance restarts, so
// the hard cap on spend is the credit left on the API account. Vercel sets
// x-forwarded-for itself and overwrites what the caller sends.

const WINDOW_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
// A run is two calls (read, then draft).
// Three runs in ten minutes is more than a person comparing drafts.
const PER_CALLER = 6;
// Eight runs a day from one address, enough for a few reviewers in one office.
const PER_CALLER_DAY = 16;
// About twenty runs a day per instance.
const PER_INSTANCE_DAY = 40;

const calls = new Map<string, number[]>();
let today: number[] = [];

export const TOO_FAST = "Too many runs from here in a short time. Try again in a few minutes.";
export const DAY_USED = "Live runs for today are used up on this demo. The saved runs still show every step.";

/** Null when the call may go ahead, otherwise the reason it may not. */
export function refuse(request: Request): string | null {
  const caller = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const mine = (calls.get(caller) ?? []).filter((t) => now - t < DAY_MS);
  today = today.filter((t) => now - t < DAY_MS);
  if (mine.length >= PER_CALLER_DAY || today.length >= PER_INSTANCE_DAY) return DAY_USED;
  if (mine.filter((t) => now - t < WINDOW_MS).length >= PER_CALLER) return TOO_FAST;
  mine.push(now);
  calls.set(caller, mine);
  today.push(now);
  return null;
}
