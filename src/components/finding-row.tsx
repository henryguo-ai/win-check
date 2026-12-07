"use client";

import {
  ArrowUp,
  BarChart3,
  Ban,
  ChevronDown,
  CircleCheck,
  CircleHelp,
  CircleMinus,
  CircleSlash,
  CircleX,
  Equal,
  Lightbulb,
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
import type { LineCost } from "@/lib/money";
import {
  ACTION_LABEL,
  adSentence,
  cap,
  chanceSentence,
  CHECK_NAMES,
  checkSays,
  orList,
  checksFor,
  type CheckState,
  FACT_KIND_LABEL,
  finding,
  FLAG_TITLE,
  flagSentence,
  hookSentence,
  int,
  money,
  readTimeSentence,
  shortReason,
  reading,
  type Reading,
  sizingSentence,
  solidLines,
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
  check_rule: CircleHelp,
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
    <Chip tone={read.tone} size="md" icon={<Icon size={15} aria-hidden="true" />}>
      {read.label}
    </Chip>
  );
}

const SUBHEAD = "text-label font-medium text-text-muted";

const FAIL_TONE: Record<Reading["tone"], string> = {
  good: "text-serious",
  caution: "text-caution",
  serious: "text-serious",
  neutral: "text-text",
  accent: "text-text",
};

