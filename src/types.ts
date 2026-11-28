export type InferenceSource = "ON_DEVICE" | "IN_CLOUD" | "SCRIPTED" | "CACHED";

export type ThreadKind = "private" | "group";

export type Difficulty = "easy" | "medium" | "hard";

export interface Artifact {
  kind: "csv" | "document" | "photo" | "audio";
  title: string;
  subtitle?: string;
  rows?: string[][];
  paragraphs?: string[];
  image?: string;
  caption?: string;
  highlights?: string[];
}

export interface VoiceNoteSpec {
  key: string;
  speaker: string;
  voiceName: string;
  style: string;
  script: string;
  durationHint: string;
}

export interface SuspectClaim {
  id: string;
  slot: string;
  time: string;
  text: string;
  topicKeywords: string[];
  replyKeywords?: string[];
  privateOnly?: boolean;
}

export interface SuspectSheet {
  coverStory: string;
  actualNight: string;
  hiding: string;
  knows: string[];
  deflects: string[];
  pressureReaction: string;
  topics: string[];
  crackClueId: string;
  crackReaction: string;
  deletedSlip?: string;
}

export interface Suspect {
  id: string;
  name: string;
  role: string;
  age: number;
  initials: string;
  color: string;
  tagline: string;
  relationship?: string;
  publicFacts: string[];
  persona: {
    voice: string;
    tell: string;
  };
  sheet: SuspectSheet;
  claims: SuspectClaim[];
  openingLine: string;
  groupOpeningLine: string;
  /**
   * Director routing metadata. Optional so existing case packs remain valid;
   * the director falls back to `sheet.topics` and neutral 0.5 values.
   */
  kind?: ResponderKind;
  domains?: string[];
  talkativeness?: number;
  reactivity?: number;
}

export interface ClueUnlock {
  suspectId?: string;
  askAbout?: string[];
  replyMentions?: string[];
  /** Contact-owned exhibit. Contacts never unlock suspect-owned clues. */
  contactId?: string;
  /** Exhibit lands only when this contact is in the group. */
  requiresGroupMember?: string;
  /** Exhibit requires the contact to have accepted a DM or joined the group. */
  requiresContact?: "accepted" | "in_group";
  /** False when the contact refuses to send this record in a private DM. */
  dmAllowed?: boolean;
  /** Land the exhibit as soon as the contact speaks in the room. */
  auto?: boolean;
}

export interface Clue {
  id: string;
  exhibit: string;
  label: string;
  kind: "voice" | "document" | "object" | "testimony";
  description: string;
  source: string;
  transcript?: string;
  voice?: VoiceNoteSpec;
  artifact?: Artifact;
  unlock: ClueUnlock;
  presentTo?: string;
  presentationDirection?: string;
  groupReaction?: { suspectId: string; line: string };
}

export interface Contradiction {
  id: string;
  claimA: string;
  claimB?: string;
  clueId?: string;
  label: string;
  detail: string;
}

export interface TruthTimelineEntry {
  time: string;
  event: string;
}

export interface CaseFile {
  id: string;
  title: string;
  caseNumber: string;
  setting: string;
  premise: string;
  victim: {
    name: string;
    role: string;
    cause: string;
    foundAt: string;
  };
  truth: {
    killerId: string;
    motive: string;
    method: string;
    keyEvidence: string[];
    timeline: TruthTimelineEntry[];
    reveal: string;
  };
  suspects: Suspect[];
  /** External witnesses who can join the room. Never accusation targets. */
  contacts?: Contact[];
  clues: Clue[];
  contradictions: Contradiction[];
  motives: {
    id: string;
    label: string;
    /** Neutral theory wording for the accusation form. */
    shortLabel?: string;
    detail: string;
  }[];
  methods: {
    id: string;
    label: string;
    /** Neutral theory wording for the accusation form. */
    shortLabel?: string;
    detail: string;
  }[];
  verdictRubric: string;
  /** Procedural evidence the verdict needs beyond `truth.keyEvidence`. */
  requiredEvidence?: string[];
  captainBriefing: string;
  linesOfInquiry: string[];
  groupName?: string;
  clockStart?: string;
  initialThreadId?: string;
  timelineOptions?: {
    id: string;
    label: string;
    /** Neutral reconstruction wording for the accusation form. */
    shortLabel?: string;
  }[];
}

