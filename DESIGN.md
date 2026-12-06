---
version: alpha
name: Win Check
description: A working tool for creative strategists. Reads like a one-page memo, not a dashboard.
colors:
  primary: "#3359B5"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surface-muted: "#F6F8F9"
  border: "#E4E6EB"
  border-strong: "#C9CDD4"
  text: "#1D2129"
  text-secondary: "#4E5969"
  text-muted: "#667085"
  accent: "#3359B5"
  accent-hover: "#27489A"
  on-accent: "#FFFFFF"
  accent-soft: "#EBEFF9"
  good: "#006C10"
  good-soft: "#E7F6E9"
  caution: "#7A5200"
  caution-soft: "#FFF3D1"
  serious: "#9A3D0C"
  serious-soft: "#FDEBE1"
  critical: "#B42324"
  critical-soft: "#FDECEC"
  mark: "#3359B5"
  mark-soft: "#C9D6F2"
  highlight: "#FFF1A8"
typography:
  hero:
    fontFamily: Inter
    fontSize: 2.5rem
    fontWeight: 400
    lineHeight: 2.75rem
    letterSpacing: -0.025em
  display:
    fontFamily: Inter
    fontSize: 1.875rem
    fontWeight: 400
    lineHeight: 2.125rem
    letterSpacing: -0.015em
  lead:
    fontFamily: Inter
    fontSize: 1.375rem
    fontWeight: 400
    lineHeight: 1.75rem
    letterSpacing: -0.015em
  title:
    fontFamily: Inter
    fontSize: 1.0625rem
    fontWeight: 500
    lineHeight: 1.5rem
    letterSpacing: -0.01em
  body:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.375rem
  small:
    fontFamily: Inter
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.25rem
  label:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1rem
  eyebrow:
    fontFamily: Inter
    fontSize: 0.8125rem
    fontWeight: 500
    lineHeight: 1.25rem
rounded:
  sm: 4px
  md: 8px
  lg: 12px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 40px
components:
  page:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 16px
  card-muted:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.md}"
    padding: 12px
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    height: 36px
    padding: 12px
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.on-accent}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: 36px
    padding: 12px
  button-ghost:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 8px
  chip-good:
    backgroundColor: "{colors.good-soft}"
    textColor: "{colors.good}"
    rounded: "{rounded.full}"
    typography: "{typography.label}"
  chip-caution:
    backgroundColor: "{colors.caution-soft}"
    textColor: "{colors.caution}"
    rounded: "{rounded.full}"
    typography: "{typography.label}"
  chip-serious:
    backgroundColor: "{colors.serious-soft}"
    textColor: "{colors.serious}"
    rounded: "{rounded.full}"
    typography: "{typography.label}"
  chip-critical:
    backgroundColor: "{colors.critical-soft}"
    textColor: "{colors.critical}"
    rounded: "{rounded.full}"
    typography: "{typography.label}"
  chip-neutral:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.full}"
    typography: "{typography.label}"
  chip-accent:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-hover}"
    rounded: "{rounded.full}"
    typography: "{typography.label}"
  quote:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.sm}"
    padding: 8px
  source-highlight:
    backgroundColor: "{colors.highlight}"
    textColor: "{colors.text}"
  step-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 12px
  plan-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    padding: 24px
  tab-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.lg}"
  tab-idle:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
  page-title:
    textColor: "{colors.text}"
    typography: "{typography.hero}"
  section-title:
    textColor: "{colors.text}"
    typography: "{typography.display}"
  eyebrow:
    textColor: "{colors.accent}"
    typography: "{typography.eyebrow}"
  step-block:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 20px
  step-block-checks:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 20px
  count-tile-good:
    backgroundColor: "{colors.good-soft}"
    textColor: "{colors.good}"
    rounded: "{rounded.lg}"
    padding: 16px
  count-tile-serious:
    backgroundColor: "{colors.serious-soft}"
    textColor: "{colors.serious}"
    rounded: "{rounded.lg}"
    padding: 16px
  count-tile-caution:
    backgroundColor: "{colors.caution-soft}"
    textColor: "{colors.caution}"
    rounded: "{rounded.lg}"
    padding: 16px
  count-tile-neutral:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 16px
---

## Overview

