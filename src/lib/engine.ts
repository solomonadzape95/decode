import type {
  Accusation,
  CaseFile,
  Clue,
  Contact,
  Difficulty,
  Message,
  Notebook,
  Suspect,
  SuspectClaim,
  Thread
} from "../types";

const CLAIM_STOPWORDS = new Set([
  "about", "after", "again", "all", "and", "any", "are", "been", "before",
  "but", "can", "could", "did", "does", "don", "for", "from", "had", "has",
  "have", "her", "here", "him", "his", "how", "into", "its", "just", "like",
  "man", "not", "now", "only", "out", "over", "she", "should", "some", "than",
  "that", "the", "their", "them", "then", "there", "they", "this", "until",
  "very", "was", "were", "what", "when", "where", "which", "who", "why",
  "with", "would", "you", "your", "wrong"
]);

let counter = 0;

export function uid(prefix = "m"): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

export function now(): number {
  return Date.now();
}

export function createInitialThreads(caseFile: CaseFile): Thread[] {
  const startedAt = now();
  const clockStart = caseFile.clockStart ?? "3:22 AM";
  const channel = caseFile.groupName ?? "GROUP CHANNEL";
  const group: Thread = {
    id: "group",
    kind: "group",
    messages: [
      {
        id: uid("sys"),
        threadId: "group",
        role: "system",
        text: `RECORDING STARTED — ${clockStart}`,
        at: startedAt
      },
      {
        id: uid("sys"),
        threadId: "group",
        role: "system",
        text: `${channel.toUpperCase()} — ${caseFile.suspects.length} SUSPECTS PRESENT`,
        at: startedAt + 1
      },
      {
        id: uid("sys"),
        threadId: "group",
        role: "system",
        text: `VICTIM: ${caseFile.victim.name.toUpperCase()} — DECEASED`,
        at: startedAt + 2
      },
      {
        id: uid("sys"),
        threadId: "group",
        role: "system",
        text: "REMOTE LINK ESTABLISHED — INVESTIGATOR JOINED",
        at: startedAt + 3
      },
      ...caseFile.suspects.map<Message>((suspect, index) => ({
        id: uid("msg"),
        threadId: "group",
        role: "suspect",
        suspectId: suspect.id,
        text: suspect.groupOpeningLine,
        at: startedAt + index + 4,
        source: "SCRIPTED"
      }))
    ]
  };

  const privates = caseFile.suspects.map<Thread>((suspect) => ({
    id: `private-${suspect.id}`,
    kind: "private",
    suspectId: suspect.id,
    messages: [
      {
        id: uid("msg"),
        threadId: `private-${suspect.id}`,
        role: "suspect",
        suspectId: suspect.id,
        text: suspect.openingLine,
        at: now(),
        source: "SCRIPTED"
      }
    ]
  }));

  return [group, ...privates];
}

export function createInitialNotebook(caseFile: CaseFile): Notebook {
  const free = caseFile.clues.filter(
    (clue) =>
      !clue.unlock.suspectId &&
      !clue.unlock.contactId &&
      !clue.unlock.requiresGroupMember &&
      !clue.unlock.requiresContact &&
      !clue.unlock.askAbout?.length &&
      !clue.unlock.replyMentions?.length
  );
  return {
    clues: free.map((clue) => clue.id),
    claims: [],
    contradictions: []
  };
}

export function getSuspect(caseFile: CaseFile, id: string): Suspect | undefined {
  return caseFile.suspects.find((suspect) => suspect.id === id);
}

export function getContact(
  contacts: Contact[],
  id: string
): Contact | undefined {
  return contacts.find((contact) => contact.id === id);
}

/**
 * Resolve a speaker by id. Contacts and suspects share a namespace, but the
 * return kind tells callers which fields are safe (`sheet` only exists on a
 * suspect).
 */
export function getPerson(
  caseFile: CaseFile,
  contacts: Contact[],
  id: string
): Suspect | Contact | undefined {
  return getSuspect(caseFile, id) ?? getContact(contacts, id);
}

export function getClue(caseFile: CaseFile, id: string): Clue | undefined {
  return caseFile.clues.find((clue) => clue.id === id);
}

