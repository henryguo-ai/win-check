"use client";

import {
  Ban,
  ChevronDown,
  CircleCheck,
  CircleHelp,
  CircleSlash,
  Equal,
  MessageSquareText,
  ShieldCheck,
  Undo2,
  UserRoundCheck,
} from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import type {
  ArmStats,
  Client,
  ClientFact,
  Flag,
  Hypothesis,
  HypothesisResult,
  Override,
  OverrideCall,
  PlanItem,
} from "@/lib/types";
import {
  ACTION_LABEL,
  adSentence,
  adsCount,
  cap,
  chanceSentence,
  FACT_KIND_LABEL,
  finding,
  FLAG_TITLE,
  flagSentence,
  int,
  money,
  reading,
  type Reading,
  sizingSentence,
  TARGET_SHORT,
} from "@/lib/words";
import { cn } from "@/lib/cn";
import { Quote, type OpenSource } from "./quote";
import { axisMax, MARK_WIDTH, RangeAxis, RangeMark } from "./range-mark";
import { Button } from "./ui/button";
import { Chip } from "./ui/chip";

const READING_ICON: Record<Reading["key"], typeof CircleCheck> = {
  held_up: CircleCheck,
  other_way: CircleCheck,
  blocked: Ban,
  not_clean: CircleHelp,
  thin: CircleHelp,
  same: Equal,
  untestable: CircleSlash,
  overruled: UserRoundCheck,
};

export function ReadingChip({ read }: { read: Reading }) {
  const Icon = READING_ICON[read.key];
  return (
    <Chip tone={read.tone} icon={<Icon size={13} aria-hidden="true" />}>
      {read.label}
    </Chip>
  );
}

const SUBHEAD = "text-label font-medium text-text-muted";

/**
 * One line of the page. The left half says what happened, the right half says
 * what to do about it next round. Everything else stays shut until asked for.
 */
function SplitRow({
  id,
  head,
  next,
  openLabel,
  closeLabel,
  evidence,
  nextDetail,
}: {
  id?: string;
  head: ReactNode;
  next: ReactNode;
  openLabel: string;
  closeLabel: string;
  evidence: ReactNode;
  nextDetail: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <article id={id} className="grid scroll-mt-4 overflow-hidden rounded-lg border border-border bg-surface lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 p-4">
        {head}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen((v) => !v)}
          className="mt-2 inline-flex h-8 items-center gap-1 rounded-md text-small font-medium text-accent hover:underline"
        >
          <ChevronDown size={15} aria-hidden="true" className={cn("transition-transform", open && "rotate-180")} />
          {open ? closeLabel : openLabel}
        </button>
        {open && (
          <div id={panel} className="mt-2 grid gap-4 border-t border-border pt-4">
            {evidence}
          </div>
        )}
      </div>
      <div className="min-w-0 border-t border-border bg-surface-muted p-4 lg:border-t-0 lg:border-l">
        {next}
        {open && nextDetail}
      </div>
    </article>
  );
}

