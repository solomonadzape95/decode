import { describe, expect, it } from "vitest";
import {
  AVATAR_ACCENTS,
  AVATAR_CAST,
  AVATAR_STYLE_OPTIONS,
  DEFAULT_AVATAR_STYLE,
  avatarAccentColor,
  avatarPersonId,
  avatarSrc,
  isAvatarStyleId,
  resolveAvatarSrc,
  victimAvatarSrc
} from "./avatarStyles";

describe("avatar style paths", () => {
  it("rewrites only the style segment of a kit path", () => {
    expect(
      resolveAvatarSrc("/art/avatars/notionists/maya.svg", "dither")
    ).toBe("/art/avatars/dither/maya.svg");
    expect(
      resolveAvatarSrc("/art/avatars/pixel-art/elena.svg", "personas")
    ).toBe("/art/avatars/personas/elena.svg");
  });

  it("leaves custom and remote sources untouched", () => {
    expect(resolveAvatarSrc("/art/victim/julian.svg", "dither")).toBe(
      "/art/victim/julian.svg"
    );
    expect(resolveAvatarSrc("data:image/svg+xml,abc", "micah")).toBe(
      "data:image/svg+xml,abc"
    );
    expect(resolveAvatarSrc(null, "lorelei")).toBeNull();
    expect(resolveAvatarSrc(undefined, "lorelei")).toBeNull();
  });

  it("builds the shipped cast path for every style", () => {
    for (const style of AVATAR_STYLE_OPTIONS) {
      expect(avatarSrc(style.id, "maya")).toBe(
        `/art/avatars/${style.id}/maya.svg`
      );
      expect(isAvatarStyleId(style.id)).toBe(true);
    }
    expect(isAvatarStyleId("robots")).toBe(false);
  });

  it("defaults to Adventurer and keeps all seven styles", () => {
    expect(DEFAULT_AVATAR_STYLE).toBe("adventurer");
    expect(AVATAR_STYLE_OPTIONS).toHaveLength(7);
    expect(AVATAR_CAST).toHaveLength(4);
  });

  it("resolves Julian in every style without joining the cast grid", () => {
    for (const style of AVATAR_STYLE_OPTIONS) {
      expect(victimAvatarSrc(style.id)).toBe(
        `/art/avatars/${style.id}/julian.svg`
      );
    }
    expect(AVATAR_CAST.map((member) => member.id)).not.toContain("julian");
  });

  it("reads person ids and accents from local portrait paths", () => {
    expect(avatarPersonId("/art/avatars/notionists/maya.svg")).toBe("maya");
    expect(avatarPersonId("/art/victim/julian.svg")).toBe("julian");
    expect(
      resolveAvatarSrc("/art/avatars/notionists/priya.svg", "dither")
    ).toBe("/art/avatars/dither/priya.svg");
    expect(
      avatarAccentColor(avatarPersonId("/art/avatars/personas/rosa.svg"))
    ).toBe("#c97b84");
    expect(avatarPersonId("/art/avatars/pixel-art/marcus.svg?v=2")).toBe(
      "marcus"
    );
    expect(avatarPersonId("https://example.com/face.png")).toBeNull();
    expect(avatarAccentColor("maya")).toBe("#6f9e8f");
    expect(avatarAccentColor("julian")).toBe("#8a8f96");
    expect(avatarAccentColor("priya")).toBe("#6d8ea8");
    expect(avatarAccentColor("rosa")).toBe("#c97b84");
    expect(avatarAccentColor("unknown")).toBeNull();
    expect(avatarAccentColor("constructor")).toBeNull();
    expect(Object.keys(AVATAR_ACCENTS)).toHaveLength(7);
  });
});
