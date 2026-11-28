import { useSyncExternalStore } from "react";

/**
 * Avatar styles are resolved at render time from a tiny external store. The
 * canonical `src` values in the app still point at the Notionists set; Avatar
 * rewrites that path to the selected style and keeps the person id.
 */
export type AvatarStyleId =
  | "notionists"
  | "personas"
  | "adventurer"
  | "micah"
  | "lorelei"
  | "pixel-art"
  | "dither";

export const AVATAR_STYLE_KEY = "decode:avatar-style";
export const DEFAULT_AVATAR_STYLE: AvatarStyleId = "adventurer";

export interface AvatarCastMember {
  id: string;
  seed: string;
  initials: string;
  name: string;
}

export const AVATAR_CAST: readonly AvatarCastMember[] = [
  { id: "maya", seed: "maya-chen", initials: "MC", name: "Maya Chen" },
  { id: "devon", seed: "devon-reyes", initials: "DR", name: "Devon Reyes" },
  { id: "elena", seed: "elena-sato", initials: "ES", name: "Elena Sato" },
  { id: "marcus", seed: "marcus-vale", initials: "MV", name: "Marcus Vale" }
];

/** Julian is the victim, not a suspect. He is never part of the Settings grid. */
export const VICTIM_AVATAR = {
  id: "julian",
  seed: "julian-ashford",
  initials: "JA",
  name: "Julian Ashford"
} as const;

/**
 * One accent per person, drawn as a 1px ring on the paper disc. Suspects use
 * the case-board colors, Julian stays neutral, and the two contacts carry their
 * own hues. The ring is identity, not a guilt signal.
 */
export const AVATAR_ACCENTS: Readonly<Record<string, string>> = {
  maya: "#6f9e8f",
  devon: "#c58b5a",
  elena: "#8a7fb0",
  marcus: "#a56b5c",
  julian: "#8a8f96",
  priya: "#6d8ea8",
  rosa: "#c97b84"
};

export function avatarAccentColor(id: string | null | undefined): string | null {
  if (!id || !Object.prototype.hasOwnProperty.call(AVATAR_ACCENTS, id)) {
    return null;
  }
  return AVATAR_ACCENTS[id];
}

/** Person id from a local portrait path, e.g. ".../avatars/dither/maya.svg". */
export function avatarPersonId(src: string | null | undefined): string | null {
  if (!src) return null;
  const match = /\/([a-z0-9-]+)\.svg(?:[?#].*)?$/i.exec(src);
  return match?.[1]?.toLowerCase() ?? null;
}

export function victimAvatarSrc(style: AvatarStyleId): string {
  return avatarSrc(style, VICTIM_AVATAR.id);
}

export interface AvatarStyleOption {
  id: AvatarStyleId;
  label: string;
  note: string;
  license: string;
  credit: string;
}

export const AVATAR_STYLE_OPTIONS: readonly AvatarStyleOption[] = [
  {
    id: "notionists",
    label: "NOTIONISTS",
    note: "INK / PAPER · CC0",
    license: "CC0 1.0",
    credit: "Notionists by Zoish, via DiceBear 11.x"
  },
  {
    id: "personas",
    label: "PERSONAS",
    note: "FLAT COLOR · CC BY",
    license: "CC BY 4.0",
    credit: "Personas by Draftbit, via DiceBear 11.x"
  },
  {
    id: "adventurer",
    label: "ADVENTURER",
    note: "BOLD OUTLINE · CC BY",
    license: "CC BY 4.0",
    credit: "Adventurer by Lisa Wischofsky, via DiceBear 11.x"
  },
  {
    id: "micah",
    label: "MICAH",
    note: "CLEAN SHAPE · CC BY",
    license: "CC BY 4.0",
    credit: "Avatar Illustration System by Micah Lanier, via DiceBear 11.x"
  },
  {
    id: "lorelei",
    label: "LORELEI",
    note: "FINE LINE · CC0",
    license: "CC0 1.0",
    credit: "Lorelei by Lisa Wischofsky, via DiceBear 11.x"
  },
  {
    id: "pixel-art",
    label: "PIXEL ART",
    note: "SPRITE · CC0",
    license: "CC0 1.0",
    credit: "Pixel Art by DiceBear, via DiceBear 11.x"
  },
  {
    id: "dither",
    label: "DITHER",
    note: "HALFTONE · MIT",
    license: "MIT / CC0 base",
    credit:
      "Lorelei base art by Lisa Wischofsky (CC0 1.0); 4×4 Bayer dithering adapted from dither-avatar by Maarten Keizer (MIT)"
  }
];

const AVATAR_STYLE_IDS = new Set<string>(
  AVATAR_STYLE_OPTIONS.map((option) => option.id)
);

export function isAvatarStyleId(value: unknown): value is AvatarStyleId {
  return typeof value === "string" && AVATAR_STYLE_IDS.has(value);
}

export function avatarSrc(style: AvatarStyleId, id: string): string {
  return `/art/avatars/${style}/${id}.svg`;
}

const LOCAL_AVATAR_SRC = /^\/art\/avatars\/([a-z0-9-]+)\/([a-z0-9-]+)\.svg$/i;

/**
 * Rewrites only the authored avatar kit paths. Anything else (data URLs,
 * remote images, future custom art) is passed through untouched.
 */
export function resolveAvatarSrc(
  src: string | null | undefined,
  style: AvatarStyleId
): string | null {
  if (!src) return null;
  const match = LOCAL_AVATAR_SRC.exec(src);
  if (!match) return src;
  return `/art/avatars/${style}/${match[2]}.svg`;
}

function readInitialStyle(): AvatarStyleId {
  if (typeof window === "undefined") return DEFAULT_AVATAR_STYLE;
  try {
    // Preferences are the complete snapshot the Settings screen renders. Read
    // them first so a stale standalone key cannot disagree with the radio.
    const raw = window.localStorage.getItem("decode:preferences");
    if (raw) {
      const parsed = JSON.parse(raw) as { avatarStyle?: unknown } | null;
      if (isAvatarStyleId(parsed?.avatarStyle)) return parsed.avatarStyle;
    }

    const direct = window.localStorage.getItem(AVATAR_STYLE_KEY);
    if (isAvatarStyleId(direct)) return direct;
  } catch {
    // Fall through to the default.
  }
  return DEFAULT_AVATAR_STYLE;
}

let currentStyle: AvatarStyleId = readInitialStyle();
const listeners = new Set<() => void>();

function emitChange(): void {
  for (const listener of listeners) listener();
}

export function getAvatarStyle(): AvatarStyleId {
  return currentStyle;
}

export function setAvatarStyle(next: AvatarStyleId): void {
  try {
    window.localStorage.setItem(AVATAR_STYLE_KEY, next);
  } catch {
    // The style still applies for this session.
  }
  if (next === currentStyle) return;
  currentStyle = next;
  emitChange();
}

export function subscribeAvatarStyle(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Selected avatar style; safe for server rendering. */
export function useAvatarStyle(): AvatarStyleId {
  return useSyncExternalStore(
    subscribeAvatarStyle,
    getAvatarStyle,
    () => DEFAULT_AVATAR_STYLE
  );
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== AVATAR_STYLE_KEY) return;
    if (!isAvatarStyleId(event.newValue)) return;
    if (event.newValue === currentStyle) return;
    currentStyle = event.newValue;
    emitChange();
  });
}
