"use client";

import { ArrowRight, Check as CheckIcon, Copy, FileText, LoaderCircle, Phone, Play, RotateCw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { analyze, type Overrides } from "@/lib/analysis";
import { checkExtraction, enforcePlan } from "@/lib/checks";
import { planAsText } from "@/lib/plan-text";
import type { Client, ClientFact, Extraction, Override, Plan, PlanItem, RunMeta, SourceRef } from "@/lib/types";
import { adSentence, FACT_GROUP_TITLE, int, money, headlineSentence, readingOrder, verdictCounts } from "@/lib/words";
import { cn } from "@/lib/cn";
import { ChecksList } from "./checks-list";
import { AskRow, TestRow } from "./finding-row";
import { Quote, shortDate } from "./quote";
import { SourceDrawer } from "./source-drawer";
import { Button } from "./ui/button";

export type Run = {
  extraction: Extraction;
  plan: Plan | null;
  meta: RunMeta;
  /** A call note the visitor added before this run, if any. */
  note: { date: string; text: string } | null;
  /** The overrides in force when the plan was drafted, to tell when it has gone stale. */
  draftedWith: string;
};

type Status = { step: "idle" } | { step: "reading" } | { step: "drafting" } | { step: "error"; message: string };

const NOTE_ID = "added-note";
const NOTE_MAX = 1500;
const FACT_ORDER: ClientFact["kind"][] = ["constraint", "context_event", "request", "belief"];

/** What the tool reads, checks and gives back. Shown once at the top so a first-time reader knows what they are looking at. */
const SOURCES = ["Performance data", "briefs", "call notes"];
const CHECKS = ["Enough purchases?", "A fair test?", "Still allowed?"];
/** Lines a visitor can add with one press. Each one was run on the deployed app and changed the list. Only for the client it was run on. */
const NOTE_EXAMPLES: Record<string, string[]> = {
  northpeak: [
    "Priya: legal now says no customer testimonials in any new ad, starting next round.",
    "Priya wants one Spanish-language ad in the next round.",
  ],
};

const EYEBROW = "text-small font-medium text-accent";

const TILE: Record<string, { box: string; num: string }> = {
  good: { box: "bg-good-soft", num: "text-good" },
  serious: { box: "bg-serious-soft", num: "text-serious" },
  caution: { box: "bg-caution-soft", num: "text-caution" },
  neutral: { box: "bg-surface-muted", num: "text-text" },
  accent: { box: "bg-accent-soft", num: "text-accent" },
};

/** The day a run finished. A live run happens in the visitor's browser, so it uses their clock. A saved run keeps its saved date. */
function ranOn(meta: RunMeta): string {
  if (meta.source !== "live") return shortDate(meta.ranAt.slice(0, 10));
  const d = new Date(meta.ranAt);
  return shortDate(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "The run failed. Try again.");
  return data as T;
}

export function Workbench({
  clients,
  initialRuns,
  initialClientId,
}: {
  clients: Client[];
  initialRuns: Record<string, Run>;
  initialClientId: string;
}) {
  const [clientId, setClientId] = useState(initialClientId);
  const [runs, setRuns] = useState(initialRuns);
  const [overrides, setOverrides] = useState<Record<string, Overrides>>({});
  const [status, setStatus] = useState<Status>({ step: "idle" });
  const [live, setLive] = useState<{ live: boolean; model: string } | null>(null);
  const [source, setSource] = useState<SourceRef | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setLive)
      .catch(() => setLive({ live: false, model: "" }));
  }, []);

  const run = runs[clientId];
  const base = clients.find((c) => c.id === clientId) ?? clients[0];

  // The client as this run saw it: the sample files plus any note the visitor added.
  const client = useMemo<Client>(
    () =>
      run.note
        ? {
            ...base,
            docs: [
              ...base.docs,
              { id: NOTE_ID, kind: "call_note", title: "Note added in this session", date: run.note.date, text: run.note.text },
            ],
          }
        : base,
    [base, run.note],
  );

  const current = useMemo(() => overrides[clientId] ?? {}, [overrides, clientId]);
  const { results, otherAds } = useMemo(() => analyze(client, run.extraction, current), [client, run.extraction, current]);
  const readingChecks = useMemo(() => checkExtraction(client, run.extraction), [client, run.extraction]);
  const enforced = useMemo(
    () => (run.plan ? enforcePlan(client, run.extraction, results, otherAds, run.plan) : null),
    [client, run.extraction, run.plan, results, otherAds],
  );

  const plan = enforced?.plan ?? null;
  const facts = run.extraction.facts;
  const busy = status.step === "reading" || status.step === "drafting";
  const canRun = Boolean(live?.live);
  const byHand = run.meta.source === "placeholder";
  // Tests where the strategist's call has changed since the plan was drafted.
  const outdated = useMemo(() => {
    if (!run.plan) return new Set<string>();
    const then = JSON.parse(run.draftedWith) as Overrides;
    const ids = new Set([...Object.keys(then), ...Object.keys(current)]);
    return new Set([...ids].filter((id) => JSON.stringify(then[id] ?? null) !== JSON.stringify(current[id] ?? null)));
  }, [run.plan, run.draftedWith, current]);
  const stale = outdated.size > 0;

  const openSource = useCallback((ref: SourceRef) => setSource(ref), []);
  const closeSource = useCallback(() => setSource(null), []);

  function selectClient(id: string) {
    setClientId(id);
    setStatus({ step: "idle" });
    setNoteDraft("");
    setCopied(false);
    window.history.replaceState(null, "", `?client=${id}`);
  }

  function setOverride(hypothesisId: string, o: Override | undefined) {
    setOverrides((all) => ({ ...all, [clientId]: { ...all[clientId], [hypothesisId]: o } }));
  }

  async function draft(id: string, extraction: Extraction, note: Run["note"], withOverrides: Overrides, meta: RunMeta) {
    setStatus({ step: "drafting" });
    const active = Object.fromEntries(Object.entries(withOverrides).filter(([, v]) => v));
    const res = await post<{ plan: Plan; meta: RunMeta }>("/api/plan", { clientId: id, note, extraction, overrides: active });
    setRuns((all) => ({
      ...all,
      [id]: { extraction, plan: res.plan, meta: { ...meta, ranAt: res.meta.ranAt }, note, draftedWith: JSON.stringify(withOverrides) },
    }));
    setStatus({ step: "idle" });
  }

  async function readAndDraft(note: Run["note"]) {
    const id = clientId;
    try {
      setStatus({ step: "reading" });
      const res = await post<{ extraction: Extraction; meta: RunMeta }>("/api/extract", { clientId: id, note });
      // A new reading has new test ids, so earlier calls by the strategist no longer apply.
      setOverrides((all) => ({ ...all, [id]: {} }));
      setRuns((all) => ({ ...all, [id]: { extraction: res.extraction, plan: null, meta: res.meta, note, draftedWith: "{}" } }));
      await draft(id, res.extraction, note, {}, res.meta);
    } catch (err) {
      setStatus({ step: "error", message: err instanceof Error ? err.message : "The run failed. Try again." });
    }
  }

  async function redraft() {
    try {
      await draft(clientId, run.extraction, run.note, current, { ...run.meta, source: "live", model: live?.model ?? run.meta.model });
    } catch (err) {
      setStatus({ step: "error", message: err instanceof Error ? err.message : "The run failed. Try again." });
    }
  }

  const totals = useMemo(
    () => ({
      spend: base.ads.reduce((s, a) => s + a.spend, 0),
      purchases: base.ads.reduce((s, a) => s + a.purchases, 0),
    }),
    [base],
  );

  // Tests in the order a strategist acts on them: what is proven first.
  const tests = useMemo(
    () =>
      run.extraction.hypotheses
        .map((h, i) => ({ h, i, r: results.find((x) => x.hypothesisId === h.id) }))
        .filter((t): t is { h: (typeof t)["h"]; i: number; r: NonNullable<(typeof t)["r"]> } => Boolean(t.r))
        .sort((x, y) => readingOrder(x.r) - readingOrder(y.r) || x.i - y.i),
    [run.extraction.hypotheses, results],
  );

  // Outside events that ran under both sides of a test. They change no verdict but move every number.
  const backdrop = useMemo(() => {
    const ids = new Set(results.flatMap((r) => r.flags.flatMap((f) => (f.type === "shared_context" ? [f.factId] : []))));
    return facts.filter((f) => ids.has(f.id));
  }, [results, facts]);

  // The page is the plan: one line per step, biggest first. Tests the plan has no step for go last.
  const lines = useMemo(() => {
    type Test = (typeof tests)[number];
    const out: ({ kind: "test"; h: Test["h"]; r: Test["r"]; item: PlanItem | null } | { kind: "ask"; item: PlanItem })[] = [];
    const covered = new Set<string>();
    for (const item of [...(plan?.items ?? [])].sort((x, y) => y.slots - x.slots)) {
      const test = item.hypothesisId ? tests.find((t) => t.h.id === item.hypothesisId) : undefined;
      if (test) {
        out.push({ kind: "test", h: test.h, r: test.r, item });
        covered.add(test.h.id);
      } else {
        out.push({ kind: "ask", item });
      }
    }
    for (const test of tests) if (!covered.has(test.h.id)) out.push({ kind: "test", h: test.h, r: test.r, item: null });
    return out;
  }, [plan, tests]);
  const briefs = client.docs.filter((d) => d.kind === "brief").length;
  const notes = client.docs.length - briefs;
  const rules = facts.filter((f) => f.kind === "constraint");
  const used = plan ? plan.items.reduce((s, i) => s + i.slots, 0) : 0;
  const allChecks = [...readingChecks, ...(enforced?.checks ?? [])];
  const failed = allChecks.filter((c) => c.failures.length > 0);
  // A plan that is waiting for a redraft fails the checks by design. The notice above the tests covers it.
  const alarm = failed.length > 0 && !stale;

  return (
    <main className="mx-auto max-w-[1040px] px-5 pt-4 pb-20 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border pb-3">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-lead font-medium tracking-[-0.01em] text-text">Win Check</span>
          <span className="text-small text-text-muted">A prototype for creative strategists</span>
        </p>
        <p className="flex flex-wrap items-baseline gap-x-4 text-small">
          <span className="text-text-muted">Sample data. Brands, people and numbers are made up.</span>
          <Link href="/tests" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
            How it is tested
            <ArrowRight size={14} aria-hidden="true" className="self-center" />
          </Link>
        </p>
      </div>

      <header className="mt-6">
        <h1 className="text-display font-normal tracking-[-0.025em] text-text sm:text-hero">
          Find the real wins, then plan the next round.
        </h1>
        <ol aria-label="What this tool does" className="mt-4 grid gap-x-8 gap-y-2 border-y border-border py-3 text-small md:grid-cols-3">
          <li>
            <span className="font-medium text-accent">1 / Reads</span>{" "}
            <span className="text-text">{SOURCES.join(", ").toLowerCase()}</span>
          </li>
          <li>
            <span className="font-medium text-accent">2 / Checks every win</span>{" "}
            <span className="text-text">{CHECKS.join(" ")}</span>
          </li>
          <li>
            <span className="font-medium text-accent">3 / Gives you</span>{" "}
            <span className="text-text">next round&apos;s list: how many ads, what to make, why</span>
          </li>
        </ol>
      </header>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <p id="clients-label" className={EYEBROW}>
            Pick a sample client
          </p>
          <div role="tablist" aria-labelledby="clients-label" className="mt-2 flex flex-wrap gap-2">
            {clients.map((c) => {
              const active = c.id === clientId;
              return (
                <button
                  key={c.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => selectClient(c.id)}
                  className={cn(
                    "min-w-[150px] rounded-lg border px-3.5 py-2 text-left transition-colors",
                    active
                      ? "border-accent bg-accent text-on-accent"
                      : "border-border bg-surface text-text hover:border-border-strong hover:bg-surface-muted",
                  )}
                >
                  <span className="block text-body font-medium">{c.name}</span>
                  <span className={cn("block text-label", active ? "text-on-accent/80" : "text-text-muted")}>{c.stage}</span>
                </button>
              );
            })}
          </div>
        </div>
        <p className="max-w-[440px] text-small text-text-muted lg:text-right">
          {base.category}. {base.round.label}: {int(base.ads.length)} ads, {money(totals.spend)} spent, {int(totals.purchases)}{" "}
          purchases. Target {money(base.targetCpa)} per purchase. Read: {briefs} {briefs === 1 ? "brief" : "briefs"}, {notes} call{" "}
          {notes === 1 ? "note" : "notes"}.
        </p>
      </div>

      {canRun && (
        <form
          className="mt-5 rounded-lg bg-accent-soft p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const text = noteDraft.trim();
            if (!text) return;
            const now = new Date();
            const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
            readAndDraft({ date, text });
          }}
        >
          <label htmlFor="note" className="block text-title font-medium tracking-[-0.01em] text-text">
            Try it: add a line from a new client call
          </label>
          <p className="mt-0.5 text-small text-text-secondary">
            In real use, call notes come in from your meeting recorder. Here you add one line by hand, to see how the
            checks and the list react when the client says something new. One run takes about a minute.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5 empty:hidden">
            {(NOTE_EXAMPLES[client.id] ?? []).map((example) => (
              <button
                key={example}
                type="button"
                disabled={busy}
                onClick={() => setNoteDraft(example)}
                className="rounded-full border border-mark-soft bg-surface px-3 py-1 text-left text-small text-accent-hover hover:border-accent disabled:text-text-muted"
              >
                {example}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-start gap-2">
            <textarea
              id="note"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              maxLength={NOTE_MAX}
              rows={2}
              placeholder={NOTE_EXAMPLES[client.id] ? "Pick a line above, or type your own." : "For example, a new rule from their legal team, or a new ask."}
              className="min-w-[240px] flex-1 rounded-md border border-border-strong bg-surface p-2 text-body placeholder:text-text-muted"
            />
            <Button type="submit" variant="primary" disabled={!noteDraft.trim() || busy}>
              <Play size={15} aria-hidden="true" />
              Add it and run the AI
            </Button>
          </div>
        </form>
      )}

      {alarm && (
        <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-critical bg-critical-soft px-4 py-2.5 text-small text-critical">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          {failed.length === 1 ? "1 automatic check" : `${failed.length} automatic checks`} failed on this page. Open the checks at
          the bottom before you use the plan.
        </p>
      )}

      <section aria-labelledby="proved-title" className="mt-8">
        <p className={EYEBROW}>What {base.round.label} proved</p>
        <h2 id="proved-title" className="mt-1 text-lead font-normal tracking-[-0.015em] text-text sm:text-display">
          {headlineSentence(results)}
        </h2>
        {results.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {verdictCounts(results).map((v) => {
              const tone = v.count > 0 ? TILE[v.tone] : null;
              return (
                <li key={v.label} className={cn("rounded-lg p-4", tone ? tone.box : "border border-border")}>
                  <p className={cn("text-hero font-medium tracking-[-0.03em] tabular-nums", tone ? tone.num : "text-border-strong")}>
                    {v.count}
                  </p>
                  <p className={cn("mt-1 text-body font-medium", tone ? "text-text" : "text-text-muted")}>{v.label}</p>
                  <p className={cn("text-label", tone ? "text-text-secondary" : "text-text-muted")}>{v.meaning}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="plan-title" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="min-w-[240px] flex-1">
            <p className={EYEBROW}>{plan ? "Next round" : base.round.label}</p>
            <h2 id="plan-title" className="mt-1 text-lead font-normal tracking-[-0.015em] text-text sm:text-display">
              {plan ? "What to make next" : "The tests, one by one"}
            </h2>
          </div>
          {plan && (
            <div className="flex shrink-0 items-center gap-3">
              <p className="text-small text-text-secondary">
                <span className="font-medium text-text tabular-nums">
                  {used} of {client.nextRoundSlots}
                </span>{" "}
                ads planned
              </p>
              <Button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(planAsText(client, plan));
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                {copied ? <CheckIcon size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                {copied ? "Copied" : "Copy the plan"}
              </Button>
            </div>
          )}
        </div>

        {backdrop.map((f) => (
          <p key={f.id} className="mt-2 flex items-start gap-1.5 text-body text-text-secondary">
            <TriangleAlert size={15} className="mt-1 shrink-0 text-caution" aria-hidden="true" />
            <span>
              <span className="font-medium text-text">Keep in mind when you read the numbers:</span> {f.summary}{" "}
              <button type="button" onClick={() => openSource(f.source)} className="text-small text-accent hover:underline">
                Source
              </button>
            </span>
          </p>
        ))}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2" aria-live="polite">
          <p className="text-small text-text-secondary">
            {busy ? (
              <span className="inline-flex items-center gap-1.5 text-text">
                <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                {status.step === "reading"
                  ? `The AI is reading ${client.docs.length} documents. This takes up to a minute.`
                  : "The counting is done. The AI is drafting the plan."}
              </span>
            ) : byHand ? (
              <>
                <strong className="font-semibold text-text">This is a hand-written example</strong> of what the AI produces. The
                counting is real.
                {canRun ? " Run the AI to have it read the documents itself." : live ? " AI runs are off on this copy (no API key)." : ""}
              </>
            ) : (
              <>
                Read and drafted by AI ({run.meta.model}){run.meta.ranAt ? ` on ${ranOn(run.meta)}` : ""}
                {run.meta.source === "saved" ? ", saved so the page opens without a wait." : "."}
                {run.note ? " Includes the note you added." : ""}
              </>
            )}
          </p>
          {canRun && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => readAndDraft(null)} disabled={busy}>
                {byHand ? <Play size={14} aria-hidden="true" /> : <RotateCw size={14} aria-hidden="true" />}
                {byHand ? "Run the AI" : "Run the AI again"}
              </Button>
            </div>
          )}
        </div>

        {status.step === "error" && (
          <p role="alert" className="mt-2 rounded-lg border border-critical bg-critical-soft px-4 py-2.5 text-small text-critical">
            {status.message} What is on the page is the last reading that finished.
          </p>
        )}

        {stale && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-caution bg-caution-soft px-4 py-2.5 text-small text-text">
            <p>
              You made your own call after this plan was written, so {outdated.size === 1 ? "one step" : `${outdated.size} steps`}{" "}
              below {outdated.size === 1 ? "needs" : "need"} a redraft.
              {!canRun && " Redrafting needs the AI, which is off on this copy."}
            </p>
            {canRun && (
              <Button size="sm" onClick={redraft} disabled={busy}>
                <RotateCw size={14} aria-hidden="true" />
                Redraft the plan
              </Button>
            )}
          </div>
        )}

        {lines.length > 0 ? (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-surface shadow-[0_1px_2px_rgba(29,33,41,0.04)]">
            {lines.map((line, i) =>
              line.kind === "test" ? (
                <TestRow
                  key={`${line.h.id}-${i}`}
                  client={client}
                  hypothesis={line.h}
                  result={line.r}
                  facts={facts}
                  item={line.item}
                  outdated={outdated.has(line.h.id)}
                  onOpen={openSource}
                  onOverride={(o) => setOverride(line.h.id, o)}
                />
              ) : (
                <AskRow key={`ask-${i}`} client={client} item={line.item} facts={facts} otherAds={otherAds} onOpen={openSource} />
              ),
            )}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg border border-border bg-surface p-4 text-body text-text-secondary">
            The reading found no tests in the briefs for this round.
          </p>
        )}

      </section>

      {(rules.length > 0 || (plan && plan.openQuestions.length > 0)) && (
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {rules.length > 0 && (
            <section aria-labelledby="rules-title">
              <h2 id="rules-title" className={EYEBROW}>
                Rules every new ad has to follow
              </h2>
              <ul className="mt-2 grid gap-2.5 rounded-lg bg-surface-muted p-4">
                {rules.map((f) => (
                  <li key={f.id} className="text-body text-text">
                    {f.summary}{" "}
                    <button type="button" onClick={() => openSource(f.source)} className="text-small text-accent hover:underline">
                      Source
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {plan && plan.openQuestions.length > 0 && (
            <section aria-labelledby="questions-title">
              <h2 id="questions-title" className={EYEBROW}>
                Ask the client before you brief
              </h2>
              <ul className="mt-2 grid gap-2.5 rounded-lg bg-surface-muted p-4">
                {plan.openQuestions.map((q, i) => (
                  <li key={i} className="text-body text-text">
                    {q}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <footer className="mt-12 grid gap-2 border-t border-border pt-4 text-small text-text-secondary">
        <p>
          <strong className="font-semibold text-text">How this page was made.</strong>{" "}
          {byHand
            ? `On this example a person read the ${client.docs.length} documents and drafted the plan, which is the AI's job on a live run.`
            : `The AI read ${client.docs.length} documents and drafted the plan.`}{" "}
          Code did the counting and checked every quote, number and step: {allChecks.length - failed.length} of {allChecks.length}{" "}
          checks passed.{" "}
          <Link href="/tests" className="text-accent hover:underline">
            How this is tested
          </Link>
        </p>

        <details>
          <summary className="cursor-pointer text-accent hover:underline">Show the checks</summary>
          <div className="mt-2 max-w-[640px] rounded-lg border border-border bg-surface p-4">
            <ChecksList checks={allChecks} />
          </div>
        </details>

        <details>
          <summary className="cursor-pointer text-accent hover:underline">
            Show the {client.docs.length} documents and everything pulled from them
          </summary>
          <div className="mt-2 grid gap-4 rounded-lg border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {client.docs.map((d) => {
                const Icon = d.kind === "call_note" ? Phone : FileText;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSource({ docId: d.id, quote: "" })}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-small text-text-secondary hover:bg-surface-muted"
                  >
                    <Icon size={13} aria-hidden="true" />
                    {d.title}, {shortDate(d.date)}
                  </button>
                );
              })}
            </div>

            {FACT_ORDER.map((kind) => {
              const group = facts.filter((f) => f.kind === kind);
              if (group.length === 0) return null;
              return (
                <div key={kind}>
                  <h3 className="text-small font-semibold text-text">{FACT_GROUP_TITLE[kind]}</h3>
                  <ul className="mt-2 grid gap-3">
                    {group.map((f) => (
                      <li key={f.id} className="grid gap-1.5 sm:grid-cols-2 sm:gap-3">
                        <div>
                          <p className="text-small text-text">{f.summary}</p>
                          <p className="text-small text-text-secondary">{f.why}</p>
                        </div>
                        <Quote client={client} source={f.source} onOpen={openSource} className="self-start" />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}

            {otherAds.length > 0 && (
              <div>
                <h3 className="text-small font-semibold text-text">Ads that ran outside any test</h3>
                <ul className="mt-2 grid gap-1 text-small text-text">
                  {otherAds.map((s) => (
                    <li key={s.adIds.join()}>{adSentence(s, client.targetCpa)}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      </footer>

      <SourceDrawer client={client} source={source} onClose={closeSource} />
    </main>
  );
}
