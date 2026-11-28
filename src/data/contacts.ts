import type { Contact } from "../types";

/**
 * External witnesses for SIGNAL LOST.
 *
 * Priya and Rosa are not suspects and never appear in the accusation list.
 * They can be DM'd, and they can be added to #offsite-weekend. Their exhibits
 * are owned by them: a contact can only unlock its own clue, and a suspect can
 * never unlock a contact clue.
 */
export const signalLostContacts: Contact[] = [
  {
    id: "priya",
    name: "Priya Raman",
    role: "Partner, Vantage Capital · lead investor",
    age: 41,
    initials: "PR",
    color: "#6d8ea8",
    tagline: "She was on the call. She has the record. She has a hard stop.",
    publicFacts: [
      "Partner at Vantage Capital; leads the Halcyon Series A.",
      "Was on the Satcom bridge with Maya from 11:30:04 to 11:51:12 PM.",
      "Has the bridge record and the fund's diligence file.",
      "Has been calling the cabin since 6:40 AM.",
      "Has a hard stop at 7:20 AM."
    ],
    persona: {
      voice:
        "Boardroom cadence. One ask per message. She answers the question, then adds a time or a boundary. Names are pressure: 'Maya.'",
      tell:
        "When she is cornered she goes procedural and hands over the document. She withholds and reframes; she does not invent facts."
    },
    kind: "contact",
    domains: [
      "call",
      "satcom",
      "bridge",
      "alibi",
      "maya",
      "side letter",
      "diligence",
      "security review",
      "vantage capital",
      "close",
      "monday"
    ],
    talkativeness: 0.5,
    reactivity: 0.3,
    opener:
      "Priya Raman. Maya gave me this line. Hard stop at 7:20. What do you need?",
    groupAddPrompt:
      "Priya Raman. Vantage Capital. On the bridge with Maya, 11:30 to 11:51. The record goes in here, not a DM. Read it first.",
    groupReactions: [
      "Maya. You told me you heard nothing. The bridge record says otherwise. We'll talk after this.",
      "Marcus. I'm not here to argue about the review. My call log puts Maya in her room, not on the deck.",
      "Devon. I'll remember your Monday meeting. We'll talk after the close.",
      "You were awake. Good. I need someone who was looking at the deck, not at their phone.",
      "I have a hard stop at 7:20. Ask me about the call, not about my fund."
    ],
    claims: [
      {
        id: "priya-call",
        slot: "11:30 PM",
        time: "11:30–11:51 PM",
        text: "I was on the Satcom bridge with Maya from 11:30:04 to 11:51:12. Both endpoints logged. She never left the line.",
        topicKeywords: [
          "call",
          "priya",
          "alibi",
          "11:30",
          "11:51",
          "bridge",
          "satcom",
          "phone",
          "maya"
        ],
        replyKeywords: [
          "call",
          "bridge",
          "11:30",
          "11:51",
          "line",
          "maya",
          "satcom"
        ]
      },
      {
        id: "priya-clean",
        slot: "11:30 PM",
        time: "11:30–11:51 PM",
        text: "Clean call. Nothing unusual. Maya was in her room the whole time.",
        topicKeywords: ["clean", "nothing", "unusual", "call", "room"],
        replyKeywords: ["clean", "nothing", "unusual", "call", "room"],
        privateOnly: true
      },
      {
        id: "priya-memo",
        slot: "9:57 PM",
        time: "9:57 PM",
        text: "Julian told me before dinner he was handling Marcus Monday. The security review used the word 'cause.' Two hundred twenty thousand unvested.",
        topicKeywords: [
          "marcus",
          "fire",
          "monday",
          "security review",
          "shares",
          "board",
          "memo",
          "cause",
          "220,000"
        ],
        replyKeywords: [
          "monday",
          "cause",
          "marcus",
          "shares",
          "review",
          "fire",
          "unvested"
        ]
      },
      {
        id: "priya-sound",
        slot: "11:40 PM",
        time: "11:40:31 PM",
        text: "At 11:40:31 there is a sound on the recording. I told Maya it was wind. I didn't know what it was.",
        topicKeywords: [
          "sound",
          "11:40",
          "11:40:31",
          "recording",
          "impact",
          "thud",
          "wind",
          "what did you hear"
        ],
        replyKeywords: ["sound", "11:40", "wind", "recording", "thud", "impact"],
        privateOnly: true
      },
      {
        id: "priya-diligence",
        slot: "6:57 PM",
        time: "three weeks ago",
        text: "Vantage's diligence flagged Marcus's admin token three weeks ago. I sent it to Julian. I didn't know what he'd do with it.",
        topicKeywords: [
          "diligence",
          "security review",
          "admin token",
          "background check",
          "flag",
          "marcus"
        ],
        replyKeywords: ["diligence", "flag", "token", "review", "julian"],
        privateOnly: true
      },
      {
        id: "priya-close",
        slot: "6:57 PM",
        time: "Friday",
        text: "The side letter pays Vantage a 2x preference if the close happens Monday. I wanted the close. That doesn't make me a killer.",
        topicKeywords: [
          "side letter",
          "close",
          "preference",
          "fund",
          "money",
          "motive",
          "vantage"
        ],
        replyKeywords: ["side letter", "close", "preference", "fund", "monday"],
        privateOnly: true
      },
      {
        id: "priya-only-witness",
        slot: "11:30 PM",
        time: "11:30 PM",
        text: "I was only verifying Maya's alibi. That's all. I had no stake in the close.",
        topicKeywords: ["only", "witness", "verify", "stake", "close"],
        replyKeywords: ["only", "witness", "verify", "stake"]
      },
      {
        id: "priya-no-review",
        slot: "6:57 PM",
        time: "three weeks ago",
        text: "I didn't know about the security review. Julian handled his own team.",
        topicKeywords: ["review", "know", "julian", "team", "security"],
        replyKeywords: ["review", "know", "julian", "team"]
      },
      {
        id: "priya-refuse-dm",
        slot: "7:20 AM",
        time: "7:20 AM",
        text: "I don't send bridge records into a private chat. Put me in the room, on the record, and I'll send it there. 👍",
        topicKeywords: [
          "send the record",
          "send the call log",
          "send the bridge record",
          "call log",
          "bridge record",
          "dm",
          "attach",
          "email"
        ],
        replyKeywords: ["private chat", "put me in the room", "record", "dm"],
        privateOnly: true
      }
    ],
    clueIds: ["investor-call-log", "vantage-file"]
  },
  {
    id: "rosa",
    name: "Rosa Alvarez",
    role: "Bartender, The Hollow Pine",
    age: 27,
    initials: "RA",
    color: "#c97b84",
    tagline: "She poured the drinks. She remembers everything. She wants a tip.",
    publicFacts: [
      "Bartender and server at The Hollow Pine, 1.2 miles below the cabin.",
      "Served table 6 on the night of the storm.",
      "Has the itemized tab and a satellite text line.",
      "Remembers Devon and the recruiter.",
      "Is not a company employee."
    ],
    persona: {
      voice:
        "Run-on, story first, answer second. Lowercase, commas as breaths, typos when she is typing fast. She types like she talks, phone in one hand, rag in the other.",
      tell:
        "She lies by omission about the cash and deflects with jokes. When cornered, she gives the fact and then defends the person."
    },
    kind: "contact",
    domains: [
      "bar",
      "tab",
      "hollow pine",
      "rosa",
      "recruiter",
      "cassidy",
      "vantage talent",
      "cash",
      "tip",
      "light on the ridge",
      "devon"
    ],
    talkativeness: 0.8,
    reactivity: 0.7,
    opener:
      "hiii is this the cabin?? is devon ok?? he left his card at the bar and I've been staring at it all morning, hon",
    groupAddPrompt:
      "hi everyone!! okay this is weird. I'm Rosa. I poured their drinks last night. ask me anything, I have no horse in this race 🍸",
    groupReactions: [
      "devon!! you said you were in your room!! I poured you a whiskey at 11:18, hon 😭",
      "you're maya right? the lady on the phone? you sounded so tired. hope you're okay ❤️",
      "marcus right? devon said you built the cabin. it's very smart. the lights kept turning off on us",
      "you're the photographer? I saw a light up on the ridge around 11:40. thought it was lightning. was that you?",
      "wait, vantage? the recruiter lady had a vantage folder. green. fancy 😂"
    ],
    claims: [
      {
        id: "rosa-tab",
        slot: "11:18 PM",
        time: "11:18–11:26 PM",
        text: "devon got here at 11:18. two of them. he paid at 11:26 and went out on foot. I have the tab",
        topicKeywords: [
          "tab",
          "receipt",
          "bar",
          "hollow pine",
          "11:18",
          "11:26",
          "devon",
          "paid"
        ],
        replyKeywords: ["tab", "11:18", "11:26", "paid", "devon"]
      },
      {
        id: "rosa-recruiter",
        slot: "11:18 PM",
        time: "11:18 PM",
        text: "the other one was cassidy wren, vantage talent. green folder. she drank whiskey neat and said he was ready to jump",
        topicKeywords: [
          "recruiter",
          "cassidy",
          "vantage",
          "green folder",
          "who was devon with",
          "jump"
        ],
        replyKeywords: ["cassidy", "recruiter", "vantage", "folder", "whiskey"]
      },
      {
        id: "rosa-walk",
        slot: "11:26 PM",
        time: "11:26 PM",
        text: "devon's hand was bleeding. he asked for a bag of ice and said he had a mile to walk in that. left at 11:26",
        topicKeywords: [
          "hand",
          "walk",
          "11:26",
          "storm",
          "bleeding",
          "mile",
          "left"
        ],
        replyKeywords: ["hand", "walk", "11:26", "mile", "ice"]
      },
      {
        id: "rosa-cash",
        slot: "11:19 PM",
        time: "11:19 PM",
        text: "cassidy gave me $150 cash to text her when devon walked in. I didn't ask why. I'm just the bartender",
        topicKeywords: [
          "cash",
          "$150",
          "150",
          "tip",
          "paid",
          "cassidy",
          "text",
          "why"
        ],
        replyKeywords: ["cash", "150", "tip", "cassidy", "text"],
        privateOnly: true
      },
      {
        id: "rosa-light",
        slot: "11:40 PM",
        time: "11:40 PM",
        text: "I saw a light up on the ridge around 11:40. thought it was lightning. was that the camera?",
        topicKeywords: [
          "light",
          "11:40",
          "ridge",
          "camera",
          "flash",
          "lightning"
        ],
        replyKeywords: ["light", "11:40", "ridge", "camera", "flash"]
      },
      {
        id: "rosa-no-cash",
        slot: "11:19 PM",
        time: "11:19 PM",
        text: "I just poured drinks, hon. I didn't take anything",
        topicKeywords: ["poured", "drinks", "take", "anything", "cash"],
        replyKeywords: ["poured", "drinks", "take", "anything"]
      }
    ],
    clueIds: ["hollow-pine-tab", "recruiter-card"]
  }
];