function NextStep({ items, showAction, outdated = false }: { items: PlanItem[]; showAction: boolean; outdated?: boolean }) {
  if (outdated) {
    return (
      <>
        <p className="text-label text-text-muted">
          Next round<span className="font-medium text-text-secondary"> · Needs a redraft</span>
        </p>
        <p className="mt-1 text-body font-semibold text-text">This step was written before your call.</p>
        {items.map((item, i) => (
          <p key={i} className="mt-1 text-small text-text-secondary">
            It said: {item.title} ({adsCount(item.slots)}).
          </p>
        ))}
      </>
    );
  }
  if (items.length === 0) {
    return (
      <>
        <p className="text-label text-text-muted">Next round</p>
        <p className="mt-1 text-body text-text-secondary">No plan drafted for this yet.</p>
      </>
    );
  }
  return (
    <div className="grid gap-3">
      {items.map((item, i) => (
        <div key={i}>
          <p className="flex items-baseline justify-between gap-2 text-label">
            <span className="text-text-muted">
              Next round
              {showAction && <span className="font-medium text-text-secondary"> · {ACTION_LABEL[item.action]}</span>}
            </span>
            <span className="text-small font-medium whitespace-nowrap text-text tabular-nums">{adsCount(item.slots)}</span>
          </p>
          <p className="mt-1 text-body font-semibold text-text">{item.title}</p>
          {item.changedFrom && (
            <p className="mt-1.5 flex items-start gap-1 text-small text-caution">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              The draft said &quot;{ACTION_LABEL[item.changedFrom].toLowerCase()}&quot;. The evidence doesn&apos;t allow that, so
              the checks changed it.
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function NextDetail({ items, allowed }: { items: PlanItem[]; allowed?: HypothesisResult["allowedActions"] }) {
  if (items.length === 0 && !allowed?.length) return null;
  return (
    <div className="mt-3 grid gap-3 border-t border-border-strong pt-3">
      {items.map((item, i) => (
        <dl key={i} className="grid gap-2 text-small">
          <div>
            <dt className={SUBHEAD}>What to make</dt>
            <dd className="text-text">{item.whatToMake}</dd>
          </div>
          <div>
            <dt className={SUBHEAD}>Why</dt>
            <dd className="text-text-secondary">{item.why}</dd>
          </div>
        </dl>
      ))}
      {allowed && allowed.length > 0 && (
        <p className="text-label text-text-muted">
          The evidence allows: {allowed.map((a) => ACTION_LABEL[a].toLowerCase()).join(", ")}.
        </p>
      )}
    </div>
  );
}

function NumbersTable({ client, result }: { client: Client; result: HypothesisResult }) {
  const max = axisMax(result.a, result.b, client.targetCpa);
  const rangeCap = client.targetCpa * 10;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] border-collapse text-small">
        <thead>
          <tr className="border-b border-border text-left text-label text-text-muted">
            <th scope="col" className="py-1.5 pr-3 font-medium">
              Side
            </th>
            <th scope="col" className="px-3 py-1.5 text-right font-medium">
              Purchases
            </th>
            <th scope="col" className="px-3 py-1.5 text-right font-medium whitespace-nowrap">
              Cost per purchase
            </th>
            <th scope="col" className="px-3 py-1.5 font-medium" style={{ width: MARK_WIDTH + 24 }}>
              Likely range, lower is better
            </th>
            <th scope="col" className="py-1.5 pl-3 font-medium whitespace-nowrap">
              Against {money(client.targetCpa)}
            </th>
          </tr>
        </thead>
        <tbody>
          {[result.a, result.b].map((stats) => (
            <tr key={stats.label} className="border-b border-border align-middle">
              <th scope="row" className="py-2 pr-3 text-left font-normal">
                <span className="font-medium text-text">{cap(stats.label)}</span>
                <span className="block text-label text-text-muted">
                  {stats.adIds.join(" · ") || "no ads"} · {money(stats.spend)} spent
                </span>
              </th>
              <td className="num px-3 py-2 text-right">{int(stats.purchases)}</td>
              <td className="px-3 py-2 text-right">
                <span className="num font-medium text-text">{money(stats.cpa)}</span>
                {stats.cpaLow !== null && (
                  <span className="block text-label whitespace-nowrap text-text-muted tabular-nums">
                    {money(stats.cpaLow)} to{" "}
                    {stats.cpaHigh === null || stats.cpaHigh > rangeCap ? `${money(rangeCap)}+` : money(stats.cpaHigh)}
                  </span>
                )}
              </td>
              <td className="px-3 py-2">
                <RangeMark stats={stats} target={client.targetCpa} max={max} />
              </td>
              <td className="py-2 pl-3 whitespace-nowrap text-text-secondary">{TARGET_SHORT[stats.targetStatus]}</td>
            </tr>
          ))}
          <tr>
            <td colSpan={3} />
            <td className="px-3 pt-0.5">
              <RangeAxis target={client.targetCpa} max={max} />
            </td>
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function FlagBlock({
  flag,
  result,
  hypothesis,
  facts,
  client,
  onOpen,
}: {
  flag: Flag;
  result: HypothesisResult;
  hypothesis: Hypothesis;
  facts: ClientFact[];
  client: Client;
  onOpen: OpenSource;
}) {
  const fact = "factId" in flag ? facts.find((f) => f.id === flag.factId) : undefined;
  const quiet = flag.type === "shared_context";
  const serious = flag.type === "constraint_on_winner";
  return (
    <li
      className={cn(
        "rounded-md border-l-2 py-2 pr-2 pl-3",
        quiet ? "border-border-strong bg-surface-muted" : serious ? "border-serious bg-serious-soft" : "border-caution bg-caution-soft",
      )}
    >
      <p className={cn("text-small font-medium", quiet ? "text-text-secondary" : serious ? "text-serious" : "text-caution")}>
        {FLAG_TITLE[flag.type]}
      </p>
      <p className="text-small text-text">
        {fact ? `${fact.summary} ` : ""}
        {flagSentence(flag, result, hypothesis)}
      </p>
      {fact && <Quote client={client} source={fact.source} onOpen={onOpen} className="mt-1.5 bg-surface/70" />}
    </li>
  );
}

function FactList({ facts, client, onOpen }: { facts: ClientFact[]; client: Client; onOpen: OpenSource }) {
  return (
    <ul className="mt-1.5 grid gap-3">
      {facts.map((f) => (
        <li key={f.id} className="grid gap-1.5">
          <p className="text-small text-text">
            <span className="font-medium">{FACT_KIND_LABEL[f.kind]}.</span> {f.summary}{" "}
            <span className="text-text-secondary">{f.why}</span>
          </p>
          <Quote client={client} source={f.source} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}

const OVERRIDE_OPTIONS: { call: OverrideCall; label: string; help: string }[] = [
  { call: "treat_as_proven", label: "Treat it as proven", help: "You know something the numbers don't. The side in front becomes the winner." },
  { call: "treat_as_unproven", label: "Treat it as not proven", help: "You don't trust this result. It goes back to test again or stop." },
  { call: "stop_testing", label: "Stop testing this", help: "The question is not worth another round." },
];

const OVERRIDE_WORDS: Record<OverrideCall, string> = {
  treat_as_proven: "You are treating this as proven",
  treat_as_unproven: "You are treating this as not proven",
  stop_testing: "You stopped this test",
};

function OverruleForm({ onSave, onCancel }: { onSave: (o: Override) => void; onCancel: () => void }) {
  const [call, setCall] = useState<OverrideCall>("treat_as_unproven");
  const [reason, setReason] = useState("");
  const reasonId = useId();
  const ready = reason.trim().length >= 4;

  return (
    <form
      className="rounded-md border border-border-strong p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSave({ call, reason: reason.trim() });
      }}
    >
      <fieldset>
        <legend className="text-small font-medium">Make your own call on this test</legend>
        <div className="mt-2 grid gap-1.5">
          {OVERRIDE_OPTIONS.map((o) => (
            <label key={o.call} className="flex cursor-pointer items-start gap-2 text-small">
              <input
                type="radio"
                name={`${reasonId}-call`}
                className="mt-1 accent-[var(--accent)]"
                checked={call === o.call}
                onChange={() => setCall(o.call)}
              />
              <span>
                <span className="font-medium text-text">{o.label}.</span>{" "}
                <span className="text-text-secondary">{o.help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-3 block text-small font-medium" htmlFor={reasonId}>
        Why? This is shown next to your call.
      </label>
      <input
        id={reasonId}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={400}
        placeholder="e.g. Same result in rounds 4 and 5"
        className="mt-1 h-9 w-full rounded-md border border-border-strong bg-surface px-2 text-body placeholder:text-text-muted"
      />
      <div className="mt-3 flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={!ready}>
          Save my call
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** A test from the last round: what it showed on the left, what to do next on the right. */
export function TestRow({
  client,
  hypothesis,
  result,
  facts,
  items,
  outdated,
  onOpen,
  onOverride,
}: {
  client: Client;
  hypothesis: Hypothesis;
  result: HypothesisResult;
  facts: ClientFact[];
  items: PlanItem[];
  /** The strategist changed their call on this test after the plan was drafted. */
  outdated: boolean;
  onOpen: OpenSource;
  onOverride: (o: Override | undefined) => void;
}) {
  const [editing, setEditing] = useState(false);
  const read = reading(result);
  const found = finding(result, hypothesis, facts);
  const chance = chanceSentence(result);
  const sizing = sizingSentence(result);

  // Client statements tied to this test that no flag has already shown.
  const flagged = new Set(result.flags.map((f) => ("factId" in f ? f.factId : "")));
  const cited = new Set(items.flatMap((i) => i.factIds));
  const related = facts.filter((f) => !flagged.has(f.id) && (f.hypothesisIds.includes(hypothesis.id) || cited.has(f.id)));

  return (
    <SplitRow
      id={`test-${hypothesis.id}`}
      openLabel="See the evidence"
      closeLabel="Hide the evidence"
      head={
        <>
          <ReadingChip read={read} />
          <h3 className="mt-2 text-title font-semibold text-text">{found.headline}</h3>
          <p className="mt-1 text-body text-text-secondary">
            {found.numbers} {found.reason}
          </p>
        </>
      }
      next={<NextStep items={items} showAction outdated={outdated} />}
      nextDetail={<NextDetail items={outdated ? [] : items} allowed={result.allowedActions} />}
      evidence={
        <>
          <section>
            <h4 className={SUBHEAD}>The numbers</h4>
            <NumbersTable client={client} result={result} />
            {(chance || sizing) && (
              <p className="mt-2 text-small text-text">
                {chance} {sizing}
              </p>
            )}
          </section>

          {result.flags.length > 0 && (
            <section>
              <h4 className={SUBHEAD}>What to keep in mind</h4>
              <ul className="mt-1.5 grid gap-2">
                {result.flags.map((flag, i) => (
                  <FlagBlock key={i} flag={flag} result={result} hypothesis={hypothesis} facts={facts} client={client} onOpen={onOpen} />
                ))}
              </ul>
            </section>
          )}

          {related.length > 0 && (
            <section>
              <h4 className={SUBHEAD}>What the client said about this</h4>
              <FactList facts={related} client={client} onOpen={onOpen} />
            </section>
          )}

          <section className="grid gap-3 sm:grid-cols-2">
            <div>
              <h4 className={cn(SUBHEAD, "mb-1.5")}>What the brief bet on</h4>
              <Quote client={client} source={hypothesis.source} onOpen={onOpen} />
            </div>
            <div>
              <h4 className={cn(SUBHEAD, "mb-1.5")}>Which ads were compared</h4>
              <p className="text-small text-text-secondary">{hypothesis.mappingNote}</p>
            </div>
          </section>

          {result.override ? (
            <div className="flex items-start justify-between gap-3 rounded-md border border-border-strong p-3">
              <p className="text-small">
                <span className="inline-flex items-center gap-1 font-medium">
                  <UserRoundCheck size={14} aria-hidden="true" />
                  {OVERRIDE_WORDS[result.override.call]}.
                </span>{" "}
                <span className="text-text-secondary">Your reason: {result.override.reason}</span>
              </p>
              <Button size="sm" variant="ghost" onClick={() => onOverride(undefined)}>
                <Undo2 size={14} aria-hidden="true" />
                Undo
              </Button>
            </div>
          ) : editing ? (
            <OverruleForm
              onCancel={() => setEditing(false)}
              onSave={(o) => {
                setEditing(false);
                onOverride(o);
              }}
            />
          ) : (
            <div>
              <Button size="sm" onClick={() => setEditing(true)}>
                Disagree? Make your own call
              </Button>
            </div>
          )}
        </>
      }
    />
  );
}

/** Something the client asked for that no test covers. Same shape as a test row. */
export function AskRow({
  client,
  item,
  facts,
  otherAds,
  onOpen,
}: {
  client: Client;
  item: PlanItem;
  facts: ClientFact[];
  otherAds: ArmStats[];
  onOpen: OpenSource;
}) {
  const cited = item.factIds.map((id) => facts.find((f) => f.id === id)).filter((f): f is ClientFact => Boolean(f));
  const lead = cited.find((f) => f.kind === "request") ?? cited[0];
  const touched = new Set(cited.flatMap((f) => f.adIds));
  const ads = otherAds.filter((s) => s.adIds.some((id) => touched.has(id)));

  return (
    <SplitRow
      openLabel={cited.length > 0 ? "See what the client said" : "See the detail"}
      closeLabel="Hide the detail"
      head={
        <>
          <Chip tone="accent" icon={<MessageSquareText size={13} aria-hidden="true" />}>
            {lead ? FACT_KIND_LABEL[lead.kind] : "No test behind this"}
          </Chip>
          <h3 className="mt-2 text-title font-semibold text-text">{lead ? lead.summary : item.title}</h3>
          {ads.map((s) => (
            <p key={s.adIds.join()} className="mt-1 text-body text-text-secondary">
              Last round {adSentence(s, client.targetCpa)}
            </p>
          ))}
        </>
      }
      next={<NextStep items={[item]} showAction={false} />}
      nextDetail={<NextDetail items={[item]} />}
      evidence={
        cited.length > 0 ? (
          <section>
            <h4 className={SUBHEAD}>From the call notes</h4>
            <FactList facts={cited} client={client} onOpen={onOpen} />
          </section>
        ) : (
          <p className="text-small text-text-secondary">The plan added this without citing anything the client said.</p>
        )
      }
    />
  );
}