export function getThread(threads: Thread[], id: string): Thread | undefined {
  return threads.find((thread) => thread.id === id);
}

export function addMessage(threads: Thread[], message: Message): Thread[] {
  return threads.map((thread) =>
    thread.id === message.threadId
      ? { ...thread, messages: [...thread.messages, message] }
      : thread
  );
}

export function updateMessage(
  threads: Thread[],
  messageId: string,
  patch: Partial<Message>
): Thread[] {
  return threads.map((thread) => ({
    ...thread,
    messages: thread.messages.map((message) =>
      message.id === messageId ? { ...message, ...patch } : message
    )
  }));
}

export function removeMessage(threads: Thread[], messageId: string): Thread[] {
  return threads.map((thread) => ({
    ...thread,
    messages: thread.messages.filter((message) => message.id !== messageId)
  }));
}

export function routeGroupQuestion(
  caseFile: CaseFile,
  text: string,
  targetId: string | null
): Suspect {
  if (targetId) {
    const targeted = getSuspect(caseFile, targetId);
    if (targeted) return targeted;
  }

  const lower = text.toLowerCase();
  let best = caseFile.suspects[0];
  let bestScore = -1;

  for (const suspect of caseFile.suspects) {
    let score = 0;
    for (const topic of suspect.sheet.topics) {
      if (lower.includes(topic.toLowerCase())) score += 2;
    }
    for (const claim of suspect.claims) {
      for (const keyword of claim.topicKeywords) {
        if (lower.includes(keyword.toLowerCase())) score += 1;
      }
    }
    if (score > bestScore) {
      best = suspect;
      bestScore = score;
    }
  }

  // No explicit target and no keyword match: the room's lead takes the
  // question. Never hardcode a suspect id for a particular case.
  if (bestScore <= 0) return caseFile.suspects[0];
  return best;
}

export interface Discovery {
  clues: string[];
  claims: string[];
  contradictions: string[];
}

export type ContactStatus = "hidden" | "request" | "dm" | "group";

export interface DiscoverOptions {
  /** Where the exchange happened. Private DMs respect `dmAllowed: false`. */
  channel?: "private" | "group";
  /** Contact ids currently in the group. Required for `requiresGroupMember`. */
  groupMemberIds?: string[];
  /** Contact discovery state, used by `requiresContact`. */
  contactStates?: Record<string, ContactStatus>;
}

function contactStatusAccepted(status: ContactStatus): boolean {
  return status === "dm" || status === "group";
}

function groupMemberIdsFor(options: DiscoverOptions): string[] {
  if (options.groupMemberIds) return options.groupMemberIds;
  return Object.entries(options.contactStates ?? {})
    .filter(([, status]) => status === "group")
    .map(([id]) => id);
}

/**
 * Can this speaker unlock this exhibit right now?
 *
 * Ownership is strict: a contact only unlocks its own `clueIds`, and a suspect
 * never unlocks a contact-owned exhibit. Priya's bridge record is fail-closed:
 * it needs her in `groupMemberIds` (or `contactStates.priya === "group"`) and
 * refuses a private DM. Exposed so the UI can gate its "force the planned
 * clue" fallback instead of bypassing `discover`.
 */
export function canUnlockClue(
  clue: Clue,
  responderId: string,
  playerText: string,
  replyText: string,
  contacts: Contact[] = [],
  options: DiscoverOptions = {}
): boolean {
  const unlock = clue.unlock;
  const responderContact = getContact(contacts, responderId);
  const contactOwnerId =
    unlock.contactId ??
    (unlock.suspectId ? getContact(contacts, unlock.suspectId)?.id : undefined);

  if (contactOwnerId) {
    if (!responderContact || responderContact.id !== contactOwnerId) return false;
    if (!responderContact.clueIds.includes(clue.id)) return false;
    if (
      unlock.requiresGroupMember &&
      !groupMemberIdsFor(options).includes(unlock.requiresGroupMember)
    ) {
      return false;
    }
    if (unlock.dmAllowed === false && options.channel === "private") return false;
    if (unlock.requiresContact) {
      const status = options.contactStates?.[responderContact.id];
      if (status) {
        if (!contactStatusAccepted(status)) return false;
        if (unlock.requiresContact === "in_group" && status !== "group") {
          return false;
        }
      }
      // No state supplied: the contact is already speaking, so the DM or join
      // has happened. Treat the exhibit as available.
    }
  } else {
    // Suspect-owned exhibit: a contact never unlocks it.
    if (responderContact) return false;
    if (unlock.suspectId && unlock.suspectId !== responderId) return false;
  }

  if (unlock.auto === true) return true;

  const player = playerText.toLowerCase();
  const reply = replyText.toLowerCase();
  const asks = unlock.askAbout ?? [];
  const mentions = unlock.replyMentions ?? [];
  if (asks.length > 0 && !asks.some((k) => player.includes(k.toLowerCase()))) {
    return false;
  }

  // If the clue explicitly requires a reply keyword, honour it. Otherwise a
  // correctly-directed question is enough; the authored clue is the record.
  if (
    mentions.length > 0 &&
    !mentions.some((k) => reply.includes(k.toLowerCase()))
  ) {
    return false;
  }
  return true;
}

