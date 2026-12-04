import { CircleCheck, CircleX } from "lucide-react";
import type { Check } from "@/lib/types";

export function ChecksList({ checks }: { checks: Check[] }) {
  return (
    <ul className="grid gap-1.5">
      {checks.map((c) => {
        const ok = c.failures.length === 0;
        return (
          <li key={c.id} className="text-small">
            <div className="flex items-start gap-1.5">
              {ok ? (
                <CircleCheck size={15} className="mt-0.5 shrink-0 text-good" aria-hidden="true" />
              ) : (
                <CircleX size={15} className="mt-0.5 shrink-0 text-critical" aria-hidden="true" />
              )}
              <span className="flex-1 text-text">
                {c.label}
                <span className="sr-only">{ok ? " (passed)" : " (failed)"}</span>
              </span>
              <span className="num shrink-0 text-text-muted">
                {c.passed} of {c.total}
              </span>
            </div>
            {!ok && (
              <ul className="mt-1 ml-5 grid gap-0.5 text-critical">
                {c.failures.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
