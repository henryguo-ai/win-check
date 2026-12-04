// A small in-memory limit so a public demo link cannot run up a bill.
// It resets when the server instance restarts, which is fine for a prototype.

const WINDOW_MS = 10 * 60 * 1000;
const PER_CALLER = 24;
const PER_INSTANCE = 400;

const calls = new Map<string, number[]>();
let total = 0;

export function allow(request: Request): boolean {
  const caller = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (calls.get(caller) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_CALLER || total >= PER_INSTANCE) return false;
  recent.push(now);
  calls.set(caller, recent);
  total++;
  return true;
}
