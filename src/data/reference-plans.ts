import type { Plan } from "@/lib/types";

// Example plans, one per sample client, written for this repo rather than drafted
// by the Win Check agent. They show what a good plan looks like and fill the
// screen when no model run is available. The app labels them as examples wherever they appear.

export const REFERENCE_PLANS: Record<string, Plan> = {
  northpeak: {
    headline:
      "Build the round on customer testimonials, remake the claim-card open without the banned line, and rerun price vs convenience on the same dates.",
    items: [
      {
        hypothesisId: "h1",
        factIds: [],
        action: "scale",
        title: "Make customers the core of the round",
        whatToMake:
          "Five new customer testimonials: two new faces plus fresh scripts for Maya and Chris. One cut each. Move the January shoot day away from Dr. Patel.",
        why: "Customers came in at $42 a purchase against $64 for Dr. Patel, on 378 purchases. A gap this big would show up by chance less than 1 time in 1,000, and the customer side's whole range sits under the $60 target.",
        slots: 5,
      },
      {
        hypothesisId: "h3",
        factIds: ["f1", "f2"],
        action: "rework",
        title: "Keep the proof-first open, change the line",
        whatToMake:
          'Two versions of the NP-09 open without "clinically proven": one card reading "Dermatologist recommended", one quoting the study with the exact stat and the footnote.',
        why: "The claim card won at $36 against $55 on 141 purchases, about 1 time in 70 by chance. Legal pulled the line from all new creative on Nov 18, so NP-09 cannot be scaled as it is. We do not know yet whether proof-first won or that exact line did.",
        slots: 2,
      },
      {
        hypothesisId: "h4",
        factIds: ["f3"],
        action: "retest",
        title: "Rerun price anchor vs convenience on the same dates",
        whatToMake: "Relaunch NP-11 and NP-12 on the same day with the same budget, outside any promotion.",
        why: "Price anchor shows $37 against $58 on 128 purchases, but 80% of its spend ran during the 30% off offer and convenience ran none of it. The two never ran on the same days, so the gap cannot be told apart from the promotion.",
        slots: 2,
      },
      {
        hypothesisId: null,
        factIds: ["f5", "f6"],
        action: "new_bet",
        title: "Two Scalp Serum concepts for Jan 5",
        whatToMake:
          "Two customer-testimonial concepts for Scalp Serum, built once samples arrive the week of Dec 7. No before/after imagery.",
        why: "The client asked for two concepts for the first January round. Customer testimonials are the one format this account has proven, so start there.",
        slots: 2,
      },
      {
        hypothesisId: null,
        factIds: ["f4"],
        action: "new_bet",
        title: "One more founder-story ad, not three",
        whatToMake: "One new founder-story cut, run as a test against the best customer testimonial.",
        why: "The CEO asked for two or three more. NP-13 came in at $64 a purchase on 66 purchases, with a likely range of $52 to $79, so it is unclear against the $60 target. That supports one test slot, not three.",
        slots: 1,
      },
      {
        hypothesisId: "h2",
        factIds: [],
        action: "stop",
        title: "Stop cutting every script twice",
        whatToMake: "Pick one length per script based on what the script needs. Post no longer delivers both.",
        why: "30 seconds and 15 seconds each came in at $51 on 189 purchases. Any true gap is likely under 19% either way, which is not worth a second cut of every ad.",
        slots: 0,
      },
    ],
    openQuestions: [
      "When will the substantiation file be refreshed, and can legal commit to a date?",
      "Has Tom seen the founder story's numbers against the target?",
      "Does the $60 target hold in January once the promotion is over?",
    ],
  },

  "daily-crunch": {
    headline:
      "Build Q1 on the gym-bag open, give Jules a clean Jo vs Sam test instead of an answer, and remake the comparison ad without the competitor's name.",
    items: [
      {
        hypothesisId: "h3",
        factIds: ["f2"],
        action: "scale",
        title: "Build Q1 scripts on the gym-bag open",
        whatToMake: "Four new scripts that open on what's in my gym bag, two per creator.",
        why: "Gym bag came in at $26 a purchase against $36 for desk slump on 190 purchases, about 1 time in 34 by chance. Its whole range sits under the $32 target, even with the waitlist days dragging every ad down.",
        slots: 4,
      },
      {
        hypothesisId: "h2",
        factIds: ["f4"],
        action: "retest",
        title: "Rerun Jo vs Sam at the same length",
        whatToMake: "Jo and Sam each shoot the same gym-bag script, both cut at 15s, same launch day.",
        why: "Jo shows $25 against $36 for Sam on 190 purchases, but every Jo cut was 15s and every Sam cut was 30s. The gap could come from the creator or from the length. Jules wants an answer, and this is the test that gives her one.",
        slots: 2,
      },
      {
        hypothesisId: "h4",
        factIds: ["f1"],
        action: "rework",
        title: "Keep the comparison, drop the name",
        whatToMake:
          'Two remakes of DC-07: one that says "the leading protein bar", one with a blurred wrapper. Everything else stays.',
        why: "The named comparison won at $21 against $31 on 124 purchases, about 1 time in 32 by chance. Counsel said on Dec 1 not to name competitors in paid, so DC-07 cannot be scaled. We do not know yet how much of the win was the name.",
        slots: 2,
      },
      {
        hypothesisId: "h1",
        factIds: [],
        action: "retest",
        title: "Rerun taste test vs macros at full budget",
        whatToMake: "The same two ads, DC-01 and DC-02, on the full per-ad budget instead of the small test budget.",
        why: "Taste test leads on 16 purchases in total, and a gap like this shows up about 21% of the time between equal ads. It takes about 54 purchases across the pair to tell, so about 38 more.",
        slots: 2,
      },
      {
        hypothesisId: null,
        factIds: ["f3"],
        action: "new_bet",
        title: 'Hold the "now at Target" end card for late January',
        whatToMake: "An end card to swap onto whatever is working from late January. No new ad needed.",
        why: "Jules asked for it from late January and not before, because the buyer wants the announcement held.",
        slots: 0,
      },
    ],
    openQuestions: [
      "Will the variety pack stay in stock through January, or should the plan allow for another waitlist?",
      "Is a blurred wrapper acceptable to counsel if the bar's shape is still recognisable?",
      "Can Sam shoot a 15s cut before the January round starts?",
    ],
  },

  hush: {
    headline:
      "Round 1 did not prove anything yet: rerun all three pairs with enough budget to read them, and ship the holiday ask alongside.",
    items: [
      {
        hypothesisId: "h1",
        factIds: ["f1", "f2"],
        action: "retest",
        title: "Rerun unboxing vs studio demo with real budget",
        whatToMake: "HS-01 and HS-02 again, same launch day, with enough budget to reach about 55 purchases across the pair.",
        why: "Unboxing leads on 7 purchases in total, and some of those were counted twice before the pixel fix on Nov 24. A gap like this shows up about 45% of the time between equal ads. The previous agency's claim that unboxing won has no report behind it.",
        slots: 2,
      },
      {
        hypothesisId: "h3",
        factIds: ["f1"],
        action: "retest",
        title: "Rerun sound-on vs silent open",
        whatToMake: "HS-05 and HS-06 again with enough budget to reach about 54 purchases across the pair.",
        why: "Sound-on leads on 5 purchases in total. That is not enough to call, and the counts before Nov 24 are overstated.",
        slots: 2,
      },
      {
        hypothesisId: "h2",
        factIds: ["f1", "f3", "f4", "f5"],
        action: "retest",
        title: "Keep both audiences running, expect a slow answer",
        whatToMake:
          "HS-03 and HS-04 again at the higher budget. Keep the new-parent script clear of anything that sounds pediatric, and the device on a nightstand.",
        why: "New parents and light sleepers are level on 7 purchases in total. Telling a gap of this size apart from chance takes about 438 purchases across the pair, so this will not settle in one round. The founder's certainty about new parents is not backed by any data yet.",
        slots: 2,
      },
      {
        hypothesisId: null,
        factIds: ["f6", "f5", "f4"],
        action: "new_bet",
        title: "Holiday gifting angle, live by Dec 12",
        whatToMake: "Two gifting ads, one aimed at each audience. Device on a nightstand or shelf, no baby-sleep claims.",
        why: "The founder asked for this by Dec 12 whatever Round 1 says. Splitting it across both audiences adds purchases to the question nobody can answer yet.",
        slots: 2,
      },
    ],
    openQuestions: [
      "Can Theo get Shopify orders by ad for Nov 19 to Nov 24, so the doubled days can be restated?",
      "What budget per ad is approved for Round 2? The pairs need roughly $3,223 to $3,724 more spend each to be readable.",
      "Can the previous agency's slide be shared, so we can see what unboxing was compared against?",
    ],
  },
};
