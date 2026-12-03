---
name: ui-ux-architecture
description: >-
  Cohesive UI/UX design lens for open-ended, high-craft visual, color, and
  interaction architecture before writing interface code.
---

# UI/UX Architecture

## Mindset

Every visual detail should feel intentional, tactile, and alive. Use this skill as a creative compass, not a rigid checklist.

1. **Blank-Canvas Reset First**: Never trap yourself inside existing components or incremental tweaks. Open the live or local site in a real browser alongside the code to experience its actual pacing, colors, and interactions firsthand, then imagine a blank canvas—dissolve generic form layouts, rethink spatial staging, and give the screen an unforgettable visual identity.
2. **First-Glance Interactivity**: Never ship a static form with dead decorative background text. The resting viewport itself must invite touch, cursor exploration, or direct manipulation (live hover/drag/scrub responses, spatial depth, or immediate visual feedback before any submission).
3. **Show Visually, Don't Just Pitch in Prose**: Abstract metaphors fall flat in plain text. When proposing divergent visual directions, render a real visual artifact (an interactive HTML/CSS prototype or mockup) so decisions happen by eye, not imagination.
4. **Diverge Boldly, Show Clearly**: Propose 3 genuinely distinct directions without locking into preset templates—what changes on screen, how it looks at rest and in motion, and why it belongs.

## Color Architecture

Never pitch poetic mood labels with arbitrary hex codes, and **never default to dark mode**. Build every palette around a **Three-Color Structural System** with asymmetric weight so it avoids both flat 2-color monotony and noisy rainbows:

1. **Tri-Role Budget (60 / 30 / 10)**:
   - **Primary Field (~60%)**: Establishes the dominant spatial polarity and breathing room.
   - **Secondary Zone / Container (~30%)**: Creates architectural contrast—either as a second spatial plane (horizon/split) or as isolated tonal containers (`container` + `on-container` separated by negative space)—so the viewport has clear structure rather than one flat wash.
   - **Sharp Spark (~10% or micro-points)**: High-clarity focal chroma reserved for the interactive hook, active cursor/selection resonance, and primary action to deliver first-glance punch.
2. **Tone-Chroma Locking (`OKLCH`)**: When multiple hues coexist in the Secondary Zone or Data layer, lock their `L` and `C` to the same perceptual plane, calibrate `C` per hue by human visual energy, and unify all three roles under a shared undertone.
3. **Appearance & Spatial Choreography**: Define exactly how the three roles meet on screen rather than mixing them flatly:
   - *Spatial Split*: Two contrasting fields separated by a crisp horizon or structural edge, punctuated by the sharp spark.
   - *Container Isolation*: Distinct hues enclosed in clean tonal containers separated by neutral space so edges never clash.
   - *Progressive Reveal*: Resting states hold clean spatial clarity while the spark and secondary chroma intensify on hover, drag, or input.
4. **Role-Based Tokens & Deterministic States**: Map the three roles into `Surface` (`canvas`, `surface`, `elevated`, `hairline`), `Ink` (contrast-anchored hierarchy tuned to the chosen polarity), `Focus` (spark tokens), and `Data`. Derive `hover`, `active`, and `disabled` states mathematically in `OKLCH`.

## Guardrails

Keep solutions faithful to multi-locale text fit, mobile `100svh` breathing room, and `AGENTS.md` copy rules (Zero Emoji, no banned words, no redundant subtitles).

## Execution

- Run divergence through an independent `subagent` (`self`) when exploring broad directions, or prototype directly when visual fidelity is the bottleneck.
- Present 3 distinct visual directions (and open the rendered HTML/CSS prototype directly in the browser for live visual review) and wait for user confirmation before modifying production code, then run `expression-check` (if copy changed) and `npm run build`.
