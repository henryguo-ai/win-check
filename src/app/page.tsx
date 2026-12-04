import { Workbench, type Run } from "@/components/workbench";
import { CLIENTS } from "@/data/clients";
import { REFERENCE } from "@/data/reference";
import { REFERENCE_PLANS } from "@/data/reference-plans";
import { SAVED } from "@/data/saved";

/** What each client opens on: a saved model run when there is one, else the hand-written answer key. */
function initialRuns(): Record<string, Run> {
  return Object.fromEntries(
    CLIENTS.map((c) => {
      const saved = SAVED[c.id];
      const run: Run = saved
        ? { ...saved, note: null, draftedWith: "{}" }
        : {
            extraction: REFERENCE[c.id],
            plan: REFERENCE_PLANS[c.id],
            meta: { model: "", ranAt: "", source: "placeholder" },
            note: null,
            draftedWith: "{}",
          };
      return [c.id, run];
    }),
  );
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const wanted = (await searchParams).client;
  const initialClientId = CLIENTS.some((c) => c.id === wanted) ? (wanted as string) : CLIENTS[0].id;
  return <Workbench clients={CLIENTS} initialRuns={initialRuns()} initialClientId={initialClientId} />;
}
