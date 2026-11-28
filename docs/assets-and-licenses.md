# Assets and licenses

DECODE ships only local assets. There are no runtime image, font, or icon
requests to third parties.

## Code

- **Project code:** Apache License 2.0. See `../LICENSE`.

## Typefaces

| Asset | Use | License | Source |
|---|---|---|---|
| **OpenCode** (`public/fonts/opencode.otf`) | DECODE wordmark and landing title only | © Anomaly / OpenCode. No license file is embedded or published; supplied by the project owner from <https://opencode.ai/font>. **Not covered by Apache 2.0.** | <https://opencode.ai/font> |
| **Instrument Sans** | Default UI and chat | SIL OFL 1.1 | Fontsource |
| **Instrument Serif** | Optional Settings UI cycle | SIL OFL 1.1 | Fontsource |
| **JetBrains Mono** | Labels, data, buttons | SIL OFL 1.1 | Fontsource |

The OpenCode face is a display asset, not body copy. It is kept out of the
font stack for UI text. Before publishing the repository, confirm that the
upstream terms allow the file to be redistributed, or replace it with a
licensed geometric display face and re-render the wordmark.

## Icons

- **game-icons.net** — 56 curated SVGs in `public/icons/game/`.
- **License:** CC BY 3.0, <https://creativecommons.org/licenses/by/3.0/>.
- **Attribution:** “Icons made by Lorc, Delapouite, Skoll, Andy Meneely, Sbed,
  DarkZaitzev, and Seregacthtuf from <https://game-icons.net>.”
- Per-icon authors and source links: `public/icons/game/README.md`.
- **Tabler Icons 3.53.0** — small utility controls only, MIT,
  <https://tabler.io/icons>.

## Avatars

All avatar files are local SVGs under `public/art/avatars/<style>/`. The app
selects a style at runtime; the shipped cast and the victim are fixed by seed.
Adventurer is the default style. The coloured sets render in full colour with a
light `saturate(1.04) contrast(1.02)` treatment; DITHER stays monochrome and
PIXEL ART keeps `image-rendering: pixelated`.

Each style contains the four suspects (`maya`, `devon`, `elena`, `marcus`), the
two contacts (`priya`, `rosa`), and the victim (`julian`, seed
`julian-ashford`). The contacts and Julian are never part of the four-person
Settings preview grid. Every portrait gets a 1px person-colour ring (Maya
`#6f9e8f`, Devon `#c58b5a`, Elena `#8a7fb0`, Marcus `#a56b5c`, Priya `#6d8ea8`,
Rosa `#c97b84`, Julian neutral `#8a8f96`); it is an identity cue, not a guilt
signal.

The DiceBear sets have no sex/gender switch. Maya and Elena are read through
long/medium hair silhouettes, no facial hair, and earrings/eyelashes where the
style supports them. Priya adds a 41-year-old boardroom read (structured hair,
glasses, blazer/collar) and Rosa a 27-year-old warm read (curly/loose hair,
hoops, warm clothing), both distinct from Maya and Elena. Devon and Marcus use
short or bald hair, facial hair where available, and no earrings. Julian keeps
the older-CEO read. The exact per-person options are in
`public/art/avatars/README.md` and `docs/avatar-styles.html`.

A size/legibility sheet, including Julian across all seven styles at 200 px, is
in `docs/avatar-styles.html`.

| Style | Creator / source | License | Attribution |
|---|---|---|---|
| **Notionists** | Zoish · <https://heyzoish.gumroad.com/l/notionists> | CC0 1.0 | “Avatars: Notionists by Zoish, via DiceBear 11.x (CC0 1.0).” |
| **Personas** | Draftbit · <https://personas.draftbit.com/> | CC BY 4.0 | “Personas by Draftbit, licensed under CC BY 4.0, via DiceBear.” |
| **Adventurer** | Lisa Wischofsky · <https://www.figma.com/community/file/1184595184137881796> | CC BY 4.0 | “Adventurer by Lisa Wischofsky, licensed under CC BY 4.0, via DiceBear.” |
| **Micah** | Micah Lanier · <https://www.figma.com/community/file/829741575478342595> | CC BY 4.0 | “Avatar Illustration System by Micah Lanier, licensed under CC BY 4.0, via DiceBear.” |
| **Lorelei** | Lisa Wischofsky · <https://www.figma.com/community/file/1198749693280469639> | CC0 1.0 | “Lorelei by Lisa Wischofsky, via DiceBear 11.x (CC0 1.0).” |
| **Pixel Art** | DiceBear · <https://www.figma.com/community/file/1198754108850888330> | CC0 1.0 | “Pixel Art by DiceBear, via DiceBear 11.x (CC0 1.0).” |
| **DITHER** | Lorelei base art by Lisa Wischofsky; 4×4 Bayer dithering adapted from [dither-avatar](https://github.com/maartenkeizer/dither-avatar) 1.0.0 | CC0 1.0 base / MIT dither code | “Lorelei by Lisa Wischofsky (CC0 1.0). Dithered with a 4×4 Bayer implementation adapted from dither-avatar by Maarten Keizer (MIT).” |

DiceBear's library code is MIT; the style art remains under the licenses above.
The DITHER assets are generated once and committed. `dither-avatar` is not a
runtime dependency: its stock output is an abstract tonal gradient rather than
a portrait, so its Bayer matrix was applied offline to the Lorelei cast.

## Original artwork

- `public/art/deck-photo.svg` — the case's last photograph; original vector
  illustration created for this project.
- `public/art/cabin-map.svg` — original vector site plan created for this
  project.
- Hero background: `deck-photo.svg` behind a solid black overlay. No stock
  photography is shipped.

## Reference material (not shipped)

- `inspo/` at the workspace root contains design references, the supplied
  OpenCode font, and the game-icons source archive. Reference screenshots and
  third-party site designs are not part of the build and must not be
  redistributed.
- No colors, artwork, code, or assets from opencode.ai, Beacon, or the
  inspiration screenshots were copied into the product. Their layout and
  typographic structure informed the design only.

## Runtime services

Firebase AI Logic, Gemini, App Check, and Firebase Hosting are used under
Google's terms. The app ships no API keys; `.env.local` is ignored and never
committed.
