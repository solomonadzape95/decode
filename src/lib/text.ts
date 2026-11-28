const SENTENCE = /(?<=[.!?…])\s+/;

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
    .split(SENTENCE)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Display-only splitter for a guarded suspect reply. The canonical text stays
 * intact for discovery, prompt history and persistence.
 */
export function splitReply(text: string, max = 3): string[] {
  const limit = Math.max(1, max);
  const clean = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/(^|[.!?…]\s+)(?:[-*•]|\d+[.)])\s+/g, "$1")
    .trim();

  if (!clean) return [];
  if (clean.length <= 90) return [clean];

  const sentences = sentenceParts(clean);
  if (sentences.length <= 1) return [clean];

  const bubbles: string[] = [];
  for (const sentence of sentences) {
    const last = bubbles[bubbles.length - 1];
    if (last && (last.length + sentence.length < 70 || bubbles.length === limit)) {
      bubbles[bubbles.length - 1] = `${last} ${sentence}`;
    } else {
      bubbles.push(sentence);
    }
  }

  if (bubbles.length > 1 && bubbles[bubbles.length - 1].length < 18) {
    const tail = bubbles.pop();
    if (tail) bubbles[bubbles.length - 1] += ` ${tail}`;
  }

  return bubbles.slice(0, limit);
}
