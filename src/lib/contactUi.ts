import type {
  Clue,
  Contact,
  Suspect,
  SuspectClaim,
  ThreadKind
} from "../types";
import { signalLostContactClues } from "../data/contactClues";
import { getVoiceFallback } from "./voice";

/**
 * Presentation-only adapter: makes a Contact renderable wherever the chat
 * components still expect a Suspect.
 *
 * A contact is not a murder suspect. `sheet.actualNight` and `sheet.hiding`
 * are deliberately empty, and this object must never reach the accusation
 * list. It exists so `getSuspect(uiCaseFile, id)` can resolve a contact's
 * name, avatar, and claims without teaching every component about `Contact`.
 */
export function contactToSuspect(contact: Contact): Suspect {
  const deflects = contact.claims.map((claim) => claim.text).slice(0, 4);

  return {
    id: contact.id,
    name: contact.name,
    role: contact.role,
    age: contact.age,
    initials: contact.initials,
    color: contact.color,
    tagline: contact.tagline,
    relationship: contact.role || contact.tagline,
    publicFacts: [...contact.publicFacts],
    persona: { ...contact.persona },
    sheet: {
      coverStory: contact.groupAddPrompt,
      actualNight: "",
      hiding: "",
      knows: [...contact.publicFacts],
      deflects:
        deflects.length > 0 ? deflects : [getVoiceFallback(contact.id)],
      pressureReaction: contact.persona.tell,
      topics: [...contact.domains],
      crackClueId: contact.clueIds[0] ?? "",
      crackReaction: contact.claims[0]?.text ?? contact.groupAddPrompt
    },
    claims: contact.claims.map(cloneClaim),
    openingLine: contact.opener,
    groupOpeningLine: contact.groupAddPrompt,
    kind: "contact",
    domains: [...contact.domains],
    talkativeness: contact.talkativeness,
    reactivity: contact.reactivity
  };
}

function cloneClaim(claim: SuspectClaim): SuspectClaim {
  return {
    ...claim,
    topicKeywords: [...claim.topicKeywords],
    replyKeywords: claim.replyKeywords ? [...claim.replyKeywords] : undefined
  };
}

const WORD_RE = /[a-z0-9:]+/g;

function tokenize(value: string): string[] {
  return value.toLowerCase().match(WORD_RE) ?? [];
}

