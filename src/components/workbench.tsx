"use client";

import { FileText, LoaderCircle, Phone, Play, Plus, RotateCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { analyze, type Overrides } from "@/lib/analysis";
import { checkExtraction, enforcePlan } from "@/lib/checks";
import type { Client, Extraction, Override, Plan, RunMeta, SourceRef } from "@/lib/types";
import { int, money, reading } from "@/lib/words";
import { cn } from "@/lib/cn";
import { FactsPanel, OtherAds } from "./facts-panel";
import { PlanPanel } from "./plan-panel";
import { shortDate } from "./quote";
import { SourceDrawer } from "./source-drawer";
import { Button } from "./ui/button";
import { Card, SectionTitle } from "./ui/card";
import { ReadingChip, VerdictCard } from "./verdict-card";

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
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");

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

  const busy = status.step === "reading" || status.step === "drafting";
  const canRun = Boolean(live?.live);
  const stale = Boolean(run.plan) && run.draftedWith !== JSON.stringify(current);

  const openSource = useCallback((ref: SourceRef) => setSource(ref), []);
  const closeSource = useCallback(() => setSource(null), []);

  function selectClient(id: string) {
    setClientId(id);
    setStatus({ step: "idle" });
    setNoteOpen(false);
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
      // A new reading has new test ids, so earlier overrules no longer apply.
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

  const tally = useMemo(() => {
    const counts = new Map<string, { read: ReturnType<typeof reading>; n: number }>();
    for (const r of results) {
      const read = reading(r);
      const entry = counts.get(read.key);
      if (entry) entry.n++;
      else counts.set(read.key, { read, n: 1 });
    }
    return [...counts.values()];
  }, [results]);

  const allChecks = [...readingChecks, ...(enforced?.checks ?? [])];

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 pb-16 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-display font-semibold tracking-[-0.01em]">Next Round</h1>
          <p className="text-body text-text-secondary">
            Before you write the next brief: what the last round proved, and what only looks proven.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-small">
          <span className="rounded-full bg-surface-muted px-2.5 py-1 text-label font-medium text-text-secondary">
            Sample data. The brands, people and numbers are made up.
          </span>
          <Link href="/tests" className="text-accent hover:underline">
            How this is tested
          </Link>
        </div>
      </header>

      <div role="tablist" aria-label="Client" className="mt-5 flex flex-wrap gap-1 rounded-lg bg-surface-muted p-1">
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
                "min-w-[160px] flex-1 rounded-md px-3 py-2 text-left",
                active ? "border border-border bg-surface text-text" : "border border-transparent text-text-muted hover:text-text",
              )}
            >
              <span className="block text-body font-semibold">{c.name}</span>
              <span className="block text-label">{c.stage}</span>
            </button>
          );
        })}
      </div>

      <Card className="mt-3">
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-small">
          {[
            ["Round", `${base.round.label}, ${shortDate(base.round.start)} to ${shortDate(base.round.end)}`],
            ["Category", base.category],
            ["Target", `${money(base.targetCpa)} per purchase`],
            ["Ads", int(base.ads.length)],
            ["Spend", money(totals.spend)],
            ["Purchases", int(totals.purchases)],
            ["Next round", `${base.nextRoundSlots} ads`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-label text-text-muted">{k}</dt>
              <dd className="font-medium text-text">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
          <span className="mr-1 text-label text-text-muted">Read from</span>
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
          {canRun && !noteOpen && (
            <button
              type="button"
              onClick={() => setNoteOpen(true)}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-small text-accent hover:bg-accent-soft"
            >
              <Plus size={13} aria-hidden="true" />
              Add a call note and read again
            </button>
          )}
        </div>

        {noteOpen && (
          <form
            className="mt-3 border-t border-border pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              const text = noteDraft.trim();
              if (!text) return;
              setNoteOpen(false);
              readAndDraft({ date: new Date().toISOString().slice(0, 10), text });
            }}
          >
            <label htmlFor="note" className="text-small font-medium">
              Type something the client said. The model reads it with the other documents and the page updates.
            </label>
            <textarea
              id="note"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              maxLength={NOTE_MAX}
              rows={3}
              placeholder="e.g. Legal cleared the claims language yesterday. We can use it again from January."
              className="mt-1 w-full rounded-md border border-border-strong bg-surface p-2 text-body placeholder:text-text-muted"
            />
            <div className="mt-2 flex gap-2">
              <Button type="submit" variant="primary" size="sm" disabled={!noteDraft.trim() || busy}>
                Add it and read again
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setNoteOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Card>

      <div
        className={cn(
          "mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-2.5",
          run.meta.source === "placeholder" ? "border-caution bg-caution-soft" : "border-border bg-surface",
        )}
        aria-live="polite"
      >
        <p className="text-small text-text">
          {busy ? (
            <span className="inline-flex items-center gap-1.5">
              <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
              {status.step === "reading"
                ? `The model is reading ${client.docs.length} documents. This takes up to a minute.`
                : "Counting is done. The model is drafting the plan from the evidence."}
            </span>
          ) : run.meta.source === "placeholder" ? (
            <>
              <strong className="font-semibold">This reading was written by hand, not by the model.</strong> It is the
              answer key for the sample data. The counting on this page is real.
              {live && !live.live && " Live runs are off here because no API key is set."}
            </>
          ) : (
            <>
              Read by the model ({run.meta.model}){run.meta.ranAt ? ` on ${shortDate(run.meta.ranAt.slice(0, 10))}` : ""}
              {run.meta.source === "saved" ? ". This is a saved run, shown so the page opens without a wait." : "."}
              {run.note ? " Includes the note you added." : ""}
            </>
          )}
        </p>
        {canRun && (
          <Button variant="primary" size="sm" onClick={() => readAndDraft(null)} disabled={busy}>
            {run.meta.source === "live" ? <RotateCw size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {run.meta.source === "live" ? "Read again" : "Read the documents with the model"}
          </Button>
        )}
      </div>

      {status.step === "error" && (
        <p role="alert" className="mt-3 rounded-lg border border-critical bg-critical-soft px-4 py-2.5 text-small text-critical">
          {status.message} What is on the page is the last reading that finished.
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid min-w-0 content-start gap-6">
          <section aria-labelledby="tests-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SectionTitle id="tests-title">
                What the last round tested ({results.length} {results.length === 1 ? "bet" : "bets"})
              </SectionTitle>
              <p className="flex flex-wrap gap-1.5">
                {tally.map(({ read, n }) => (
                  <span key={read.key} className="inline-flex items-center gap-1">
                    <span className="num text-small font-medium">{n}</span>
                    <ReadingChip read={read} />
                  </span>
                ))}
              </p>
            </div>
            <div className="mt-3 grid gap-3">
              {run.extraction.hypotheses.map((h, i) => {
                const r = results.find((x) => x.hypothesisId === h.id);
                if (!r) return null;
                return (
                  <VerdictCard
                    key={h.id}
                    index={i}
                    client={client}
                    hypothesis={h}
                    result={r}
                    facts={run.extraction.facts}
                    onOpen={openSource}
                    onOverride={(o) => setOverride(h.id, o)}
                  />
                );
              })}
              {results.length === 0 && (
                <Card>
                  <p className="text-body text-text-secondary">The reading found no bets in the briefs for this round.</p>
                </Card>
              )}
            </div>
          </section>

          <FactsPanel client={client} facts={run.extraction.facts} onOpen={openSource} />
          <OtherAds client={client} ads={otherAds} />
        </div>

        <div className="min-w-0 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
          <PlanPanel
            client={client}
            extraction={run.extraction}
            results={results}
            plan={enforced?.plan ?? null}
            checks={allChecks}
            meta={run.meta}
            stale={stale}
            canRun={canRun}
            busy={busy}
            onRedraft={redraft}
            onOpen={openSource}
          />
        </div>
      </div>

      <SourceDrawer client={client} source={source} onClose={closeSource} />
    </div>
  );
}
