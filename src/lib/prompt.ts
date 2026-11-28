import type {
  CaseFile,
  Difficulty,
  Notebook,
  Suspect,
  Thread
} from "../types";
import { DIFFICULTY_DIRECTIVES } from "./engine";
import { getVoiceProfile, type VoiceProfile } from "./voice";

export interface SuspectPromptArgs {
  caseFile: CaseFile;
  suspect: Suspect;
  thread: Thread;
  playerText: string;
  channel: "private" | "group";
  stageDirection?: string;
  notebook: Notebook;
  difficulty?: Difficulty;
  profile: "local" | "cloud";
  currentClock?: string;
}

const STOPWORDS = new Set([
  "about", "after", "again", "against", "also", "and", "any", "are", "because",
  "been", "before", "being", "between", "both", "but", "can", "could", "did",
  "does", "doing", "down", "during", "each", "for", "from", "had", "has",
  "have", "her", "here", "him", "his", "how", "into", "its", "just", "like",
  "make", "many", "more", "most", "much", "must", "not", "now", "off", "only",
  "other", "our", "out", "over", "own", "said", "same", "she", "should",
  "some", "such", "than", "that", "the", "their", "them", "then", "there",
  "these", "they", "thing", "this", "those", "through", "under", "until",
  "very", "was", "were", "what", "when", "where", "which", "while", "who",
  "why", "will", "with", "would", "you", "your"
]);

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function speakerLabels(caseFile: CaseFile): string[] {
  const labels = new Set([
    "detective",
    "investigator",
    "the investigator",
    "suspect"
  ]);

  for (const suspect of caseFile.suspects) {
    const full = suspect.name.trim().toLowerCase();
    if (!full) continue;
    labels.add(full);
    const first = full.split(/\s+/)[0];
    if (first.length >= 2) labels.add(first);
  }

  return [...labels].sort((a, b) => b.length - a.length);
}

function stripSpeakerPrefixes(text: string, labels: string[]): string {
  const pattern = labels.map(escapeRegExp).join("|");
  const prefix = new RegExp(
    `^\\s*(?:\\[|\\()?\\s*(?:${pattern})\\s*(?:\\]|\\))?\\s*:\\s*`,
    "i"
  );

  return text
    .split(/\r?\n/)
    .map((line) => line.replace(prefix, "").trim())
    .filter(Boolean)
    .join(" ");
}

function speakerName(caseFile: CaseFile, suspectId?: string): string {
  return (
    caseFile.suspects.find((suspect) => suspect.id === suspectId)?.name ??
    "Someone"
  );
}

function formatTranscript(
  caseFile: CaseFile,
  thread: Thread,
  limit: number
): string[] {
  const labels = speakerLabels(caseFile);

  return thread.messages
    .filter((message) => !message.pending)
    .slice(-limit)
    .map((message) => {
      const text = stripSpeakerPrefixes(message.text, labels);
      if (!text) return "";
      if (message.role === "player") return `Investigator said: ${text}`;
      if (message.role === "system") return `System note: ${text}`;
      return `${speakerName(caseFile, message.suspectId)} said: ${text}`;
    })
    .filter(Boolean);
}

function relevantFacts(
  knows: string[],
  playerText: string,
  limit = 3
): string[] {
  const terms = new Set(
    words(playerText).filter(
      (word) => word.length >= 3 && !STOPWORDS.has(word)
    )
  );

  const scored = knows.map((fact, index) => {
    const factWords = new Set(words(fact));
    let score = 0;

    for (const term of terms) {
      if (factWords.has(term)) {
        score += 2;
        continue;
      }

      for (const factWord of factWords) {
        if (
          term.length >= 4 &&
          factWord.length >= 4 &&
          (factWord.startsWith(term) || term.startsWith(factWord))
        ) {
          score += 1;
          break;
        }
      }
    }

    return { fact, score, index };
  });

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, limit).map((item) => item.fact);
}

function voiceFor(suspect: Suspect): VoiceProfile {
  const profile = getVoiceProfile(suspect.id) ?? getVoiceProfile(suspect.name);
  if (profile) return profile;

  const exemplars = [
    suspect.groupOpeningLine,
    suspect.openingLine,
    suspect.sheet.deflects[0],
    suspect.claims[0]?.text
  ].filter((line): line is string => Boolean(line));

  const publicExemplars = [
    suspect.groupOpeningLine,
    suspect.openingLine,
    suspect.sheet.deflects[0]
  ].filter((line): line is string => Boolean(line));

  return {
    id: suspect.id,
    name: suspect.name,
    role: suspect.role,
    exemplars: exemplars.slice(0, 4),
    publicExemplars: publicExemplars.slice(0, 3),
    shape: "1–2 short bubbles, max 3 sentences.",
    emoji: "at most one, only if it fits",
    fallbacks: suspect.sheet.deflects.slice(0, 3),
    typing: { minMsPerChar: 24, maxMsPerChar: 48 },
    domains: suspect.sheet.topics.slice(0, 6),
    tells: suspect.persona.tell
  };
}