/**
 * Log clues and claims for one exchange.
 *
 * The first five arguments are the original Signal Lost contract. Contacts are
 * opt-in: when `contacts` is omitted, behavior is exactly the suspect-only
 * engine.
 */
export function discover(
  caseFile: CaseFile,
  notebook: Notebook,
  responderId: string,
  playerText: string,
  replyText: string,
  contacts: Contact[] = [],
  options: DiscoverOptions = {}
): Discovery {
  const player = playerText.toLowerCase();
  const reply = replyText.toLowerCase();
  const channel = options.channel;
  const newClues: string[] = [];
  const newClaims: string[] = [];

  for (const clue of caseFile.clues) {
    if (notebook.clues.includes(clue.id)) continue;
    if (
      !canUnlockClue(
        clue,
        responderId,
        playerText,
        replyText,
        contacts,
        options
      )
    ) {
      continue;
    }
    newClues.push(clue.id);
  }

  const person = getPerson(caseFile, contacts, responderId);
  if (person) {
    for (const claim of person.claims) {
      if (notebook.claims.includes(claim.id)) continue;
      if (channel === "group" && claim.privateOnly) continue;
      if (!claim.topicKeywords.some((k) => player.includes(k.toLowerCase()))) continue;

      // Only log the claim when the speaker actually says it. Asking about
      // the lock log should not put a confession in someone else's mouth.
      // Prefer the hand-authored reply keywords for the claims that matter;
      // otherwise derive them from the claim text.
      const claimWords = claim.text.toLowerCase().match(/[a-z0-9:]+/g) ?? [];
      const significant = claimWords.filter(
        (word) => word.length >= 3 && !CLAIM_STOPWORDS.has(word)
      );
      const replyKeywords = claim.replyKeywords?.map((word) => word.toLowerCase());
      const matches = (replyKeywords?.length ? replyKeywords : significant).some(
        (word) => reply.includes(word)
      );
      if (!matches) continue;
      newClaims.push(claim.id);
    }
  }

  const claimsAfter = [...notebook.claims, ...newClaims];
  const cluesAfter = [...notebook.clues, ...newClues];
  const newContradictions: string[] = [];
  for (const contradiction of caseFile.contradictions) {
    if (notebook.contradictions.includes(contradiction.id)) continue;
    const hasA = claimsAfter.includes(contradiction.claimA);
    const hasB = contradiction.claimB
      ? claimsAfter.includes(contradiction.claimB)
      : Boolean(contradiction.clueId && cluesAfter.includes(contradiction.clueId));
    if (hasA && hasB) newContradictions.push(contradiction.id);
  }

  return {
    clues: newClues,
    claims: newClaims,
    contradictions: newContradictions
  };
}

export function mergeDiscovery(notebook: Notebook, discovery: Discovery): Notebook {
  return {
    clues: [...notebook.clues, ...discovery.clues.filter((id) => !notebook.clues.includes(id))],
    claims: [...notebook.claims, ...discovery.claims.filter((id) => !notebook.claims.includes(id))],
    contradictions: [
      ...notebook.contradictions,
      ...discovery.contradictions.filter((id) => !notebook.contradictions.includes(id))
    ]
  };
}

