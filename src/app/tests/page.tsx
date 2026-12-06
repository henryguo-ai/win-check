import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { TestsBoard } from "@/components/tests-board";
import { EXAM_CLIENT_ID, PLANTED, RUNS_PER_CASE } from "@/data/expected";

export const metadata: Metadata = { title: "How Win Check is tested" };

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

const NOTES = [
  ["What counts as right", "The verdict, the next step and the reason all have to match the answer, on every run."],
  [
    "Why practice and exam",
    "I wrote the cases, so a prompt adjusted until it passes them proves little. The prompt may be adjusted on two clients only. The third is run once, after the prompt stops changing.",
  ],
  [`Why ${RUNS_PER_CASE} runs`, "The AI can read the same call notes differently on two runs. A case that flips does not count."],
];

const EXAM_CASES = PLANTED.filter((p) => p.clientId === EXAM_CLIENT_ID).length;
const EYEBROW = "text-small font-medium text-accent";

export default function TestsPage() {
  return (
    <main className="mx-auto max-w-[1040px] px-5 pt-4 pb-20 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-border pb-3">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <Link href="/" className="text-lead font-medium tracking-[-0.01em] text-text">
            Win Check
          </Link>
          <span className="text-small text-text-muted">A prototype for creative strategists</span>
        </p>
        <Link href="/" className="inline-flex items-center gap-1 text-small font-medium text-accent hover:underline">
          <ArrowLeft size={14} aria-hidden="true" className="self-center" />
          Back to the tool
        </Link>
      </div>

      <header className="mt-7">
        <p className={EYEBROW}>How it is tested</p>
        <h1 className="mt-1 text-display font-normal tracking-[-0.025em] text-text sm:text-hero">
          {PLANTED.length} cases with known answers. The AI has to get each one right {RUNS_PER_CASE} times out of{" "}
          {RUNS_PER_CASE}.
        </h1>
        <p className="mt-3 max-w-[760px] text-title text-text-secondary">
          The cases are planted in the sample data. Some are wins that are not real: a &quot;2x win&quot; on 16 purchases, a
          result that rode a promotion, a winner the client&apos;s lawyers banned a week later. Others are real wins the tool
          must not throw out.
        </p>
      </header>

      <TestsBoard>
        <dl className="mt-5 grid gap-x-8 gap-y-4 md:grid-cols-3">
          {NOTES.map(([name, what]) => (
            <div key={name}>
              <dt className="text-body font-medium text-text">{name}</dt>
              <dd className="mt-0.5 text-small text-text-secondary">{what}</dd>
            </div>
          ))}
        </dl>
      </TestsBoard>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="checks-title">
          <h2 id="checks-title" className={EYEBROW}>
            Checks that run on everything the AI returns
          </h2>
          <dl className="mt-2 grid gap-2.5 rounded-lg bg-surface-muted p-4 text-small">
            {CHECKS.map(([name, what]) => (
              <div key={name} className="grid grid-cols-[92px_1fr] gap-3">
                <dt className="font-medium text-text">{name}</dt>
                <dd className="text-text-secondary">{what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="gaps-title">
          <h2 id="gaps-title" className={EYEBROW}>
            What is not tested yet
          </h2>
          <ul className="mt-2 grid list-disc gap-2 rounded-lg bg-surface-muted p-4 pl-8 text-small text-text-secondary">
            <li>
              {PLANTED.length} cases is a small test set, and the exam is {EXAM_CASES} of them. A clean score shows the method
              works on these cases. It is not a pass rate anyone should quote.
            </li>
            <li>I wrote the cases and the answers. Nobody at an agency has checked that these are the mistakes that cost them.</li>
            <li>
              {RUNS_PER_CASE} runs catch a reading that flips. They do not say how often it flips over a hundred runs.
            </li>
            <li>
              The plan&apos;s wording is checked for numbers and allowed actions. Whether it is a plan a strategist would sign
              is still judged by reading it.
            </li>
            <li>
              Real briefs and call notes are messier than these. The sample briefs name the ads on each side of a test, and the
              call notes are short written notes. A brief that only lists concepts, or a full recorder transcript, has not been
              tried.
            </li>
            <li>The code has its own 15 unit tests, run with npm test. They are not shown on this page.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
