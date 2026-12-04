"use client";

import type { ArmStats, Client, ClientFact } from "@/lib/types";
import { FACT_GROUP_TITLE, int, money, TARGET_SHORT } from "@/lib/words";
import { Quote, type OpenSource } from "./quote";
import { axisMax, RangeAxis, RangeMark } from "./range-mark";
import { Card, SectionTitle } from "./ui/card";

const ORDER: ClientFact["kind"][] = ["constraint", "context_event", "request", "belief"];

export function FactsPanel({ client, facts, onOpen }: { client: Client; facts: ClientFact[]; onOpen: OpenSource }) {
  if (facts.length === 0) return null;
  return (
    <section aria-labelledby="facts-title">
      <SectionTitle id="facts-title">What the client said that the next round has to account for</SectionTitle>
      <div className="mt-3 grid gap-3">
        {ORDER.map((kind) => {
          const group = facts.filter((f) => f.kind === kind);
          if (group.length === 0) return null;
          return (
            <Card key={kind}>
              <h3 className="text-small font-semibold">{FACT_GROUP_TITLE[kind]}</h3>
              <ul className="mt-2 grid gap-3">
                {group.map((f) => (
                  <li key={f.id} className="grid gap-1.5 sm:grid-cols-2 sm:gap-3">
                    <div>
                      <p className="text-body text-text">{f.summary}</p>
                      <p className="text-small text-text-secondary">{f.why}</p>
                      {f.adIds.length > 0 && <p className="text-label text-text-muted">Touches {f.adIds.join(" · ")}</p>}
                    </div>
                    <Quote client={client} source={f.source} onOpen={onOpen} className="self-start" />
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export function OtherAds({ client, ads }: { client: Client; ads: ArmStats[] }) {
  if (ads.length === 0) return null;
  return (
    <section aria-labelledby="other-title">
      <SectionTitle id="other-title">Ads that ran outside any test</SectionTitle>
      <Card className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-small">
          <thead>
            <tr className="border-b border-border text-left text-label text-text-muted">
              <th scope="col" className="py-1.5 pr-3 font-medium">Ad</th>
              <th scope="col" className="px-3 py-1.5 text-right font-medium">Spend</th>
              <th scope="col" className="px-3 py-1.5 text-right font-medium">Purchases</th>
              <th scope="col" className="px-3 py-1.5 text-right font-medium">Cost per purchase</th>
              <th scope="col" className="px-3 py-1.5 font-medium">Likely range, lower is better</th>
              <th scope="col" className="py-1.5 pl-3 font-medium">Against target</th>
            </tr>
          </thead>
          <tbody>
            {ads.map((s) => {
              const max = axisMax(s, s, client.targetCpa);
              return (
                <tr key={s.adIds[0]} className="align-middle">
                  <th scope="row" className="py-2 pr-3 text-left font-normal">
                    <span className="font-medium">{s.label}</span>
                    <span className="block text-label text-text-muted">{s.adIds.join(" · ")}</span>
                  </th>
                  <td className="num px-3 py-2 text-right">{money(s.spend)}</td>
                  <td className="num px-3 py-2 text-right">{int(s.purchases)}</td>
                  <td className="px-3 py-2 text-right">
                    <span className="num font-medium">{money(s.cpa)}</span>
                    <span className="block text-label whitespace-nowrap text-text-muted tabular-nums">
                      {money(s.cpaLow)} to {money(s.cpaHigh)}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <RangeMark stats={s} target={client.targetCpa} max={max} />
                    <RangeAxis target={client.targetCpa} max={max} />
                  </td>
                  <td className="py-2 pl-3 whitespace-nowrap text-text-secondary">{TARGET_SHORT[s.targetStatus]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </section>
  );
}
