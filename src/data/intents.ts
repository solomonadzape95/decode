import type { Intent } from "../types";

/**
 * Structural intent graph for SIGNAL LOST.
 *
 * These are routing beats, not prose. Authored lines stay on the suspects
 * (`sheet.crackReaction`, `groupOpeningLine`) and on the clues
 * (`groupReaction`, `presentationDirection`); a content pass can enrich the
 * dialogue without touching the routing table.
 *
 * `next` points at another intent id, or at an exhibit id when the next beat
 * is evidence rather than dialogue (root-audit -> deck-photo).
 */
const baseIntents: Intent[] = [
  {
    id: "alibi-roll-call",
    label: "Where were you at 11:30?",
    aliases: [
      "where were you at 11:30",
      "where were you",
      "where was everyone",
      "where was everybody",
      "where were all of you",
      "alibi",
      "11:30"
    ],
    ownerId: "devon",
    next: ["cap-table", "root-audit"],
    rollCall: true
  },
  {
    id: "cap-table",
    label: "What does the board memo do to Marcus?",
    aliases: [
      "what does the board memo do to marcus",
      "cap table",
      "board memo",
      "annex b",
      "equity",
      "dilution",
      "recapitalization"
    ],
    ownerId: "maya",
    clueId: "cap-table",
    next: ["root-audit"]
  },
  {
    id: "root-audit",
    label: "Show me the root audit",
    aliases: [
      "show me the root audit",
      "root audit",
      "admin token",
      "who rewrote",
      "lock event",
      "rewrote the lock",
      "token audit"
    ],
    ownerId: "maya",
    clueId: "admin-token",
    next: ["deck-photo"]
  },
  {
    id: "devon-bar",
    label: "The Hollow Pine receipt",
    aliases: [
      "where were you",
      "bar",
      "hollow pine",
      "receipt",
      "recruiter",
      "vantage"
    ],
    ownerId: "devon",
    clueId: "bar-receipt",
    next: []
  },
  {
    id: "elena-photo",
    label: "The 11:40 photo",
    aliases: [
      "the 11:40 photo",
      "11:40 photo",
      "photo",
      "picture",
      "reflection",
      "glass",
      "deck",
      "11:40",
      "camera"
    ],
    ownerId: "elena",
    clueId: "deck-photo",
    next: []
  },
  {
    id: "marcus-token",
    label: "Explain the 11:42 entry",
    aliases: [
      "explain the 11:42 entry",
      "11:42 entry",
      "11:42",
      "your token",
      "you rewrote",
      "rewrote the door"
    ],
    ownerId: "marcus",
    clueId: "admin-token",
    next: []
  },
  {
    id: "accusation",
    label: "I'm ready to accuse",
    aliases: [
      "i'm ready to accuse",
      "im ready to accuse",
      "present the case",
      "make an accusation",
      "i know who did it",
      "accuse"
    ],
    ownerId: null,
    next: []
  }
];

/**
 * Contact, membership, and recovery beats. Appended after the original seven
 * so existing routing order is preserved. `add-priya` is gated on Priya being
 * in the room; the actual add is a UI action. `ask-priya-call` is the
 * compulsory clue beat and only matches once she has joined.
 */
export const signalLostContactIntents: Intent[] = [
  {
    id: "priya-contact",
    label: "Who is Priya Raman?",
    aliases: [
      "who is priya",
      "who is priya raman",
      "priya raman",
      "the investor",
      "lead investor",
      "vantage capital",
      "maya's investor",
      "who was maya on the phone with"
    ],
    ownerId: "maya",
    next: ["add-priya"]
  },
  {
    id: "add-priya",
    label: "Add Priya to the group",
    aliases: [
      "add priya",
      "add priya raman",
      "put her in the room",
      "patch her in",
      "bring her in",
      "add the investor"
    ],
    ownerId: null,
    requiresGroupMember: "priya",
    next: ["ask-priya-call"]
  },
  {
    id: "ask-priya-call",
    label: "Priya, what did you hear on the call?",
    aliases: [
      "call log",
      "the call log",
      "bridge record",
      "satcom record",
      "satcom bridge record",
      "11:30 call",
      "11:51 call",
      "verify maya's alibi",
      "what did you hear on the call",
      "priya what did you hear",
      "what did priya hear"
    ],
    ownerId: "priya",
    clueId: "investor-call-log",
    requiresGroupMember: "priya",
    tones: ["evidence", "press"],
    next: ["accusation"]
  },
  {
    id: "rosa-contact",
    label: "Who is Rosa?",
    aliases: [
      "who is rosa",
      "who is rosa alvarez",
      "rosa alvarez",
      "rosa",
      "the bartender",
      "bartender",
      "the hollow pine",
      "hollow pine"
    ],
    ownerId: "devon",
    next: ["add-rosa"]
  },
  {
    id: "add-rosa",
    label: "Add Rosa to the group",
    aliases: [
      "add rosa",
      "add rosa alvarez",
      "bring the bartender in",
      "put rosa in the group",
      "add her"
    ],
    ownerId: null,
    next: ["ask-rosa-tab"]
  },
  {
    id: "ask-rosa-tab",
    label: "Rosa, what did Devon order?",
    aliases: [
      "tab",
      "the tab",
      "rosa's tab",
      "rosa tab",
      "what did devon order",
      "how much did he pay",
      "cash tip",
      "the 150",
      "receipt",
      "recruiter",
      "devon's deleted message"
    ],
    ownerId: "rosa",
    clueId: "hollow-pine-tab",
    tones: ["evidence", "empathize"],
    next: ["accusation"]
  },
  {
    id: "vantage-file",
    label: "Open the Vantage side letter",
    aliases: [
      "side letter",
      "vantage file",
      "liquidation preference",
      "2x preference",
      "diligence",
      "diligence flag",
      "security review",
      "background check",
      "who started the review"
    ],
    ownerId: "priya",
    clueId: "vantage-file",
    requiresGroupMember: "priya",
    tones: ["evidence", "press"],
    next: ["ask-priya-call"]
  },
  {
    id: "recruiter-card",
    label: "Open Cassidy Wren's card",
    aliases: [
      "recruiter card",
      "cassidy",
      "cassidy wren",
      "vantage talent",
      "green folder",
      "who was devon meeting",
      "business card"
    ],
    ownerId: "rosa",
    clueId: "recruiter-card",
    tones: ["evidence", "press"],
    next: ["ask-rosa-tab"]
  },
  {
    id: "recover-marcus-delete",
    label: "Recover Marcus's 'asleep' message",
    aliases: [
      "you said you were asleep",
      "i was asleep the whole night",
      "ask anyone",
      "recover marcus's message",
      "what did marcus delete",
      "the message marcus deleted"
    ],
    ownerId: "marcus",
    clueId: "investor-call-log",
    tones: ["press", "evidence"],
    next: ["marcus-token"]
  },
  {
    id: "recover-devon-delete",
    label: "Recover Devon's 'never heard of it' message",
    aliases: [
      "never heard of it",
      "the hollow pine denial",
      "the message devon deleted",
      "rosa's screenshot",
      "recover devon's message",
      "what did devon delete"
    ],
    ownerId: "devon",
    clueId: "hollow-pine-tab",
    requiresGroupMember: "rosa",
    tones: ["press", "evidence"],
    next: ["ask-rosa-tab"]
  }
];

export const signalLostIntents: Intent[] = [
  ...baseIntents,
  ...signalLostContactIntents
];
