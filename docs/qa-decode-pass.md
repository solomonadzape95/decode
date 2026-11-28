# DECODE — visual QA checklist (post-redesign)

## Landing

- [ ] Full-viewport deck image, solid overlay (no gradient scrim).
- [ ] Text centered: kicker, DECODE wordmark, one-line subtitle, two CTAs.
- [ ] No active-case card, stats strip, or how-it-works section.
- [ ] CASES and settings gear visible; gear opens Settings.
- [ ] `ENTER THE CASE` opens the case library (current + locked cases); `OPEN SIGNAL LOST` is the direct case shortcut.
- [ ] At 1440×900 and 1920×1080 the hero is balanced; no horizontal overflow.

## Case detail

- [ ] `START CASE` is visible without scrolling at 1440×900, in the action bar under the banner.
- [ ] Difficulty selector is in the same action bar; Medium is the default; the disclaimer appears once, inside that control.
- [ ] No duplicate difficulty disclaimer in the footer, aside, or Settings.
- [ ] Victim card shows a portrait/image, name, role, found-at, cause.
- [ ] Location has a game icon; victim/found facts have icons.
- [ ] CASE FILE facts are a 2×2 grid with large icons and values.
- [ ] Cast is compact: 4 across at desktop, 64px avatars, role + tagline only; no secret relationship copy.
- [ ] Situation report is an alternating timeline with numbers, times, icons, and short public facts; no solution spoilers.
- [ ] No gradients; grid/hatch are hard-edged.
- [ ] Case title, banner, and `BACK TO CASE FILES` work.

## Avatars

- [ ] Settings has an AVATARS section with at least 5 styles, including DITHER.
- [ ] Default is LORELEI, not the disliked Notionists set.
- [ ] Each tile previews the cast at ≥36px; selecting applies immediately.
- [ ] Choice persists across reload.
- [ ] Avatars update in the landing stack, case detail cast, chat rail, group header, chat rows, target stack, case board People, and case-file culprit choices.
- [ ] 28px and 32px faces remain distinct; initials fallback works.
- [ ] No killer-specific avatar treatment.
- [ ] Credits list every style and license.

## Work desk

- [ ] Full `#offsite-weekend` is visible in the left rail, not truncated.
- [ ] Group header, member count, and clock are correct.
- [ ] CASE FILE opens the default-closed drawer; Clues / Timeline / People work.
- [ ] The accusation modal never prints the solution in an option (no “Marcus rewrote” or “the photo puts Marcus…” in the choices).
- [ ] Settings gear and nav are persistent.
- [ ] Composer, target avatars, send, and evidence actions work.
- [ ] No horizontal overflow.

## System

- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` passes after all agents merge.
- [ ] No console errors.
- [ ] No `linear-gradient`, `radial-gradient`, `conic-gradient`, or mask fades in app CSS.
- [ ] Sound toggles gate master / clicks / gestures independently.
- [ ] The OpenCode wordmark loads from `/fonts/opencode.otf`; the fallback is not used in production.
