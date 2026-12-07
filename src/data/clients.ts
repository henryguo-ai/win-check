import type { Ad, Client } from "@/lib/types";

// All brands, people and numbers below are made up for this prototype.
// Each client has a few "planted" situations the tool should catch. They are
// listed in src/data/expected.ts and checked by scripts/eval.ts.

function ad(
  id: string,
  name: string,
  tags: Record<string, string>,
  flight: [string, string],
  spend: number,
  impressions: number,
  hookRate: number,
  purchases: number,
  carryOver = false,
): Ad {
  return { id, name, tags, start: flight[0], end: flight[1], spend, impressions, hookRate, purchases, carryOver };
}

// ---------------------------------------------------------------------------
// 1. Northpeak: mature account, enough data to read
// ---------------------------------------------------------------------------

const NP_MAIN: [string, string] = ["2026-11-09", "2026-11-22"];

const northpeak: Client = {
  id: "northpeak",
  name: "Northpeak",
  category: "Telehealth, hair-loss subscription",
  stage: "Mature account, 6 rounds in",
  targetCpa: 60,
  round: { label: "Round 6", start: "2026-11-09", end: "2026-12-02" },
  nextRoundSlots: 12,
  ads: [
    ad("NP-01", "Maya testimonial, 30s", { concept: "customer testimonial", open: "talking head", angle: "it actually works", length: "30s" }, NP_MAIN, 2450, 158000, 0.36, 59),
    ad("NP-02", "Chris testimonial, 30s", { concept: "customer testimonial", open: "talking head", angle: "it actually works", length: "30s" }, NP_MAIN, 2380, 151000, 0.34, 55),
    ad("NP-03", "Maya testimonial, 15s", { concept: "customer testimonial", open: "talking head", angle: "it actually works", length: "15s" }, NP_MAIN, 2420, 163000, 0.37, 58),
    ad("NP-04", "Chris testimonial, 15s", { concept: "customer testimonial", open: "talking head", angle: "it actually works", length: "15s" }, NP_MAIN, 2350, 156000, 0.35, 56),
    ad("NP-05", "Dr. Patel myths, 30s", { concept: "doctor explainer", open: "talking head", angle: "it actually works", length: "30s" }, NP_MAIN, 2400, 149000, 0.27, 39),
    ad("NP-06", "Dr. Patel how it works, 30s", { concept: "doctor explainer", open: "talking head", angle: "it actually works", length: "30s" }, NP_MAIN, 2360, 147000, 0.26, 36),
    ad("NP-07", "Dr. Patel myths, 15s", { concept: "doctor explainer", open: "talking head", angle: "it actually works", length: "15s" }, NP_MAIN, 2440, 157000, 0.28, 38),
    ad("NP-08", "Dr. Patel how it works, 15s", { concept: "doctor explainer", open: "talking head", angle: "it actually works", length: "15s" }, NP_MAIN, 2400, 154000, 0.27, 37),
    ad("NP-09", "Maya, claim card open", { concept: "customer testimonial", open: "claim card: clinically proven", angle: "it actually works", length: "30s" }, NP_MAIN, 3100, 196000, 0.41, 86),
    ad("NP-10", "Maya, product-in-hand open", { concept: "customer testimonial", open: "product in hand", angle: "it actually works", length: "30s" }, NP_MAIN, 3050, 199000, 0.33, 55),
    ad("NP-11", "Maya, price anchor", { concept: "customer testimonial", open: "talking head", angle: "price anchor: under $1 a day", length: "30s" }, ["2026-11-23", "2026-12-02"], 2900, 171000, 0.35, 79),
    ad("NP-12", "Maya, convenience", { concept: "customer testimonial", open: "talking head", angle: "convenience: delivered", length: "30s" }, NP_MAIN, 2850, 184000, 0.34, 49),
    ad("NP-13", "Founder story (from October)", { concept: "founder story", open: "talking head", angle: "why I started this", length: "45s" }, ["2026-11-09", "2026-12-02"], 4200, 262000, 0.29, 66, true),
  ],
  docs: [
    {
      id: "np-brief-6a",
      kind: "brief",
      title: "Round 6 brief (A): concept and length",
      date: "2026-11-05",
      text: `NORTHPEAK · ROUND 6 BRIEF (A)
Launch: Mon Nov 9 · Budget guide: about $2.4k per ad to read · Target CPA: $60 first order

Where we are
Round 5 told us people stop for a real face. It did not tell us whose face. We have been splitting the difference between customers and Dr. Patel for two rounds and it shows in the cut list.

What we want to learn

1) Customer vs doctor. Our bet is that a customer talking about their own hairline will beat Dr. Patel explaining how the treatment works. Customers feel like the feed. The doctor feels like an ad. If we are wrong, we shift the January shoot day to Dr. Patel.

2) Length. We think the 30-second cut converts better than the 15. The 15 gets the click but the 30 gives people time to hear the price and the "cancel anytime" line. Post has asked us to settle this because every script currently gets cut twice.

How we test it
Four scripts. Each one is cut at 30s and at 15s. Same open, same end card, same offer.
- Maya (customer): NP-01 at 30s, NP-03 at 15s
- Chris (customer): NP-02 at 30s, NP-04 at 15s
- Dr. Patel "myths": NP-05 at 30s, NP-07 at 15s
- Dr. Patel "how it works": NP-06 at 30s, NP-08 at 15s

Keep running
NP-13, the founder story from October. Not part of either test.

Mandatories
End card with price and "cancel anytime". Captions on. No before/after imagery (platform policy).`,
    },
    {
      id: "np-brief-6b",
      kind: "brief",
      title: "Round 6 brief (B): opening and angle",
      date: "2026-11-06",
      text: `NORTHPEAK · ROUND 6 BRIEF (B) · add-on tests
Launch: with Round 6 (Mon Nov 9)

Two smaller tests riding on Maya's script. One variable each.

3) The first three seconds. Hypothesis: opening on a claim card that reads "Clinically proven to regrow hair" will beat opening on the product in Maya's hand. Proof first, product second.
- NP-09: claim card open
- NP-10: product-in-hand open
Everything after second three is identical.

4) The angle. Hypothesis: a price anchor ("less than a dollar a day") will beat convenience ("shows up at your door"). Chris raised price in three of his takes without being asked, so we think it is on people's minds.
- NP-11: price anchor
- NP-12: convenience
Same open, same length (30s), same end card.

Note for post: NP-11 needs the new price super. If it slips, launch it when it is ready rather than holding the rest.`,
    },
    {
      id: "np-call-1112",
      kind: "call_note",
      title: "Weekly sync",
      date: "2026-11-12",
      text: `Northpeak weekly, Thu Nov 12
On: Priya (growth lead, Northpeak), Dana (legal, Northpeak, joined late), Marcus (acct), me

- R6 live since Monday. Priya happy with pacing, spend is even across the eight main cuts.
- Priya: Tom (CEO) "loves the founder story ad" and wants "two or three more like it" next round. She was clear this is Tom's ask, not hers. She has not looked at its numbers.
- January: they are launching Scalp Serum as an add-on on Jan 5. Wants two concepts ready for the first January round. No assets yet, samples ship to us week of Dec 7.
- Priya asked if we could get creator whitelisting sorted for Maya. Marcus to follow up.
- Dana joined for last 5 min, said she is reviewing claims language across all partners and will send notes next week.
- Next sync moved to Wed because of Thanksgiving travel.`,
    },
    {
      id: "np-call-1118",
      kind: "call_note",
      title: "Legal follow-up",
      date: "2026-11-18",
      text: `Northpeak, Wed Nov 18 (short call, Dana + Priya + Marcus + me)

Dana's claims review:
- Pull "clinically proven" from all new creative until the substantiation file is refreshed. She expects that in Q1 but would not commit to a date.
- Ads already live can run through the end of November. Nothing new with that line.
- "Dermatologist recommended" is still fine. So is quoting the study with the exact stat and the footnote.
- Before/after still off the table, same as before.

Priya asked whether this affects anything live. I said one of the hook tests uses the line on a title card. She said leave it running, they want the read.

Marcus: whitelisting for Maya is done.`,
    },
    {
      id: "np-call-1120",
      kind: "call_note",
      title: "Promo planning",
      date: "2026-11-20",
      text: `Northpeak, Fri Nov 20, Priya + me (15 min)

BFCM
- Sitewide offer: 30% off the first three months. Starts Tue Nov 24, ends Tue Dec 1. Landing page banner goes up the same morning.
- They are not changing the CPA target for the promo period. Priya: "we know everything looks better that week."
- She wants our read on what to carry into December by Dec 4.

Ours
- Told her the price-anchor cut (NP-11) slipped in post. It goes live Mon Nov 23. NP-12 has been live since the 9th. She is fine with that.
- Main eight cuts come down Sun Nov 22 as planned.`,
    },
  ],
};