Win Check is used by a creative strategist on planning morning, with last round's
results open in another tab. They come with one question: what do I make next, and
why. The page answers it as one list. Each line is a number of ads, what to make,
and the one reason for it. Everything that backs a line up stays shut until someone
asks for it.

The page opens like the strategist's own work surface, not like a product
introduction: which client, which round, what was read for it and where each file
comes from. The one-page write-up introduces the product; the page does not do it
again. Only then does it show a result.

Who uses it: a strategist who owns one to three accounts. When: once per round, for
ten minutes, before writing the next brief. Main job on the page: read what is
proven, read what to make, open the evidence only where they doubt it, leave with a
plan.

The first screen has to pass a five-second test with someone who has never seen the
tool. They should be able to say what the tool does and what the first line of the
plan is.

## Colors

A white page, cool gray text and one blue. It is the same palette as the one-page
write-up, so the two read as one piece of work. Status colors appear on verdict
chips, count tiles and the three check marks, always with an icon or a word, never
as the only signal.

- **Background and Surface (#FFFFFF), Surface muted (#F6F8F9):** the page, the list card, and the quiet blocks (steps, rules, questions).
- **Text (#1D2129), Text secondary (#4E5969), Text muted (#667085):** three levels only.
- **Primary / Accent (#3359B5):** the rule across the top of the page, small section labels, buttons, links, the selected client. Accent soft (#EBEFF9) is the background of the simulate-a-note form and of a status line.
- **Good / Caution / Serious / Critical:** "proven", "not proven yet", "proven, but blocked", "failed check". Each has a soft background for chips and tiles.
- **Mark (#3359B5):** the single color for data marks. Both sides of a comparison use it. The row label says which side is which.
- **Highlight (#FFF1A8):** the quoted span inside a source document.

## Typography

Inter throughout, with tabular figures wherever numbers line up. Size does the work
of hierarchy, not weight: the big sizes are set at regular weight (400).

- **Hero (40px):** the headline of what the round proved ("1 of 4 tests gave a win you can build on"), once per page. Also the big count on a tile.
- **Display (30px):** the plan heading and the number of ads on a row.
- **Lead (22px):** the wordmark, the line under the round headline, and Display's stand-in on a phone.
- **Title (17px, medium):** the title of a row, the two costs on a row, the sentence under the page title.
- **Body (14px), Small (13px), Label (12px):** everything a reader gets to second.
- **Eyebrow (13px, medium, accent):** the small label above a section headline. Sentence case. Nothing is set in all caps.

## Layout

One column, 1040px at most, read top to bottom: the wordmark row with one sentence
on what the tool is for, the client picker with one line of facts about the round,
the three sources read for the round, what last round proved (one headline, the
ad-platform comparison line, four counts), the plan as one list with a footnote on
what a tick means, rules and questions, and a short footer on how the page was made. Each
row of the plan reads left to right: how many ads, what to make, and the verdict
chip at the far right. Under the title sit the two costs with the three checks,
then the reason. Rows share one card and are separated by a 1px line. Spacing
follows a 4px grid. Sections sit 40px apart.

## Elevation & Depth

Flat. Blocks are told apart by a muted fill or a 1px border. The list card has the
one shadow on the page, a 1px soft one, to lift the answer off the page. The source
drawer is the only layered surface and uses a 1px border plus a dimmed backdrop.

## Shapes

Cards and tiles 12px radius, controls 8px, chips fully rounded. A 6px accent rule
runs across the top of every page. Data marks: a dot of 8px or more with a 2px
surface ring, a 2px range line, a 1px target line.

## Components

- **Wordmark row:** "Win Check" and one sentence on who it is for, with the link to the test page at the right.
- **Sources row:** "Read for Round N", the sample-data notice at the right, and three cells: performance data, briefs, call notes, each with a count and where it comes from in real use. A cell opens the rows or the documents. The call-notes cell holds the one button that simulates a new note; it opens a short form under the row.
- **Client picker:** one button per sample account, with its stage underneath. The selected one is filled with accent.
- **What the round proved:** an eyebrow, one headline written by code, one line under it with how many tests the ad platform alone would call a win (one side 20%+ cheaper per purchase), one line on how many of the next round's ads that would put behind a win that is banned or not proven, a "See which ads move" disclosure with a small table (ads, the ad platform alone, Win Check, why), and four count tiles: Proven, Proven but blocked, Not proven yet, No difference. A tile with a zero keeps its place and loses its color.
- **Plan heading:** "What to make next" in Display, one line with slots planned, reruns (no shoot) and open slots, and the one button to copy the plan. Under it, what the plan costs against last round's spend. An outside event that touched every ad gets one line here.
- **Budget box:** shown only when the plan costs more than last round. Caution background, title "If the budget stays at Round N's $X", then First, Then and Waits lines and the order rule. A row whose line waits carries one caution line saying so.
- **Open row:** same shape as a plan row, for slots no test or ask fills. Count with the unit "open", chip "Not drafted". Code never invents what goes in them.
- **Status line:** one small line under the heading that says who wrote what is on screen (a person, for the hand-written example, or the AI) and holds the button to run the AI.
- **Plan row:** the number of ads in Display at the left, then the plan's title, the two costs with the purchases behind them, the three checks as four possible marks (passed, failed, a question mark when a client rule may apply and a person should look, nothing to check), and one or two sentences that name both sides and give the single reason for the verdict. The verdict chip sits at the right. One text button opens the evidence.
- **Verdict chip:** four verdicts only. Proven, Proven but blocked, Not proven yet, No difference. Each has an icon and a word.
- **Evidence (inside a row, shut by default):** the numbers table with a range mark, the precise sentence about chance, anything to keep in mind with its source quote, what the brief bet on, which ads were compared, and the control to make your own call. It opens with what to make and why.
- **Client-ask row:** same shape as a plan row, for lines that come from a client request instead of a test. Its chip says "Client ask".
- **Range mark:** dot at cost per purchase, line across the likely range, vertical line at the client's target. An arrowhead when the range runs off the scale. Lower is better, and the column header says so.
- **Flag:** inset block with a 2px left rule. Caution for a design problem, serious for a client rule, muted for a note that does not change the verdict.
- **Quote:** muted inset block with the document name and date. Pressing it opens the source with the span highlighted.
- **Source drawer:** the full document on the right, quote highlighted, closes on Escape.
- **Own-call form:** three choices and a required reason. The row then shows "Your call" in place of the computed verdict, with the reason.
- **Rules and questions:** two muted blocks under the plan, each with an eyebrow title. Rules every new ad has to follow, each with a link to its source. Questions to ask the client before briefing.
- **Footer:** one sentence on who read, who counted and how many checks passed, with the checks, the documents and everything pulled from them behind two disclosures.
- **Test page:** the same wordmark row and title, three score tiles (Exam, Practice, Code only), three short notes, one table per client, then "Can the scoring fail?" (hand-broken readings, caught or not), the checks on every AI output, the rules behind every verdict, and what is not tested yet.

## Do's and Don'ts

- Do say what the tool does before showing what it found.
- Do answer the question at the top of the page before showing any evidence.
- Do write every verdict as a sentence that names both sides.
- Do show how many purchases a claim rests on, every time.
- Do keep one reason per row. More than one goes inside the evidence.
- Do link every flag and rule to the sentence it came from.
- Do label sample data as sample data, and a hand-written example as hand-written.
- Don't use a word on the page that a strategist would not say out loud. No "arms", "bets", "flags" or "hypotheses".
- Don't put a table or a chart on the first screen.
- Do make the important thing big. A reader should find the headline and the counts without reading.
- Don't use color alone to say good or bad.
- Don't call anything proven when the result is too thin to read.
- Don't add charts beyond the range mark. The numbers are the content.
- Don't introduce a color or size that is not a token here.

## Known Gaps

- No dark theme yet.
- Below 640px the page stacks and stays usable, but it was designed for a desk. The numbers table scrolls sideways.
- Empty, loading and error states are specified only for the analysis run.
- The plan cannot be edited in place yet. The strategist makes their own call on a verdict or copies the plan out.
- The components are hand-written in the shadcn structure because the shadcn registry was not reachable when this was built. Swap in the real components later.
- The first three layouts failed a first read with one outside reader: too much at one size, and no statement of what the tool does. The current layout has not been put in front of a working strategist.
