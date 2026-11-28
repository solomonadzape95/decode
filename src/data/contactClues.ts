import type { Clue, Contradiction } from "../types";

/**
 * Exhibits 9–12: the canonical Priya/Rosa expansion.
 *
 * These clues are contact-owned. `unlock.contactId` names the only responder
 * who can unlock them; `requiresGroupMember` is the compulsory Priya gate.
 * Contact exhibits never replace the photo, the admin audit, or the cap table.
 */
export const signalLostContactClues: Clue[] = [
  {
    id: "investor-call-log",
    exhibit: "EXHIBIT 9",
    label: "Satcom bridge record",
    kind: "document",
    description:
      "Priya Raman's Satcom bridge record for the call with Maya, 11:30:04–11:51:12 PM. It verifies Maya's alibi, catches the 11:40:31 impact, and records Julian's plan to fire Marcus Monday.",
    source: "Satcom bridge · Vantage Capital export · SB-7714",
    artifact: {
      kind: "document",
      title: "satcom_bridge_SB-7714.log",
      subtitle:
        "Vantage Capital / Cabin Alder Ridge · 11:30:04–11:51:12 PM",
      paragraphs: [
        "SATCOM BRIDGE — CALL RECORD",
        "CALL ID: SB-7714",
        "ENDPOINTS: VANTAGE-CAPITAL-01 / CABIN-ALDER-01",
        "START: 2026-11-26 23:30:04",
        "END: 2026-11-26 23:51:12",
        "DURATION: 00:21:08",
        "QUALITY: 91% · TWO UPLINK DROPS · CALL NEVER DROPPED",
        "",
        "23:30:04  MAYA: He's not going to sign it. Julian's cutting me to nineteen point four.",
        "23:30:19  PRIYA: Then don't sign. We close Monday. I need you calm.",
        "23:37:18  PRIYA: Julian told me before dinner. He's handling Marcus Monday. The review used the word cause.",
        "23:37:26  MAYA: He can't fire Marcus the week of close.",
        "23:37:31  PRIYA: He can. Annex B. Two hundred twenty thousand unvested.",
        "23:39:40  MAYA: I'm going to get water. Hold on.",
        "23:40:31  [IMPACT] muffled thud, 1.2s. Glass rattle.",
        "23:40:33  MAYA: What was that?",
        "23:40:35  PRIYA: Wind. The ridge is coming apart. Stay on the line.",
        "23:40:41  MAYA: It sounded like it came from the deck.",
        "23:40:44  PRIYA: Maya. Stay on the line. We're almost through the numbers.",
        "23:51:12  [CALL ENDED]",
        "",
        "SATCOM CACHE — #OFFSITE-WEEKEND — SNAPSHOT 7:09 AM",
        "DELETED 7:04:20  MARCUS VALE: I was asleep the whole night. Ask anyone."
      ],
      highlights: [
        "Maya on the call 11:30:04–11:51:12",
        "11:37 — Julian planned to fire Marcus Monday",
        "11:40:31 — impact on the recording",
        "Priya: 'Wind. Stay on the line.'",
        "Satcom cache: Marcus's deleted alibi"
      ]
    },
    unlock: {
      suspectId: "priya",
      contactId: "priya",
      requiresGroupMember: "priya",
      dmAllowed: false,
      auto: true,
      askAbout: [
        "call log",
        "the call log",
        "bridge record",
        "satcom record",
        "satcom bridge record",
        "recording",
        "11:30 to 11:51",
        "11:40:31",
        "the sound on the call",
        "what did priya hear",
        "what did maya hear",
        "what did you hear on the call",
        "verify maya's alibi",
        "call"
      ],
      replyMentions: [
        "call",
        "bridge",
        "satcom",
        "11:30",
        "11:51",
        "maya",
        "record",
        "timestamp",
        "wind",
        "11:40"
      ]
    },
    presentTo: "marcus",
    presentationDirection:
      "The Satcom bridge record is on the table. React to the 11:40:31 impact and the 11:37 firing plan. If you are Marcus, call it a phone recording, not a door log. If you are Maya, admit you heard the thud and didn't check. If you are Priya, admit you told Maya it was wind. Do not confess.",
    groupReaction: {
      suspectId: "maya",
      line: "I heard something. I told myself it was the storm."
    }
  },
  {
    id: "vantage-file",
    exhibit: "EXHIBIT 10",
    label: "Vantage side letter & diligence flag",
    kind: "document",
    description:
      "The commercial file behind the close. The side letter pays Vantage a 2x preference if the close happens Monday; the diligence flag shows Priya sent Julian the admin-token finding three weeks ago.",
    source: "Vantage Capital · bridge folder · side letter + diligence flag",
    artifact: {
      kind: "document",
      title: "vantage_side_letter_and_diligence.pdf",
      subtitle: "Vantage Capital · privileged · side letter + diligence flag",
      paragraphs: [
        "VANTAGE CAPITAL — SERIES A SIDE LETTER (EXCERPT)",
        "4.2 Liquidation Preference. If the Close occurs on or before Monday, 30 November, the Fund shall receive a 2.0x preference on its Series A Preferred.",
        "4.3 Consent. The Company shall obtain the written consent of the CTO prior to the Close.",
        "Signed: Priya Raman, Partner.",
        "",
        "DILIGENCE FLAG — HALCYON SYSTEMS",
        "Date: 2026-11-05",
        "Subject: Marcus Vale — lock/bridge admin access",
        "Finding: Admin token used off-hours on 2026-11-03 (23:41–23:52). No ticket. No change log.",
        "Recommendation: Request written explanation before Close. Escalate to CEO.",
        "Forwarded to: julian@halcyon.systems",
        "Note: \"Julian — this is the security review you asked for. Keep it quiet until Monday. — P.\""
      ],
      highlights: [
        "2.0x preference if the Close happens Monday",
        "Maya's consent required",
        "Marcus's admin token used off-hours 11/03",
        "Priya forwarded the flag to Julian"
      ]
    },
    unlock: {
      suspectId: "priya",
      contactId: "priya",
      requiresGroupMember: "priya",
      dmAllowed: false,
      askAbout: [
        "side letter",
        "vantage file",
        "liquidation preference",
        "2x",
        "2x preference",
        "diligence",
        "diligence flag",
        "security review",
        "background check",
        "who started the review",
        "why did julian fire marcus"
      ],
      replyMentions: [
        "side letter",
        "preference",
        "2x",
        "diligence",
        "flag",
        "review",
        "token",
        "julian",
        "close",
        "monday",
        "vantage"
      ]
    },
    presentTo: "priya",
    presentationDirection:
      "The Vantage file is on the table. React to the side letter and the diligence flag. If you are Priya, admit you wanted the close and flagged Marcus's token, but deny knowing Julian would fire him. If you are Marcus, react to the investor who started the review. Do not confess.",
    groupReaction: {
      suspectId: "marcus",
      line: "So the investor started the review. That's convenient."
    }
  },
  {
    id: "hollow-pine-tab",
    exhibit: "EXHIBIT 11",
    label: "The Hollow Pine tab",
    kind: "document",
    description:
      "Rosa's itemized tab for table 6, including the $150 cash tip from Cassidy Wren, plus a screenshot of Devon's deleted denial after Rosa joined the group.",
    source: "Rosa Alvarez · The Hollow Pine · table 6",
    artifact: {
      kind: "document",
      title: "hollow_pine_table_6.png",
      subtitle:
        "Rosa Alvarez · itemized tab + group screenshot · 11:14–11:26 PM",
      caption:
        "The ATTACHMENT screenshot appears only if Rosa is in #offsite-weekend. In a DM she sends the tab alone.",
      paragraphs: [
        "THE HOLLOW PINE — TABLE 6 — SERVER: ROSA",
        "11:14 PM  Old Fashioned  14.00",
        "11:16 PM  Lager  7.00",
        "11:18 PM  Whiskey, neat  12.00",
        "11:19 PM  [CASH TIP — C.W.]  150.00",
        "11:26 PM  CARD ****4417  APPROVED",
        "NOTE: LEFT ON FOOT — STORM COMING IN",
        "",
        "ATTACHMENT — SCREENSHOT — #OFFSITE-WEEKEND — 7:14 AM",
        "DEVON: the hollow pine? never heard of it, boss",
        "[This message was deleted]",
        "ROSA: you literally left your card at the bar, hon 😭"
      ],
      highlights: [
        "11:18–11:26 PM",
        "Two guests",
        "$150 cash tip — C.W.",
        "Devon's deleted denial"
      ]
    },
    unlock: {
      suspectId: "rosa",
      contactId: "rosa",
      requiresContact: "accepted",
      askAbout: [
        "tab",
        "the tab",
        "rosa's tab",
        "receipt",
        "hollow pine",
        "hollow pine tab",
        "what did devon order",
        "how much did he pay",
        "the 150",
        "cash tip",
        "screenshot",
        "devon's deleted message"
      ],
      replyMentions: [
        "tab",
        "receipt",
        "11:18",
        "11:26",
        "paid",
        "whiskey",
        "cash",
        "150",
        "devon",
        "hollow pine"
      ]
    },
    presentTo: "devon",
    presentationDirection:
      "Rosa's tab is on the table. React to the $150 tip and the deleted denial. If you are Devon, admit the bar and the recruiter, and admit you deleted the denial because Rosa was in the room. If you are Rosa, admit the cash and defend Devon. Do not confess to murder.",
    groupReaction: {
      suspectId: "devon",
      line: "Rosa. You brought receipts. Literally."
    }
  },
  {
    id: "recruiter-card",
    exhibit: "EXHIBIT 12",
    label: "Cassidy Wren's card",
    kind: "document",
    description:
      "Cassidy Wren's Vantage Talent card and the text thread that shows Rosa tipped her when Devon arrived and took $150.",
    source: "Rosa Alvarez · Cassidy Wren's card + text thread",
    artifact: {
      kind: "document",
      title: "cassidy_wren_card_and_texts.png",
      subtitle:
        "Vantage Talent · business card + text thread · recovered by Rosa",
      paragraphs: [
        "VANTAGE TALENT",
        "Cassidy Wren",
        "Growth & GTM",
        "cassidy.wren@vantagetalent.com",
        "[handwritten] Devon — Mon 8pm — don't tell Julian",
        "",
        "TEXT THREAD — CASSIDY / ROSA",
        "11:17 PM  CASSIDY: he's here?",
        "11:18 PM  ROSA: table 6. whiskey neat. you owe me $150.",
        "11:26 PM  ROSA: he's paying. he's leaving.",
        "11:27 PM  CASSIDY: don't let him walk.",
        "11:28 PM  ROSA: he's already gone. storm's bad."
      ],
      highlights: [
        "Cassidy Wren · Vantage Talent",
        "$150 cash tip",
        "Devon arrived 11:18",
        "Left 11:26"
      ]
    },
    unlock: {
      suspectId: "rosa",
      contactId: "rosa",
      requiresContact: "accepted",
      askAbout: [
        "recruiter",
        "recruiter card",
        "cassidy",
        "cassidy wren",
        "vantage talent",
        "green folder",
        "who was devon meeting",
        "business card",
        "the 150",
        "cash"
      ],
      replyMentions: [
        "cassidy",
        "wren",
        "vantage talent",
        "recruiter",
        "card",
        "150",
        "text",
        "green folder",
        "green"
      ]
    },
    presentTo: "devon",
    presentationDirection:
      "Cassidy Wren's card is on the table. React to the Vantage Talent connection. If you are Devon, admit the recruiter meeting. If you are Priya, distance Vantage Capital from Vantage Talent. Do not confess.",
    groupReaction: {
      suspectId: "priya",
      line: "Cassidy Wren is not my team. Vantage Talent is a separate book."
    }
  }
];

