// A small in-memory limit so a public demo link cannot run up a bill.
// It lives in one server instance and resets when that instance restarts, so
// the hard cap on spend is the spend limit on the API account. Vercel sets
// x-forwarded-for itself and overwrites what the caller sends.

const WINDOW_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
// A run is two calls (read, then draft). Six runs in ten minutes is more than a person clicking.
const PER_CALLER = 12;
// About fifty runs a day per instance.
const PER_INSTANCE_DAY = 100;

const calls = new Map<string, number[]>();
let today: number[] = [];

export function allow(request: Request): boolean {
  const caller = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (calls.get(caller) ?? []).filter((t) => now - t < WINDOW_MS);
  today = today.filter((t) => now - t < DAY_MS);
  if (recent.length >= PER_CALLER || today.length >= PER_INSTANCE_DAY) return false;
  recent.push(now);
  calls.set(caller, recent);
  today.push(now);
  return true;
}
