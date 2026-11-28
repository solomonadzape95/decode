import type { InferenceSource } from "../types";

export function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit"
  });
}

const DEFAULT_CASE_START_MINUTES = 3 * 60 + 24;

/**
 * Parse a case clock start such as "7:00 AM" or "11:30 PM" into minutes after
 * midnight. Invalid or missing values fall back to Dead Air's 3:24 AM so the
 * helper stays backward compatible for older case packs.
 */
export function parseClockStart(clockStart?: string): number {
  if (!clockStart) return DEFAULT_CASE_START_MINUTES;

  const match = clockStart.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return DEFAULT_CASE_START_MINUTES;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes > 59) {
    return DEFAULT_CASE_START_MINUTES;
  }

  const meridiem = match[3]?.toUpperCase();
  if (meridiem) {
    if (hours < 1 || hours > 12) return DEFAULT_CASE_START_MINUTES;
    hours = hours % 12;
    if (meridiem === "PM") hours += 12;
  } else if (hours > 23) {
    return DEFAULT_CASE_START_MINUTES;
  }

  return (hours * 60 + minutes) % (24 * 60);
}

/**
 * Maps real elapsed time onto the fiction clock. The first group message is
 * the session start and reads the case's clock start (7:00 AM for Signal
 * Lost, 3:24 AM by default); every real minute advances the case.
 */
export function formatCaseClock(
  ts: number,
  baseAt: number,
  clockStart?: string
): string {
  const elapsedMinutes = Math.max(0, Math.floor((ts - baseAt) / 60000));
  const totalMinutes = parseClockStart(clockStart) + elapsedMinutes;
  const hours24 = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours = hours24 % 12 || 12;
  return `${hours}:${minutes.toString().padStart(2, "0")} ${suffix}`;
}

export function sourceLabel(source?: InferenceSource): string {
  switch (source) {
    case "ON_DEVICE":
      return "ON-DEVICE";
    case "IN_CLOUD":
      return "CLOUD";
    case "CACHED":
      return "CACHED";
    case "SCRIPTED":
      return "SCRIPTED";
    default:
      return "—";
  }
}

export function sourceClass(source?: InferenceSource): string {
  switch (source) {
    case "ON_DEVICE":
      return "src-local";
    case "IN_CLOUD":
      return "src-cloud";
    case "CACHED":
      return "src-cached";
    case "SCRIPTED":
      return "src-scripted";
    default:
      return "src-unknown";
  }
}

export function stripTags(text: string): string {
  return text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}