export const signalLostContactContradictions: Contradiction[] = [
  {
    id: "contradiction-maya-sound",
    claimA: "maya-call",
    clueId: "investor-call-log",
    label: "Maya's call — incomplete",
    detail:
      "Maya says she was in her room with the door closed and heard nothing. The bridge record catches her walking to the kitchen at 11:39:40, a thud at 11:40:31, and her asking what it was. She didn't check the deck."
  },
  {
    id: "contradiction-priya-clean",
    claimA: "priya-clean",
    clueId: "investor-call-log",
    label: "Priya's clean call",
    detail:
      "Priya says the call was clean. The record catches a muffled impact at 11:40:31 and her voice telling Maya it was wind. She withheld the one second that mattered."
  },
  {
    id: "contradiction-priya-close",
    claimA: "priya-only-witness",
    clueId: "vantage-file",
    label: "Vantage's incentive",
    detail:
      "Priya says she was only verifying Maya's alibi. The side letter pays Vantage a 2x preference if the close happens Monday. She needed Maya calm and on the line."
  },
  {
    id: "contradiction-priya-diligence",
    claimA: "priya-no-review",
    clueId: "vantage-file",
    label: "The diligence flag",
    detail:
      "Priya says she didn't know about the security review. Vantage's diligence file flags Marcus's admin token and Priya forwarded it to Julian three weeks ago. She started the review."
  },
  {
    id: "contradiction-devon-denial",
    claimA: "devon-denial",
    clueId: "hollow-pine-tab",
    label: "Devon's second lie",
    detail:
      "Devon says he never heard of The Hollow Pine. Rosa's screenshot catches the denial he deleted after she joined."
  },
  {
    id: "contradiction-devon-recruiter",
    claimA: "devon-bar",
    clueId: "recruiter-card",
    label: "The Vantage connection",
    detail:
      "Devon admitted a Vantage recruiter. The card names Cassidy Wren of Vantage Talent. Priya's firm was investing in Halcyon and poaching its growth lead in the same week."
  },
  {
    id: "contradiction-devon-tab",
    claimA: "devon-room",
    clueId: "hollow-pine-tab",
    label: "Devon's alibi — the tab",
    detail:
      "Devon says he never left his room. Rosa's tab places him 1.2 miles downhill at 11:18–11:26, two guests, paid at 11:26, left on foot."
  },
  {
    id: "contradiction-rosa-cash",
    claimA: "rosa-no-cash",
    clueId: "recruiter-card",
    label: "Rosa's cash tip",
    detail:
      "Rosa says she just poured drinks. The card thread shows she texted Cassidy when Devon arrived and took $150. She lied by omission, not murder."
  },
  {
    id: "contradiction-marcus-1140",
    claimA: "marcus-log",
    clueId: "investor-call-log",
    label: "The sound before 11:42",
    detail:
      "Marcus says the 11:42 entry is the system's record. The bridge recording catches an impact at 11:40:31, ninety-two seconds before the event he defends."
  }
];

// The nodes live in intents.ts so the existing seven stay in one ordered
// table. They are already included in `signalLostIntents`; this re-export is
// for the UI handoff. Use one or the other, not both concatenated.
export { signalLostContactIntents } from "./intents";
