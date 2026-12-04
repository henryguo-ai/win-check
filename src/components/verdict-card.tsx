"use client";

import {
  ArrowLeftRight,
  Ban,
  CircleCheck,
  CircleHelp,
  CircleSlash,
  Equal,
  TriangleAlert,
  Undo2,
  UserRoundCheck,
} from "lucide-react";
import { useState } from "react";
import type { Client, ClientFact, Flag, Hypothesis, HypothesisResult, Override, OverrideCall } from "@/lib/types";
import {
  chanceSentence,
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
import { ActionChip } from "./action-chip";
import { Quote, type OpenSource } from "./quote";
import { axisMax, MARK_WIDTH, RangeAxis, RangeMark } from "./range-mark";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Chip } from "./ui/chip";

const READING_ICON: Record<Reading["key"], typeof CircleCheck> = {
  held_up: CircleCheck,
  other_way: ArrowLeftRight,
  blocked: Ban,
  not_clean: TriangleAlert,
  same: Equal,
  thin: CircleHelp,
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

const OVERRIDE_OPTIONS: { call: OverrideCall; label: string; help: string }[] = [
  { call: "treat_as_proven", label: "Treat it as proven", help: "You know something the numbers do not. The side in front becomes the winner." },
  { call: "treat_as_unproven", label: "Treat it as not proven", help: "You do not trust this result. It goes back to retest or stop." },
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
  const ready = reason.trim().length >= 4;

  return (
    <form
      className="mt-3 rounded-md border border-border-strong p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSave({ call, reason: reason.trim() });
      }}
    >
      <fieldset>
        <legend className="text-small font-medium">Overrule this verdict</legend>
        <div className="mt-2 grid gap-1.5">
          {OVERRIDE_OPTIONS.map((o) => (
            <label key={o.call} className="flex cursor-pointer items-start gap-2 text-small">
              <input
                type="radio"
                name="call"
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
      <label className="mt-3 block text-small font-medium" htmlFor="overrule-reason">
        Why? This goes on the plan next to your call.
      </label>
      <input
        id="overrule-reason"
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

export function VerdictCard({
  index,
  client,
  hypothesis,
  result,
  facts,
  onOpen,
  onOverride,
}: {
  index: number;
  client: Client;
  hypothesis: Hypothesis;
  result: HypothesisResult;
  facts: ClientFact[];
  onOpen: OpenSource;
  onOverride: (o: Override | undefined) => void;
}) {
  const [editing, setEditing] = useState(false);
  const read = reading(result);
  const max = axisMax(result.a, result.b, client.targetCpa);
  const chance = chanceSentence(result);
  const sizing = sizingSentence(result);
  const rangeCap = client.targetCpa * 10;

  const rows = [
    { stats: result.a, expected: true },
    { stats: result.b, expected: false },
  ];

  return (
    <Card id={`test-${hypothesis.id}`} className="scroll-mt-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-label font-medium tracking-[0.02em] text-text-muted">TEST {index + 1}</p>
        <ReadingChip read={read} />
      </div>
      <h3 className="mt-1 text-title font-semibold">{read.headline}</h3>
      <p className="mt-1 text-body text-text-secondary">The bet: {hypothesis.statement}</p>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-small">
          <thead>
            <tr className="border-b border-border text-left text-label text-text-muted">
              <th scope="col" className="w-[30%] py-1.5 pr-3 font-medium">
                Side
              </th>
              <th scope="col" className="px-3 py-1.5 text-right font-medium">
                Spend
              </th>
              <th scope="col" className="px-3 py-1.5 text-right font-medium">
                Purchases
              </th>
              <th scope="col" className="px-3 py-1.5 text-right font-medium">
                Cost per purchase
              </th>
              <th scope="col" className="px-3 py-1.5 font-medium" style={{ width: MARK_WIDTH + 24 }}>
                Likely range, lower is better
              </th>
              <th scope="col" className="py-1.5 pl-3 font-medium">
                Against target
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ stats, expected }) => (
              <tr key={stats.label} className="border-b border-border align-middle">
                <th scope="row" className="py-2 pr-3 text-left font-normal">
                  <span className="font-medium text-text">{stats.label}</span>
                  {expected && (
                    <span className="ml-1.5 rounded-sm border border-border px-1 text-label whitespace-nowrap text-text-muted">
                      picked to win
                    </span>
                  )}
                  <span className="block text-label text-text-muted">{stats.adIds.join(" · ") || "no ads"}</span>
                </th>
                <td className="num px-3 py-2 text-right">{money(stats.spend)}</td>
                <td className="num px-3 py-2 text-right">{int(stats.purchases)}</td>
                <td className="px-3 py-2 text-right">
                  <span className="num font-medium text-text">{money(stats.cpa)}</span>
                  {stats.cpaLow !== null && (
                    <span className="block text-label whitespace-nowrap text-text-muted tabular-nums">
                      {money(stats.cpaLow)} to {stats.cpaHigh === null || stats.cpaHigh > rangeCap ? `${money(rangeCap)}+` : money(stats.cpaHigh)}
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
              <td colSpan={4} />
              <td className="px-3 pt-0.5">
                <RangeAxis target={client.targetCpa} max={max} />
              </td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>

      {(chance || sizing) && (
        <p className="mt-2 text-body text-text">
          {chance} {sizing}
        </p>
      )}

      {result.flags.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {result.flags.map((flag, i) => (
            <FlagBlock key={i} flag={flag} result={result} hypothesis={hypothesis} facts={facts} client={client} onOpen={onOpen} />
          ))}
        </ul>
      )}

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-label font-medium text-text-muted">Where the bet comes from</p>
          <Quote client={client} source={hypothesis.source} onOpen={onOpen} />
        </div>
        <div>
          <p className="mb-1 text-label font-medium text-text-muted">How the ads were matched to sides</p>
          <p className="text-small text-text-secondary">{hypothesis.mappingNote}</p>
        </div>
      </div>

      {result.override && (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-md border border-border-strong p-3">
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
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <p className="flex flex-wrap items-center gap-1.5 text-small text-text-secondary">
          The evidence allows:
          {result.allowedActions.map((a) => (
            <ActionChip key={a} action={a} />
          ))}
        </p>
        {!result.override && !editing && (
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
            Overrule
          </Button>
        )}
      </div>

      {editing && (
        <OverruleForm
          onCancel={() => setEditing(false)}
          onSave={(o) => {
            setEditing(false);
            onOverride(o);
          }}
        />
      )}
    </Card>
  );
}