// ---------------------------------------------------------------------------
// 2. Daily Crunch: mid account, mixed quality of evidence
// ---------------------------------------------------------------------------

const DC_FLIGHT: [string, string] = ["2026-11-16", "2026-12-02"];

const dailyCrunch: Client = {
  id: "daily-crunch",
  name: "Daily Crunch",
  category: "Food, high-protein snack bar",
  stage: "Three rounds in",
  targetCpa: 32,
  round: { label: "Round 3", start: "2026-11-16", end: "2026-12-02" },
  nextRoundSlots: 10,
  ads: [
    ad("DC-01", "Jo, taste-test reaction", { open: "taste-test reaction", creator: "Jo", angle: "protein without the chalk", length: "15s", format: "creator selfie" }, DC_FLIGHT, 310, 21000, 0.39, 11),
    ad("DC-02", "Jo, macros on screen", { open: "macros on screen", creator: "Jo", angle: "protein without the chalk", length: "15s", format: "creator selfie" }, DC_FLIGHT, 300, 20500, 0.31, 5),
    ad("DC-03", "Jo, gym bag", { open: "what's in my gym bag", creator: "Jo", angle: "protein on the go", length: "15s", format: "creator selfie" }, DC_FLIGHT, 1450, 98000, 0.38, 66),
    ad("DC-04", "Sam, gym bag", { open: "what's in my gym bag", creator: "Sam", angle: "protein on the go", length: "30s", format: "creator selfie" }, DC_FLIGHT, 1420, 93000, 0.33, 46),
    ad("DC-05", "Jo, desk slump", { open: "3pm desk slump", creator: "Jo", angle: "protein on the go", length: "15s", format: "creator selfie" }, DC_FLIGHT, 1380, 95000, 0.34, 46),
    ad("DC-06", "Sam, desk slump", { open: "3pm desk slump", creator: "Sam", angle: "protein on the go", length: "30s", format: "creator selfie" }, DC_FLIGHT, 1400, 92000, 0.29, 32),
    ad("DC-07", "Side-by-side with Brand X", { open: "wrapper tear-open", creator: "none (voiceover)", angle: "comparison with a named competitor", length: "20s", format: "motion graphics" }, DC_FLIGHT, 1600, 104000, 0.36, 76),
    ad("DC-08", "Read the label with me", { open: "wrapper tear-open", creator: "none (voiceover)", angle: "ingredient transparency", length: "20s", format: "motion graphics" }, DC_FLIGHT, 1500, 101000, 0.32, 48),
    ad("DC-09", "Farmers market (from Round 2)", { open: "founder at the stall", creator: "Jules (founder)", angle: "small-batch story", length: "30s", format: "documentary" }, DC_FLIGHT, 900, 61000, 0.27, 27, true),
  ],
  docs: [
    {
      id: "dc-brief-r3",
      kind: "brief",
      title: "Round 3 brief",
      date: "2026-11-12",
      text: `DAILY CRUNCH · ROUND 3 BRIEF
Launch: Mon Nov 16 · Target CPA: $32 (variety pack, first order)

Context
Two rounds in. We know the bar sells when someone eats it on camera. We do not know much else yet. This round is four small questions rather than one big one, because Jules wants direction before the January shoot.

Questions

A. Format. Does a taste-test reaction beat putting the macros on screen? Our money is on the taste test. Both with Jo, both 15s, same line about "protein without the chalk".
   DC-01 taste-test reaction · DC-02 macros on screen
   These two go out on the small test budget. Everything else gets full budget.

B. Creator. Jo or Sam as the lead face for Q1? We think Jo. She has the stronger hook rate on organic.
   Jo's cuts are the 15s versions, Sam's are the 30s versions (that is what each of them shot on the day).

C. The open. "What's in my gym bag" against "3pm desk slump". Our bet is gym bag. Each creator shot both.
   Gym bag: DC-03 (Jo), DC-04 (Sam) · Desk slump: DC-05 (Jo), DC-06 (Sam)

D. Angle, motion graphics only, no creator. Head-to-head comparison against ingredient transparency. We expect comparison to win. People already know the other bar.
   DC-07 side-by-side with Brand X, by name · DC-08 "read the label with me"
   Same wrapper tear-open at the top of both.

Keep running: DC-09, the farmers market spot.`,
    },
    {
      id: "dc-call-1117",
      kind: "call_note",
      title: "Round 3 kickoff",
      date: "2026-11-17",
      text: `Daily Crunch kickoff for R3, Tue Nov 17
Jules (founder), Ren (their ops), Marcus, me

- Jules signed off on all eight new cuts, no changes.
- Retail: they go into Target on Feb 1. From late January she wants a "now at Target" end card on whatever is working. Not before, the buyer asked them to hold the announcement.
- Ren flagged inventory. Variety pack is tight. If it sells out they will switch the landing page to a waitlist rather than pause ads, because they want the emails.
- Jules asked which creator we would build Q1 around. Told her that is one of the things this round is for.`,
    },
    {
      id: "dc-call-1201",
      kind: "call_note",
      title: "Check-in",
      date: "2026-12-01",
      text: `Daily Crunch check-in, Tue Dec 1
Jules, their outside counsel (Avery) for ten minutes, Marcus, me

- Avery: do not name competitors in paid. They got a letter from a competitor's parent company last year over a comparison post and do not want another. "The leading protein bar" or a blurred wrapper is acceptable. Naming Brand X is not. Jules had not realised DC-07 names them. It can finish the round, nothing new with the name.
- Ren (by message, read out by Jules): variety pack sold out Sat Nov 28, back in stock Mon Nov 30 evening. Waitlist page was up Nov 28 to Nov 30. Ads kept running.
- Jules wants a plan for January by Friday. Budget is the same, ten ads.
- She still wants an answer on Jo vs Sam.`,
    },
  ],
};

