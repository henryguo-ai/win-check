"use client";

import {
  ArrowRight,
  Ban,
  Bot,
  Check as CheckIcon,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  CircleX,
  Copy,
  FileText,
  LoaderCircle,
  MessageCircleQuestion,
  Phone,
  Play,
  RotateCw,
  ShieldCheck,
  TriangleAlert,
  UserRoundCheck,
} from "lucide-react";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { analyze, type Overrides } from "@/lib/analysis";
import { checkExtraction, enforcePlan } from "@/lib/checks";
import { fundingOrder, type LineCost } from "@/lib/money";
import { planAsText } from "@/lib/plan-text";
import type { Client, ClientFact, Extraction, Override, Plan, PlanItem, RunMeta, SourceRef } from "@/lib/types";
import {
  adSentence,
  budgetLines,
  DASHBOARD_RULE,
  FACT_GROUP_TITLE,
  int,
  money,
  headlineSentence,
  movedRows,
  namePlan,
  nameTests,
  planShape,
  platformLine,
  readingOrder,
  verdictCounts,
} from "@/lib/words";
import { cn } from "@/lib/cn";
import { ChecksList } from "./checks-list";
import { AskRow, OpenRow, TestRow } from "./finding-row";
import { Scorecard } from "./scorecard";
import { Quote, shortDate } from "./quote";
import { SourceDrawer } from "./source-drawer";
import { Sources, type SourcePanel } from "./sources";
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

/** Lines a visitor can add with one press. Each one was run on the deployed app and changed the list. Only for the client it was run on. */
const NOTE_EXAMPLES: Record<string, string[]> = {
  northpeak: [
    "Priya: legal now says no customer testimonials in any new ad, starting next round.",
    "Priya wants one Spanish-language ad in the next round.",
  ],
};

/** The next round's ad slots as squares: filled for a new ad, outlined for a rerun, dashed for open. */
function SlotStrip({ used, rerun, open }: { used: number; rerun: number; open: number }) {
  const cells = [
    ...Array.from({ length: Math.max(0, used - rerun) }, () => "new"),
    ...Array.from({ length: rerun }, () => "rerun"),
    ...Array.from({ length: open }, () => "open"),
  ];
  return (
    <span aria-hidden="true" className="flex items-center gap-[3px]">
      {cells.map((k, i) => (
        <span
          key={i}
          className={cn(
            "h-3.5 w-3.5 rounded-[3px]",
            k === "new" && "bg-accent",
            k === "rerun" && "border-2 border-accent bg-surface",
            k === "open" && "border border-dashed border-text-muted bg-surface",
          )}
        />
      ))}
    </span>
  );
}

