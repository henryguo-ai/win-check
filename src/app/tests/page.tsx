import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { TestsBoard } from "@/components/tests-board";
import { scoreControls, testsOnlyScore } from "@/data/controls";
import { EXAM_CLIENT_ID, PLANTED, RUNS_PER_CASE } from "@/data/expected";

export const metadata: Metadata = { title: "How Win Check is tested" };

const CHECKS = [
  ["Quotes", "Every quote the agent gives is searched for in the document it cites. A paraphrase fails."],
  ["References", "Every ad and test the agent points at has to exist in the data."],
  ["Sides", "Every test needs two sides, with no ad on both."],
  ["Dates", "Dates on promotions, stockouts and tracking faults have to be real dates in the right order."],
  ["Actions", "Each line of the plan may only use a step the evidence allows. Anything else is changed and marked."],
  ["Coverage", "Every test from the last round gets a decision in the plan."],
  ["Slots", "The plan cannot use more ad slots than the next round has. A rerun takes a slot too."],
  ["Numbers", "Every dollar figure, percentage and count in the plan has to appear in the results or the documents."],
];

const NOTES = [
  [
    "What counts as right",
    "The verdict, the next step and the reason all have to match the answer, on every run. A run with a paraphrased quote, a made-up ad or an extra test counts as wrong on every case.",
  ],
  [
    "Why practice and exam",
    "I wrote the cases, so a prompt adjusted until it passes them proves little. The prompt may be adjusted on two clients only. The third is run once, after the prompt stops changing.",
  ],
  [`Why ${RUNS_PER_CASE} runs`, "The agent can read the same call notes differently on two runs. A case that flips does not count."],
];

const EXAM_CASES = PLANTED.filter((p) => p.clientId === EXAM_CLIENT_ID).length;
// Computed when the page builds, from the saved runs. Nothing here is typed in by hand.
const CONTROLS = scoreControls();
const CAUGHT = CONTROLS.filter((c) => c.failedCases.length > 0);
const SLIPPED = CONTROLS.filter((c) => c.failedCases.length === 0);
const FLOOR = testsOnlyScore();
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
          {PLANTED.length} cases with known answers. The agent has to get each one right {RUNS_PER_CASE} times out of{" "}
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

      <section aria-labelledby="controls-title" className="mt-12">
        <h2 id="controls-title" className={EYEBROW}>
          Can the scoring fail?
        </h2>
        <p className="mt-1 max-w-[760px] text-body text-text-secondary">
          A score that never fails proves little. So I took the agent&apos;s saved readings, broke one of the three runs by
          hand in one way at a time, and scored them like the real runs. These broken readings are mine. They are not agent
          output. This check made me tighten the scoring on Dec 5: a run that fails any check now counts as wrong on every
          case. The saved agent runs still score {PLANTED.length} of {PLANTED.length}.
        </p>
        <p className="mt-3 text-title text-text">
          {CAUGHT.length} of {CONTROLS.length} broken readings fail. {SLIPPED.length} still pass.
        </p>
        <ul className="mt-2 grid gap-1 rounded-lg bg-surface-muted p-4 text-small sm:grid-cols-2">
          {CONTROLS.map(({ control, failedCases }) => (
            <li key={control.id} className="flex gap-2">
              <span className={failedCases.length > 0 ? "w-24 shrink-0 text-good" : "w-24 shrink-0 font-medium text-caution"}>
                {failedCases.length > 0 ? "Caught" : "Not caught"}
              </span>
              <span className="text-text-secondary">{control.what}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 max-w-[760px] text-small text-text-secondary">
          The floor: a reading that maps every test right but takes nothing from the call notes scores {FLOOR.right} of{" "}
          {FLOOR.total}. The other {FLOOR.total - FLOOR.right} cases need the call notes.
        </p>
      </section>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="checks-title">
          <h2 id="checks-title" className={EYEBROW}>
            Checks that run on everything the agent returns
          </h2>
          <dl className="mt-2 grid gap-2.5 rounded-lg bg-surface-muted p-4 text-small">
            {CHECKS.map(([name, what]) => (
              <div key={name} className="grid grid-cols-[92px_1fr] gap-3">
                <dt className="font-medium text-text">{name}</dt>
                <dd className="text-text-secondary">{what}</dd>
              </div>
            ))}
          </dl>
          <h2 id="rules-title" className={cn(EYEBROW, "mt-8")}>
            Rules behind every verdict
          </h2>
          <ul aria-labelledby="rules-title" className="mt-2 grid list-disc gap-2 rounded-lg bg-surface-muted p-4 pl-8 text-small text-text-secondary">
            <li>
              A win needs at least 54 purchases across the two sides at an even split. That is about what it takes to catch a 2x
              gap 4 times in 5, the number a thin test showing a 2x gap is told to reach.
            </li>
            <li>
              The 1-in-10 bar is set across the round: about 1 in 10 &quot;Proven&quot; calls may be luck, however many tests a
              round has. Judged one test at a time, 4 tests with no real gap would give a fake win in about 1 round in 3.
            </li>
            <li>
              A fair test needs a fair split of the money, no worse than 2 to 1. Past that, the platform chose who saw each side,
              and the side with less money often reached only the easiest buyers.
            </li>
            <li>
              The agent is told to make no test from a brief with no bet written down, and it reads the briefs without the results.
              Win Check only checks bets made before the numbers came in. A bet picked after seeing them is how a false win starts. The code does
              not check the dates on the briefs.
            </li>
            <li>
              Why not a column in the ad platform: across the three samples it shows 10 winners and 2 can be built on.
              An &quot;enough purchases&quot; column catches 4 of the other 8. The last 4 need the brief or a call note: two bans,
              a sale on one side, two things changed at once.
            </li>
          </ul>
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
              Real briefs and call notes are messier than these. Three of the four exam bets name their ads. The fourth, Jo or
              Sam, does not: the agent picked the same four ads from their names and tags on all {RUNS_PER_CASE} runs, and the code
              then found that Jo only ran at 15s. Full recorder transcripts have not been tried.
            </li>
            <li>
              A rule summary that says the opposite of its quote passes every check. The quote sits next to every rule so a
              person can catch it.
            </li>
            <li>The code has its own unit tests, run with npm test. They are not shown on this page.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
