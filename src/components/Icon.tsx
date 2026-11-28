import type { IconProps as TablerIconProps } from "@tabler/icons-react";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconClock,
  IconDots,
  IconEye,
  IconEyeOff,
  IconFileText,
  IconFingerprint,
  IconFolderOpen,
  IconInbox,
  IconLock,
  IconMessage,
  IconMicrophone,
  IconPaperclip,
  IconPhoto,
  IconPin,
  IconPlayerPause,
  IconPlayerPlay,
  IconRadio,
  IconReload,
  IconSearch,
  IconSend,
  IconSettings,
  IconTable,
  IconTimeline,
  IconTower,
  IconUser,
  IconUsers,
  IconVolume,
  IconVolumeOff,
  IconWaveform,
  IconWifi,
  IconWifiOff,
  IconX
} from "@tabler/icons-react";

/**
 * Signal Lost icon set. Semantic names keep call sites stable while the
 * underlying family is Tabler 3.53. `Image` stays aliased so importing this
 * module never shadows the DOM `Image` constructor.
 */
export const iconMap = {
  FolderOpen: IconFolderOpen,
  X: IconX,
  Send: IconSend,
  Paperclip: IconPaperclip,
  Play: IconPlayerPlay,
  Pause: IconPlayerPause,
  MoreHorizontal: IconDots,
  Dots: IconDots,
  Volume2: IconVolume,
  VolumeX: IconVolumeOff,
  Radio: IconRadio,
  Tower: IconTower,
  Fingerprint: IconFingerprint,
  Timeline: IconTimeline,
  Reload: IconReload,
  Table: IconTable,
  Waveform: IconWaveform,
  FileText: IconFileText,
  Image: IconPhoto,
  Photo: IconPhoto,
  Mic: IconMicrophone,
  Users: IconUsers,
  Clock: IconClock,
  AlertTriangle: IconAlertTriangle,
  Check: IconCheck,
  Lock: IconLock,
  Settings: IconSettings,
  Pin: IconPin,
  Calendar: IconCalendar,
  User: IconUser,
  ChevronDown: IconChevronDown,
  ChevronRight: IconChevronRight,
  ArrowLeft: IconArrowLeft,
  Search: IconSearch,
  Inbox: IconInbox,
  MessageSquare: IconMessage,
  Wifi: IconWifi,
  WifiOff: IconWifiOff,
  Eye: IconEye,
  EyeOff: IconEyeOff
} as const;

export type IconName = keyof typeof iconMap;

export interface IconProps
  extends Omit<TablerIconProps, "size" | "stroke" | "title"> {
  name: IconName;
  /** Signal Lost sizes: 16 / 18 / 20 / 24. Defaults to 18. */
  size?: number;
  /** One stroke across the system. Defaults to 1.75. */
  strokeWidth?: number;
  /** Accessible name. Omit for decorative icons. */
  label?: string;
}

/**
 * Presentational icon. Decorative by default; pass `label` when the icon is the
 * only affordance. Color inherits from text via `currentColor`.
 */
export function Icon({
  name,
  size = 18,
  strokeWidth = 1.75,
  label,
  ...props
}: IconProps) {
  const Glyph = iconMap[name];

  return (
    <Glyph
      {...props}
      size={size}
      stroke={strokeWidth}
      color={props.color ?? "currentColor"}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable={false}
    />
  );
}