/** Round 6 -> Round 7. */
const nextRound = (label: string) => label.replace(/\d+$/, (n) => String(Number(n) + 1));
const EYEBROW = "text-small font-medium text-accent";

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
  const [panel, setPanel] = useState<SourcePanel>(null);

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

  const hyps = run.extraction.hypotheses;
  // Display copy of the checked plan: the AI's text sometimes says "h1" where people say "taste test vs macros".
  const plan = useMemo(() => (enforced ? namePlan(enforced.plan, hyps) : null), [enforced, hyps]);
  // Display copy: the AI's notes say "h1" where people say "taste test vs macros".
  const facts = useMemo(() => run.extraction.facts.map((f) => ({ ...f, why: nameTests(f.why, hyps) })), [run.extraction.facts, hyps]);
  // New ads, reruns, open slots and spend for each line. Code only, from the plan the AI drafted.
  const funding = useMemo(() => (plan ? fundingOrder(client, results, facts, plan) : null), [client, results, facts, plan]);
  const costOf = (item: PlanItem | null): LineCost | null =>
    item && funding ? (funding.costs.find((c) => c.item === item) ?? null) : null;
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
    setPanel(null);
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
    // Lines that need a shoot first, biggest first, then reruns of last round's ads, then lines with no ads.
    const weight = (item: PlanItem) => {
      const c = funding?.costs.find((x) => x.item === item);
      return c ? c.newAds * 100 + c.rerunAds.length : item.slots * 100;
    };
    for (const item of [...(plan?.items ?? [])].sort((x, y) => weight(y) - weight(x))) {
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
  }, [plan, tests, funding]);
  const rules = facts.filter((f) => f.kind === "constraint");
  const shape = funding ? planShape(client, funding) : null;
  const budget = funding ? budgetLines(client, funding) : null;
  const fundableIdeas = funding
    ? funding.funded.reduce((s, x) => s + (x.kind === "ideas" ? x.count : 0), 0)
    : null;
  // Where the open-slots row goes: after the last line that has ads.
  const openAt = lines.findIndex((l) => (l.item?.slots ?? 0) === 0);
  const platform = platformLine(client, results, plan);
  const moved = plan ? movedRows(results, plan) : [];
  const allChecks = [...readingChecks, ...(enforced?.checks ?? [])];
  const failed = allChecks.filter((c) => c.failures.length > 0);
  // A plan that is waiting for a redraft fails the checks by design. The notice above the tests covers it.
  const alarm = failed.length > 0 && !stale;

  // After a run with an added note: how the verdicts and the list differ from the saved run the page opened on.
  const change = useMemo(() => {
    const before = initialRuns[clientId];
    if (!run.note || !plan || !before) return null;
    const was = verdictCounts(analyze(base, before.extraction, {}).results);
    const now = verdictCounts(results);
    const parts = now
      .map((v) => ({ label: v.label, now: v.count, was: was.find((w) => w.label === v.label)?.count ?? 0 }))
      .filter((v) => v.now !== v.was)
      .map((v) => `${v.label}: was ${v.was}, now ${v.now}.`);
    const linesWas = before.plan?.items.length ?? 0;
    const linesNow = plan.items.length;
    if (linesWas > 0 && linesNow !== linesWas) parts.push(`The list has ${linesNow} lines, ${linesNow > linesWas ? "up" : "down"} from ${linesWas}.`);
    return parts.length > 0 ? parts.join(" ") : "No verdict changed. The list below was redrafted with the note in view.";
  }, [initialRuns, clientId, run.note, plan, base, results]);

  return (
    <main className="mx-auto max-w-[1040px] px-5 pt-4 pb-20 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border pb-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-lead font-medium tracking-[-0.01em] text-text">Win Check</h1>
          <ol aria-label="How it works" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-small text-text-secondary">
            {[
              { icon: Bot, text: "Agent reads the round" },
              { icon: ShieldCheck, text: "Code checks every win" },
              { icon: UserRoundCheck, text: "You decide what to make" },
            ].map((step, i) => (
              <li key={step.text} className="inline-flex items-center gap-1.5">
                {i > 0 && <ChevronRight size={14} aria-hidden="true" className="text-border-strong" />}
                <step.icon size={15} aria-hidden="true" className="text-accent" />
                {step.text}
              </li>
            ))}
          </ol>
        </div>
        <p className="flex flex-wrap items-baseline gap-x-4 text-small">
          <Link href="/tests" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
            How it is tested
            <ArrowRight size={14} aria-hidden="true" className="self-center" />
          </Link>
        </p>
      </div>

      <div className="mt-5">
        <div>
          <p id="clients-label" className={EYEBROW}>
            Client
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
        <p className="mt-2.5 text-small text-text-muted">
          {base.category} · {base.round.label} (one batch of new ads) ended {shortDate(base.round.end)} · {int(base.ads.length)} ads ·{" "}
          {money(totals.spend)} · {int(totals.purchases)} purchases · Target {money(base.targetCpa)} · Next round {base.nextRoundSlots} ads
        </p>
      </div>

      <Sources
        client={client}
        addedNoteId={NOTE_ID}
        panel={panel}
        onPanel={setPanel}
        canRun={canRun}
        busy={busy}
        examples={NOTE_EXAMPLES[base.id] ?? []}
        noteDraft={noteDraft}
        noteMax={NOTE_MAX}
        onNoteDraft={setNoteDraft}
        onSimulate={(text) => {
          const now = new Date();
          const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
          setPanel(null);
          readAndDraft({ date, text });
        }}
        onOpenDoc={(docId) => setSource({ docId, quote: "" })}
      />

      {busy && (
        <p role="status" className="mt-3 flex items-center gap-2 rounded-lg bg-accent-soft px-4 py-2.5 text-small text-text">
          <LoaderCircle size={14} className="shrink-0 animate-spin" aria-hidden="true" />
          {status.step === "reading"
            ? `The agent is reading ${client.docs.length} documents. This takes up to a minute.`
            : "The counting is done. The agent is drafting the plan."}
        </p>
      )}

      {!busy && run.note && change && (
        <div role="status" className="mt-3 rounded-lg border border-accent bg-accent-soft px-4 py-3">
          <p className="text-body font-medium text-text">Re-checked with the note you added</p>
          <p className="mt-0.5 text-small text-text-secondary">&ldquo;{run.note.text}&rdquo;</p>
          <p className="mt-1.5 text-small text-text">
            <span className="font-medium">What changed:</span> {change}
          </p>
        </div>
      )}

      {alarm && (
        <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-critical bg-critical-soft px-4 py-2.5 text-small text-critical">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          {failed.length === 1 ? "1 automatic check" : `${failed.length} automatic checks`} failed on this page. Open the checks at
          the bottom before you use the plan.
        </p>
      )}

      <section aria-labelledby="proved-title" className="mt-7">
        <p className={EYEBROW}>
          What {base.round.label} proved
        </p>
        <h2 id="proved-title" className="mt-1 text-display font-normal tracking-[-0.025em] text-text sm:text-hero">
          {headlineSentence(results)}
        </h2>
        {platform && <p className="mt-2 text-body text-text-secondary sm:text-lead">{platform}</p>}
        {moved.length > 0 && (
          <details className="mt-1.5">
            <summary className="cursor-pointer text-small text-accent hover:underline">See which ads move</summary>
            <div className="mt-2 max-w-[760px] overflow-x-auto rounded-lg border border-border bg-surface p-3">
              <table className="w-full min-w-[560px] border-collapse text-small">
                <thead>
                  <tr className="border-b border-border text-left text-label text-text-muted">
                    <th scope="col" className="py-1.5 pr-3 text-right font-medium">Ads</th>
                    <th scope="col" className="px-3 py-1.5 font-medium">The ad platform alone</th>
                    <th scope="col" className="px-3 py-1.5 font-medium">Win Check</th>
                    <th scope="col" className="py-1.5 pl-3 font-medium">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {moved.map((m) => (
                    <tr key={m.id} className="border-b border-border last:border-0">
                      <td className="num py-2 pr-3 text-right text-text">{m.ads}</td>
                      <td className="px-3 py-2 text-text">{m.platform}</td>
                      <td className="px-3 py-2 font-medium text-text">
                        <a href={`#test-${m.id}`} className="hover:underline">{m.winCheck}</a>
                      </td>
                      <td className="py-2 pl-3 text-text-secondary">{m.why}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-label text-text-muted">{DASHBOARD_RULE}</p>
            </div>
          </details>
        )}
        <Scorecard results={results} hypotheses={hyps} />
      </section>

      <section aria-labelledby="plan-title" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="min-w-[240px] flex-1">
            <p className={EYEBROW}>{plan ? "The plan" : base.round.label}</p>
            <h2 id="plan-title" className="mt-1 text-lead font-normal tracking-[-0.015em] text-text sm:text-display">
              {plan ? `What to make in ${nextRound(base.round.label)}` : "The tests, one by one"}
            </h2>
          </div>
          {plan && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <Button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(planAsText(client, plan, run.extraction, results, funding?.costs, budget ? funding?.waits : [], budget ? funding?.budget : undefined));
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

        {shape && (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-small">
            <span className="inline-flex items-center gap-2.5">
              {funding && <SlotStrip used={funding.used} rerun={funding.rerun} open={funding.open} />}
              <span className="font-medium text-text tabular-nums">{shape.shape}</span>
            </span>
            <span className={cn("text-text-secondary", shape.over && "font-medium text-caution")} title={shape.rates}>
              {shape.spend}
            </span>
          </div>
        )}

        {budget && (
          <div className="mt-3 rounded-lg border border-caution bg-caution-soft px-4 py-3 text-small text-text">
            <p className="font-medium">{budget.title}</p>
            <ul className={cn("grid gap-1", budget.first.length > 0 && "mt-1.5")}>
              {budget.first.map((t, i) => (
                <li key={`f${i}`}>
                  <span className="font-medium">{i === 0 ? "First" : "Then"}:</span> {t}
                </li>
              ))}
              {budget.waits.map((t, i) => (
                <li key={`w${i}`} className="text-text-secondary">
                  <span className="font-medium text-text">Waits:</span> {t}
                </li>
              ))}
            </ul>
            {budget.rule && <p className="mt-1.5 text-label text-text-muted">{budget.rule}</p>}
          </div>
        )}

        {backdrop.map((f) => (
          <p key={f.id} className="mt-2 flex items-start gap-1.5 text-body text-text-secondary">
            <TriangleAlert size={15} className="mt-1 shrink-0 text-caution" aria-hidden="true" />
            <span>
              <span className="font-medium text-text">Keep in mind:</span> {f.summary}{" "}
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
                  ? `The agent is reading ${client.docs.length} documents. This takes up to a minute.`
                  : "The counting is done. The agent is drafting the plan."}
              </span>
            ) : byHand ? (
              <>
                <strong className="font-semibold text-text">This is a hand-written example</strong> of what the agent produces. The
                counting is real.
                {canRun ? " Run the agent to have it read the documents itself." : live ? " Agent runs are off on this copy (no API key)." : ""}
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <Bot size={14} aria-hidden="true" className="text-accent" />
                  Drafted by the agent{run.meta.ranAt ? `, ${ranOn(run.meta)}` : ""}
                  {run.note ? ", with your note" : ""}
                </span>
              </>
            )}
          </p>
          {canRun && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => readAndDraft(null)} disabled={busy}>
                {byHand ? <Play size={14} aria-hidden="true" /> : <RotateCw size={14} aria-hidden="true" />}
                {byHand ? "Run the agent" : "Run the agent again"}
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
              {!canRun && " Redrafting needs the agent, which is off on this copy."}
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
            {lines.map((line, i) => (
              <Fragment key={line.kind === "test" ? `${line.h.id}-${i}` : `ask-${i}`}>
                {funding && funding.open > 0 && i === openAt && <OpenRow count={funding.open} fundable={fundableIdeas} roundLabel={client.round.label} />}
                {line.kind === "test" ? (
                  <TestRow
                    client={client}
                    hypothesis={line.h}
                    result={line.r}
                    facts={facts}
                    item={line.item}
                    cost={costOf(line.item)}
                    waitsAt={budget && funding?.waits.some((c) => c.item === line.item) ? `${client.round.label}'s ${money(funding.budget)}` : null}
                    outdated={outdated.has(line.h.id)}
                    onOpen={openSource}
                    onOverride={(o) => setOverride(line.h.id, o)}
                  />
                ) : (
                  <AskRow client={client} item={line.item} facts={facts} otherAds={otherAds} onOpen={openSource} />
                )}
              </Fragment>
            ))}
            {funding && funding.open > 0 && openAt === -1 && <OpenRow count={funding.open} fundable={fundableIdeas} roundLabel={client.round.label} />}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg border border-border bg-surface p-4 text-body text-text-secondary">
            The reading found no tests in the briefs for this round.
          </p>
        )}
        {lines.length > 0 && (
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-label text-text-muted">
            <span className="inline-flex items-center gap-1">
              <CircleCheck size={13} aria-hidden="true" className="text-good" /> nothing in the files against it
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleX size={13} aria-hidden="true" className="text-serious" /> failed
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleHelp size={13} aria-hidden="true" className="text-caution" /> a client rule may apply, look
            </span>
            <span>The agent can&apos;t see what nobody wrote down.</span>
          </p>
        )}
      </section>

      {(rules.length > 0 || (plan && plan.openQuestions.length > 0)) && (
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {rules.length > 0 && (
            <section aria-labelledby="rules-title">
              <h2 id="rules-title" className={cn(EYEBROW, "inline-flex items-center gap-1.5")}>
                <Ban size={15} aria-hidden="true" />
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
              <h2 id="questions-title" className={cn(EYEBROW, "inline-flex items-center gap-1.5")}>
                <MessageCircleQuestion size={15} aria-hidden="true" />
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
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={15} aria-hidden="true" className={failed.length === 0 ? "text-good" : "text-caution"} />
            {allChecks.length - failed.length} of {allChecks.length} checks passed on every quote, number and step
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText size={15} aria-hidden="true" />
            {client.docs.length} documents read{byHand ? " by a person for this example" : ""}
          </span>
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
