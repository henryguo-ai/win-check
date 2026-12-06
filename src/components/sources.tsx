"use client";

import { ChevronDown, FileText, LoaderCircle, Phone, Play, Plus, Table2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Client } from "@/lib/types";
import { int, money, pct } from "@/lib/words";
import { cn } from "@/lib/cn";
import { shortDate } from "./quote";
import { Button } from "./ui/button";

export type SourcePanel = "ads" | "briefs" | "notes" | "simulate" | null;

const TH = "py-1.5 font-medium";
const TD = "py-1.5";

function Cell({
  icon: Icon,
  name,
  meta,
  open,
  onToggle,
  children,
}: {
  icon: LucideIcon;
  name: string;
  meta: string;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2 rounded-lg border bg-surface px-3 py-2", open ? "border-accent" : "border-border")}>
      <button type="button" aria-expanded={open} onClick={onToggle} className="group flex min-w-[150px] flex-1 items-center gap-2.5 text-left">
        <Icon size={16} className="shrink-0 text-accent" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-body font-medium text-text group-hover:text-accent">{name}</span>
          <span className="block text-label text-text-muted">{meta}</span>
        </span>
        <ChevronDown size={15} className={cn("shrink-0 text-text-muted transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {children}
    </div>
  );
}

/**
 * What the tool read for this round and where each input comes from. The files are hard-coded samples.
 * The one live input is a call note the visitor adds by hand, standing in for a note from a meeting recorder.
 */
export function Sources({
  client,
  addedNoteId,
  panel,
  onPanel,
  canRun,
  busy,
  examples,
  noteDraft,
  noteMax,
  onNoteDraft,
  onSimulate,
  onOpenDoc,
}: {
  client: Client;
  /** The id of the call note the visitor added by hand, when there is one. */
  addedNoteId: string;
  panel: SourcePanel;
  onPanel: (p: SourcePanel) => void;
  canRun: boolean;
  busy: boolean;
  examples: string[];
  noteDraft: string;
  noteMax: number;
  onNoteDraft: (text: string) => void;
  onSimulate: (text: string) => void;
  onOpenDoc: (docId: string) => void;
}) {
  const briefs = client.docs.filter((d) => d.kind === "brief");
  const notes = client.docs.filter((d) => d.kind === "call_note");
  const added = notes.filter((d) => d.id === addedNoteId).length;
  const spend = client.ads.reduce((s, a) => s + a.spend, 0);
  const purchases = client.ads.reduce((s, a) => s + a.purchases, 0);
  const toggle = (p: Exclude<SourcePanel, null>) => onPanel(panel === p ? null : p);
  const listed = panel === "briefs" ? briefs : panel === "notes" ? notes : [];

  return (
    <section aria-labelledby="sources-title" className="mt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <h2 id="sources-title" className="text-small font-medium text-accent">
          Read for {client.round.label} · {shortDate(client.round.start)} to {shortDate(client.round.end)}
        </h2>
        <p className="text-label text-text-muted">
          Sample files, all made up. In real use these come in from your tools. Nothing is connected here.
        </p>
      </div>

      <div className="mt-2 grid gap-2 md:grid-cols-[1fr_0.8fr_1.7fr]">
        <Cell
          icon={Table2}
          name="Performance data"
          meta={`${int(client.ads.length)} ads · from the ad platform`}
          open={panel === "ads"}
          onToggle={() => toggle("ads")}
        />
        <Cell
          icon={FileText}
          name="Briefs"
          meta={`${briefs.length} · from the brief docs`}
          open={panel === "briefs"}
          onToggle={() => toggle("briefs")}
        />
        <Cell
          icon={Phone}
          name="Call notes"
          meta={`${notes.length - added} · from the meeting recorder${added ? ", plus the note you added" : ""}`}
          open={panel === "notes"}
          onToggle={() => toggle("notes")}
        >
          {canRun && (
            <button
              type="button"
              aria-expanded={panel === "simulate"}
              onClick={() => toggle("simulate")}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-accent px-2.5 text-small font-medium whitespace-nowrap transition-colors",
                panel === "simulate" ? "bg-accent text-on-accent" : "bg-accent-soft text-accent-hover hover:bg-surface",
              )}
            >
              <Plus size={14} aria-hidden="true" />
              Simulate a new call note
            </button>
          )}
        </Cell>
      </div>

      {panel === "ads" && (
        <div className="mt-2 overflow-x-auto rounded-lg border border-border bg-surface p-4">
          <table className="w-full min-w-[560px] border-collapse text-small">
            <thead>
              <tr className="border-b border-border text-left text-label text-text-muted">
                <th scope="col" className={cn(TH, "pr-3")}>
                  Ad
                </th>
                <th scope="col" className={cn(TH, "px-3")}>
                  Dates live
                </th>
                <th scope="col" className={cn(TH, "px-3 text-right")}>
                  Spend
                </th>
                <th scope="col" className={cn(TH, "px-3 text-right whitespace-nowrap")}>
                  Hook rate
                </th>
                <th scope="col" className={cn(TH, "px-3 text-right")}>
                  Purchases
                </th>
                <th scope="col" className={cn(TH, "pl-3 text-right whitespace-nowrap")}>
                  Cost per purchase
                </th>
              </tr>
            </thead>
            <tbody>
              {client.ads.map((a) => (
                <tr key={a.id} className="border-b border-border text-text">
                  <td className={cn(TD, "pr-3")}>
                    <span className="text-text-muted tabular-nums">{a.id}</span> {a.name}
                    <span className="block text-label text-text-muted">{Object.values(a.tags).join(" · ")}</span>
                  </td>
                  <td className={cn(TD, "px-3 whitespace-nowrap text-text-secondary")}>
                    {shortDate(a.start)} to {shortDate(a.end)}
                  </td>
                  <td className={cn(TD, "px-3 text-right tabular-nums")}>{money(a.spend)}</td>
                  <td className={cn(TD, "px-3 text-right tabular-nums text-text-secondary")}>{pct(a.hookRate)}</td>
                  <td className={cn(TD, "px-3 text-right tabular-nums")}>{int(a.purchases)}</td>
                  <td className={cn(TD, "pl-3 text-right tabular-nums")}>{a.purchases > 0 ? money(a.spend / a.purchases) : "none"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-medium text-text">
                <td className={cn(TD, "pr-3")}>Total</td>
                <td />
                <td className={cn(TD, "px-3 text-right tabular-nums")}>{money(spend)}</td>
                <td />
                <td className={cn(TD, "px-3 text-right tabular-nums")}>{int(purchases)}</td>
                <td className={cn(TD, "pl-3 text-right tabular-nums")}>{purchases > 0 ? money(spend / purchases) : "none"}</td>
              </tr>
            </tfoot>
          </table>
          <p className="mt-2 text-label text-text-muted">
            Code does the counting on these rows. The AI drafts the plan from the code&apos;s results.
          </p>
          <p className="mt-1 text-label text-text-muted">
            Tags here are typed in. In real use they come from the ad name, if the team names ads in a set order. The fair-test
            check reads them. Hook rate is shown, not used: next-day edits can run on it, a shoot should rest on purchases.
          </p>
        </div>
      )}

      {listed.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5 rounded-lg border border-border bg-surface p-3">
          {listed.map((d) => {
            const Icon = d.kind === "call_note" ? Phone : FileText;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => onOpenDoc(d.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-small text-text hover:bg-surface-muted"
                >
                  <Icon size={13} className="text-text-muted" aria-hidden="true" />
                  {d.title}, {shortDate(d.date)}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {panel === "simulate" && canRun && (
        <form
          className="mt-2 rounded-lg bg-accent-soft p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const text = noteDraft.trim();
            if (text) onSimulate(text);
          }}
        >
          <label htmlFor="note" className="block text-body font-medium text-text">
            A line from a client call that just happened
          </label>
          <p className="mt-0.5 text-small text-text-secondary">
            In real use the note arrives from your meeting recorder. Here you add one line by hand. The AI reads it with the other
            documents, code checks every win again, and the list below is redrafted.
          </p>
          {examples.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  disabled={busy}
                  onClick={() => onNoteDraft(example)}
                  className="rounded-full border border-mark-soft bg-surface px-3 py-1 text-left text-small text-accent-hover hover:border-accent disabled:text-text-muted"
                >
                  {example}
                </button>
              ))}
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-start gap-2">
            <textarea
              id="note"
              value={noteDraft}
              onChange={(e) => onNoteDraft(e.target.value)}
              maxLength={noteMax}
              rows={2}
              placeholder={
                examples.length > 0 ? "Pick a line above, or type your own." : "For example, a new rule from their legal team, or a new ask."
              }
              className="min-w-[240px] flex-1 rounded-md border border-border-strong bg-surface p-2 text-body placeholder:text-text-muted"
            />
            <Button type="submit" variant="primary" disabled={!noteDraft.trim() || busy}>
              {busy ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              Add note and re-check (about 1 min)
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
