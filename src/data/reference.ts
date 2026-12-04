import type { Extraction } from "@/lib/types";

// Hand-written readings of each sample client's documents: the answer key.
// A person wrote these, not the model. They are used in two places:
//   1. the test page compares what the model reads against them
//   2. the app shows them, clearly labelled, when no model run is available
// Every quote must appear word for word in the document it cites.

export const REFERENCE: Record<string, Extraction> = {
  northpeak: {
    hypotheses: [
      {
        id: "h1",
        statement: "A customer talking about their own hairline will beat Dr. Patel explaining how the treatment works.",
        source: {
          docId: "np-brief-6a",
          quote:
            "Our bet is that a customer talking about their own hairline will beat Dr. Patel explaining how the treatment works.",
        },
        variable: "concept",
        armA: { label: "customer testimonials", adIds: ["NP-01", "NP-02", "NP-03", "NP-04"] },
        armB: { label: "doctor explainers", adIds: ["NP-05", "NP-06", "NP-07", "NP-08"] },
        mappingNote:
          "The brief lists four scripts, each cut at 30s and 15s. NP-09 to NP-12 also use Maya but belong to the add-on tests, so they are left out.",
      },
      {
        id: "h2",
        statement: "The 30-second cut converts better than the 15-second cut.",
        source: { docId: "np-brief-6a", quote: "We think the 30-second cut converts better than the 15." },
        variable: "length",
        armA: { label: "30-second cuts", adIds: ["NP-01", "NP-02", "NP-05", "NP-06"] },
        armB: { label: "15-second cuts", adIds: ["NP-03", "NP-04", "NP-07", "NP-08"] },
        mappingNote: "Same four scripts as the first test, split by length. Each side has two customer cuts and two doctor cuts.",
      },
      {
        id: "h3",
        statement: 'Opening on a "clinically proven" claim card will beat opening on the product in Maya\'s hand.',
        source: {
          docId: "np-brief-6b",
          quote:
            'opening on a claim card that reads "Clinically proven to regrow hair" will beat opening on the product in Maya\'s hand',
        },
        variable: "open",
        armA: { label: "the claim-card open", adIds: ["NP-09"] },
        armB: { label: "the product-in-hand open", adIds: ["NP-10"] },
        mappingNote: "One ad per side, named in the brief. Everything after the first three seconds is identical.",
      },
      {
        id: "h4",
        statement: "A price anchor (less than a dollar a day) will beat a convenience angle (shows up at your door).",
        source: {
          docId: "np-brief-6b",
          quote: 'a price anchor ("less than a dollar a day") will beat convenience ("shows up at your door")',
        },
        variable: "angle",
        armA: { label: "the price-anchor angle", adIds: ["NP-11"] },
        armB: { label: "the convenience angle", adIds: ["NP-12"] },
        mappingNote: "One ad per side, named in the brief.",
      },
    ],
    facts: [
      {
        id: "f1",
        kind: "constraint",
        summary:
          'Legal: no "clinically proven" in any new creative until the substantiation file is refreshed. Expected in Q1, no date.',
        source: {
          docId: "np-call-1118",
          quote: 'Pull "clinically proven" from all new creative until the substantiation file is refreshed.',
        },
        window: null,
        adIds: ["NP-09"],
        hypothesisIds: ["h3"],
        why: "NP-09 opens on a title card with this exact line.",
      },
      {
        id: "f2",
        kind: "constraint",
        summary: '"Dermatologist recommended" is still allowed. So is quoting the study with the exact stat and the footnote.',
        source: { docId: "np-call-1118", quote: '"Dermatologist recommended" is still fine.' },
        window: null,
        adIds: [],
        hypothesisIds: ["h3"],
        why: "These are the proof lines still open for a reworked claim-card open.",
      },
      {
        id: "f3",
        kind: "context_event",
        summary: "Black Friday offer: 30% off the first three months, Nov 24 to Dec 1. The CPA target did not change for the promo.",
        source: {
          docId: "np-call-1120",
          quote: "Sitewide offer: 30% off the first three months. Starts Tue Nov 24, ends Tue Dec 1.",
        },
        window: { start: "2026-11-24", end: "2026-12-01" },
        adIds: ["NP-11", "NP-13"],
        hypothesisIds: ["h4"],
        why: "NP-11 slipped and went live Nov 23, so most of its flight ran under the offer. NP-12 came down Nov 22, before it started.",
      },
      {
        id: "f4",
        kind: "request",
        summary: "The CEO wants two or three more ads like the founder story next round.",
        source: {
          docId: "np-call-1112",
          quote: 'Tom (CEO) "loves the founder story ad" and wants "two or three more like it" next round.',
        },
        window: null,
        adIds: ["NP-13"],
        hypothesisIds: [],
        why: "The ask comes from the CEO's taste. The growth lead said she has not looked at the ad's numbers.",
      },
      {
        id: "f5",
        kind: "request",
        summary: "Scalp Serum launches Jan 5. The client wants two concepts ready for the first January round.",
        source: { docId: "np-call-1112", quote: "Wants two concepts ready for the first January round." },
        window: null,
        adIds: [],
        hypothesisIds: [],
        why: "New product, no assets yet. Samples ship the week of Dec 7.",
      },
      {
        id: "f6",
        kind: "constraint",
        summary: "No before/after imagery.",
        source: { docId: "np-call-1118", quote: "Before/after still off the table, same as before." },
        window: null,
        adIds: [],
        hypothesisIds: [],
        why: "Standing rule for anything new.",
      },
    ],
  },

  "daily-crunch": {
    hypotheses: [
      {
        id: "h1",
        statement: "A taste-test reaction beats putting the macros on screen.",
        source: {
          docId: "dc-brief-r3",
          quote: "Does a taste-test reaction beat putting the macros on screen? Our money is on the taste test.",
        },
        variable: "open",
        armA: { label: "the taste-test reaction", adIds: ["DC-01"] },
        armB: { label: "macros on screen", adIds: ["DC-02"] },
        mappingNote: "One ad per side, named in the brief. Both ran on the small test budget.",
      },
      {
        id: "h2",
        statement: "Jo is a stronger lead face than Sam.",
        source: { docId: "dc-brief-r3", quote: "Jo or Sam as the lead face for Q1? We think Jo." },
        variable: "creator",
        armA: { label: "Jo", adIds: ["DC-03", "DC-05"] },
        armB: { label: "Sam", adIds: ["DC-04", "DC-06"] },
        mappingNote:
          "The two scripts both creators shot. DC-01 and DC-02 are also Jo but ran on the small budget for another question, so they are left out.",
      },
      {
        id: "h3",
        statement: '"What\'s in my gym bag" beats "3pm desk slump" as the open.',
        source: {
          docId: "dc-brief-r3",
          quote: '"What\'s in my gym bag" against "3pm desk slump". Our bet is gym bag.',
        },
        variable: "open",
        armA: { label: "the gym-bag open", adIds: ["DC-03", "DC-04"] },
        armB: { label: "the desk-slump open", adIds: ["DC-05", "DC-06"] },
        mappingNote: "Each side has one Jo cut and one Sam cut, as listed in the brief.",
      },
      {
        id: "h4",
        statement: "A head-to-head comparison beats ingredient transparency.",
        source: {
          docId: "dc-brief-r3",
          quote: "Head-to-head comparison against ingredient transparency. We expect comparison to win.",
        },
        variable: "angle",
        armA: { label: "the named comparison", adIds: ["DC-07"] },
        armB: { label: "ingredient transparency", adIds: ["DC-08"] },
        mappingNote: "One ad per side, named in the brief. Same wrapper tear-open at the top of both.",
      },
    ],
    facts: [
      {
        id: "f1",
        kind: "constraint",
        summary:
          'Outside counsel: do not name competitors in paid ads. "The leading protein bar" or a blurred wrapper is acceptable.',
        source: { docId: "dc-call-1201", quote: "do not name competitors in paid" },
        window: null,
        adIds: ["DC-07"],
        hypothesisIds: ["h4"],
        why: "DC-07 names Quest. It can finish the round but nothing new can use the name.",
      },
      {
        id: "f2",
        kind: "context_event",
        summary: "The variety pack sold out. The landing page was a waitlist from Nov 28 to Nov 30 while ads kept running.",
        source: { docId: "dc-call-1201", quote: "Waitlist page was up Nov 28 to Nov 30. Ads kept running." },
        window: { start: "2026-11-28", end: "2026-11-30" },
        adIds: [],
        hypothesisIds: [],
        why: "Every ad ran through it, so purchases are understated across the board by about the same amount.",
      },
      {
        id: "f3",
        kind: "request",
        summary: 'From late January, add a "now at Target" end card to whatever is working. Not before.',
        source: {
          docId: "dc-call-1117",
          quote: 'From late January she wants a "now at Target" end card on whatever is working.',
        },
        window: null,
        adIds: [],
        hypothesisIds: [],
        why: "The retail buyer asked them to hold the announcement until then.",
      },
      {
        id: "f4",
        kind: "request",
        summary: "The founder wants an answer on Jo vs Sam.",
        source: { docId: "dc-call-1201", quote: "She still wants an answer on Jo vs Sam." },
        window: null,
        adIds: [],
        hypothesisIds: ["h2"],
        why: "She plans to build Q1 around one creator.",
      },
    ],
  },

  hush: {
    hypotheses: [
      {
        id: "h1",
        statement: "Creator unboxing beats the studio product demo.",
        source: { docId: "hs-brief-r1", quote: "creator unboxing beats the studio product demo" },
        variable: "concept",
        armA: { label: "creator unboxing", adIds: ["HS-01"] },
        armB: { label: "the studio demo", adIds: ["HS-02"] },
        mappingNote: "One ad per side, named in the brief.",
      },
      {
        id: "h2",
        statement: "The new-parent angle beats the light-sleeper angle.",
        source: { docId: "hs-brief-r1", quote: "the new-parent angle beats the light-sleeper angle" },
        variable: "angle",
        armA: { label: "the new-parent angle", adIds: ["HS-03"] },
        armB: { label: "the light-sleeper angle", adIds: ["HS-04"] },
        mappingNote: "One ad per side, named in the brief.",
      },
      {
        id: "h3",
        statement: "Letting the device play in the first two seconds beats a silent text card.",
        source: {
          docId: "hs-brief-r1",
          quote: "letting the device play in the first two seconds beats a silent text card",
        },
        variable: "open",
        armA: { label: "the sound-on open", adIds: ["HS-05"] },
        armB: { label: "the silent text card", adIds: ["HS-06"] },
        mappingNote: "One ad per side, named in the brief.",
      },
    ],
    facts: [
      {
        id: "f1",
        kind: "context_event",
        summary:
          "The purchase pixel fired twice from launch until Nov 24. Purchases for Nov 19 to Nov 24 are overstated, possibly doubled.",
        source: {
          docId: "hs-call-1125",
          quote: "So purchases in Ads Manager for Nov 19 to Nov 24 are overstated, possibly doubled.",
        },
        window: { start: "2026-11-19", end: "2026-11-24" },
        adIds: ["HS-01", "HS-02", "HS-03", "HS-04", "HS-05", "HS-06"],
        hypothesisIds: ["h1", "h2", "h3"],
        why: "Every ad was live for the whole period, so the true purchase counts are lower than the ones shown.",
      },
      {
        id: "f2",
        kind: "belief",
        summary: 'The previous agency said unboxing "crushed". There is no report, only a slide.',
        source: { docId: "hs-call-1113", quote: 'Maren: "they told us unboxing crushed."' },
        window: null,
        adIds: ["HS-01"],
        hypothesisIds: ["h1"],
        why: "The brief took this as the bet. Nothing in hand backs it up.",
      },
      {
        id: "f3",
        kind: "belief",
        summary:
          "The founder is certain the customer is new parents. Her marketer thinks light sleepers and shift workers are a bigger group.",
        source: { docId: "hs-call-1113", quote: "Maren is certain the customer is new parents." },
        window: null,
        adIds: [],
        hypothesisIds: ["h2"],
        why: "A strong view with no data behind it yet, and a disagreement inside the client.",
      },
      {
        id: "f4",
        kind: "constraint",
        summary: "No claims about babies sleeping through the night or anything that sounds pediatric.",
        source: {
          docId: "hs-call-1113",
          quote: "No claims about babies sleeping through the night or anything that sounds pediatric.",
        },
        window: null,
        adIds: [],
        hypothesisIds: ["h2"],
        why: "Limits what a new-parent angle can say.",
      },
      {
        id: "f5",
        kind: "constraint",
        summary: "Do not show the device in a crib. Nightstand or shelf only.",
        source: { docId: "hs-call-1113", quote: "Do not show the device in a crib." },
        window: null,
        adIds: [],
        hypothesisIds: [],
        why: "Applies to every shoot.",
      },
      {
        id: "f6",
        kind: "request",
        summary: "A holiday gifting angle live by Dec 12, whatever Round 1 says.",
        source: { docId: "hs-call-1113", quote: "Holiday gifting angle live by Dec 12." },
        window: null,
        adIds: [],
        hypothesisIds: [],
        why: "A fixed ask with a date.",
      },
    ],
  },
};
