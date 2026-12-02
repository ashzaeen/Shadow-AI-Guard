# Design System: Console

Built with Hallmark (theme Console, genre modern-minimal, shape Map / Diagram). Tokens live in `dashboard/app/tokens.css`, shared rules in `base.css`, components in `globals.css`; the stamp at the top of `globals.css` records every decision and waiver.

## World
A graphite instrument. Three stepped ground colors, pale ink, 1px hairline panels. Amber means a person (the one primary control, the employee's choice). Cool blue means an instrument (what the system measured, redaction bars, report values). Green and red appear only for status: Allow and Block.

## Signature
The live map on the landing page: a message travels from what the employee types, through the guard on the device, to what the AI receives, with a branch labelled "counts only" down to what the dashboard receives. It runs the real detector and policy code.

## Type
Host Grotesk 400 and 500 for everything a person reads; Atkinson Hyperlegible Mono for what the system wrote (log rows, counts, placeholders, timestamps). Title Case for all interface text; no all-caps or tracked labels.

## Rules
- Colors and fonts only through tokens. No shadows, glows or gradients on surfaces.
- One amber primary action per view; secondary actions are outlined.
- A rule's outcome is never shown by color alone: Redact, Block, Warn and Allow each carry an icon and a word.
- Report buckets under k people are hatched, never drawn as a small number.
- No invented customers, figures or testimonials. Stage label: Public Beta.
- Motion: redaction bars stamp in once; everything else answers input. Reduced motion is respected.

## Notes
`/design` (local development only) still documents the previous Chain of Custody system and needs rewriting.
