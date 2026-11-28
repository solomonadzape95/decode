import { useEffect, useState, type CSSProperties } from "react";
import {
  avatarAccentColor,
  avatarPersonId,
  resolveAvatarSrc,
  useAvatarStyle,
  type AvatarStyleId
} from "../lib/avatarStyles";

export interface AvatarProps {
  /** Local portrait path, e.g. "/art/avatars/notionists/maya.svg". */
  src?: string | null;
  /** 1-2 characters used by the paper-disc fallback. */
  initials: string;
  /** CSS pixels. Stacks 28, chat 32, headers 40, dossiers 64, victim 200. */
  size?: number;
  /** Accessible name. Omit when the adjacent text already names the person. */
  alt?: string;
  /** Accent ring for an active target or selected state. */
  ring?: boolean;
  /** Force one style, used by the Settings preview tiles. */
  styleId?: AvatarStyleId;
  className?: string;
}

function normalizeInitials(initials: string): string {
  return Array.from(initials.trim()).slice(0, 2).join("").toUpperCase() || "?";
}

/**
 * Portrait on a cream paper disc with a 1px person-colour ring. The authored
 * `src` is canonical; the selected avatar style rewrites only the
 * `/art/avatars/<style>/<id>.svg` segment, so every existing call site follows
 * the preference without edits. Missing files fall back to initials on the
 * same disc.
 */
export function Avatar({
  src,
  initials,
  size = 32,
  alt,
  ring = false,
  styleId,
  className
}: AvatarProps) {
  const selectedStyle = useAvatarStyle();
  const effectiveStyle = styleId ?? selectedStyle;
  const resolvedSrc = resolveAvatarSrc(src, effectiveStyle);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(resolvedSrc) && failedSrc !== resolvedSrc;
  const accessibleLabel = alt?.trim() || undefined;
  const fallback = normalizeInitials(initials);
  const accent = avatarAccentColor(avatarPersonId(resolvedSrc));

  useEffect(() => {
    // A style change is a new asset, so give it a fresh attempt. If the
    // replacement also fails, the initials fallback returns.
    setFailedSrc(null);
  }, [resolvedSrc]);

  return (
    <span
      className={`avatar${ring ? " is-ringed" : ""}${
        className ? ` ${className}` : ""
      }`}
      style={
        {
          "--avatar-size": `${size}px`,
          ...(accent ? { "--avatar-accent": accent } : {})
        } as CSSProperties
      }
      data-avatar-style={effectiveStyle}
      data-avatar-accent={accent ?? undefined}
      role={accessibleLabel ? "img" : undefined}
      aria-label={accessibleLabel}
      aria-hidden={accessibleLabel ? undefined : true}
    >
      {showImage ? (
        <img
          src={resolvedSrc ?? undefined}
          alt=""
          width={size}
          height={size}
          draggable={false}
          onError={() => setFailedSrc(resolvedSrc)}
        />
      ) : (
        <span className="avatar-fallback" aria-hidden="true">
          {fallback}
        </span>
      )}
    </span>
  );
}
