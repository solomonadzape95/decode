import type {
  CaseFile,
  Intent,
  Message,
  Notebook,
  Responder,
  SuspectClaim,
  TurnPlan
} from "../types";
import {
  detectTone,
  isRoomQuestion,
  matchIntent,
  normalizeText,
  parseAddress,
  phraseMatches
} from "./intent";

export {
  detectTone,
  isRoomQuestion,
  matchIntent,
  parseAddress,
  phraseMatches
};

const DEFAULT_TALKATIVENESS = 0.5;
const DEFAULT_REACTIVITY = 0.5;
const TOPIC_POINTS = 3;
const TOPIC_CAP = 6;
const CLAIM_CAP = 3;
const ROLE_POINTS = 2;
const AIRTIME_PENALTY = 1.5;
const RECENCY_BONUS = 1;
const MOST_RECENT_PENALTY = 0.5;
const ROLL_CALL_CAP = 4;
const REACTOR_LIMIT = 2;

const ROLE_STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "lead",
  "head",
  "senior",
  "junior",
  "staff",
  "principal",
  "chief"
]);

export type ResolvedResponder = Required<Responder>;

interface EmbeddedSuspectData {
  sheet?: { topics?: string[] };
  claims?: SuspectClaim[];
}

function embedded(participant: Responder): EmbeddedSuspectData {
  return participant as Responder & EmbeddedSuspectData;
}

function defaultDomains(participant: Responder): string[] {
  return participant.domains ?? embedded(participant).sheet?.topics ?? [];
}

function domainsFor(
  participant: Responder,
  caseFile?: CaseFile
): string[] {
  if (participant.domains?.length) return participant.domains;
  const embeddedTopics = embedded(participant).sheet?.topics;
  if (embeddedTopics?.length) return embeddedTopics;
  return (
    caseFile?.suspects.find((suspect) => suspect.id === participant.id)?.sheet
      .topics ?? []
  );
}

function claimsFor(
  participant: Responder,
  caseFile?: CaseFile
): SuspectClaim[] {
  const embeddedClaims = embedded(participant).claims;
  if (embeddedClaims?.length) return embeddedClaims;
  return (
    caseFile?.suspects.find((suspect) => suspect.id === participant.id)?.claims ??
    []
  );
}

/**
 * Fill in the director knobs for a speaker. Existing Suspects only carry
 * `sheet.topics`, so domains fall back to those topics and the behavior
 * values default to neutral.
 */
export function resolveResponder(
  participant: Responder,
  caseFile?: CaseFile
): ResolvedResponder {
  return {
    id: participant.id,
    name: participant.name,
    role: participant.role,
    initials: participant.initials,
    color: participant.color,
    kind: participant.kind ?? "suspect",
    domains: domainsFor(participant, caseFile),
    talkativeness: participant.talkativeness ?? DEFAULT_TALKATIVENESS,
    reactivity: participant.reactivity ?? DEFAULT_REACTIVITY
  };
}

