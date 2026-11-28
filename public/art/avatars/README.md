# Signal Lost — avatar kit

Seven static portrait styles for the four-person cast plus the victim, generated
once and committed as local SVGs. There are no runtime API calls, no remote
image requests, and no image-generation models in the product.

Open **[docs/avatar-styles.html](../../../docs/avatar-styles.html)** from the
repo root to see every style at 28, 32, 40, and 64 CSS px, plus Julian at
200 CSS px. The preview is documentation; it is not part of the built app.

## The cast

| Person | Seed | File id | Initials | Color cue |
|---|---|---|---|---|
| Maya Chen | `maya-chen` | `maya` | `MC` | `#6f9e8f` |
| Devon Reyes | `devon-reyes` | `devon` | `DR` | `#c58b5a` |
| Elena Sato | `elena-sato` | `elena` | `ES` | `#8a7fb0` |
| Marcus Vale | `marcus-vale` | `marcus` | `MV` | `#a56b5c` |
| Julian Ashford (victim) | `julian-ashford` | `julian` | `JA` | `#8a8f96` (neutral) |

Every style contains `maya.svg`, `devon.svg`, `elena.svg`, `marcus.svg`, and
`julian.svg` under `public/art/avatars/<style>/`. All are 256 × 256 SVGs, so
they stay sharp at every display size. Julian is not part of the four-person
Settings preview grid; the app resolves him with `victimAvatarSrc(style)`.

## The shipped set

| Style id | Label | License | Credit |
|---|---|---|---|
| `notionists` | NOTIONISTS | CC0 1.0 | Notionists by Zoish, via DiceBear 11.x |
| `personas` | PERSONAS | CC BY 4.0 | Personas by Draftbit, via DiceBear 11.x |
| `adventurer` | ADVENTURER (default) | CC BY 4.0 | Adventurer by Lisa Wischofsky, via DiceBear 11.x |
| `micah` | MICAH | CC BY 4.0 | Avatar Illustration System by Micah Lanier, via DiceBear 11.x |
| `lorelei` | LORELEI | CC0 1.0 | Lorelei by Lisa Wischofsky, via DiceBear 11.x |
| `pixel-art` | PIXEL ART | CC0 1.0 | Pixel Art by DiceBear, via DiceBear 11.x |
| `dither` | DITHER | MIT / CC0 base | Lorelei base art by Lisa Wischofsky (CC0 1.0); 4×4 Bayer dithering adapted from dither-avatar by Maarten Keizer (MIT) |

Adventurer is the default in `DEFAULT_AVATAR_STYLE` and in the Settings
previews. The component keeps the coloured sets in colour with a light
`saturate(1.04) contrast(1.02)` treatment; there is no noir grayscale. DITHER
stays monochrome, and PIXEL ART keeps `image-rendering: pixelated`. The circular
paper disc, neutral border ring, and fixed geometry come from `src/styles.css`
and `src/avatars.css`.

Every portrait also carries a 1px person-colour ring drawn inside the disc:
Maya `#6f9e8f`, Devon `#c58b5a`, Elena `#8a7fb0`, Marcus `#a56b5c`, and Julian
`#8a8f96`. The ring is applied by `Avatar` from the local path id, so Settings
previews, the rail, chat, case board, and case-file choices share one treatment.
It does not signal the killer.

## Style resolution

The canonical app call sites point at the Notionists path:

```tsx
<Avatar
  src="/art/avatars/notionists/maya.svg"
  initials="MC"
  size={32}
  alt="Maya Chen"
/>
```

`src/components/Avatar.tsx` rewrites only the style segment of an
`/art/avatars/<style>/<id>.svg` path to the selected style and keeps the same
person id. The selection lives in `decode:avatar-style` and is also persisted
with the rest of `decode:preferences`. Settings previews pass the optional
`styleId` prop so each tile can show its own style without changing the active
choice. The default is `adventurer`; an existing stored choice still wins.

The victim is just another id in the same directories:

```tsx
<Avatar
  src={victimAvatarSrc(style)}
  initials="JA"
  size={200}
  alt="Portrait of Julian Ashford"
/>
```

`victimAvatarSrc(style)` returns `/art/avatars/<style>/julian.svg`.
`/art/victim/julian.svg` remains as a legacy standalone copy and is not
rewritten by the style resolver.

Missing or failed images fall back to mono initials on the same paper disc at
the same size. The component never fetches a replacement face.