/** The three checks as three marks. A reader sees which one a test failed without opening anything. */
function ChecksLine({ states, tone }: { states: [CheckState, CheckState, CheckState]; tone: Reading["tone"] }) {
  return (
    <ul aria-label="The three checks" className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {states.map((state, i) => {
        const Icon = state === "pass" ? CircleCheck : state === "fail" ? CircleX : state === "look" ? CircleHelp : CircleMinus;
        return (
          <li
            key={CHECK_NAMES[i]}
            className={cn(
              "inline-flex items-center gap-1 text-small",
              state === "pass" && "text-text-secondary",
              state === "fail" && cn("font-medium", FAIL_TONE[tone]),
              state === "look" && "font-medium text-caution",
              state === "na" && "text-text-muted",
            )}
          >
            <Icon size={15} aria-hidden="true" className={cn("shrink-0", state === "pass" && "text-good")} />
            {checkSays(i as 0 | 1 | 2, state)}
            <span className="sr-only">
              {state === "pass" ? ": passed" : state === "fail" ? ": failed" : state === "look" ? ": check a client rule" : ": nothing to check"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * One line of the plan. The number of ads, what to make, how solid the reason
 * is, and the reason in a sentence. Everything else stays shut until asked for.
 */
function PlanRow({
  id,
  slots,
  unit,
  title,
  chip,
  figures,
  reason,
  notes,
  tag,
  openLabel,
  closeLabel,
  children,
}: {
  id?: string;
  /** Null when no step has been drafted for this line yet. */
  slots: number | null;
  /** The word under the number. Default "ad" or "ads". A rerun of last round's ads says "rerun": it needs money, not a shoot. */
  unit?: string;
  title: string;
  chip: ReactNode;
  /** The two costs and the three checks. Lines with no test behind them have none. */
  figures?: ReactNode;
  reason: ReactNode;
  notes?: ReactNode;
  /** A small label above the title, such as the pointer back to the example. */
  tag?: ReactNode;
  openLabel: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  return (
    <li id={id} className="flex scroll-mt-4 gap-4 px-4 py-5 sm:gap-6 sm:px-6">
      <p className={cn("w-12 shrink-0 text-center sm:w-14", slots ? "text-text" : "text-text-muted")}>
        <span className="block text-display font-medium tracking-[-0.02em] tabular-nums">{slots === null ? "\u2013" : slots}</span>
        <span className="block text-label text-text-muted">{unit ?? (slots === 1 ? "ad" : "ads")}</span>
      </p>
      <div className="min-w-0 flex-1">
        {tag}
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <h3 className="text-title font-medium tracking-[-0.01em] text-text">{title}</h3>
          {chip}
        </div>
        {figures && <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1.5">{figures}</div>}
        <p className="mt-2 max-w-[72ch] text-body text-text-secondary">{reason}</p>
        {notes}
        {openLabel && (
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
        )}
        {open && children && (
          <div id={panel} className="mt-2 grid gap-4 border-t border-border pt-4">
            {children}
          </div>
        )}
      </div>
    </li>
  );
}

/** The step as the plan wrote it out: what to make, and the plan's own reasoning. */
function StepDetail({ item, allowed }: { item: PlanItem | null; allowed?: HypothesisResult["allowedActions"] }) {
  if (!item && !allowed?.length) return null;
  return (
    <section className="rounded-md bg-surface-muted p-3">
      {item && (
        <dl className="grid gap-2 text-small">
          <div>
            <dt className={SUBHEAD}>What to make</dt>
            <dd className="text-text">{item.whatToMake}</dd>
          </div>
          <div>
            <dt className={SUBHEAD}>Why</dt>
            <dd className="text-text-secondary">{item.why}</dd>
          </div>
        </dl>
      )}
      {allowed && allowed.length > 0 && (
        <p className={cn("text-label text-text-muted", item && "mt-2")}>
          Next steps the evidence allows: {orList(allowed.map((a) => ACTION_LABEL[a].toLowerCase()))}.
        </p>
      )}
    </section>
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

/** A line of the plan that rests on a test from the last round. */
export function TestRow({
  client,
  hypothesis,
  result,
  facts,
  item,
  cost,
  platformSays = null,
  isExample = false,
  outdated,
  onOpen,
  onOverride,
}: {
  client: Client;
  hypothesis: Hypothesis;
  result: HypothesisResult;
  facts: ClientFact[];
  /** Null when the plan has no step for this test yet. */
  item: PlanItem | null;
  /** New ads and spend for this line, from code. Null when there is no step. */
  cost: LineCost | null;
  /** Set when the ad platform alone would do something else here: what it would do. */
  platformSays?: string | null;
  /** This is the test the page opens with, told above the plan. */
  isExample?: boolean;
  /** The strategist changed their call on this test after the step was drafted. */
  outdated: boolean;
  onOpen: OpenSource;
  onOverride: (o: Override | undefined) => void;
}) {
  const [editing, setEditing] = useState(false);
  const read = reading(result);
  const found = finding(result, hypothesis, facts);
  const chance = chanceSentence(result);
  const sizing = sizingSentence(result);
  const solid = solidLines(result, hypothesis);
  const rerun = cost && cost.rerunAds.length > 0 ? cost.rerunAds.length : 0;
  const readTime = readTimeSentence(client, result);
  const hook = hookSentence(client, result, hypothesis);

  // Client statements tied to this test that no flag has already shown.
  const flagged = new Set(result.flags.map((f) => ("factId" in f ? f.factId : "")));
  const cited = new Set(item?.factIds ?? []);
  const related = facts.filter((f) => !flagged.has(f.id) && (f.hypothesisIds.includes(hypothesis.id) || cited.has(f.id)));

  return (
    <PlanRow
      id={`test-${hypothesis.id}`}
      slots={item ? (rerun > 0 ? rerun : item.slots) : null}
      unit={rerun > 0 ? "rerun" : undefined}
      title={item ? item.title : "No step drafted for this test yet"}
      chip={<ReadingChip read={read} />}
      tag={
        isExample ? (
          <a href="#case-title" className="mb-1 inline-flex items-center gap-1 text-label font-medium text-accent hover:underline">
            <ArrowUp size={13} aria-hidden="true" />
            The example above
          </a>
        ) : null
      }
      figures={<ChecksLine states={checksFor(result)} tone={read.tone} />}
      reason={
        <>
          {found.headline} {shortReason(result, item?.action)}
        </>
      }
      notes={
        <>
          {platformSays && (
            <p className="mt-1.5 flex items-start gap-1.5 text-small text-text-secondary">
              <BarChart3 size={14} className="mt-0.5 shrink-0 text-text-muted" aria-hidden="true" />
              <span>
                The ad platform alone would say: <span className="text-text">{platformSays.charAt(0).toLowerCase() + platformSays.slice(1)}</span>
              </span>
            </p>
          )}
          {outdated ? (
            <p className="mt-1.5 flex items-start gap-1 text-small text-caution">
              <UserRoundCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              This step was written before your call. It needs a redraft.
            </p>
          ) : item?.changedFrom ? (
            <p className="mt-1.5 flex items-start gap-1 text-small text-caution">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              The draft said &quot;{ACTION_LABEL[item.changedFrom].toLowerCase()}&quot;. The evidence doesn&apos;t allow that, so the
              checks changed it to &quot;{ACTION_LABEL[item.action].toLowerCase()}&quot;.
            </p>
          ) : null}
        </>
      }
      openLabel="See the evidence"
      closeLabel="Hide the evidence"
    >
      <StepDetail item={outdated ? null : item} allowed={result.allowedActions} />

      <section>
        <h4 className={SUBHEAD}>The numbers</h4>
        <NumbersTable client={client} result={result} />
        {(chance || sizing || readTime) && (
          <p className="mt-2 text-small text-text">
            {read.key === "held_up" || read.key === "other_way" ? found.reason : chance} {sizing} {readTime}
          </p>
        )}
        {hook && <p className="mt-1.5 text-small text-text-secondary">{hook}</p>}
        {solid.length > 0 && (
          <ul className="mt-2 grid list-disc gap-1 pl-4 text-small text-text-secondary">
            {solid.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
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
    </PlanRow>
  );
}

/** A line of the plan that comes from something the client asked for, with no test behind it. */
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
    <PlanRow
      slots={item.slots}
      title={item.title}
      chip={
        <Chip tone="accent" size="md" icon={<MessageSquareText size={15} aria-hidden="true" />}>
          {lead ? FACT_KIND_LABEL[lead.kind] : "No test behind this"}
        </Chip>
      }
      figures={
        ads.length > 0 ? (
          <>
            {ads.map((s) => (
              <p key={s.adIds.join()} className="text-small text-text-muted" title={`Last round ${adSentence(s, client.targetCpa)}`}>
                <span className="mr-1.5 text-title font-medium tabular-nums text-text">{money(s.cpa)}</span>
                per purchase for {s.adIds.join(", ")} last round
                {s.cpaLow !== null && s.cpaHigh !== null ? `, likely ${money(s.cpaLow)} to ${money(s.cpaHigh)}` : ""}. Target{" "}
                {money(client.targetCpa)}.
              </p>
            ))}
          </>
        ) : undefined
      }
      reason={lead ? lead.summary : "The plan added this without citing a test or anything the client said."}
      openLabel={cited.length > 0 ? "See what the client said" : "See the detail"}
      closeLabel="Hide the detail"
    >
      <StepDetail item={item} />
      {cited.length > 0 && (
        <section>
          <h4 className={SUBHEAD}>From the call notes</h4>
          <FactList facts={cited} client={client} onOpen={onOpen} />
        </section>
      )}
    </PlanRow>
  );
}

/** Slots no test or client ask fills. Code counts them. It never writes what goes in them. */
export function OpenRow({ count, fundable, roundLabel }: { count: number; fundable: number | null; roundLabel: string }) {
  return (
    <PlanRow
      slots={count}
      unit="open"
      title="Open for new ideas"
      chip={
        <Chip tone="neutral" size="md" icon={<Lightbulb size={15} aria-hidden="true" />}>
          Not drafted
        </Chip>
      }
      reason={
        <>
          No test and no client ask fills {count === 1 ? "this slot" : "these slots"}. Win Check reads the evidence. The new concepts are
          the strategist&apos;s call.
          {fundable === 0
            ? ` At ${roundLabel}'s budget there is no money left for them.`
            : fundable !== null && fundable < count
              ? ` At ${roundLabel}'s budget, ${fundable} of them can be paid for.`
              : ""}
        </>
      }
      openLabel=""
      closeLabel=""
    >
      {null}
    </PlanRow>
  );
}
