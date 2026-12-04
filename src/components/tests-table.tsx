"use client";

import { CircleCheck, CircleX, LoaderCircle, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { evaluate, type PlantedResult } from "@/data/expected";
import { checkExtraction } from "@/lib/checks";
import type { Client, Extraction } from "@/lib/types";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

function Mark({ pass }: { pass: boolean }) {
  return pass ? (
    <span className="inline-flex items-center gap-1 text-good">
      <CircleCheck size={15} aria-hidden="true" /> Caught
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-critical">
      <CircleX size={15} aria-hidden="true" /> Missed
    </span>
  );
}

type ModelRun = { results: PlantedResult[]; quotes: { passed: number; total: number }; label: string };

function score(client: Client, extraction: Extraction, label: string): ModelRun {
  const quotes = checkExtraction(client, extraction).find((c) => c.id === "quotes");
  return {
    results: evaluate(client, extraction),
    quotes: { passed: quotes?.passed ?? 0, total: quotes?.total ?? 0 },
    label,
  };
}

export function TestsTable({
  client,
  reference,
  saved,
}: {
  client: Client;
  reference: Extraction;
  saved: { extraction: Extraction; model: string } | null;
}) {
  const key = evaluate(client, reference);
  const [run, setRun] = useState<ModelRun | null>(saved ? score(client, saved.extraction, `Saved run, ${saved.model}`) : null);
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null });
  const [live, setLive] = useState(false);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => setLive(Boolean(s.live)))
      .catch(() => setLive(false));
  }, []);

  async function runModel() {
    setState({ busy: true, error: null });
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId: client.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "The run failed.");
      setRun(score(client, data.extraction, `Run just now, ${data.meta.model}`));
      setState({ busy: false, error: null });
    } catch (err) {
      setState({ busy: false, error: err instanceof Error ? err.message : "The run failed." });
    }
  }

  const keyPassed = key.filter((k) => k.outcome.pass).length;
  const runPassed = run ? run.results.filter((k) => k.outcome.pass).length : 0;

  return (
    <Card className="overflow-x-auto">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-title font-semibold">{client.name}</h3>
          <p className="text-small text-text-secondary">
            {client.stage}. Counting on the answer key:{" "}
            <span className="font-medium text-text tabular-nums">
              {keyPassed} of {key.length}
            </span>{" "}
            caught.{" "}
            {run ? (
              <>
                Model reading ({run.label}):{" "}
                <span className="font-medium text-text tabular-nums">
                  {runPassed} of {run.results.length}
                </span>{" "}
                caught,{" "}
                <span className="font-medium text-text tabular-nums">
                  {run.quotes.passed} of {run.quotes.total}
                </span>{" "}
                quotes word for word.
              </>
            ) : (
              "Model reading: not run yet."
            )}
          </p>
        </div>
        {live && (
          <Button size="sm" onClick={runModel} disabled={state.busy}>
            {state.busy ? <LoaderCircle size={14} className="animate-spin" aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            {state.busy ? "The model is reading" : "Run the model on this client"}
          </Button>
        )}
      </div>
      {state.error && (
        <p role="alert" className="mt-2 rounded-md bg-critical-soft p-2 text-small text-critical">
          {state.error}
        </p>
      )}

      <table className="mt-3 w-full min-w-[860px] border-collapse text-small">
        <thead>
          <tr className="border-b border-border text-left text-label text-text-muted">
            <th scope="col" className="w-[26%] py-1.5 pr-3 font-medium">What is in the data</th>
            <th scope="col" className="w-[22%] px-3 py-1.5 font-medium">The mistake it invites</th>
            <th scope="col" className="w-[20%] px-3 py-1.5 font-medium">What the tool should say</th>
            <th scope="col" className="w-[10%] px-3 py-1.5 font-medium">Counting</th>
            <th scope="col" className="py-1.5 pl-3 font-medium">Model reading</th>
          </tr>
        </thead>
        <tbody>
          {key.map(({ planted, outcome }, i) => {
            const model = run?.results[i];
            return (
              <tr key={planted.id} className="border-b border-border align-top last:border-b-0">
                <td className="py-2 pr-3 text-text">{planted.situation}</td>
                <td className="px-3 py-2 text-text-secondary">{planted.trap}</td>
                <td className="px-3 py-2 text-text-secondary">{planted.expected}</td>
                <td className="px-3 py-2">
                  <Mark pass={outcome.pass} />
                </td>
                <td className="py-2 pl-3">
                  {model ? (
                    <>
                      <Mark pass={model.outcome.pass} />
                      <span className="block text-label text-text-muted">{model.outcome.got}</span>
                    </>
                  ) : (
                    <span className="text-text-muted">Not run yet</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