## Size ladder

| Size | Use |
|---|---|
| **28 px** | Group stacks and boot header. Always paired with a name or member count. |
| **32 px** | Left-rail DMs, chat message rows, target avatars. Default chat size. |
| **36 px** | Settings style-preview tiles. |
| **40 px** | Selected DM header. |
| **64 px** | People-tab dossiers. |
| **200 px** | Victim portrait in the case header. Case detail only. |

## Treatment

- Disc: `#efe6d3`, slightly darker than the case-board paper (`#f3eee5`), so it
  reads as a pasted sketch on paper and a warm token on charcoal.
- Ink: `#1b1815` for the ink styles; the coloured styles keep their own palette.
- Colour: `filter: saturate(1.04) contrast(1.02)` on every image. No grayscale,
  so Personas, Adventurer, Micah, and Pixel Art render in full colour. DITHER
  opts out of the filter.
- Shape: circle. The component clips with `border-radius: 50%`.
- Ring: neutral `1px` border from `src/styles.css`, plus the person-colour cue
  drawn as a `1px` inset ring over the image. The selected-target ring stays
  white and sits outside it.
- DITHER assets bake the same paper disc and use `#1b1815` halftone ink.
- No CSS recoloring of faces, status dots, square mugshot crop, or guilt tell.
  The killer gets no special treatment. Suspects and victim use the same code
  path; only the id changes the accent colour.

## Reproducing the DiceBear styles

The seeds are fixed. Do not randomize them at runtime; the cast must be stable
across reloads, devices, and the demo recording.

Shared parameters:

```text
size=256
backgroundColor=efe6d3
borderRadius=50
```

Example:

```text
https://api.dicebear.com/11.x/personas/svg?size=256&seed=maya-chen&backgroundColor=efe6d3&borderRadius=50
```

Notionists was rendered with the earlier paper/ink parameters and explicit
hair, beard, and glasses variants:

```text
https://api.dicebear.com/11.x/notionists/svg?size=256&backgroundColor=efe6d3&paperColor=efe6d3&inkColor=1b1815&borderRadius=50&gestureProbability=0&hairProbability=100&seed=maya-chen&hairVariant=variant14&beardProbability=0&glassesProbability=0
```

| Person | Notionists options |
|---|---|
| Maya | `hairVariant=variant14`, `beardProbability=0`, `glassesProbability=0` |
| Devon | `hairVariant=variant22`, `beardVariant=variant03`, `beardProbability=100`, `glassesProbability=0` |
| Elena | `hairVariant=variant28`, `beardProbability=0`, `glassesVariant=variant03`, `glassesProbability=100` |
| Marcus | `hairVariant=variant44`, `beardVariant=variant03`, `beardProbability=100`, `glassesProbability=0` |
| Julian | `hairVariant=variant60`, `beardVariant=variant02`, `beardProbability=100`, `glassesVariant=variant03`, `glassesProbability=100`, `clothesVariant=variant06`, `clothesGraphicProbability=0` |

The four suspects use the shared parameters only, except Notionists, which
keeps its explicit paper/ink and variant options. Julian adds a
style-appropriate older-CEO read in every set (seed `julian-ashford`):

| Style | Julian options |
|---|---|
| Notionists | The row above: receding hair `variant60`, full beard `variant02`, wire glasses `variant03`, blazer `clothesVariant=variant06` |
| Personas | `hairVariant=balding`, `hairColor=dee1f5`, `facialHairVariant=beardMustache`, `facialHairProbability=100`, `facialHairColor=6c4545`, `eyesVariant=glasses`, `clothesVariant=squared`, `clothingColor=362c47`, `noseVariant=wrinkles`, `mouthVariant=smirk` |
| Adventurer | `hairVariant=short19`, `hairProbability=100`, `hairColor=afafaf`, `glassesVariant=variant03`, `glassesProbability=100`, `detailsVariant=mustache`, `detailsProbability=100`, `skinColor=ecad80` (this set has no full-beard component) |
| Micah | `hairVariant=dougFunny`, `hairColor=d2eff3`, `facialHairVariant=beard`, `facialHairProbability=100`, `facialHairColor=000000`, `glassesVariant=round`, `glassesProbability=100`, `clothesVariant=collared`, `shirtColor=000000`, `mouthVariant=smirk` |
| Lorelei | `hairVariant=variant25`, `hairProbability=100`, `beardVariant=variant02`, `beardProbability=100`, `glassesVariant=variant03`, `glassesProbability=100`, `earringsProbability=0`, `frecklesProbability=0`, `hairAccessoriesProbability=0` |
| Pixel Art | `hairVariant=short07`, `hairProbability=100`, `hairColor=28150a`, `beardVariant=variant01`, `beardProbability=100`, `glassesVariant=light05`, `glassesProbability=100`, `clothesVariant=variant01`, `clothingColor=03396c`, `hatProbability=0`, `accessoriesProbability=0` |
| Dither | Derived from the Lorelei Julian PNG using the DITHER pipeline below |

