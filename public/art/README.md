# Signal Lost — evidence art

Original art for the Signal Lost pivot. All three files in this set were created for this project. The two visual assets are hand-authored SVGs: no third-party game UI, no copyrighted screenshots, no stock or traced imagery, and no image-generation models were used. Textures, light, glass, grain, and paper are built from inline SVG gradients, patterns, and filters. No external images or font files are embedded; labels use system monospace fonts.

## Assets

| File | Intended path | Use |
|---|---|---|
| `deck-photo.svg` | `/art/deck-photo.svg` | Night phone-photo-style evidence image of the cabin deck: wet boards, cold light, the glass back door, and a faint figure reflection near the door. The only visible text is the `11:40 PM` timestamp. 1200×800 viewBox. |
| `cabin-map.svg` | `/art/cabin-map.svg` | Top-down evidence plan of the cabin: five rooms labeled Maya, Devon, Elena, Marcus, and Julian, plus the deck, back door, outside stairs, and the path where Julian was found. 1200×800 viewBox. |

## Suggested alt text

- Deck photo: “Low-light photo of a wet cabin deck at night. A faint figure is reflected in the glass back door. Timestamp 11:40 PM.”
- Cabin map: “Top-down floor plan of the cabin showing five rooms, the rear deck, back door, stairs, and the path where Julian was found.”

## Usage

Both SVGs live in Vite's `public/` tree, so they are served from the site root. Reference them at `/art/deck-photo.svg` and `/art/cabin-map.svg`, for example:

```html
<img src="/art/deck-photo.svg" alt="Wet cabin deck and back door at 11:40 PM" width="1200" height="800" />
<img src="/art/cabin-map.svg" alt="Cabin floor plan with five rooms, deck, back door, stairs, and the path where Julian was found" width="1200" height="800" />
```

Both files are resolution-independent and can be rendered at case-file thumbnail sizes or full width. The deck image is composed to stay readable at 300px; the map is composed for closer inspection.