function dedupe(participants: Responder[]): Responder[] {
  const seen = new Set<string>();
  return participants.filter((participant) => {
    if (seen.has(participant.id)) return false;
    seen.add(participant.id);
    return true;
  });
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function roleTokens(role: string): string[] {
  const tokens = normalizeText(role)
    .split(/[^a-z0-9]+/)
    .filter(
      (token) => token.length >= 3 && !ROLE_STOPWORDS.has(token)
    );
  return [...new Set(tokens)];
}

interface MessageStats {
  /** Messages sent in the last six suspect turns. */
  counts: Map<string, number>;
  /** Index in the suspect-only message stream; higher is more recent. */
  lastIndex: Map<string, number>;
}

function messageStats(
  participants: Responder[],
  messages: Message[]
): MessageStats {
  const relevant: { id: string; message: Message }[] = [];
  for (const message of messages) {
    if (message.role !== "suspect" || message.pending) continue;
    if (!message.suspectId) continue;
    relevant.push({ id: message.suspectId, message });
  }

  const lastIndex = new Map<string, number>();
  relevant.forEach((entry, index) => lastIndex.set(entry.id, index));

  const counts = new Map<string, number>();
  for (const entry of relevant.slice(-6)) {
    counts.set(entry.id, (counts.get(entry.id) ?? 0) + 1);
  }
  for (const participant of participants) {
    if (!counts.has(participant.id)) counts.set(participant.id, 0);
  }

  return { counts, lastIndex };
}

export interface ScoreParticipantArgs {
  participant: Responder;
  caseFile: CaseFile;
  text: string;
  recentMessages: Message[];
  /** Peer set used for the relative recency bonus/penalty. */
  participants?: Responder[];
  asReactor?: boolean;
}

export interface ParticipantScore {
  id: string;
  total: number;
  /** Domain + claim + role relevance, before behavior and airtime. */
  topical: number;
  topics: number;
  claims: number;
  role: number;
  talkativeness: number;
  reactivity: number;
  recency: number;
  airtime: number;
}

/**
 * Full scoring breakdown for Judge Mode. Only reactor scoring includes the
 * reactivity term; primary scoring uses Topical + talkativeness + recency.
 */
export function scoreParticipantBreakdown(
  args: ScoreParticipantArgs
): ParticipantScore {
  const {
    participant,
    caseFile,
    text,
    recentMessages,
    asReactor = false
  } = args;
  const participants = args.participants?.length
    ? args.participants
    : [participant];
  const clean = normalizeText(text);

  const matchedDomains = new Set<string>();
  for (const domain of domainsFor(participant, caseFile)) {
    if (phraseMatches(clean, domain)) {
      matchedDomains.add(domain.toLowerCase());
    }
  }
  const topics = Math.min(TOPIC_CAP, matchedDomains.size * TOPIC_POINTS);

  let claimKeywordMatches = 0;
  for (const claim of claimsFor(participant, caseFile)) {
    for (const keyword of claim.topicKeywords) {
      if (phraseMatches(clean, keyword)) claimKeywordMatches += 1;
    }
  }
  const claims = Math.min(CLAIM_CAP, claimKeywordMatches);

  const role = roleTokens(participant.role).some((token) =>
    phraseMatches(clean, token)
  )
    ? ROLE_POINTS
    : 0;

  const talkativeness =
    (participant.talkativeness ?? DEFAULT_TALKATIVENESS) * 0.5;
  const reactivity = asReactor
    ? (participant.reactivity ?? DEFAULT_REACTIVITY) * 0.5
    : 0;

  const stats = messageStats(participants, recentMessages);
  let recency = 0;
  if (participants.length > 1) {
    const ownLast = stats.lastIndex.get(participant.id);
    const spoken = participants
      .map((peer) => stats.lastIndex.get(peer.id))
      .filter((index): index is number => index !== undefined);

    if (spoken.length > 0) {
      const least = Math.min(...spoken);
      const most = Math.max(...spoken);
      if (ownLast === undefined || ownLast === least) {
        recency += RECENCY_BONUS;
      }
      const mostRecentCount = spoken.filter((index) => index === most).length;
      if (ownLast !== undefined && ownLast === most && mostRecentCount === 1) {
        recency -= MOST_RECENT_PENALTY;
      }
    }
  }

  const airtime =
    -AIRTIME_PENALTY * (stats.counts.get(participant.id) ?? 0);
  const topical = topics + claims + role;
  const total = topical + talkativeness + reactivity + recency + airtime;

  return {
    id: participant.id,
    total,
    topical,
    topics,
    claims,
    role,
    talkativeness,
    reactivity,
    recency,
    airtime
  };
}

export function scoreParticipant(args: ScoreParticipantArgs): number;
export function scoreParticipant(
  participant: Responder,
  caseFile: CaseFile,
  text: string,
  recentMessages: Message[],
  participants?: Responder[],
  asReactor?: boolean
): number;
export function scoreParticipant(
  argsOrParticipant: ScoreParticipantArgs | Responder,
  caseFile?: CaseFile,
  text?: string,
  recentMessages?: Message[],
  participants?: Responder[],
  asReactor?: boolean
): number {
  const isArgs =
    "caseFile" in argsOrParticipant &&
    "text" in argsOrParticipant &&
    "recentMessages" in argsOrParticipant;

  const args: ScoreParticipantArgs = isArgs
    ? (argsOrParticipant as ScoreParticipantArgs)
    : {
        participant: argsOrParticipant as Responder,
        caseFile: caseFile as CaseFile,
        text: text ?? "",
        recentMessages: recentMessages ?? [],
        participants,
        asReactor
      };

  return scoreParticipantBreakdown(args).total;
}

/**
 * Least-recently-spoken first. Before the first player turn there is no
 * conversational recency to measure; rotate by fewest messages, then id, so
 * the scripted openers cannot pin the room to case-array order.
 */
function rotationOrder(
  participants: Responder[],
  recentMessages: Message[]
): Responder[] {
  const stats = messageStats(participants, recentMessages);
  const hasPlayerTurn = recentMessages.some(
    (message) => message.role === "player"
  );
  const count = (participant: Responder) =>
    stats.counts.get(participant.id) ?? 0;
  const last = (participant: Responder) =>
    stats.lastIndex.get(participant.id) ?? -1;

  return [...participants].sort((a, b) => {
    if (!hasPlayerTurn) {
      const byCount = count(a) - count(b);
      if (byCount !== 0) return byCount;
      return a.id.localeCompare(b.id);
    }

    const byLast = last(a) - last(b);
    if (byLast !== 0) return byLast;
    const byCount = count(a) - count(b);
    if (byCount !== 0) return byCount;
    return a.id.localeCompare(b.id);
  });
}

function rankByTopical(
  participants: Responder[],
  scores: Map<string, ParticipantScore>,
  rotation: Responder[]
): Responder[] {
  const rotationIndex = new Map(
    rotation.map((participant, index) => [participant.id, index])
  );

  return [...participants].sort((a, b) => {
    const topicalA = scores.get(a.id)?.topical ?? 0;
    const topicalB = scores.get(b.id)?.topical ?? 0;
    if (topicalB !== topicalA) return topicalB - topicalA;
    return (
      (rotationIndex.get(a.id) ?? 0) - (rotationIndex.get(b.id) ?? 0)
    );
  });
}

function rankByScore(
  participants: Responder[],
  scores: Map<string, ParticipantScore>,
  rotation: Responder[]
): Responder[] {
  const rotationIndex = new Map(
    rotation.map((participant, index) => [participant.id, index])
  );

  return [...participants].sort((a, b) => {
    const scoreA = scores.get(a.id);
    const scoreB = scores.get(b.id);

    // The airtime penalty is part of the score, so a repeated speaker can
    // lose to a slightly less topical but fresher participant.
    const totalA = scoreA?.total ?? 0;
    const totalB = scoreB?.total ?? 0;
    if (totalB !== totalA) return totalB - totalA;

    const topicalA = scoreA?.topical ?? 0;
    const topicalB = scoreB?.topical ?? 0;
    if (topicalB !== topicalA) return topicalB - topicalA;

    return (
      (rotationIndex.get(a.id) ?? 0) - (rotationIndex.get(b.id) ?? 0)
    );
  });
}

function pickReactors(args: {
  participants: Responder[];
  primaryId: string;
  caseFile: CaseFile;
  text: string;
  recentMessages: Message[];
  rotation: Responder[];
  limit?: number;
}): Responder[] {
  const limit = args.limit ?? REACTOR_LIMIT;
  const rotationIndex = new Map(
    args.rotation.map((participant, index) => [participant.id, index])
  );

  return args.participants
    .filter((participant) => participant.id !== args.primaryId)
    .map((participant) => ({
      participant,
      score: scoreParticipant({
        participant,
        caseFile: args.caseFile,
        text: args.text,
        recentMessages: args.recentMessages,
        participants: args.participants,
        asReactor: true
      })
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        (rotationIndex.get(a.participant.id) ?? 0) -
          (rotationIndex.get(b.participant.id) ?? 0) ||
        a.participant.id.localeCompare(b.participant.id)
    )
    .slice(0, limit)
    .map((entry) => entry.participant);
}

/**
 * Order the room for a roll-call intent: owner first, then topical relevance,
 * then talkativeness/reactivity, capped at four.
 */
export function planRollCall(
  intent: Intent,
  participants: Responder[]
): Responder[] {
  const rows = dedupe(
    participants.map((participant) => resolveResponder(participant))
  ).map((participant) => {
    const domains = defaultDomains(participant);
    let relevance = 0;
    for (const alias of intent.aliases) {
      if (!alias.trim()) continue;
      if (
        domains.some(
          (domain) =>
            phraseMatches(domain, alias) || phraseMatches(alias, domain)
        )
      ) {
        relevance += 1;
      }
    }
    return { participant, relevance };
  });

  return rows
    .sort((a, b) => {
      const ownerA = a.participant.id === intent.ownerId ? 1 : 0;
      const ownerB = b.participant.id === intent.ownerId ? 1 : 0;
      if (ownerA !== ownerB) return ownerB - ownerA;

      if (a.relevance !== b.relevance) return b.relevance - a.relevance;

      const talkA = a.participant.talkativeness ?? DEFAULT_TALKATIVENESS;
      const talkB = b.participant.talkativeness ?? DEFAULT_TALKATIVENESS;
      if (talkA !== talkB) return talkB - talkA;

      const reactA = a.participant.reactivity ?? DEFAULT_REACTIVITY;
      const reactB = b.participant.reactivity ?? DEFAULT_REACTIVITY;
      if (reactA !== reactB) return reactB - reactA;

      return a.participant.id.localeCompare(b.participant.id);
    })
    .map((row) => row.participant)
    .slice(0, ROLL_CALL_CAP);
}

function leadRollCall(
  order: Responder[],
  primary: Responder
): Responder[] {
  const lead = order.find((participant) => participant.id === primary.id);
  const rest = order.filter((participant) => participant.id !== primary.id);
  return [lead ?? primary, ...rest].slice(0, ROLL_CALL_CAP);
}

export interface PlanTurnArgs {
  caseFile: CaseFile;
  participants: Responder[];
  text: string;
  targetId: string | null;
  notebook: Notebook;
  recentMessages: Message[];
  intents: Intent[];
}

/**
 * Deterministic room director.
 *
 * Decision order:
 *   1. Clue intent with an owner and clue -> that owner ("root audit" -> Maya).
 *   2. Named address -> the named participant, even over a sticky target.
 *   3. Explicit target -> the clicked participant.
 *   4. Intent roll-call, generic room question, or topical score.
 *   5. No match -> rotation, never `suspects[0]`.
 *
 * Reactors are for authored backchannel lines; `rollCall` (when present) is
 * the full multi-speaker order for the caller to stage.
 */
export function planTurn(args: PlanTurnArgs): TurnPlan {
  const resolved = dedupe(
    args.participants.map((participant) =>
      resolveResponder(participant, args.caseFile)
    )
  );
  if (resolved.length === 0) {
    throw new Error("planTurn requires at least one participant");
  }

  const addressed = parseAddress(args.text, resolved);
  const cleanText = addressed ? addressed.text : args.text;
  const intent = matchIntent(
    cleanText,
    args.intents,
    args.notebook,
    resolved
  );
  const tone = detectTone(args.text);
  const rotation = rotationOrder(resolved, args.recentMessages);

  const scores = new Map<string, ParticipantScore>();
  for (const participant of resolved) {
    scores.set(
      participant.id,
      scoreParticipantBreakdown({
        participant,
        caseFile: args.caseFile,
        text: cleanText,
        recentMessages: args.recentMessages,
        participants: resolved
      })
    );
  }
  const scoreRecord: Record<string, number> = Object.fromEntries(
    [...scores.entries()].map(([id, score]) => [id, round2(score.total)])
  );

  const byId = new Map(
    resolved.map((participant) => [participant.id, participant])
  );
  const named = addressed
    ? byId.get(addressed.responder.id) ?? null
    : null;
  const target = args.targetId
    ? byId.get(args.targetId) ?? null
    : null;
  const owner = intent?.ownerId
    ? byId.get(intent.ownerId) ?? null
    : null;

  const directPlan = (
    primary: Responder,
    reason: string,
    clueId?: string
  ): TurnPlan => ({
    primary,
    reactors: pickReactors({
      participants: resolved,
      primaryId: primary.id,
      caseFile: args.caseFile,
      text: cleanText,
      recentMessages: args.recentMessages,
      rotation
    }),
    ...(intent ? { intent } : {}),
    tone,
    ...(clueId ? { clueId } : {}),
    reason,
    scores: scoreRecord,
    mode: "direct"
  });

  const rollCallPlan = (
    rollIntent: Intent,
    primary: Responder,
    reason: string,
    clueId?: string
  ): TurnPlan => {
    const order = leadRollCall(
      planRollCall(rollIntent, resolved),
      primary
    );
    return {
      primary,
      reactors: order
        .filter((participant) => participant.id !== primary.id)
        .slice(0, REACTOR_LIMIT),
      intent: rollIntent,
      tone,
      ...(clueId ? { clueId } : {}),
      reason,
      scores: scoreRecord,
      mode: "roll-call",
      rollCall: order
    };
  };

  // 1. Clue-aware routing. This is the guaranteed path for the authored
  // exhibits, even when a different suspect has the matching topic/domain.
  if (intent?.clueId && owner) {
    const reason = `clue ${intent.clueId} -> ${owner.id} (intent: ${intent.id})`;
    return intent.rollCall
      ? rollCallPlan(intent, owner, reason, intent.clueId)
      : directPlan(owner, reason, intent.clueId);
  }

  // 2. Named address beats a sticky group target.
  if (named) {
    const reason = `named address: ${named.id}`;
    return intent?.rollCall
      ? rollCallPlan(intent, named, reason)
      : directPlan(named, reason);
  }

  // 3. Explicit target.
  if (target) {
    const reason = `target: ${target.id}`;
    return intent?.rollCall
      ? rollCallPlan(intent, target, reason)
      : directPlan(target, reason);
  }

  // 4. A matched roll-call intent opens the room even without a clue.
  if (intent?.rollCall) {
    const order = planRollCall(intent, resolved);
    if (order.length > 0) {
      const primary =
        owner && order.some((participant) => participant.id === owner.id)
          ? owner
          : order[0];
      return rollCallPlan(
        intent,
        primary,
        `roll-call: ${intent.id} -> ${order
          .map((participant) => participant.id)
          .join(", ")}`
      );
    }
  }

  // 5. A generic room question is staged as a scene, ordered by relevance
  // and then by rotation.
  if (isRoomQuestion(cleanText)) {
    const order = rankByTopical(resolved, scores, rotation).slice(
      0,
      ROLL_CALL_CAP
    );
    const primary = order[0];
    return {
      primary,
      reactors: order
        .filter((participant) => participant.id !== primary.id)
        .slice(0, REACTOR_LIMIT),
      ...(intent ? { intent } : {}),
      tone,
      reason: `room prompt: ${order.length} responders (lead: ${primary.id})`,
      scores: scoreRecord,
      mode: "room",
      rollCall: order
    };
  }

  // 6. Topical scoring. Only participants with an actual topic/claim/role
  // match are eligible; airtime and talkativeness then order that shortlist.
  const eligible = resolved.filter(
    (participant) => (scores.get(participant.id)?.topical ?? 0) > 0
  );
  const ranked = rankByScore(eligible, scores, rotation);
  const top = ranked[0];
  if (top) {
    const topScore = scores.get(top.id);
    return directPlan(
      top,
      `topic match: ${top.id} (topical ${round2(topScore?.topical ?? 0)})`
    );
  }

  // 7. No match: rotate. Never fall back to the first suspect in the case.
  const primary = rotation[0] ?? resolved[0];
  const hasPlayerTurn = args.recentMessages.some(
    (message) => message.role === "player"
  );
  return {
    primary,
    reactors: rotation
      .filter((participant) => participant.id !== primary.id)
      .slice(0, REACTOR_LIMIT),
    ...(intent ? { intent } : {}),
    tone,
    reason: hasPlayerTurn
      ? `rotation: ${primary.id} (least recent)`
      : `rotation: ${primary.id} (no player turns yet)`,
    scores: scoreRecord,
    mode: "direct"
  };
}
