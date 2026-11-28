# Signal Lost — avatar kit

Seven static portrait styles for the four-person suspect cast, the two contacts,
and the victim, generated once and committed as local SVGs. There are no runtime
API calls, no remote image requests, and no image-generation models in the
product.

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
| Priya Raman (contact, 41) | `priya-raman` | `priya` | `PR` | `#6d8ea8` |
| Rosa Alvarez (contact, 27) | `rosa-alvarez` | `rosa` | `RA` | `#c97b84` |
| Julian Ashford (victim) | `julian-ashford` | `julian` | `JA` | `#8a8f96` (neutral) |

Every style contains `maya.svg`, `devon.svg`, `elena.svg`, `marcus.svg`,
`priya.svg`, `rosa.svg`, and `julian.svg` under
`public/art/avatars/<style>/`. All are 256 × 256 SVGs, so they stay sharp at
every display size. The Settings preview grid remains the four suspects; the
contacts and Julian are resolved by the same `Avatar` path but are not tiles in
that grid.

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
Maya `#6f9e8f`, Devon `#c58b5a`, Elena `#8a7fb0`, Marcus `#a56b5c`, Priya
`#6d8ea8`, Rosa `#c97b84`, and Julian `#8a8f96`. The ring is applied by `Avatar`
from the local path id, so Settings previews, the rail, chat, case board,
case-file choices, and contact rows share one treatment. It does not signal the
killer.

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

Contacts use the same canonical path, for example
`/art/avatars/notionists/priya.svg` and `/art/avatars/notionists/rosa.svg`.
`Avatar` rewrites them to the active style exactly like a suspect and adds their
accent ring from `AVATAR_ACCENTS`. They are not added to `AVATAR_CAST`, so the
four-person Settings preview grid stays unchanged.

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
  The killer gets no special treatment. Suspects, contacts, and victim use the
  same code path; only the id changes the accent colour.

## Presentation choices

None of the seven DiceBear sets exposes a sex or gender switch. The visual read
is carried by the components each set actually has:

- **Maya and Elena:** long or medium hair silhouettes with no facial hair.
  Where the style supports it, they also get visible earrings
  (`earringsProbability=100`), Micah's eyelash eyebrows, and a positive
  expression. No makeup or skin-tone change is used.
- **Priya and Rosa:** the same female cues, kept distinct from Maya and Elena.
  Priya reads 41 and boardroom through pulled-back/structured hair, glasses in
  every style that supports them, a blazer or dark collared top, and a restrained
  expression. Rosa reads 27 and warm/working-class through loose/curly hair,
  hoop or stud earrings, warm clothing colours, and an open smile.
- **Devon and Marcus:** short or bald hair, `facialHairProbability=100` when the
  style has a beard or mustache, and no earrings.
- **Julian:** the older-CEO read is unchanged: receding/bald hair, beard or
  mustache, glasses where available, and a blazer/formal collar where the style
  supports one.

## Reproducing the DiceBear styles

The seeds are fixed. Do not randomize them at runtime; the cast must be stable
across reloads, devices, and the demo recording.

Shared parameters:

```text
size=256
backgroundColor=efe6d3
borderRadius=50
```

Notionists also uses `paperColor=efe6d3`, `inkColor=1b1815`, and
`gestureProbability=0` on every portrait.

### Notionists

| Person | Options |
|---|---|
| Maya | `hairVariant=variant41`, `beardProbability=0`, `glassesProbability=0`, `eyesVariant=variant01`, `eyebrowsVariant=variant01`, `mouthVariant=variant03` |
| Elena | `hairVariant=variant28`, `beardProbability=0`, `glassesVariant=variant03`, `glassesProbability=100`, `eyesVariant=variant01`, `eyebrowsVariant=variant01`, `mouthVariant=variant03` |
| Devon | `hairVariant=variant22`, `beardVariant=variant03`, `beardProbability=100`, `glassesProbability=0` |
| Marcus | `hairVariant=variant44`, `beardVariant=variant03`, `beardProbability=100`, `glassesProbability=0` |
| Priya | `hairVariant=variant47`, `beardProbability=0`, `glassesVariant=variant03`, `glassesProbability=100`, `clothesVariant=variant06`, `clothesGraphicProbability=0`, `eyesVariant=variant01`, `eyebrowsVariant=variant01`, `mouthVariant=variant03` |
| Rosa | `hairVariant=variant02`, `beardProbability=0`, `glassesProbability=0`, `clothesVariant=variant13`, `eyesVariant=variant01`, `eyebrowsVariant=variant01`, `mouthVariant=variant03` |
| Julian | `hairVariant=variant60`, `beardVariant=variant02`, `beardProbability=100`, `glassesVariant=variant03`, `glassesProbability=100`, `clothesVariant=variant06`, `clothesGraphicProbability=0` |