Full example for Personas Julian:

```text
https://api.dicebear.com/11.x/personas/svg?size=256&seed=julian-ashford&backgroundColor=efe6d3&borderRadius=50&hairVariant=balding&hairColor=dee1f5&facialHairVariant=beardMustache&facialHairProbability=100&facialHairColor=6c4545&eyesVariant=glasses&clothesVariant=squared&clothingColor=362c47&noseVariant=wrinkles&mouthVariant=smirk
```

Preserve the SVG `<metadata>` block if you optimize with SVGO. It carries the
provenance. The cast and Julian sets were generated on 2026-11-28; the
Notionists suspects were generated on 2026-11-27. Both target DiceBear `11.x`;
if the major version changes, re-render and re-QA rather than mixing versions.

## Reproducing DITHER

`dither-avatar` 1.0.0 (MIT, Maarten Keizer) is a zero-dependency deterministic
SVG avatar generator, but its stock output is an abstract tonal gradient rather
than a portrait. For a cast that has to read as people, the style instead uses
its 4×4 Bayer ordered-dither matrix on the Lorelei portraits:

1. Fetch the Lorelei PNG for each seed at 256 px with
   `backgroundColor=efe6d3` and `borderRadius=0`. For Julian, use the same
   hair, beard, and glasses options as the Lorelei row above.
2. Convert to grayscale, autocontrast, and apply contrast `1.3`.
3. Lift values at or above `235` to pure white so the paper disc stays clean,
   then resize to a 40 × 40 grid.
4. Apply the 4 × 4 Bayer threshold with gamma `0.62`, using the standard matrix
   `[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]` and a radial mask at
   `r = 20` so ink stays inside the circle.
5. Write each run of ink as a 1 px path on a 40 × 40 viewBox, with a `#efe6d3`
   paper circle and `#1b1815` ink.

The resulting SVGs contain a provenance comment and are committed. There is no
runtime dependency on `dither-avatar` or any image library.

## Licensing

DiceBear's library code is MIT; each style's art keeps its own license.

- **Notionists** by Zoish — CC0 1.0,
  <https://creativecommons.org/publicdomain/zero/1.0/>.
  Source: <https://heyzoish.gumroad.com/l/notionists>.
- **Personas by Draftbit** — CC BY 4.0,
  <https://creativecommons.org/licenses/by/4.0/>.
  Source: <https://personas.draftbit.com/>.
  Attribution: “Personas by Draftbit, licensed under CC BY 4.0, via DiceBear.”
- **Adventurer** by Lisa Wischofsky — CC BY 4.0,
  <https://creativecommons.org/licenses/by/4.0/>.
  Source: <https://www.figma.com/community/file/1184595184137881796>.
  Attribution: “Adventurer by Lisa Wischofsky, licensed under CC BY 4.0, via
  DiceBear.”
- **Avatar Illustration System** by Micah Lanier — CC BY 4.0,
  <https://creativecommons.org/licenses/by/4.0/>.
  Source: <https://www.figma.com/community/file/829741575478342595>.
  Attribution: “Avatar Illustration System by Micah Lanier, licensed under
  CC BY 4.0, via DiceBear.”
- **Lorelei** by Lisa Wischofsky — CC0 1.0,
  <https://creativecommons.org/publicdomain/zero/1.0/>.
  Source: <https://www.figma.com/community/file/1198749693280469639>.
- **Pixel Art** by DiceBear — CC0 1.0,
  <https://creativecommons.org/publicdomain/zero/1.0/>.
  Source: <https://www.figma.com/community/file/1198754108850888330>.
- **DITHER** — base art Lorelei (CC0 1.0), dithering matrix adapted from
  [dither-avatar](https://github.com/maartenkeizer/dither-avatar) 1.0.0,
  MIT © Maarten Keizer.
