import type { Intent, Notebook, Responder, Tone } from "../types";

const APOSTROPHES = /[\u2018\u2019\u02bc]/g;

export function normalizeText(text: string): string {
  return text.replace(APOSTROPHES, "'").toLowerCase().replace(/\s+/g, " ").trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Phrase match with alphanumeric boundaries instead of `\b`.
 *
 * This is deliberately stricter than `String.includes`: `lock` does not match
 * `clock`, `bar` does not match `bargain`, and `room` does not match `broom`.
 * Colons and hyphens count as boundaries, so `11:40` still matches inside
 * `11:40:12`. Single alphabetic words also accept a plain plural.
 */
export function phraseMatches(text: string, phrase: string): boolean {
  const cleanText = normalizeText(text);
  const cleanPhrase = normalizeText(phrase);
  if (!cleanPhrase) return false;

  const body = escapeRegExp(cleanPhrase);
  const plural =
    /[a-z]$/.test(cleanPhrase) && !cleanPhrase.endsWith("s") ? "(?:s|es)?" : "";
  const pattern = new RegExp(
    `(?:^|[^a-z0-9])${body}${plural}(?=$|[^a-z0-9])`
  );
  return pattern.test(cleanText);
}

function aliasWeight(alias: string): number {
  const words = normalizeText(alias).split(/[^a-z0-9:']+/).filter(Boolean);
  return Math.max(1, words.length) + 1;
}

const EVIDENCE_MARKERS = [
  "present",
  "presenting",
  "show me",
  "show you",
  "showing",
  "putting",
  "put up",
  "on the table",
  "exhibit",
  "evidence",
  "this photo",
  "the photo",
  "the audit",
  "the receipt",
  "the cap table",
  "look at",
  "take a look",
  "here is",
  "here's",
  "i have the"
];

const EMPATHY_MARKERS = [
  "sorry",
  "must have been",
  "i understand",
  "that sounds",
  "how are you",
  "are you okay",
  "take your time",
  "i can't imagine"
];

const PRESS_MARKERS = [
  "lying",
  "you said",
  "explain",
  "why",
  "bullshit",
  "don't lie",
  "liar",
  "admit",
  "truth",
  "last chance",
  "you're hiding",
  "you are hiding",
  "accuse",
  "confess",
  "answer me",
  "stop lying"
];

/** Ordered evidence -> empathize -> press -> neutral, per the director spec. */
export function detectTone(text: string): Tone {
  if (EVIDENCE_MARKERS.some((marker) => phraseMatches(text, marker))) {
    return "evidence";
  }
  if (EMPATHY_MARKERS.some((marker) => phraseMatches(text, marker))) {
    return "empathize";
  }
  if (PRESS_MARKERS.some((marker) => phraseMatches(text, marker))) {
    return "press";
  }
  return "neutral";
}

const ROOM_MARKERS = [
  "everyone",
  "everybody",
  "anyone",
  "anybody",
  "all of you",
  "all of us",
  "the room",
  "whole room",
  "who else",
  "who saw",
  "who heard",
  "did anyone",
  "did anybody",
  "can anyone",
  "can anybody",
  "any of you"
];

/** A generic question aimed at the room rather than at one speaker. */
export function isRoomQuestion(text: string): boolean {
  return ROOM_MARKERS.some((marker) => phraseMatches(text, marker));
}

export interface AddressMatch {
  responder: Responder;
  /** The exact vocative span that was detected, e.g. `"Devon,"`. */
  matched: string;
  index: number;
  /** The message with every detected vocative removed. */
  text: string;
}

interface AddressSpan {
  responder: Responder;
  index: number;
  length: number;
  text: string;
}

interface AddressPattern {
  regex: RegExp;
  /** Capture group holding just the vocative when the pattern has a prefix. */
  group?: number;
}

function nameVariants(responder: Responder): string[] {
  const parts = responder.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];

  const variants = new Set<string>();
  if (parts[0].length >= 2) variants.add(parts[0]);
  if (parts.length > 1) variants.add(parts.join(" "));
  return [...variants];
}

function addressPatterns(variant: string): AddressPattern[] {
  const name = escapeRegExp(variant);
  return [
    // @Maya
    { regex: new RegExp(`@\\s*${name}\\b`, "gi") },
    // "Maya, ..." / "Hey Maya, ..." / after a sentence boundary
    {
      regex: new RegExp(
        `(?:^|[.!?]\\s+)((?:(?:hey|hi|hello|ok|okay|so|well)\\s+)?@?${name}\\s*[,:!?])`,
        "gi"
      ),
      group: 1
    },
    // "hey Priya" without punctuation
    { regex: new RegExp(`^\\s*(?:hey|hi|hello)\\s+@?${name}\\b`, "gi") },
    // "ask Devon" / "tell Marcus" / "question Elena"
    {
      regex: new RegExp(`\\b(?:ask|tell|question)\\s+@?${name}\\b`, "gi")
    }
  ];
}

function collectAddressSpans(
  text: string,
  participants: Responder[]
): AddressSpan[] {
  const spans: AddressSpan[] = [];

  for (const responder of participants) {
    for (const variant of nameVariants(responder)) {
      for (const pattern of addressPatterns(variant)) {
        for (const match of text.matchAll(pattern.regex)) {
          if (match.index === undefined) continue;
          const captured = pattern.group ? match[pattern.group] : match[0];
          if (!captured) continue;

          const index = pattern.group
            ? match.index + match[0].length - captured.length
            : match.index;
          spans.push({
            responder,
            index,
            length: captured.length,
            text: captured
          });
        }
      }
    }
  }

  return spans;
}

function stripSpans(text: string, spans: AddressSpan[]): string {
  if (spans.length === 0) return text;

  const merged: { start: number; end: number }[] = [];
  const sorted = [...spans].sort(
    (a, b) => a.index - b.index || b.length - a.length
  );

  for (const span of sorted) {
    const start = span.index;
    const end = span.index + span.length;
    const last = merged[merged.length - 1];
    if (last && start <= last.end) {
      last.end = Math.max(last.end, end);
    } else {
      merged.push({ start, end });
    }
  }

  let result = "";
  let cursor = 0;
  for (const span of merged) {
    result += `${text.slice(cursor, span.start)} `;
    cursor = span.end;
  }
  result += text.slice(cursor);
  return result.replace(/\s+/g, " ").trim();
}

/**
 * Parse `@Maya`, `Maya,`, `hey Priya`, and `ask Devon`.
 * The returned `text` has the vocatives stripped so the names cannot inflate
 * keyword scoring and intent matching.
 */
export function parseAddress(
  text: string,
  participants: Responder[]
): AddressMatch | null {
  if (!text.trim() || participants.length === 0) return null;

  const spans = collectAddressSpans(text, participants);
  if (spans.length === 0) return null;

  const [best] = [...spans].sort(
    (a, b) =>
      a.index - b.index ||
      b.length - a.length ||
      a.responder.id.localeCompare(b.responder.id)
  );

  return {
    responder: best.responder,
    matched: best.text,
    index: best.index,
    text: stripSpans(text, spans)
  };
}

/**
 * Alias/keyword matcher. Intents are ordered by priority; equal scores keep
 * the earlier intent, so the generic alibi roll-call outranks a specific
 * clue beat when the player only types "where were you?".
 *
 * `notebook` only demotes a lead whose exhibit is already logged. It never
 * blocks re-asking a question.
 */
export function matchIntent(
  text: string,
  intents: Intent[],
  notebook: Notebook,
  participants: Responder[] = []
): Intent | null {
  const addressed =
    participants.length > 0 ? parseAddress(text, participants) : null;
  const clean = addressed ? addressed.text : text;
  const tone = detectTone(text);

  let best: Intent | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const intent of intents) {
    if (
      intent.requiresGroupMember &&
      participants.length > 0 &&
      !participants.some((member) => member.id === intent.requiresGroupMember)
    ) {
      continue;
    }

    let score = 0;
    let matched = false;
    for (const alias of intent.aliases) {
      if (!alias.trim()) continue;
      if (!phraseMatches(clean, alias)) continue;
      score += aliasWeight(alias);
      matched = true;
    }
    if (!matched) continue;

    if (intent.tones && intent.tones.length > 0) {
      score += intent.tones.includes(tone) ? 2 : -1;
    }
    if (intent.clueId && notebook.clues.includes(intent.clueId)) {
      score -= 1;
    }

    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }

  return best;
}
