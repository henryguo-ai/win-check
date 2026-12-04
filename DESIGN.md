---
version: alpha
name: Next Round
description: A working tool for creative strategists. Reads like a ledger, not a dashboard.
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
results open in another tab. They come to answer one question before they brief:
what did the last round prove, and what only looks proven. The page should feel like
a ledger a careful colleague prepared. Calm, dense, readable top to bottom. Numbers
and source quotes carry the page. Decoration does not.

Who uses it: a strategist who owns one to three accounts. When: once per round, for
ten minutes, before writing the next brief. Main job on the page: read a verdict,
check the evidence behind it, accept or overrule it, leave with a plan.

## Colors

Warm neutral surfaces and one blue accent for things you can press. Status colors
appear only on verdict and action chips, always with an icon and a word, never as
the only signal.

- **Background (#FAFAF9), Surface (#FFFFFF), Surface muted (#F5F5F4):** page, cards, and inset panels such as quotes.
- **Text (#1C1917), Text secondary (#57534E), Text muted (#6B645F):** three levels only.
- **Primary / Accent (#1757AC):** buttons, links, the selected tab. Nothing else is blue except chart marks.
- **Good / Caution / Serious / Critical:** "proven", "not proven yet", "blocked by a client rule", "failed check". Each has a soft background for chips.
- **Mark (#257DE0):** the single color for data marks. Both arms of a comparison use it. The row label says which arm is which.
- **Highlight (#FFF1A8):** the quoted span inside a source document.

## Typography

Geist for text, Geist Mono for numbers so columns line up. Six sizes. Body is 14px.
Nothing is set in all caps except short labels, and those are 12px medium.

## Layout

One column of evidence on the left, the plan on the right, both visible at 1280px.
Below 1024px the plan drops under the evidence. Spacing follows a 4px grid. Cards
have 16px padding and 12px between them. Section titles sit 24px above their content.

## Elevation & Depth

Flat. Cards are separated by a 1px border, no shadows. The source drawer is the only
layered surface and uses a 1px border plus a dimmed backdrop.

## Shapes

Cards 10px radius, controls 6px, chips fully rounded. Data marks: a dot of 8px or
more with a 2px surface ring, a 2px range line, a 1px target line.

## Components

- **Client tabs:** one tab per account, with its stage underneath. The selected tab is a white surface on the muted strip.
- **Run bar:** one line that says where the reading on screen came from (a model run, a saved run, or the hand-written answer key) and holds the one primary button.
- **Verdict card:** verdict in words, verdict chip, the bet, two side rows with numbers and a range mark, one plain-language sentence about chance, flags with their source quote, the actions the evidence allows, and a control to overrule.
- **Side row:** label, ads, spend, purchases, cost per purchase with its likely range. Numbers in mono, right aligned.
- **Range mark:** dot at cost per purchase, line across the likely range, vertical line at the client's target. An arrowhead when the range runs off the scale. Lower is better, and the column header says so.
- **Flag:** inset block with a 2px left rule. Caution for a design problem, serious for a client rule, muted for a note that does not change the verdict.
- **Quote:** muted inset block with the document name and date. Pressing it opens the source with the span highlighted.
- **Source drawer:** the full document on the right, quote highlighted, closes on Escape.
- **Overrule form:** three choices and a required reason. The reason is shown on the card and on the plan.
- **Plan item:** action chip, number of ads, what to make, why, links back to the test and the client facts it rests on.
- **Checks list:** each automatic check with pass counts. Failures are listed in words.

## Do's and Don'ts

- Do put the verdict in words first and the numbers second.
- Do show how many purchases a claim rests on, every time.
- Do link every flag to the sentence it came from.
- Do label sample data as sample data.
- Don't use color alone to say good or bad.
- Don't show a winner badge on a result that is too thin to read.
- Don't add charts beyond the range mark. The numbers are the content.
- Don't introduce a color or size that is not a token here.

## Known Gaps

- No dark theme yet.
- No mobile layout below 640px. The tool is used at a desk.
- Empty, loading and error states are specified only for the analysis run.
- The plan cannot be edited in place yet. The strategist overrules a verdict or copies the plan out.
- The components are hand-written in the shadcn structure because the shadcn registry was not reachable when this was built. Swap in the real components later.
