# OpenCode font

`opencode.otf` is the OpenCode display typeface provided by the user, sourced
from <https://opencode.ai/font>. It is stored locally so the DECODE wordmark does
not depend on a third-party request at runtime.

## Provenance

- Source: <https://opencode.ai/font>
- Supplied by: the project owner (`../inspo/OpenCode.otf` at the workspace root)
- Format: OpenType (CFF), family name `OpenCode`, style Regular
- Upstream license/terms: check <https://opencode.ai/font> before redistributing

## Usage

- Loaded by `src/design/opencode.css` as family `OpenCode`.
- Display face only: wordmark and landing title, uppercase. It has full ASCII
  coverage (4160 glyphs), but it is not a body or interface font.
- Keep `font-display: swap` in place.
- Do not rename, subset, or convert the file without updating the source path.

The game-icons set is separate; see `public/icons/game/README.md`.
