# Victim portrait

Julian Ashford lives in the same seven style directories as the cast:
`public/art/avatars/<style>/julian.svg`. The app resolves the current style with
`victimAvatarSrc(style)` and renders him at 200 px in the case header.

`julian.svg` in this folder is the legacy standalone copy and matches the
Notionists style. It is not rewritten by the style resolver; prefer
`/art/avatars/notionists/julian.svg` in new call sites.

The portrait uses DiceBear Notionists, seed `julian-ashford`, black ink on the
paper disc `#efe6d3`. Hair `variant60` (receding), beard `variant02`, glasses
`variant03`, and blazer `clothesVariant=variant06` give him the older-CEO read.
The other six styles use equivalent style-specific options. No gradients and no
generated imagery.

Source: <https://www.dicebear.com/styles/notionists/> · Notionists by Zoish,
CC0 1.0.
