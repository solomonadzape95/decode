import type { CSSProperties } from "react";

import {
  gameIcons,
  type GameIconName
} from "../design/game-icons";

export interface GameIconProps {
  name: GameIconName;
  /** Square render size in px. DECODE uses 18 / 24 / 32 / 48. */
  size?: number;
  /**
   * Accessible name. Omit for decorative icons; the image then gets an empty
   * alt and is hidden from assistive tech.
   */
  alt?: string;
  /**
   * Invert the black silhouette for dark surfaces. Ignored when `filter` is
   * supplied.
   */
  light?: boolean;
  /** Escape hatch for custom CSS filters, e.g. `"invert(1) sepia(1)"`. */
  filter?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders a curated game-icons.net SVG from `public/icons/game/` as an image.
 * Decorative by default; pass `alt` when the icon carries meaning.
 */
export function GameIcon({
  name,
  size = 24,
  alt,
  light = false,
  filter,
  className,
  style
}: GameIconProps) {
  return (
    <img
      src={gameIcons[name]}
      alt={alt ?? ""}
      aria-hidden={alt ? undefined : true}
      width={size}
      height={size}
      draggable={false}
      decoding="async"
      className={["decode-game-icon", className].filter(Boolean).join(" ")}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        filter: filter ?? (light ? "invert(1)" : undefined),
        ...style
      }}
    />
  );
}