export interface Message {
  id: string;
  threadId: string;
  role: "player" | "suspect" | "system";
  suspectId?: string;
  text: string;
  at: number;
  source?: InferenceSource;
  latencyMs?: number;
  clueId?: string;
  quotedMessageId?: string;
  exhibitId?: string;
  contradictionId?: string;
  pending?: boolean;
  guardFailed?: boolean;
  /** Display-only split of the canonical reply text. */
  bubbles?: string[];
  /** Authored deletion beat. The message stays in the transcript. */
  deleted?: boolean;
  /** Epoch ms after which the slip flips to [This message was deleted]. */
  deletedAt?: number;
  /** Exhibit that lets the player recover this deleted line. */
  recoverWithClueId?: string;
  /** Recovery has been played and pinned to the case file. */
  recovered?: boolean;
}

export interface Thread {
  id: string;
  kind: ThreadKind;
  suspectId?: string;
  messages: Message[];
}

export interface Notebook {
  clues: string[];
  claims: string[];
  contradictions: string[];
}

export type ResponderKind = "suspect" | "contact";

/** Contact membership in the room. Mirrors `ContactStatus` in engine.ts. */
export type ContactStatus = "hidden" | "request" | "dm" | "group";

/** A deleted line the player has recovered with an exhibit. */
export interface RecoveredNote {
  id: string;
  label: string;
  text: string;
  at: number;
}

/**
 * Anyone who can speak in a channel. The routing knobs are optional so a
 * `Suspect` (which predates the director) is structurally assignable; the
 * director resolves defaults from the case file.
 */
export interface Responder {
  id: string;
  name: string;
  role: string;
  initials: string;
  color: string;
  kind?: ResponderKind;
  domains?: string[];
  talkativeness?: number;
  reactivity?: number;
}

/** A witness or outside character who can be added to the room. */
export interface Contact {
  id: string;
  name: string;
  role: string;
  age: number;
  initials: string;
  color: string;
  tagline: string;
  publicFacts: string[];
  persona: {
    voice: string;
    tell: string;
  };
  /** Required on contacts so a Contact is always a valid Responder. */
  kind: "contact";
  domains: string[];
  talkativeness: number;
  reactivity: number;
  opener: string;
  groupAddPrompt: string;
  groupReactions: string[];
  claims: SuspectClaim[];
  /** Exhibits a contact can speak to or unlock. */
  clueIds: string[];
}

export type Tone = "press" | "empathize" | "evidence" | "neutral";

/**
 * A structural routing beat. `next` points at another intent id, or at an
 * exhibit id when the next beat is evidence rather than dialogue.
 */
export interface Intent {
  id: string;
  label: string;
  aliases: string[];
  ownerId: string | null;
  clueId?: string;
  requiresGroupMember?: string;
  tones?: Tone[];
  next: string[];
  rollCall?: boolean;
}

export interface ResponseBeat {
  responderId: string;
  line: string;
  delayMs: number;
  source: "AUTHORED" | "MODEL" | "SCRIPTED";
}

export type TurnMode = "direct" | "roll-call" | "room";

export interface TurnPlan {
  primary: Responder;
  reactors: Responder[];
  intent?: Intent;
  tone: Tone;
  clueId?: string;
  reason: string;
  scores: Record<string, number>;
  /**
   * Additive: full speaker order for roll-call and room questions. The first
   * entry is normally `primary`. Capped by the director at four responders.
   */
  rollCall?: Responder[];
  /** Additive: lets the caller distinguish one reply from a multi-voice scene. */
  mode?: TurnMode;
}

export interface SignalEntry {
  id: string;
  at: number;
  feature: string;
  source: InferenceSource;
  latencyMs: number;
  detail?: string;
}

export interface Accusation {
  suspectId: string;
  motiveId: string;
  methodId: string;
  evidenceIds: string[];
  closingStatement?: string;
  timelineChoice?: string;
  submittedAt?: number;
}

export interface Verdict {
  outcome: "CASE CLOSED" | "CHARGES DISMISSED" | "WRONG SUSPECT";
  headline: string;
  summary: string;
  gotRight: string[];
  missed: string[];
  trueTimeline: TruthTimelineEntry[];
  logicScore?: number;
  source: InferenceSource;
  latencyMs: number;
}

export interface AppState {
  caseFile: CaseFile;
  threads: Thread[];
  notebook: Notebook;
  signalLog: SignalEntry[];
  accusation: Accusation | null;
  verdict: Verdict | null;
  sealed: boolean;
  activeThreadId: string;
  groupTarget: string | null;
  booted: boolean;
  localReady: boolean | null;
  online: boolean;
  difficulty: Difficulty;
  /** Membership state for external contacts. */
  contactStates?: Record<string, ContactStatus>;
  /** Deleted lines recovered with an exhibit, shown on the case board. */
  recoveredNotes?: RecoveredNote[];
}
