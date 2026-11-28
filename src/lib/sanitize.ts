import type { CaseFile } from "../types";
import { getVoiceFallback, getVoiceProfile, VOICE_PROFILES } from "./voice";

export interface SanitizedReply {
  text: string;
  failed: boolean;
  reason?: string;
}

const DETECTIVE_LABELS = [
  "detective",
  "the detective",
  "investigator",
  "the investigator"
];
const CURRENT_GENERIC_LABELS = ["suspect"];
const QUOTE_CHARS = new Set(['"', "'", "“", "”", "‘", "’"]);

const META_PATTERNS: RegExp[] = [
  /\bas an ai\b/i,
  /\bi(?:'m| am) an ai\b/i,
  /\bi(?:'m| am) (?:just )?a(?:n)? (?:large )?language model\b/i,
  /\bi can(?:'t|not) help with that\b/i,
  /\bi can(?:'t|not) assist\b/i,
  /\bi(?:'m| am) sorry,? but i can(?:'t|not)\b/i,
  /\bi don't have the ability\b/i,
  /\bi(?:'m| am) not able to (?:help|assist)\b/i,
  /\bas a fictional character\b/i
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeLabel(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

function addName(target: Set<string>, name: string): void {
  const full = normalizeLabel(name);
  if (!full) return;
  target.add(full);
  const first = full.split(/\s+/)[0];
  if (first.length >= 2) target.add(first);
}

function buildLabels(
  suspectName: string,
  caseFile?: CaseFile
): { current: Set<string>; other: Set<string>; all: Set<string> } {
  const current = new Set<string>();
  const other = new Set<string>();

  addName(current, suspectName);
  for (const label of CURRENT_GENERIC_LABELS) current.add(label);

  if (caseFile) {
    const key = normalizeLabel(suspectName);
    const me = caseFile.suspects.find(
      (suspect) =>
        normalizeLabel(suspect.id) === key ||
        normalizeLabel(suspect.name) === key
    );
    if (me) addName(current, me.name);

    for (const suspect of caseFile.suspects) {
      addName(other, suspect.name);
    }
  }

  for (const profile of Object.values(VOICE_PROFILES)) {
    addName(other, profile.name);
  }

  for (const label of DETECTIVE_LABELS) other.add(label);

  // The current suspect is never "other", even when the case file or voice
  // bible contributes their name.
  for (const label of current) other.delete(label);

  const all = new Set([...current, ...other]);
  return { current, other, all };
}

function labelPattern(labels: Set<string>): string {
  return [...labels]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|");
}

function stripFormatting(text: string): string {
  return text
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/\*([^*\n]+)\*/g, " ")
    .replace(/_([^_\n]+)_/g, " ")
    .replace(/`([^`\n]+)`/g, "$1");
}

function stripWrappingQuotes(line: string): string {
  let out = line.trim();
  let changed = true;

  while (changed && out.length >= 2) {
    changed = false;
    const first = out[0];
    const last = out[out.length - 1];
    if (QUOTE_CHARS.has(first) && QUOTE_CHARS.has(last)) {
      out = out.slice(1, -1).trim();
      changed = true;
    }
  }

  return out;
}

function cleanLine(line: string): string {
  let out = line.trim();
  out = out.replace(/^(?:[-*•–—]+|\d+[.)])\s+/, "").trim();
  out = stripWrappingQuotes(out);
  out = out.replace(/^(?:[-*•–—]+|\d+[.)])\s+/, "").trim();
  return out;
}

function matchLeadingLabel(
  line: string,
  pattern: string
): { label: string; rest: string } | null {
  const bracket = new RegExp(
    `^[\\[(]\\s*(${pattern})\\s*[\\])]\\s*:?\\s*`,
    "i"
  ).exec(line);
  if (bracket) {
    return {
      label: normalizeLabel(bracket[1]),
      rest: line.slice(bracket[0].length)
    };
  }

  const plain = new RegExp(`^(${pattern})\\s*:\\s*`, "i").exec(line);
  if (plain) {
    return {
      label: normalizeLabel(plain[1]),
      rest: line.slice(plain[0].length)
    };
  }

  return null;
}

function tidy(text: string): string {
  return text
    .replace(/\s+([,.!?;:…])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function removeStageDirections(line: string): string {
  return tidy(
    line
      .replace(/\([^()]*\)/g, " ")
      .replace(/\[[^\[\]]*\]/g, " ")
  );
}

function remainingSpeakerLabels(text: string, pattern: string): string[] {
  const found = new Set<string>();
  const scanner = new RegExp(
    `(?:^|[.!?…]\\s+)(?:["'“”‘’(\\[]\\s*)?(${pattern})(?:["'“”‘’)\\]]\\s*)?:`,
    "gi"
  );

  for (const match of text.matchAll(scanner)) {
    found.add(normalizeLabel(match[1]));
  }

  return [...found];
}

function stripRemainingSpeakerLabels(text: string, pattern: string): string {
  const scanner = new RegExp(
    `(^|[.!?…]\\s+)(?:["'“”‘’(\\[]\\s*)?(?:${pattern})(?:["'“”‘’)\\]]\\s*)?:\\s*`,
    "gi"
  );

  return text.replace(scanner, "$1").trim();
}

interface SegmenterLike {
  segment: (text: string) => Iterable<{ segment: string }>;
}

type SegmenterCtor = new (
  locale: string | undefined,
  options: { granularity: "sentence" }
) => SegmenterLike;

function sentenceParts(text: string): string[] {
  const Segmenter = (
    Intl as unknown as { Segmenter?: SegmenterCtor }
  ).Segmenter;

  if (Segmenter) {
    const segmenter = new Segmenter(undefined, { granularity: "sentence" });
    return [...segmenter.segment(text)]
      .map((part) => part.segment.trim())
      .filter(Boolean);
  }

  return text
    .split(/(?<=[.!?…])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function capSentences(text: string, max: number): string {
  const parts = sentenceParts(text);

  // Keep a trailing emoji with the sentence it belongs to instead of counting
  // it as its own sentence and cutting a real line.
  const merged: string[] = [];
  for (const part of parts) {
    if (merged.length > 0 && !/[A-Za-z0-9]/.test(part)) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${part}`;
    } else {
      merged.push(part);
    }
  }

  if (merged.length <= max) return text;
  return merged.slice(0, max).join(" ").trim();
}

function fallbackFor(suspectName: string, caseFile?: CaseFile): string {
  const profile = getVoiceProfile(suspectName);
  if (profile) return getVoiceFallback(suspectName);

  const key = normalizeLabel(suspectName);
  const suspect = caseFile?.suspects.find(
    (item) =>
      normalizeLabel(item.id) === key || normalizeLabel(item.name) === key
  );
  return suspect?.sheet.deflects[0] ?? getVoiceFallback(suspectName);
}

/**
 * Turn a raw model completion into one suspect's spoken chat message.
 *
 * The model sometimes continues the transcript as a screenplay:
 * `Detective: ...` followed by `Maya Chen: ...`. We keep only the current
 * suspect's lines, strip labels and stage directions, reject meta replies, and
 * cap the result before it reaches the UI or the discovery engine.
 */
export function sanitizeReply(
  raw: string,
  suspectName: string,
  caseFile?: CaseFile
): SanitizedReply {
  const fallback = fallbackFor(suspectName, caseFile);

  if (!raw || !raw.trim()) {
    return { text: fallback, failed: true, reason: "empty" };
  }

  const { current, other, all } = buildLabels(suspectName, caseFile);
  const pattern = labelPattern(all);
  const normalized = stripFormatting(raw.replace(/\r\n?/g, "\n")).trim();

  const kept: string[] = [];
  let active: "current" | "other" | null = null;

  for (const rawLine of normalized.split("\n")) {
    let line = cleanLine(rawLine);
    if (!line) continue;

    const label = matchLeadingLabel(line, pattern);
    if (label) {
      active = current.has(label.label) ? "current" : "other";
      line = cleanLine(label.rest);
      if (active === "other") continue;
    } else if (active === "other") {
      // An unlabeled line after another speaker's label is their continuation.
      continue;
    }

    const spoken = removeStageDirections(line);
    if (spoken) kept.push(spoken);
  }

  let text = tidy(kept.join(" "));
  if (!text) {
    return { text: fallback, failed: true, reason: "empty" };
  }

  const metaText = text.replace(/[‘’]/g, "'");
  if (META_PATTERNS.some((metaPattern) => metaPattern.test(metaText))) {
    return { text: fallback, failed: true, reason: "meta" };
  }

  const remaining = remainingSpeakerLabels(text, pattern);
  if (remaining.some((label) => !current.has(label) && other.has(label))) {
    return { text: fallback, failed: true, reason: "mixed-speakers" };
  }

  text = stripRemainingSpeakerLabels(text, pattern);
  text = tidy(stripWrappingQuotes(capSentences(text, 3)));

  if (!text) {
    return { text: fallback, failed: true, reason: "empty" };
  }

  return { text, failed: false };
}