### Personas

| Person | Options |
|---|---|
| Maya | `hairVariant=long`, `facialHairProbability=0`, `eyesVariant=happy`, `mouthVariant=smile`, `clothesVariant=rounded`, `noseVariant=smallRound` |
| Elena | `hairVariant=bobBangs`, `facialHairProbability=0`, `eyesVariant=open`, `mouthVariant=smile`, `clothesVariant=rounded`, `noseVariant=smallRound` |
| Devon | `hairVariant=fade`, `facialHairVariant=beardMustache`, `facialHairProbability=100`, `eyesVariant=open`, `mouthVariant=smirk`, `clothesVariant=squared` |
| Marcus | `hairVariant=shortComboverChops`, `facialHairVariant=goatee`, `facialHairProbability=100`, `eyesVariant=open`, `mouthVariant=smirk`, `clothesVariant=squared` |
| Priya | `hairVariant=bobCut`, `hairColor=6c4545`, `facialHairProbability=0`, `eyesVariant=glasses`, `mouthVariant=smirk`, `clothesVariant=squared`, `clothingColor=362c47`, `noseVariant=wrinkles` |
| Rosa | `hairVariant=curly`, `facialHairProbability=0`, `eyesVariant=happy`, `mouthVariant=bigSmile`, `clothesVariant=rounded`, `clothingColor=f3b63a`, `noseVariant=smallRound` |
| Julian | `hairVariant=balding`, `hairColor=dee1f5`, `facialHairVariant=beardMustache`, `facialHairProbability=100`, `facialHairColor=6c4545`, `eyesVariant=glasses`, `clothesVariant=squared`, `clothingColor=362c47`, `noseVariant=wrinkles`, `mouthVariant=smirk` |

### Adventurer

| Person | Options |
|---|---|
| Maya | `hairVariant=long07`, `hairProbability=100`, `earringsVariant=variant01`, `earringsProbability=100`, `detailsProbability=0`, `glassesProbability=0` |
| Elena | `hairVariant=long09`, `hairProbability=100`, `earringsVariant=variant02`, `earringsProbability=100`, `detailsProbability=0`, `glassesProbability=0` |
| Devon | `hairVariant=short07`, `hairProbability=100`, `earringsProbability=0`, `detailsVariant=mustache`, `detailsProbability=100`, `glassesProbability=0` |
| Marcus | `hairVariant=short10`, `hairProbability=100`, `earringsProbability=0`, `detailsVariant=mustache`, `detailsProbability=100`, `glassesProbability=0` |
| Priya | `hairVariant=long19`, `hairProbability=100`, `hairColor=562306`, `earringsVariant=variant03`, `earringsProbability=100`, `glassesVariant=variant03`, `glassesProbability=100`, `detailsProbability=0` |
| Rosa | `hairVariant=long06`, `hairProbability=100`, `earringsVariant=variant04`, `earringsProbability=100`, `detailsProbability=0`, `glassesProbability=0` |
| Julian | `hairVariant=short19`, `hairProbability=100`, `hairColor=afafaf`, `glassesVariant=variant03`, `glassesProbability=100`, `detailsVariant=mustache`, `detailsProbability=100`, `skinColor=ecad80` |

Adventurer has no full-beard component; the mustache is the only facial-hair
option and is used for Devon, Marcus, and Julian.

### Micah

