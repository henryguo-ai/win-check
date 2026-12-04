---
version: alpha
name: Next Round
description: A working tool for creative strategists. Reads like a one-page memo, not a dashboard.
colors:
  primary: "#1757AC"
  background: "#FAFAF9"
  surface: "#FFFFFF"
  surface-muted: "#F5F5F4"
  border: "#E7E5E4"
  border-strong: "#D6D3D1"
  text: "#1C1917"
  text-secondary: "#57534E"
  text-muted: "#6B645F"
  accent: "#1757AC"
  accent-hover: "#0F4A96"
  on-accent: "#FFFFFF"
  accent-soft: "#E8F1FC"
  good: "#006C10"
  good-soft: "#E7F6E9"
  caution: "#7A5200"
  caution-soft: "#FFF3D1"
  serious: "#9A3D0C"
  serious-soft: "#FDEBE1"
  critical: "#B42324"
  critical-soft: "#FDECEC"
  mark: "#257DE0"
  mark-soft: "#CCE3FD"
  highlight: "#FFF1A8"
typography:
  display:
    fontFamily: Geist
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 2rem
    letterSpacing: -0.01em
  lead:
    fontFamily: Geist
    fontSize: 1.125rem
    fontWeight: 500
    lineHeight: 1.75rem
  title:
    fontFamily: Geist
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1.5rem
  body:
    fontFamily: Geist
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.375rem
  small:
    fontFamily: Geist
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.25rem
  label:
    fontFamily: Geist
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1rem
    letterSpacing: 0.02em
  number:
    fontFamily: Geist Mono
    fontSize: 0.8125rem
    fontWeight: 500
    lineHeight: 1.25rem
rounded:
  sm: 4px
  md: 6px
  lg: 10px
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
  plan-heading:
    textColor: "{colors.text}"
    typography: "{typography.lead}"
  plan-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    padding: 16px
  tab-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
  tab-idle:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.md}"
---

## Overview

Next Round is used by a creative strategist on planning morning, with last round's
results open in another tab. They come with one question: what do I make next, and
why. The page answers it as one list. Each line is a number of ads, what to make,
and the one reason for it. Everything that backs a line up stays shut until someone
asks for it.

A first-time reader has a question before that one: what is this. So the page opens
with one sentence and three steps that say what the tool reads, what it checks and
what it gives back. Only then does it show a result.

Who uses it: a strategist who owns one to three accounts. When: once per round, for
ten minutes, before writing the next brief. Main job on the page: read what is
proven, read what to make, open the evidence only where they doubt it, leave with a
plan.

The first screen has to pass a five-second test with someone who has never seen the
tool. They should be able to say what the tool does and what the first line of the
plan is.

## Colors

Warm neutral surfaces and one blue accent for things you can press. Status colors
appear only on verdict chips and flags, always with an icon and a word, never as
the only signal.

- **Background (#FAFAF9), Surface (#FFFFFF), Surface muted (#F5F5F4):** page, cards, and the strip behind the client tabs.
- **Text (#1C1917), Text secondary (#57534E), Text muted (#6B645F):** three levels only.
- **Primary / Accent (#1757AC):** buttons, links, the selected tab. Nothing else is blue except chart marks.
- **Good / Caution / Serious / Critical:** "proven", "not proven yet", "proven, but blocked", "failed check". Each has a soft background for chips.
- **Mark (#257DE0):** the single color for data marks. Both sides of a comparison use it. The row label says which side is which.
- **Highlight (#FFF1A8):** the quoted span inside a source document.

## Typography

Geist for text, Geist Mono for numbers in tables so columns line up. Seven sizes.
Body is 14px. Lead (18px) is used once, for the heading of the plan. Row titles use
Title. The number of ads on each row uses Display. Nothing is set in all caps.

## Layout

One column, 960px at most, read top to bottom: what the tool does (one sentence and
three steps), the sample clients, the plan as one list, rules and questions, and a
short footer on how the page was made. Each row of the plan reads left to right: how
many ads, what to make, and the verdict chip at the far right. The reason sits under
the title. Rows share one card and are separated by a 1px line. Spacing follows a
4px grid. Rows have 16px padding. Section titles sit 32px below the section before.

## Elevation & Depth

Flat. Cards are separated by a 1px border, no shadows. The source drawer is the only
layered surface and uses a 1px border plus a dimmed backdrop.

## Shapes

Cards 10px radius, controls 6px, chips fully rounded. Data marks: a dot of 8px or
more with a 2px surface ring, a 2px range line, a 1px target line.

## Components

- **Client tabs:** one tab per account, with its stage underneath. The selected tab is a white surface on the muted strip.
- **Steps strip:** three small cards under the page title. Reads last round, checks every win, plans the next round. Each has a number, a title and one line. It is the only place the page explains itself.
- **Plan heading:** "What to make next round" in Lead, one sentence written by code that counts the verdicts, the number of ads planned and the one button to copy the plan. An outside event that touched every ad gets one line here.
- **Status line:** one small line under the heading that says who wrote what is on screen (a person, for the hand-written example, or the AI) and holds the button to run the AI.
- **Plan row:** the number of ads in Display at the left, then the plan's title, then one paragraph that names both sides of the test, gives the two costs and the purchases behind them, and the single reason for the verdict. The verdict chip sits at the right. One text button opens the evidence.
- **Verdict chip:** four verdicts only. Proven, Proven but blocked, Not proven yet, No difference. Each has an icon and a word.
- **Evidence (inside a row, shut by default):** the numbers table with a range mark, the precise sentence about chance, anything to keep in mind with its source quote, what the brief bet on, which ads were compared, and the control to make your own call. It opens with what to make and why.
- **Client-ask row:** same shape as a plan row, for lines that come from a client request instead of a test. Its chip says "Client ask".
- **Range mark:** dot at cost per purchase, line across the likely range, vertical line at the client's target. An arrowhead when the range runs off the scale. Lower is better, and the column header says so.
- **Flag:** inset block with a 2px left rule. Caution for a design problem, serious for a client rule, muted for a note that does not change the verdict.
- **Quote:** muted inset block with the document name and date. Pressing it opens the source with the span highlighted.
- **Source drawer:** the full document on the right, quote highlighted, closes on Escape.
- **Own-call form:** three choices and a required reason. The row then shows "Your call" in place of the computed verdict, with the reason.
- **Rules and questions:** two plain lists under the plan. Rules every new ad has to follow, each with a link to its source. Questions to ask the client before briefing.
- **Footer:** one sentence on who read, who counted and how many checks passed, with the checks, the documents and everything pulled from them behind two disclosures.

## Do's and Don'ts

- Do say what the tool does before showing what it found.
- Do answer the question at the top of the page before showing any evidence.
- Do write every verdict as a sentence that names both sides.
- Do show how many purchases a claim rests on, every time.
- Do keep one reason per row. More than one goes inside the evidence.
- Do link every flag and rule to the sentence it came from.
- Do label sample data as sample data, and a hand-written example as hand-written.
- Don't use a word on the page that a strategist would not say out loud. No "arms", "bets", "flags" or "hypotheses".
- Don't put a table, a chart or a list of checks on the first screen.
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
- The first two layouts failed a first read with one outside reader, which is why the page now opens by saying what the tool does. The current layout has not been put in front of a working strategist.
