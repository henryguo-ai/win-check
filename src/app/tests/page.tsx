import type { Metadata } from "next";
import Link from "next/link";
import { TestsBoard } from "@/components/tests-board";
import { Card, SectionTitle } from "@/components/ui/card";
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

const EXAM_CASES = PLANTED.filter((p) => p.clientId === EXAM_CLIENT_ID).length;

export default function TestsPage() {
  return (
    <main className="mx-auto max-w-[1120px] px-4 pt-6 pb-16 sm:px-6">
      <Link href="/" className="text-small text-accent hover:underline">
        Back to the tool
      </Link>
      <h1 className="mt-2 text-display font-semibold tracking-[-0.01em]">How this is tested</h1>
      <p className="mt-2 max-w-[760px] text-body text-text">
        {PLANTED.length} cases with known answers are planted in the sample data. The AI is scored on them, {RUNS_PER_CASE}{" "}
        runs each.
      </p>

      <TestsBoard>
        <div className="mt-4 grid max-w-[760px] gap-2 text-body text-text-secondary">
          <p>
            Some cases are wins that are not real: a &quot;2x win&quot; on 16 purchases, a result that rode a promotion, a
            winner the client&apos;s lawyers banned a week later. Others are real wins the tool must not throw out. A case
            is right only if the verdict, the next step and the reason all match the answer.
          </p>
          <p>
            <strong className="font-semibold text-text">Practice and exam.</strong> I wrote the cases, so a prompt adjusted
            until it passes them proves little. On two clients I practice: change the prompt, run again, keep the change
            only if the score goes up. The third client is the exam. It is run after the prompt stops changing, and it is
            the score that counts. The bar is every exam case right.
          </p>
          <p>
            <strong className="font-semibold text-text">{RUNS_PER_CASE} runs.</strong> The AI can read the same call notes
            differently on two runs. Each case is run {RUNS_PER_CASE} times and counts only if it is right every time.
          </p>
          <p>
            <strong className="font-semibold text-text">Code only.</strong> The last number has no AI in it. The code is
            handed a correct reading of the documents and has to reach the right verdict. It shows the arithmetic and the
            rules work. It says nothing about how well the AI reads.
          </p>
        </div>
      </TestsBoard>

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
              <li>
                {PLANTED.length} cases is a small test set, and the exam is {EXAM_CASES} of them. It shows the
                method, not a pass rate anyone should quote.
              </li>
              <li>
                I wrote the cases and the answers. Nobody at an agency has checked that these are the mistakes that
                cost them.
              </li>
              <li>
                {RUNS_PER_CASE} runs catch a reading that flips. They do not say how often it flips over a hundred runs.
              </li>
              <li>
                The plan&apos;s wording is checked for numbers and allowed actions. Whether it is a plan a strategist
                would sign is still judged by reading it.
              </li>
              <li>Real briefs and call notes are messier than these. The sample was written to be realistic, not copied from a client.</li>
              <li>The code has its own 15 unit tests, run with npm test. They are not shown on this page.</li>
            </ul>
          </Card>
        </section>
      </div>
    </main>
  );
}