| Person | Options |
|---|---|
| Maya | `hairVariant=full`, `hairColor=f4d150`, `earringsVariant=hoop`, `earringsProbability=100`, `facialHairProbability=0`, `eyebrowsVariant=eyelashesUp`, `eyesVariant=smiling`, `mouthVariant=smile`, `glassesProbability=0` |
| Elena | `hairVariant=full`, `hairColor=d2eff3`, `earringsVariant=stud`, `earringsProbability=100`, `facialHairProbability=0`, `eyebrowsVariant=eyelashesDown`, `eyesVariant=smiling`, `mouthVariant=smile`, `glassesProbability=0` |
| Devon | `hairVariant=fonze`, `hairColor=000000`, `earringsProbability=0`, `facialHairVariant=beard`, `facialHairProbability=100`, `facialHairColor=000000`, `eyebrowsVariant=up`, `eyesVariant=round`, `mouthVariant=smirk`, `glassesProbability=0` |
| Marcus | `hairVariant=mrT`, `hairColor=000000`, `earringsProbability=0`, `facialHairVariant=scruff`, `facialHairProbability=100`, `facialHairColor=000000`, `eyebrowsVariant=up`, `eyesVariant=round`, `mouthVariant=smirk`, `glassesProbability=0` |
| Priya | `hairVariant=pixie`, `hairColor=000000`, `earringsVariant=stud`, `earringsProbability=100`, `facialHairProbability=0`, `eyebrowsVariant=eyelashesUp`, `eyesVariant=eyesShadow`, `mouthVariant=smirk`, `glassesVariant=round`, `glassesProbability=100`, `clothesVariant=collared`, `shirtColor=000000` |
| Rosa | `hairVariant=dannyPhantom`, `hairColor=77311d`, `earringsVariant=hoop`, `earringsProbability=100`, `facialHairProbability=0`, `eyebrowsVariant=eyelashesDown`, `eyesVariant=smiling`, `mouthVariant=laughing`, `glassesProbability=0`, `clothesVariant=crew`, `shirtColor=fc909f` |
| Julian | `hairVariant=dougFunny`, `hairColor=d2eff3`, `facialHairVariant=beard`, `facialHairProbability=100`, `facialHairColor=000000`, `glassesVariant=round`, `glassesProbability=100`, `clothesVariant=collared`, `shirtColor=000000`, `mouthVariant=smirk` |

### Lorelei

| Person | Options |
|---|---|
| Maya | `hairVariant=variant30`, `hairProbability=100`, `beardProbability=0`, `earringsVariant=variant02`, `earringsProbability=100`, `glassesProbability=0`, `mouthVariant=happy06`, `eyesVariant=variant01`, `eyebrowsVariant=variant01`, `frecklesProbability=0`, `hairAccessoriesProbability=0` |
| Elena | `hairVariant=variant35`, `hairProbability=100`, `beardProbability=0`, `earringsVariant=variant01`, `earringsProbability=100`, `glassesProbability=0`, `mouthVariant=happy06`, `eyesVariant=variant01`, `eyebrowsVariant=variant01`, `frecklesProbability=0`, `hairAccessoriesProbability=0` |
| Devon | `hairVariant=variant07`, `hairProbability=100`, `beardVariant=variant02`, `beardProbability=100`, `earringsProbability=0`, `glassesVariant=variant03`, `glassesProbability=100`, `frecklesProbability=0`, `hairAccessoriesProbability=0` |
| Marcus | `hairVariant=variant08`, `hairProbability=100`, `beardVariant=variant02`, `beardProbability=100`, `earringsProbability=0`, `glassesProbability=0`, `frecklesProbability=0`, `hairAccessoriesProbability=0` |
| Priya | `hairVariant=variant33`, `hairProbability=100`, `beardProbability=0`, `earringsVariant=variant03`, `earringsProbability=100`, `glassesVariant=variant03`, `glassesProbability=100`, `mouthVariant=happy05`, `eyesVariant=variant01`, `eyebrowsVariant=variant01`, `frecklesProbability=0`, `hairAccessoriesProbability=0` |
| Rosa | `hairVariant=variant24`, `hairProbability=100`, `beardProbability=0`, `earringsVariant=variant02`, `earringsProbability=100`, `glassesProbability=0`, `mouthVariant=happy03`, `eyesVariant=variant01`, `eyebrowsVariant=variant01`, `frecklesProbability=0`, `hairAccessoriesProbability=0` |
| Julian | `hairVariant=variant25`, `hairProbability=100`, `beardVariant=variant02`, `beardProbability=100`, `glassesVariant=variant03`, `glassesProbability=100`, `earringsProbability=0`, `frecklesProbability=0`, `hairAccessoriesProbability=0` |