function voiceBlock(
  voice: VoiceProfile,
  profile: "local" | "cloud"
): string[] {
  const exemplars =
    profile === "cloud"
      ? voice.publicExemplars ?? voice.exemplars
      : voice.exemplars;

  return [
    `Voice — ${voice.name}:`,
    ...exemplars.slice(0, 4).map((line) => `- "${line}"`),
    `Shape: ${voice.shape}`,
    `Emoji: ${voice.emoji}.`
  ];
}

function rulesBlock(difficulty: Difficulty, victimName: string): string[] {
  return [
    "Rules:",
    `- Never confess to the murder of ${victimName}. Never name another person as the killer.`,
    "- Never reveal another suspect's private conversation or secret.",
    "- Do not invent new names, times, places, or objects. If you do not know, deflect.",
    `- ${DIFFICULTY_DIRECTIVES[difficulty]}`
  ];
}

function contract(name: string): string {
  return [
    "Do not write a screenplay. Do not write the investigator's line, another suspect's line, or your own name as a label.",
    `BAD: "${name}: The company's success is paramount..."`,
    "",
    `Write only ${name}'s next chat message. No name prefix. No other speakers. No stage directions. 1–2 short bubbles, max 3 sentences. At most one emoji, only if it fits. Never use corporate or AI-sounding phrases.`
  ].join("\n");
}

function finish(lines: string[]): string {
  return lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Build the suspect turn.
 *
 * Local inference gets the full dossier, including the private night and the
 * suspect's secrets. Cloud inference gets only what the room already knows:
 * persona, cover story, public facts, and statements already on the record.
 */
export function buildSuspectPrompt(args: SuspectPromptArgs): string {
  const {
    caseFile,
    suspect,
    thread,
    playerText,
    channel,
    stageDirection,
    notebook,
    difficulty = "medium",
    profile,
    currentClock
  } = args;

  const voice = voiceFor(suspect);
  const labels = speakerLabels(caseFile);
  const cleanPlayerText =
    stripSpeakerPrefixes(playerText, labels) || playerText.trim();
  const clock = currentClock?.trim() || "the current case hour";
  const place =
    channel === "group"
      ? `Channel: group room ${caseFile.groupName ?? "with the other suspects"}. The investigator is questioning the room.`
      : "Channel: private direct message with the investigator.";
  const recent = formatTranscript(caseFile, thread, 4);

  if (profile === "cloud") {
    const revealed = suspect.claims.filter((claim) =>
      notebook.claims.includes(claim.id)
    );

    const lines: string[] = [
      `You are ${suspect.name}, ${suspect.role}.`,
      `Case: ${caseFile.title}. ${caseFile.setting}`,
      place,
      `Case clock: ${clock}.`,
      "",
      ...voiceBlock(voice, profile),
      "",
      `Your cover story: "${suspect.sheet.coverStory}"`,
      "What people know about you:",
      ...suspect.publicFacts.map((fact) => `- ${fact}`),
      revealed.length > 0 ? "Statements already on the record:" : "",
      ...revealed.map((claim) => `- ${claim.time}: "${claim.text}"`),
      "",
      ...rulesBlock(difficulty, caseFile.victim.name),
      "",
      "Recent messages (oldest first):",
      ...(recent.length > 0 ? recent : ["(none)"]),
      stageDirection ? `Stage direction: ${stageDirection}` : "",
      `The investigator says: ${cleanPlayerText}`,
      "",
      contract(suspect.name)
    ];

    return finish(lines);
  }

  const facts = relevantFacts(suspect.sheet.knows, cleanPlayerText, 3);
  const claims = suspect.claims.slice(-2);

  const lines: string[] = [
    `You are ${suspect.name}, ${suspect.role}.`,
    `Case: ${caseFile.title}. ${caseFile.setting}`,
    `Victim: ${caseFile.victim.name}, ${caseFile.victim.role}. Found at ${caseFile.victim.foundAt}.`,
    `Stakes: ${suspect.relationship ?? suspect.tagline}`,
    place,
    `Case clock: ${clock}.`,
    "",
    ...voiceBlock(voice, profile),
    `Tell: ${voice.tells}`,
    `Domains: ${voice.domains.join(", ")}.`,
    "",
    `What you tell people: "${suspect.sheet.coverStory}"`,
    `What you actually did (actualNight): ${suspect.sheet.actualNight}`,
    `What you are hiding: ${suspect.sheet.hiding}`,
    "Facts you know (knows):",
    ...facts.map((fact) => `- ${fact}`),
    `When pressed: ${suspect.sheet.pressureReaction}`,
    claims.length > 0 ? "Your last statements:" : "",
    ...claims.map((claim) => `- ${claim.time}: "${claim.text}"`),
    "",
    ...rulesBlock(difficulty, caseFile.victim.name),
    "",
    "Recent messages (oldest first):",
    ...(recent.length > 0 ? recent : ["(none)"]),
    stageDirection ? `Stage direction: ${stageDirection}` : "",
    `The investigator says: ${cleanPlayerText}`,
    "",
    contract(suspect.name)
  ];

  return finish(lines);
}