export function getClaim(
  caseFile: CaseFile,
  id: string,
  contacts: Contact[] = []
):
  | { suspect: Suspect; claim: SuspectClaim }
  | { contact: Contact; claim: SuspectClaim }
  | null {
  for (const suspect of caseFile.suspects) {
    const claim = suspect.claims.find((item) => item.id === id);
    if (claim) return { suspect, claim };
  }
  for (const contact of contacts) {
    const claim = contact.claims.find((item) => item.id === id);
    if (claim) return { contact, claim };
  }
  return null;
}

export function getContradiction(caseFile: CaseFile, id: string) {
  return caseFile.contradictions.find((item) => item.id === id);
}

export const DIFFICULTY_DIRECTIVES: Record<Difficulty, string> = {
  easy:
    "EASY: Be more forthcoming. Answer fair questions with one concrete detail, volunteer a lead toward the next clue, and admit a non-murder secret under mild pressure.",
  medium:
    "MEDIUM: Be guarded but fair. Deflect until the investigator asks a specific question or presents evidence, then give up only what the question earns.",
  hard:
    "HARD: Be defensive and strategic. Deny, minimize, and lie about small details. Stay consistent with your cover story. Only yield to hard evidence, and even then admit the minimum."
};

export function buildSuspectPrompt(args: {
  caseFile: CaseFile;
  suspect: Suspect;
  thread: Thread;
  playerText: string;
  channel: "private" | "group";
  stageDirection?: string;
  notebook: Notebook;
  difficulty?: Difficulty;
}): string {
  const { caseFile, suspect, thread, playerText, channel, stageDirection, notebook } = args;
  const difficulty = args.difficulty ?? "medium";

  const recent = thread.messages
    .filter((message) => !message.pending)
    .slice(-8)
    .map((message) => {
      if (message.role === "player") return `DETECTIVE: ${message.text}`;
      if (message.role === "system") return `[${message.text}]`;
      const speaker = getSuspect(caseFile, message.suspectId ?? "");
      return `${speaker?.name ?? "SUSPECT"}: ${message.text}`;
    })
    .join("\n");

  const ownClaims = suspect.claims
    .filter((claim) => notebook.claims.includes(claim.id))
    .map((claim) => `- You have already said: "${claim.text}"`)
    .join("\n");

  const channelName = caseFile.groupName ?? "the group chat";
  const place =
    channel === "group"
      ? `You are in ${channelName} with the other suspects. The investigator is questioning the room.`
      : "You are alone in a private direct message with the investigator.";

  return [
    `You are ${suspect.name}, ${suspect.role}.`,
    `Setting: ${caseFile.setting}`,
    `Case clock: ${caseFile.clockStart ?? "the current case hour"}.`,
    `The victim is ${caseFile.victim.name}.`,
    `Voice: ${suspect.persona.voice}`,
    `Tell: ${suspect.persona.tell}`,
    "",
    `Your account of the night: ${suspect.sheet.coverStory}`,
    `What you actually did: ${suspect.sheet.actualNight}`,
    `What you are hiding: ${suspect.sheet.hiding}`,
    `What you know: ${suspect.sheet.knows.join(" ")}`,
    `When pressed, you tend to: ${suspect.sheet.pressureReaction}`,
    `Topics you can speak to: ${suspect.sheet.topics.join(", ")}.`,
    `Your deflections: ${suspect.sheet.deflects.join(" / ")}.`,
    ownClaims ? `Your earlier statements:\n${ownClaims}` : "",
    "",
    place,
    "",
    "Rules:",
    "- Stay in character. Reply in 2-3 short sentences of dialogue. No narration, no bullet points.",
    `- Never confess to the murder of ${caseFile.victim.name}. Never name another person as the killer.`,
    "- Never reveal another suspect's private conversation or secret.",
    "- Do not invent new names, times, places, or objects. If you do not know something, deflect.",
    "- If pressed without evidence, deflect using your pressure reaction. If shown real evidence, react emotionally but admit only what the evidence forces.",
    `- ${DIFFICULTY_DIRECTIVES[difficulty]}`,
    stageDirection ? `- Stage direction: ${stageDirection}` : "",
    "",
    "Recent exchange:",
    recent || "(none)",
    "",
    `The investigator says: ${playerText}`
  ]
    .filter(Boolean)
    .join("\n");
}