/** Priya is compulsory; Rosa is an optional red-herring closer. */
export const INITIAL_CONTACT_REQUESTS = ["priya"];

/**
 * Authored reactions when a contact joins the room. The UI stages these at
 * roughly 1.2s intervals and never calls the model for a join.
 */
export const CONTACT_ADD_REACTIONS: Record<
  string,
  { suspectId: string; line: string }[]
> = {
  priya: [
    {
      suspectId: "maya",
      line: "Priya. You said you'd wait until I called."
    },
    {
      suspectId: "marcus",
      line: "The investor. Of course. This room is a board meeting now."
    },
    {
      suspectId: "devon",
      line: "Wait. The actual Priya Raman? Hi. Huge fan. Please don't tell my next employer."
    },
    {
      suspectId: "elena",
      line: "She sounds like she's already decided something."
    }
  ],
  rosa: [
    {
      suspectId: "devon",
      line: "Rosa. Come on. You're supposed to be neutral."
    },
    {
      suspectId: "maya",
      line: "You gave the bartender our satcom line?"
    },
    {
      suspectId: "devon",
      line: "She has a satellite phone. It's a bar."
    },
    {
      suspectId: "marcus",
      line: "This is a murder investigation, not a group project."
    },
    {
      suspectId: "elena",
      line: "She seems nice."
    }
  ]
};
