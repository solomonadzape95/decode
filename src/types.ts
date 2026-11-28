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
}

export interface ClueUnlock {
  suspectId?: string;
  askAbout?: string[];
  replyMentions?: string[];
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
}
