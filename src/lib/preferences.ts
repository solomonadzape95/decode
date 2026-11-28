import { getSoundSettings, type SoundSettings } from "./sound";
import {
  DEFAULT_AVATAR_STYLE,
  getAvatarStyle,
  isAvatarStyleId,
  setAvatarStyle,
  type AvatarStyleId
} from "./avatarStyles";

export type UiFont = "Instrument Sans" | "Instrument Serif" | "JetBrains Mono";

export type SoundPreferences = SoundSettings;

export interface Preferences {
  sound: SoundPreferences;
  uiFont: UiFont;
  reduceMotion: boolean;
  avatarStyle: AvatarStyleId;
}

export const PREFERENCES_KEY = "decode:preferences";

export const UI_FONT_OPTIONS: {
  id: UiFont;
  label: string;
  note: string;
}[] = [
  { id: "Instrument Sans", label: "INSTRUMENT SANS", note: "HUMANIST / DEFAULT" },
  { id: "Instrument Serif", label: "INSTRUMENT SERIF", note: "EDITORIAL" },
  { id: "JetBrains Mono", label: "JETBRAINS MONO", note: "TECHNICAL" }
];

export const DEFAULT_PREFERENCES: Preferences = {
  // Sound owns its own decode:* keys and migrates the old dead-air:muted flag.
  sound: getSoundSettings(),
  uiFont: "Instrument Sans",
  reduceMotion: false,
  avatarStyle: DEFAULT_AVATAR_STYLE
};

function isUiFont(value: unknown): value is UiFont {
  return UI_FONT_OPTIONS.some((option) => option.id === value);
}

export function loadPreferences(): Preferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PREFERENCES,
        sound: getSoundSettings(),
        avatarStyle: getAvatarStyle()
      };
    }
    const parsed = JSON.parse(raw) as Partial<Preferences> | null;
    if (!parsed || typeof parsed !== "object") {
      return {
        ...DEFAULT_PREFERENCES,
        sound: getSoundSettings(),
        avatarStyle: getAvatarStyle()
      };
    }
    return {
      sound: getSoundSettings(),
      uiFont: isUiFont(parsed.uiFont) ? parsed.uiFont : DEFAULT_PREFERENCES.uiFont,
      reduceMotion:
        typeof parsed.reduceMotion === "boolean"
          ? parsed.reduceMotion
          : DEFAULT_PREFERENCES.reduceMotion,
      avatarStyle: isAvatarStyleId(parsed.avatarStyle)
        ? parsed.avatarStyle
        : getAvatarStyle()
    };
  } catch {
    return {
      ...DEFAULT_PREFERENCES,
      sound: getSoundSettings(),
      avatarStyle: getAvatarStyle()
    };
  }
}

export function savePreferences(preferences: Preferences): void {
  setAvatarStyle(preferences.avatarStyle);
  try {
    window.localStorage.setItem(
      PREFERENCES_KEY,
      JSON.stringify({
        uiFont: preferences.uiFont,
        reduceMotion: preferences.reduceMotion,
        avatarStyle: preferences.avatarStyle
      })
    );
  } catch {
    // Preferences still apply for this session.
  }
}