/** Substring tests would let "pour" match "poured"; compare whole tokens. */
function containsTokens(haystack: string[], needle: string[]): boolean {
  if (needle.length === 0 || needle.length > haystack.length) return false;

  for (let start = 0; start <= haystack.length - needle.length; start += 1) {
    let matched = true;
    for (let offset = 0; offset < needle.length; offset += 1) {
      if (haystack[start + offset] !== needle[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }

  return false;
}

function matchesPhrase(tokens: string[], phrase: string): boolean {
  return containsTokens(tokens, tokenize(phrase));
}

function phrasesOverlap(left: string, right: string): boolean {
  const a = tokenize(left);
  const b = tokenize(right);
  if (a.length === 0 || b.length === 0) return false;
  return a.length <= b.length ? containsTokens(b, a) : containsTokens(a, b);
}

/**
 * Longer keyword phrases are stronger signals: "call log" should beat a bare
 * "call". Ties are resolved by claim order at the call site.
 */
function scoreClaim(tokens: string[], claim: SuspectClaim): number {
  return claim.topicKeywords.reduce((score, keyword) => {
    if (!matchesPhrase(tokens, keyword)) return score;
    return score + Math.max(1, tokenize(keyword).length);
  }, 0);
}

function claimTextMentions(claim: SuspectClaim, clue: Clue): number {
  const mentions = clue.unlock.replyMentions ?? [];
  if (mentions.length === 0) return 0;

  const text = tokenize(claim.text);
  return mentions.filter((mention) => matchesPhrase(text, mention)).length;
}

function replyOverlap(claim: SuspectClaim, clue: Clue): number {
  const mentions = clue.unlock.replyMentions ?? [];
  const replies = claim.replyKeywords ?? [];
  if (mentions.length === 0 || replies.length === 0) return 0;

  return mentions.filter((mention) =>
    replies.some((reply) => phrasesOverlap(reply, mention))
  ).length;
}

function channelAllows(claim: SuspectClaim, channel: ThreadKind): boolean {
  return channel === "private" || !claim.privateOnly;
}

function ownedClues(contact: Contact): Clue[] {
  return contact.clueIds
    .map((id) => signalLostContactClues.find((clue) => clue.id === id))
    .filter((clue): clue is Clue => Boolean(clue));
}

function pickLineForClue(
  contact: Contact,
  clue: Clue,
  tokens: string[],
  channel: ThreadKind
): SuspectClaim | undefined {
  const candidates = contact.claims
    .map((claim, index) => ({
      claim,
      index,
      score: scoreClaim(tokens, claim),
      mentions: claimTextMentions(claim, clue),
      overlap: replyOverlap(claim, clue)
    }))
    .filter((entry) => channelAllows(entry.claim, channel))
    .filter((entry) => entry.mentions > 0);

  if (candidates.length === 0) return undefined;

  // Prefer claims that answer the player's question. If none do, fall back to
  // the claim that best matches the exhibit so the reply still carries a
  // relevant replyMention.
  const relevant = candidates.filter((entry) => entry.score > 0);
  const pool = relevant.length > 0 ? relevant : candidates;
  pool.sort(
    (a, b) => b.overlap - a.overlap || b.score - a.score || a.index - b.index
  );

  return pool[0].claim;
}

function isDmRefusal(claim: SuspectClaim): boolean {
  const reply = (claim.replyKeywords ?? []).join(" ");
  return (
    /private chat|\bdm\b/i.test(reply) ||
    /private chat|\bdm\b/i.test(claim.text)
  );
}

/**
 * Priya will not attach the bridge record in a DM. When the question asks her
 * to send it, prefer her authored refusal over the public call summary.
 */
function pickPrivateClueLine(
  contact: Contact,
  clue: Clue,
  tokens: string[]
): SuspectClaim | undefined {
  if (clue.unlock.dmAllowed !== false) return undefined;

  const wantsCopy = ["send", "attach", "email", "dm", "private"].some((term) =>
    matchesPhrase(tokens, term)
  );

  const candidates = contact.claims
    .map((claim, index) => ({
      claim,
      index,
      score: scoreClaim(tokens, claim),
      mentions: claimTextMentions(claim, clue),
      overlap: replyOverlap(claim, clue)
    }))
    .filter((entry) => entry.claim.privateOnly)
    .filter(
      (entry) => entry.score > 0 || (wantsCopy && isDmRefusal(entry.claim))
    );

  if (candidates.length === 0) return undefined;

  candidates.sort((a, b) => {
    if (wantsCopy) {
      const aRefusal = isDmRefusal(a.claim) ? 1 : 0;
      const bRefusal = isDmRefusal(b.claim) ? 1 : 0;
      if (aRefusal !== bRefusal) return bRefusal - aRefusal;
    }
    return (
      b.score - a.score ||
      b.overlap - a.overlap ||
      b.mentions - a.mentions ||
      a.index - b.index
    );
  });

  return candidates[0].claim;
}

function preferredClaimId(
  contactId: string,
  tokens: string[]
): string | undefined {
  if (contactId === "priya") {
    const callBeat = ["call", "bridge", "alibi", "satcom", "phone"].some(
      (term) => matchesPhrase(tokens, term)
    );
    if (callBeat) return "priya-call";
  }

  if (contactId === "rosa") {
    const recruiterBeat = [
      "recruiter",
      "cassidy",
      "vantage talent",
      "green folder",
      "business card"
    ].some((term) => matchesPhrase(tokens, term));
    if (recruiterBeat) return "rosa-recruiter";

    const tabBeat = ["tab", "receipt"].some((term) =>
      matchesPhrase(tokens, term)
    );
    if (tabBeat) return "rosa-tab";
  }

  return undefined;
}

function pickScoredClaim(
  contact: Contact,
  tokens: string[],
  channel: ThreadKind
): SuspectClaim | undefined {
  let best: { claim: SuspectClaim; score: number } | undefined;

  for (const claim of contact.claims) {
    if (!channelAllows(claim, channel)) continue;
    const score = scoreClaim(tokens, claim);
    if (score <= 0) continue;
    // Strictly greater keeps the earlier claim on a tie.
    if (!best || score > best.score) best = { claim, score };
  }

  return best?.claim;
}

/**
 * Authored-only reply for a contact. Contacts never call a model in the
 * shipping build; every line returned here comes from the contact's own data.
 *
 * Priority:
 * 1. An exhibit the contact owns, when the question matches its `askAbout`.
 * 2. The contact's signature beat (Priya's call, Rosa's tab or recruiter).
 * 3. The highest-scoring claim by `topicKeywords`.
 * 4. The join line in the group, or the DM opener.
 */
export function getContactReply(
  contact: Contact,
  text: string,
  channel: ThreadKind
): string {
  const tokens = tokenize(text);

  const clue = ownedClues(contact).find((candidate) =>
    (candidate.unlock.askAbout ?? []).some((ask) =>
      matchesPhrase(tokens, ask)
    )
  );

  if (clue) {
    const line =
      channel === "private"
        ? pickPrivateClueLine(contact, clue, tokens) ??
          pickLineForClue(contact, clue, tokens, channel)
        : pickLineForClue(contact, clue, tokens, channel);
    if (line) return line.text;
  }

  const preferredId = preferredClaimId(contact.id, tokens);
  if (preferredId) {
    const preferred = contact.claims.find(
      (claim) => claim.id === preferredId && channelAllows(claim, channel)
    );
    if (preferred) return preferred.text;
  }

  const scored = pickScoredClaim(contact, tokens, channel);
  if (scored) return scored.text;

  return channel === "group" ? contact.groupAddPrompt : contact.opener;
}

const CONTACT_INTENTS: Record<string, string> = {
  "add-priya": "priya",
  "ask-priya-call": "priya",
  "priya-contact": "priya",
  "vantage-file": "priya",
  "add-rosa": "rosa",
  "ask-rosa-tab": "rosa",
  "rosa-contact": "rosa"
};

/**
 * Resolve the contact a UI add/ask intent belongs to. Undefined means the
 * intent is a normal suspect beat and should not open a contact request.
 */
export function getContactIntent(intentId: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(CONTACT_INTENTS, intentId)
    ? CONTACT_INTENTS[intentId]
    : undefined;
}