// ---------------------------------------------------------------------------
// 3. Hush: new client, two weeks of thin data
// ---------------------------------------------------------------------------

const HS_FLIGHT: [string, string] = ["2026-11-19", "2026-12-02"];

const hush: Client = {
  id: "hush",
  name: "Hush",
  category: "Consumer goods, white-noise sleep device",
  stage: "New client, first round",
  targetCpa: 45,
  round: { label: "Round 1", start: "2026-11-19", end: "2026-12-02" },
  nextRoundSlots: 8,
  ads: [
    ad("HS-01", "Unboxing", { concept: "creator unboxing", angle: "better sleep", open: "talking head" }, HS_FLIGHT, 240, 17500, 0.33, 5),
    ad("HS-02", "Studio demo", { concept: "studio product demo", angle: "better sleep", open: "talking head" }, HS_FLIGHT, 230, 16800, 0.28, 2),
    ad("HS-03", "New parents", { concept: "creator testimonial", angle: "new parents", open: "talking head" }, HS_FLIGHT, 210, 15200, 0.31, 4),
    ad("HS-04", "Light sleepers", { concept: "creator testimonial", angle: "light sleepers", open: "talking head" }, HS_FLIGHT, 200, 14900, 0.32, 3),
    ad("HS-05", "Sound-on open", { concept: "creator testimonial", angle: "better sleep", open: "sound on: device plays first" }, HS_FLIGHT, 190, 14100, 0.37, 4),
    ad("HS-06", "Silent text card open", { concept: "creator testimonial", angle: "better sleep", open: "silent text card" }, HS_FLIGHT, 190, 13800, 0.26, 1),
  ],
  docs: [
    {
      id: "hs-brief-r1",
      kind: "brief",
      title: "Round 1 brief",
      date: "2026-11-16",
      text: `HUSH · ROUND 1 BRIEF
Launch: Thu Nov 19 · Target CPA: $45 · Test budget: about $200 per ad to start

First round. Nothing is known on this account. Three cheap questions to find a direction, one pair of ads each.

1. Unboxing or studio demo? Maren says their last agency saw unboxing win. We will take that as the bet: creator unboxing beats the studio product demo.
   HS-01 unboxing · HS-02 studio demo

2. Who is it for? Bet: the new-parent angle beats the light-sleeper angle. This is Maren's strong view.
   HS-03 new parents · HS-04 light sleepers

3. Sound on. Bet: letting the device play in the first two seconds beats a silent text card. It is a sound product, so let people hear it.
   HS-05 sound-on open · HS-06 silent text card

Each pair differs in one thing only. Budgets go up in Round 2 once we know where to look.`,
    },
    {
      id: "hs-call-1113",
      kind: "call_note",
      title: "Kickoff",
      date: "2026-11-13",
      text: `Hush kickoff, Fri Nov 13
Maren (founder), Theo (marketing, part-time), Marcus, me

Background
- Most revenue is Amazon. DTC site is the test bed and where they want to grow.
- Previous agency ran Meta for four months. Maren: "they told us unboxing crushed." Asked for the report. Theo does not think they ever got one, only a slide.
- Maren is certain the customer is new parents. Theo thinks light sleepers and shift workers are bigger and said so. Friendly disagreement, not resolved.

Rules
- No claims about babies sleeping through the night or anything that sounds pediatric. "Soothing" and "helps you wind down" are fine. Their insurer asked for this.
- Do not show the device in a crib. On a nightstand or shelf only.

Asks
- Holiday gifting angle live by Dec 12. Maren wants it regardless of what Round 1 says.
- Weekly numbers on Mondays.`,
    },
    {
      id: "hs-call-1125",
      kind: "call_note",
      title: "Check-in",
      date: "2026-11-25",
      text: `Hush check-in, Wed Nov 25
Theo, me

- Theo found a tracking problem. The pixel was firing the purchase event twice on the thank-you page from launch until he fixed it on Tue Nov 24. So purchases in Ads Manager for Nov 19 to Nov 24 are overstated, possibly doubled. From Nov 25 they are right.
- He cannot restate the old numbers. Shopify shows 9 DTC orders for Nov 19 to 24 in total, across everything.
- Maren has seen the dashboard and is "excited about unboxing".
- No change to budget before Round 2.`,
    },
  ],
};

export const CLIENTS: Client[] = [northpeak, dailyCrunch, hush];

export function getClient(id: string): Client | undefined {
  return CLIENTS.find((c) => c.id === id);
}