const GENERIC_LEAK_PATTERNS = [
  /\bi (killed|murdered|did it|shot|stabbed|strangled)\b/i,
  /\bi (pushed|shoved|hit)\s+(him|her|them)\b/i,
  /\bi'?m the killer\b/i,
  /\bi am the killer\b/i,
  /\bthe (killer|murderer) is\b/i
];

const VICTIM_TITLES = new Set([
  "detective",
  "officer",
  "sergeant",
  "captain",
  "agent",
  "chief",
  "doctor",
  "dr",
  "mr",
  "mrs",
  "ms",
  "miss",
  "sir",
  "madam",
  "professor",
  "judge",
  "ceo"
]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function nameVariants(name: string): string[] {
  const trimmed = name.trim();
  const first = trimmed.split(/\s+/)[0];
  const variants = new Set<string>();
  if (first) variants.add(first);
  if (trimmed) variants.add(trimmed);
  return [...variants].filter((variant) => variant.length >= 2).map(escapeRegExp);
}

function victimNameVariants(name: string): string[] {
  const parts = name
    .split(/\s+/)
    .map((part) => part.replace(/[.,]/g, "").trim())
    .filter(Boolean);
  const withoutTitles = parts.filter(
    (part) => !VICTIM_TITLES.has(part.toLowerCase())
  );
  const variants = new Set<string>();
  for (const part of withoutTitles) {
    if (part.length >= 2) variants.add(part);
  }
  const full = withoutTitles.join(" ").trim();
  if (full.length >= 2) variants.add(full);
  return [...variants].map(escapeRegExp);
}

export function guardReply(
  text: string,
  caseFile?: CaseFile,
  contacts: Contact[] = []
): { text: string; failed: boolean } {
  const clean = text.trim().replace(/^["']|["']$/g, "");
  const spoken = clean
    .replace(/\*[^*]{1,240}\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const candidate = spoken || clean;

  const patterns = [...GENERIC_LEAK_PATTERNS];

  if (caseFile) {
    const victimVariants = victimNameVariants(caseFile.victim.name);
    const victimFirst = victimVariants[0];

    if (victimFirst) {
      patterns.push(
        new RegExp(
          `\\b${victimFirst}\\b[^.!?]{0,40}\\b(is|was)\\b[^.!?]{0,20}\\bdead because of me\\b`,
          "i"
        )
      );
      patterns.push(
        new RegExp(
          `\\bi (pushed|shoved|hit)\\s+${victimFirst}\\b`,
          "i"
        )
      );
    }

    const victimObjects = ["him", "her", "them", ...victimVariants].join("|");

    const people = [
      ...caseFile.suspects,
      ...(caseFile.contacts ?? []),
      ...contacts
    ];
    for (const person of people) {
      for (const variant of nameVariants(person.name)) {
        patterns.push(
          new RegExp(
            `\\b${variant}\\b[^.!?]{0,40}\\b(?:killed|murdered|pushed|shoved|hit)\\s+(?:${victimObjects})\\b`,
            "i"
          )
        );
        patterns.push(
          new RegExp(`\\b${variant}\\b[^.!?]{0,40}\\bdid it\\b`, "i")
        );
        patterns.push(
          new RegExp(`\\b${variant}\\b[^.!?]{0,20}\\bis the (killer|murderer)\\b`, "i")
        );
      }
    }
  }

  if (patterns.some((pattern) => pattern.test(candidate))) {
    return {
      text: "I don't know what you're talking about. I'm not saying another word.",
      failed: true
    };
  }
  return { text: candidate, failed: false };
}

export function isAccusationComplete(accusation: Accusation | null): boolean {
  return Boolean(
    accusation &&
      accusation.suspectId &&
      accusation.motiveId &&
      accusation.methodId &&
      accusation.evidenceIds.length > 0 &&
      accusation.timelineChoice &&
      accusation.closingStatement?.trim()
  );
}

export function findClueForMessage(caseFile: CaseFile, clueId?: string): Clue | undefined {
  if (!clueId) return undefined;
  return caseFile.clues.find((clue) => clue.id === clueId);
}
