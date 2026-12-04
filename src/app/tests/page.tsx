import type { Metadata } from "next";
import Link from "next/link";
import { TestsTable } from "@/components/tests-table";
import { Card, SectionTitle } from "@/components/ui/card";
import { CLIENTS } from "@/data/clients";
import { evaluate, PLANTED } from "@/data/expected";
import { REFERENCE } from "@/data/reference";
import { SAVED } from "@/data/saved";

export const metadata: Metadata = { title: "How Next Round is tested" };

const CHECKS = [
  ["Quotes", "Every quote the AI gives is searched for in the document it cites. A paraphrase fails."],
  ["References", "Every ad and test the AI points at has to exist in the data."],
  ["Sides", "Every test needs two sides, with no ad on both."],
  ["Dates", "Dates on promotions, stockouts and tracking faults have to be real dates in the right order."],
  ["Actions", "Each line of the plan may only use a step the evidence allows. Anything else is changed and marked."],
  ["Coverage", "Every test from the last round gets a decision in the plan."],
  ["Budget", "The plan cannot use more ads than the team can make."],
  ["Numbers", "Every dollar figure, percentage and count in the plan has to appear in the results or the documents."],
];

export default function TestsPage() {
  const caught = (rows: { outcome: { pass: boolean } }[]) => rows.filter((r) => r.outcome.pass).length;
  const keyCaught = CLIENTS.reduce(
    (n, c) => n + caught(evaluate(c, REFERENCE[c.id])),
    0,
  );
  const savedClients = CLIENTS.filter((c) => SAVED[c.id]);
  const savedTotal = savedClients.reduce((n, c) => n + PLANTED.filter((p) => p.clientId === c.id).length, 0);
  const savedCaught = savedClients.reduce(
    (n, c) => n + caught(evaluate(c, SAVED[c.id].extraction)),
    0,
  );

  return (
    <main className="mx-auto max-w-[1120px] px-4 pt-6 pb-16 sm:px-6">
      <Link href="/" className="text-small text-accent hover:underline">
        Back to the tool
      </Link>
      <h1 className="mt-2 text-display font-semibold tracking-[-0.01em]">How this is tested</h1>
      <p className="mt-2 max-w-[760px] text-body text-text">
        <span className="font-semibold tabular-nums">
          {keyCaught} of {PLANTED.length}
        </span>{" "}
        planted traps caught by the counting code, given a correct reading.{" "}
        {savedTotal > 0 ? (
          <>
            <span className="font-semibold tabular-nums">
              {savedCaught} of {savedTotal}
            </span>{" "}
            caught by the AI&apos;s own reading on its last saved run.
          </>
        ) : (
          "The AI's own reading has not been run on this copy yet."
        )}
      </p>
      <div className="mt-2 grid max-w-[760px] gap-2 text-body text-text-secondary">
        <p>
          The sample data is not random. Each of the three clients has situations planted in it that a quick reading gets
          wrong: a winner the client&apos;s lawyers banned a week later, a result that rode a promotion, a &quot;2x
          win&quot; on 16 purchases. There are {PLANTED.length} of them. The tool passes only if it catches every one.
        </p>
        <p>
          Two things are tested apart, because they fail in different ways. <strong className="font-semibold text-text">Counting</strong>{" "}
          is code: given a correct reading of the documents, does it reach the right verdict? That runs against a
          hand-written answer key. <strong className="font-semibold text-text">Reading</strong> is the AI: does it
          find the same tests, put the same ads on each side, and pull the same rules and dates out of the call notes?
          That runs the AI, then pushes what it read through the same counting code.
        </p>
      </div>

      <div className="mt-6 grid gap-3">
        {CLIENTS.map((c) => (
          <TestsTable
            key={c.id}
            client={c}
            reference={REFERENCE[c.id]}
            saved={SAVED[c.id] ? { extraction: SAVED[c.id].extraction, model: SAVED[c.id].meta.model } : null}
          />
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="checks-title">
          <SectionTitle id="checks-title">Checks that run on everything the AI returns</SectionTitle>
          <Card className="mt-3">
            <dl className="grid gap-2 text-small">
              {CHECKS.map(([name, what]) => (
                <div key={name} className="grid grid-cols-[92px_1fr] gap-3">
                  <dt className="font-medium text-text">{name}</dt>
                  <dd className="text-text-secondary">{what}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </section>

        <section aria-labelledby="gaps-title">
          <SectionTitle id="gaps-title">What is not tested yet</SectionTitle>
          <Card className="mt-3">
            <ul className="grid list-disc gap-1.5 pl-4 text-small text-text-secondary">
              <li>Three clients is a small test set. It shows the method, not a pass rate anyone should quote.</li>
              <li>
                The plan&apos;s wording is checked for numbers and allowed actions. Whether it is a plan a strategist
                would sign is still judged by reading it.
              </li>
              <li>The same client run twice can read slightly differently. Run-to-run variation has not been measured.</li>
              <li>Real briefs and call notes are messier than these. The sample was written to be realistic, not copied from a client.</li>
              <li>The counting code has its own 13 unit tests, run with npm test. They are not shown on this page.</li>
            </ul>
          </Card>
        </section>
      </div>
    </main>
  );
}
