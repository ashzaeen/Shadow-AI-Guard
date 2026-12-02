# Design System: Chain of Custody

Shadow AI Guard treats a sensitive message like evidence: sealed on the device, tagged, and logged by count. The live reference is the `/design` page; tokens live in `app/globals.css`; components in `components/`.

## World
Clear evidence-bag ground, label-stock panels, graphite ink, one committed seal red used as tamper-tape bands and the Block state. Signature object: the evidence tag (punched hole, ruled mono fields). Signature move: a redaction bar stamped in from the left when a value is sealed.

## Tokens
- Color: bag `#edf1f3`, label `#ffffff`, ink `#12171c`, ink-2 `#48535e`, rule `#c5cfd6`, seal `#d4231b`, custody `#17613f`, caution `#f5b800`.
- Type: Archivo (width axis, 800) for display and headings; Public Sans for body; Chivo Mono only for tag fields, logs, placeholders. Scale ratio 1.25 from 16px; display clamps to 3.4rem.
- Space: 4px base (4, 8, 12, 16, 24, 32, 48, 64, 96). Radius 2, 6, 12. Shadow: 1px edge plus soft offset blur. One easing curve, `cubic-bezier(0.16, 1, 0.3, 1)`.

## Rules
- Color means state: red held, amber decide, green verified. Never color alone: badges carry an icon and a word.
- All interface text is Title Case. No `text-transform`.
- Operate surfaces (`/demo`, `/admin`, `/setup`) use standard controls: tables, selects, tabs, buttons. The world supplies type, palette, density and the tag.
- Report buckets under k people are hatched, never drawn small.
- No invented customers, figures, testimonials or pricing. Stage label: Public Beta.

## Components
Buttons (primary, secondary, ghost, small, disabled), state badges, chips, segmented control, evidence tag, redaction bar, tamper tape, ledger table, notices, panels, stepper, bar report, app bar, site nav and footer.

## Motion
Tape drifts in the header; redaction bars stamp in; everything else responds to input. All motion stops under `prefers-reduced-motion`.