### Pixel Art

| Person | Options |
|---|---|
| Maya | `hairVariant=long12`, `hairProbability=100`, `beardProbability=0`, `accessoriesVariant=variant01`, `accessoriesProbability=100`, `glassesProbability=0`, `hatProbability=0`, `mouthVariant=happy03`, `mouthColor=c98276` |
| Elena | `hairVariant=long13`, `hairProbability=100`, `beardProbability=0`, `accessoriesVariant=variant03`, `accessoriesProbability=100`, `glassesProbability=0`, `hatProbability=0`, `mouthVariant=happy03`, `mouthColor=c98276` |
| Devon | `hairVariant=short08`, `hairProbability=100`, `beardVariant=variant05`, `beardProbability=100`, `accessoriesProbability=0`, `glassesProbability=0`, `hatProbability=0`, `mouthColor=c98276` |
| Marcus | `hairVariant=short04`, `hairProbability=100`, `beardVariant=variant05`, `beardProbability=100`, `accessoriesProbability=0`, `glassesProbability=0`, `hatProbability=0`, `mouthColor=c98276` |
| Priya | `hairVariant=long20`, `hairProbability=100`, `hairColor=28150a`, `beardProbability=0`, `accessoriesVariant=variant02`, `accessoriesProbability=100`, `glassesVariant=light05`, `glassesProbability=100`, `hatProbability=0`, `clothesVariant=variant01`, `clothingColor=03396c`, `mouthVariant=happy03`, `mouthColor=c98276` |
| Rosa | `hairVariant=long01`, `hairProbability=100`, `beardProbability=0`, `accessoriesVariant=variant04`, `accessoriesProbability=100`, `glassesProbability=0`, `hatProbability=0`, `clothesVariant=variant03`, `clothingColor=ff6f69`, `mouthVariant=happy03`, `mouthColor=c98276` |
| Julian | `hairVariant=short07`, `hairProbability=100`, `hairColor=28150a`, `beardVariant=variant01`, `beardProbability=100`, `glassesVariant=light05`, `glassesProbability=100`, `clothesVariant=variant01`, `clothingColor=03396c`, `hatProbability=0`, `accessoriesProbability=0` |

Full example for Notionists Maya:

```text
https://api.dicebear.com/11.x/notionists/svg?size=256&backgroundColor=efe6d3&paperColor=efe6d3&inkColor=1b1815&borderRadius=50&gestureProbability=0&hairProbability=100&seed=maya-chen&hairVariant=variant41&beardProbability=0&glassesProbability=0&eyesVariant=variant01&eyebrowsVariant=variant01&mouthVariant=variant03
```

Preserve the SVG `<metadata>` block if you optimize with SVGO. It carries the
provenance. The cast, contacts, and Julian sets were regenerated on 2026-11-28
and target DiceBear `11.x`; if the major version changes, re-render and re-QA
rather than mixing versions.

## Reproducing DITHER

`dither-avatar` 1.0.0 (MIT, Maarten Keizer) is a zero-dependency deterministic
SVG avatar generator, but its stock output is an abstract tonal gradient rather
than a portrait. For a cast that has to read as people, the style instead uses
its 4×4 Bayer ordered-dither matrix on the Lorelei portraits:

1. Fetch the Lorelei PNG for each person at 256 px with
   `backgroundColor=efe6d3` and `borderRadius=0`, using the exact Lorelei
   options for that person from the table above. This is why Maya, Elena, Priya,
   and Rosa keep their long-hair silhouettes and Devon/Marcus keep their beards
   in DITHER.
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
