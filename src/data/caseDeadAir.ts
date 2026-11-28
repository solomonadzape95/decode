import type { CaseFile } from "../types";

export const deadAir: CaseFile = {
  id: "dead-air",
  title: "DEAD AIR",
  caseNumber: "9-0417",
  setting:
    "Precinct 9, 3:20 AM. A late-winter storm has sealed the building and taken the uplink. The evidence room is a crime scene.",
  premise:
    "A decorated detective is dead in his own precinct. Four colleagues are still in the building. Everyone has a secret; one of them is a murderer.",
  victim: {
    name: "Detective Ray Mercer",
    role: "Homicide, 20 years on the job",
    cause: "Blunt force trauma to the back of the head",
    foundAt: "Evidence room, 3:14 AM"
  },
  truth: {
    killerId: "mara",
    motive:
      "Mercer was about to expose the opioid theft they ran together. Mara killed him to silence him and protect herself.",
    method:
      "She struck him once with the brass evidence seal in the evidence room. He fell and hit his head on the shelf. She took the seal and dropped it in the trash chute.",
    keyEvidence: ["elevator-log", "ledger", "voice-memo"],
    timeline: [
      { time: "2:38 AM", event: "Abe Holt enters the evidence room and takes a confiscated phone." },
      { time: "2:42 AM", event: "Abe leaves." },
      { time: "2:44 AM", event: "Eli Crane enters the evidence room and takes a confiscated watch." },
      { time: "2:47 AM", event: "Eli disables the key-card logger to hide his entry." },
      { time: "2:52 AM", event: "Mercer walks toward the evidence room. June Park sees him from the lab." },
      { time: "3:00 AM", event: "Mara Voss takes the elevator to the third floor." },
      { time: "3:02 AM", event: "Mercer records his last voice memo." },
      { time: "3:04 AM", event: "Mara confronts Mercer. They argue. She strikes him with the brass seal." },
      { time: "3:07 AM", event: "Mara leaves. June sees her in the third-floor hallway." },
      { time: "3:08 AM", event: "Mara drops the seal into the trash chute." },
      { time: "3:09 AM", event: "Mara calls dispatch and claims she is in the gym." },
      { time: "3:14 AM", event: "Eli finds the body." },
      { time: "3:20 AM", event: "Internal Affairs arrives." }
    ],
    reveal:
      "Mara Voss was Mercer's partner and his accomplice. For months they skimmed opioids from the evidence room and replaced them with lookalikes. When Mercer decided to confess to Internal Affairs, Mara followed him to the evidence room. They argued. She hit him with the brass seal. He fell, struck his head, and died. She wiped what she could, called dispatch from the third floor, and claimed she was in the gym. The elevator's backup log and the ledger with her initials put her there. The seal was in the trash chute. She was not grieving. She was surviving."
  },
  suspects: [
    {
      id: "mara",
      name: "Mara Voss",
      role: "Detective, Mercer's partner",
      age: 44,
      initials: "MV",
      color: "#8a3a36",
      tagline: "She knows how to talk to a cop.",
      publicFacts: [
        "Mercer's partner for six years.",
        "First on the scene after Eli called it in.",
        "Claims she was in the gym when it happened.",
        "Recently passed over for lieutenant."
      ],
      persona: {
        voice:
          "Warm, controlled, grief sharpened. Short complete sentences. She answers questions with questions when she is scared.",
        tell:
          "When she lies, she touches her wedding ring. When she is cornered, she gets very still."
      },
      sheet: {
        coverStory:
          "I was in the gym from 2:50 until 3:10. I heard a crash over the radio and called dispatch. I never went to the evidence floor.",
        actualNight:
          "You went to the evidence room at 3:01 to confront Mercer about the ledger. You argued. He said he would take you down with him. You left at 3:07. You called dispatch at 3:09 from the third-floor hallway and claimed you were in the gym.",
        hiding:
          "You and Mercer were skimming opioids from the evidence room. The ledger has your initials. You were in the evidence room when he died, and you have not told anyone.",
        knows: [
          "Mercer kept a paper ledger in the 'Mercer, R.' case file.",
          "Eli disabled the key-card logger earlier that night.",
          "Abe was in the evidence room before you.",
          "June altered a drug log and Mercer was blackmailing her.",
          "The elevator has a separate backup log."
        ],
        deflects: [
          "I was in the gym.",
          "Ray was a good cop.",
          "Ask Abe why he was in the evidence room.",
          "I want to see the union rep."
        ],
        pressureReaction:
          "If pressed without evidence, become grief-stricken and angry, then redirect to Abe or Eli. If confronted with the elevator log, admit you went to the evidence floor but claim Mercer was alive when you left. If confronted with the ledger, admit you knew about the theft but say Mercer forced you.",
        topics: [
          "gym",
          "alibi",
          "ray",
          "mercer",
          "partner",
          "evidence room",
          "ledger",
          "elevator",
          "drugs",
          "abe",
          "eli"
        ],
        crackClueId: "elevator-log",
        crackReaction:
          "The elevator? That's... I went up to get a file. Ray was alive when I left. I swear.",
        deletedSlip: "I was in the gym. I never went—"
      },
      claims: [
        {
          id: "mara-gym",
          slot: "3:00",
          time: "2:50–3:10 AM",
          text: "I was in the gym from 2:50 until I called it in. I heard a crash over the radio.",
          topicKeywords: ["gym", "workout", "alibi", "where were you", "2:50"],
          replyKeywords: ["gym", "working out", "workout", "fitness", "2:50"]
        },
        {
          id: "mara-ray",
          slot: "3:00",
          time: "3:00 AM",
          text: "Ray was a good cop. He was tired. We were partners.",
          topicKeywords: [
            "good cop",
            "what was he like",
            "tell me about ray",
            "ray's character",
            "his partner"
          ],
          replyKeywords: ["good cop", "good detective", "tired", "partners"]
        },
        {
          id: "mara-abe",
          slot: "2:30",
          time: "2:30 AM",
          text: "Abe was near the evidence room earlier. Ask him why.",
          topicKeywords: ["abe", "rookie", "holt", "evidence room"]
        }
      ],
      openingLine:
        "You're Internal Affairs. I know what that means. Ask your questions.",
      groupOpeningLine:
        "We're all tired, detective. Say what you need to say."
    },
    {
      id: "eli",
      name: "Eli Crane",
      role: "Night sergeant",
      age: 58,
      initials: "EC",
      color: "#9a7a45",
      tagline: "Thirty years of procedure, one bad night.",
      publicFacts: [
        "Ran the front desk and the building log.",
        "Found the body at 3:14 AM.",
        "Twenty-nine years on the force; retirement is close.",
        "Controls the evidence room keys."
      ],
      persona: {
        voice:
          "Clipped, authoritative, old-school. Calls people 'detective' and 'son.' He does not waste words.",
        tell:
          "When he is lying, he straightens objects on the desk. When he is caught, his face goes flat."
      },
      sheet: {
        coverStory:
          "I was at the front desk from 2:45 until I found Mercer at 3:14. The key-card logger was down because of the storm.",
        actualNight:
          "You went into the evidence room at 2:44 and took a confiscated watch for a gambling debt. You disabled the key-card logger at 2:47 so your entry would not show. You saw Abe leave the evidence room just before you. You went back to the desk. At 3:14 you found Mercer.",
        hiding:
          "You stole a watch from evidence and disabled the logger. You owe money to the wrong people.",
        knows: [
          "The logger was disabled, not storm-damaged.",
          "Abe was in the evidence room just before you.",
          "Mara and Mercer were arguing earlier in the week.",
          "Mercer kept a file on his own cases in the evidence room.",
          "June was seen crying in the lab."
        ],
        deflects: [
          "I run a tight desk.",
          "The storm took the system.",
          "Ask the rookie.",
          "I've been on this job thirty years."
        ],
        pressureReaction:
          "If pressed, become officious and threaten to end the interview. If confronted with the pawn ticket, admit the theft but insist it has nothing to do with the murder. If pressed about the logger, admit you disabled it but say it was to cover a personal matter.",
        topics: [
          "desk",
          "duty log",
          "logger",
          "watch",
          "pawn",
          "evidence room",
          "abe",
          "storm",
          "call",
          "dispatch"
        ],
        crackClueId: "pawn-ticket",
        crackReaction:
          "All right. I took a watch. It was already logged as lost. That's all. I didn't touch Mercer."
      },
      claims: [
        {
          id: "eli-desk",
          slot: "2:45",
          time: "2:45–3:14 AM",
          text: "I was at the front desk from 2:45 until I found him at 3:14.",
          topicKeywords: ["desk", "duty", "front", "where were you"]
        },
        {
          id: "eli-abe",
          slot: "2:30",
          time: "2:40 AM",
          text: "The rookie was in the evidence room before me. I saw him come out.",
          topicKeywords: ["abe", "rookie", "evidence room", "saw"]
        },
        {
          id: "eli-logger",
          slot: "2:45",
          time: "2:47 AM",
          text: "The key-card logger was down. Storm surge. Nothing I could do.",
          topicKeywords: ["logger", "key card", "key-card", "system", "down"]
        }
      ],
      openingLine: "Make it quick. I've got a precinct to run.",
      groupOpeningLine:
        "We're all here, detective. The storm isn't letting up, and neither are we."
    },
    {
      id: "june",
      name: "June Park",
      role: "Forensic technician",
      age: 31,
      initials: "JP",
      color: "#4f7d62",
      tagline: "She trusts the lab more than people.",
      publicFacts: [
        "Processed the evidence room after the body was found.",
        "Was working late on the Kendrick case.",
        "Has access to the lab and the evidence logs.",
        "Mercer was her supervising detective on two cases."
      ],
      persona: {
        voice:
          "Precise, quiet, flinches at loud sounds. She speaks in lab terms when she is nervous.",
        tell:
          "When she is scared, she cleans her glasses. When she is about to tell the truth, she looks at the floor."
      },
      sheet: {
        coverStory:
          "I was in the lab from 2:30 until Eli called me at 3:15. I was processing the Kendrick samples.",
        actualNight:
          "You were in the lab. You saw Mercer go toward the evidence room at 2:52. At 3:07 you saw Mara in the third-floor hallway, crying. You didn't speak to her. You went back to the lab.",
        hiding:
          "Three months ago you altered a drug evidence log to cover a contaminated sample. Mercer found out and was blackmailing you. You were afraid he would ruin you.",
        knows: [
          "The brass evidence seal is missing from the evidence room set.",
          "The elevator has a battery-backed log separate from the key-card system.",
          "Mercer kept a ledger in the 'Mercer, R.' case file.",
          "Mara was in the third-floor hallway at 3:07.",
          "Mercer was blackmailing you about the altered log."
        ],
        deflects: [
          "I was in the lab.",
          "I don't know anything about Ray's cases.",
          "The storm damaged the samples.",
          "I want to speak to my supervisor."
        ],
        pressureReaction:
          "If pressed, become precise and defensive. If confronted with the ledger or the blackmail, admit the altered log and the blackmail, then reveal you saw Mara in the hallway. If asked about the elevator, offer to pull the backup log.",
        topics: [
          "lab",
          "samples",
          "log",
          "blackmail",
          "evidence",
          "seal",
          "elevator",
          "mara",
          "mercer",
          "weapon"
        ],
        crackClueId: "ledger",
        crackReaction:
          "He was blackmailing me. I changed a log. I didn't kill him. I saw Mara in the hall. She was crying."
      },
      claims: [
        {
          id: "june-lab",
          slot: "2:30",
          time: "2:30–3:15 AM",
          text: "I was in the lab from 2:30 until Eli called me at 3:15.",
          topicKeywords: ["lab", "samples", "where were you", "kendrick"]
        },
        {
          id: "june-seal",
          slot: "3:00",
          time: "3:14 AM",
          text: "The brass evidence seal is missing from the room. It's heavy enough to kill a man.",
          topicKeywords: ["weapon", "seal", "stamp", "murder weapon", "blunt"]
        },
        {
          id: "june-mara",
          slot: "3:00",
          time: "3:07 AM",
          text: "I saw Mara in the third-floor hallway around 3:07. She looked... wrong.",
          topicKeywords: ["mara", "hallway", "saw", "3:07", "voss"]
        }
      ],
      openingLine: "I'm sorry. The lab is a mess. The storm... what do you need?",
      groupOpeningLine:
        "I can process whatever you need. I just... I need to know what happened."
    },
    {
      id: "abe",
      name: "Abe Holt",
      role: "Rookie officer",
      age: 26,
      initials: "AH",
      color: "#4c6f8f",
      tagline: "He wants to be useful. He is terrified.",
      publicFacts: [
        "On probation with the department.",
        "Was supposed to be on garage patrol.",
        "Has a key to the evidence room.",
        "Mercer was his training officer."
      ],
      persona: {
        voice:
          "Eager, nervous, over-explains. He calls the player 'ma'am/sir' and then corrects himself.",
        tell:
          "When he lies, he talks faster. When he tells the truth, he goes quiet."
      },
      sheet: {
        coverStory:
          "I was on patrol in the garage from 2:30 to 3:00, then I came up to the front desk.",
        actualNight:
          "You used your key to enter the evidence room at 2:38. You took a confiscated phone that belonged to your missing sister. You left at 2:42. You saw Eli heading toward the evidence room as you left. At 3:05 you heard Mara's voice in the third-floor hallway, arguing with someone.",
        hiding:
          "You stole the phone from evidence. You've been investigating your sister's disappearance off-book.",
        knows: [
          "Eli went into the evidence room after you.",
          "Mara was in the third-floor hallway around 3:05.",
          "The brass seal was on the shelf when you were there.",
          "Mercer kept a file with his own cases.",
          "The phone belonged to your sister."
        ],
        deflects: [
          "I was on patrol.",
          "I don't have a key.",
          "Ask the sergeant.",
          "I'm just a rookie."
        ],
        pressureReaction:
          "If pressed, become nervous and over-explain. If confronted with the phone, admit the theft and the missing-sister case. If asked about Eli or Mara, tell what you saw, but ask not to be named.",
        topics: [
          "patrol",
          "garage",
          "phone",
          "sister",
          "evidence room",
          "key",
          "mara",
          "eli",
          "hallway"
        ],
        crackClueId: "sister-phone",
        crackReaction:
          "It's my sister's phone. She's been missing for two years. I just wanted the messages. I didn't take anything else."
      },
      claims: [
        {
          id: "abe-patrol",
          slot: "2:30",
          time: "2:30–3:00 AM",
          text: "I was on patrol in the garage until 3:00, then I came up to the desk.",
          topicKeywords: ["patrol", "garage", "where were you"]
        },
        {
          id: "abe-eli",
          slot: "2:45",
          time: "2:44 AM",
          text: "I saw Sergeant Crane go into the evidence room after me. He had a key.",
          topicKeywords: ["eli", "crane", "sergeant", "evidence room"]
        },
        {
          id: "abe-mara",
          slot: "3:00",
          time: "3:05 AM",
          text: "I heard Detective Voss in the hallway. She was arguing with someone.",
          topicKeywords: ["mara", "voss", "hallway", "arguing"]
        }
      ],
      openingLine: "Detective. I mean—ma'am. Sir. Whatever you need.",
      groupOpeningLine:
        "I didn't do anything. I mean—I'll answer whatever you ask."
    }
  ],
  clues: [
    {
      id: "voice-memo",
      exhibit: "EXHIBIT 1",
      label: "Mercer's last voice memo",
      kind: "voice",
      description:
        "Recovered from Mercer's phone. Recorded at 3:02 AM in the evidence room. He says he is done protecting 'her' and that the ledger is in the Mercer file.",
      source: "Mercer's phone",
      transcript:
        "It's 3:02. I'm in the evidence room. <breath> I'm done protecting her. Tomorrow I tell IA everything. If I don't make it, check the Mercer file. The ledger is there. <short pause> She knows.",
      voice: {
        key: "voice-memo",
        speaker: "Ray Mercer",
        voiceName: "Charon",
        style: "tired, tense, quiet, out of breath",
        script:
          "It's 3:02. I'm in the evidence room. <breath> I'm done protecting her. Tomorrow I tell IA everything. If I don't make it, check the Mercer file. The ledger is there. <short pause> She knows.",
        durationHint: "0:18"
      },
      unlock: {}
    },
    {
      id: "dispatch-call",
      exhibit: "EXHIBIT 2",
      label: "Mara's dispatch call",
      kind: "voice",
      description:
        "Mara called dispatch at 3:09 AM. She names the third-floor evidence room before anyone found the body. She claims she was in the gym.",
      source: "Dispatch recording",
      transcript:
        "Dispatch, this is Detective Voss. <short pause> I need an ambulance at Precinct 9, third floor, evidence room. It's Ray Mercer. <breath> He's dead. I'm in the gym. I heard something.",
      voice: {
        key: "dispatch-call",
        speaker: "Mara Voss",
        voiceName: "Kore",
        style: "controlled, shaken, speaking quietly",
        script:
          "Dispatch, this is Detective Voss. <short pause> I need an ambulance at Precinct 9, third floor, evidence room. It's Ray Mercer. <breath> He's dead. I'm in the gym. I heard something.",
        durationHint: "0:16"
      },
      unlock: {
        suspectId: "eli",
        askAbout: ["dispatch", "call", "3:09", "when did"]
      },
      presentTo: "mara",
      presentationDirection:
        "The dispatch recording is playing. Your voice says 'third floor, evidence room' at 3:09, before Eli found the body. You claim you heard a crash and knew where Ray was. You are defensive and frightened.",
      groupReaction: {
        suspectId: "eli",
        line: "You said you were in the gym."
      }
    },
    {
      id: "brass-seal",
      exhibit: "EXHIBIT 3",
      label: "The missing brass seal",
      kind: "object",
      description:
        "A heavy brass evidence seal, found in the basement trash chute. Blood is dried in the seam. The evidence room set is missing its seal.",
      source: "Trash chute, basement",
      unlock: {
        suspectId: "june",
        askAbout: ["weapon", "seal", "stamp", "blunt", "how was he killed"]
      },
      presentTo: "june",
      presentationDirection:
        "The brass seal is bagged on the table. You recognize it from the evidence room set. Explain that it is heavy, that the blood is in the seam, and that the set is missing its seal. You are precise and shaken.",
      groupReaction: {
        suspectId: "eli",
        line: "That seal has been on that shelf for twenty years."
      }
    },
    {
      id: "elevator-log",
      exhibit: "EXHIBIT 4",
      label: "Elevator backup log",
      kind: "document",
      description:
        "June pulled the elevator's battery-backed log. Mara's key card appears at 3:01 AM and 3:07 AM on the third floor. Her gym alibi is false.",
      source: "Elevator service panel",
      unlock: {
        suspectId: "june",
        askAbout: ["elevator", "backup", "key card", "key-card", "gym", "alibi"]
      },
      presentTo: "mara",
      presentationDirection:
        "June has produced the elevator backup log. It shows your key card at 3:01 and 3:07. The room is watching you. Do not confess to murder. Admit you went to the evidence floor, but insist Ray was alive when you left. You are frightened and angry.",
      groupReaction: {
        suspectId: "eli",
        line: "That's not possible. The logger was down."
      }
    },
    {
      id: "ledger",
      exhibit: "EXHIBIT 5",
      label: "Mercer's ledger",
      kind: "document",
      description:
        "A paper ledger hidden in the 'Mercer, R.' case file. It records opioid amounts, buyers, and initials: M.V. and R.M. The last entry is three nights ago.",
      source: "Mercer file, evidence room",
      unlock: {
        askAbout: ["ledger", "mercer file", "file", "locker", "blackmail"]
      },
      presentTo: "june",
      presentationDirection:
        "The ledger with M.V. initials is on the table. You know Mercer was blackmailing you about the altered log. You are terrified. Admit the blackmail and the altered log, then say you saw Mara in the hallway at 3:07.",
      groupReaction: {
        suspectId: "mara",
        line: "June. Don't."
      }
    },
    {
      id: "pawn-ticket",
      exhibit: "EXHIBIT 6",
      label: "Pawn ticket",
      kind: "document",
      description:
        "A pawn ticket for a men's watch, dated two weeks ago, tucked in Eli's desk drawer. The watch matches an item logged as 'lost' from evidence.",
      source: "Eli's desk",
      unlock: {
        suspectId: "eli",
        askAbout: ["watch", "pawn", "desk", "logger", "log"]
      },
      presentTo: "eli",
      presentationDirection:
        "The pawn ticket is on the table. You know it is yours. Admit the watch theft and the logger, but insist you did not kill Mercer. You are humiliated.",
      groupReaction: {
        suspectId: "abe",
        line: "You told me I'd be fired if I touched the locker."
      }
    },
    {
      id: "sister-phone",
      exhibit: "EXHIBIT 7",
      label: "The stolen phone",
      kind: "object",
      description:
        "A confiscated phone recovered from Abe's locker. It belongs to his missing sister, last active two years ago. Abe has been running an off-book missing-person investigation.",
      source: "Abe's locker",
      unlock: {
        suspectId: "abe",
        askAbout: ["phone", "evidence room", "why were you", "rookie", "sister"]
      },
      presentTo: "abe",
      presentationDirection:
        "The phone is on the table. You know it is your sister's. Admit the theft and the missing-person case. You are close to tears. Tell them what you saw: Eli went into the evidence room after you; Mara was in the hallway at 3:05.",
      groupReaction: {
        suspectId: "eli",
        line: "The kid's been through enough."
      }
    }
  ],
  contradictions: [
    {
      id: "contradiction-mara-gym",
      claimA: "mara-gym",
      clueId: "elevator-log",
      label: "Mara's alibi",
      detail:
        "Mara says she was in the gym from 2:50 to 3:10. The elevator backup log puts her key card on the third floor at 3:01 and 3:07."
    },
    {
      id: "contradiction-eli-logger",
      claimA: "eli-logger",
      clueId: "elevator-log",
      label: "The logger",
      detail:
        "Eli says the key-card logger was down because of the storm. The elevator's separate battery-backed log was still recording."
    },
    {
      id: "contradiction-abe-patrol",
      claimA: "abe-patrol",
      clueId: "sister-phone",
      label: "Abe's detour",
      detail:
        "Abe says he was on garage patrol until 3:00. The phone in his locker proves he entered the evidence room at 2:38."
    },
    {
      id: "contradiction-eli-desk",
      claimA: "eli-desk",
      clueId: "pawn-ticket",
      label: "Eli's desk",
      detail:
        "Eli says he never left the front desk. The pawn ticket in his drawer ties him to a watch missing from evidence."
    },
    {
      id: "contradiction-mara-ray",
      claimA: "mara-ray",
      clueId: "voice-memo",
      label: "Ray's side",
      detail:
        "Mara calls Mercer a good cop. His last memo says he was done protecting her and that the ledger is in the Mercer file."
    }
  ],
  motives: [
    {
      id: "silence",
      label: "Silence Mercer before he exposed the evidence-room theft",
      detail:
        "Mercer was about to tell Internal Affairs everything. Mara was his accomplice."
    },
    {
      id: "jealousy",
      label: "A jealous rage over Mercer's affair",
      detail: "A personal betrayal, not a professional one."
    },
    {
      id: "debt",
      label: "A gambling debt Mercer was about to call in",
      detail: "Money owed to the wrong people."
    },
    {
      id: "revenge",
      label: "Revenge for a case that went wrong",
      detail: "An old case, an old grudge."
    }
  ],
  methods: [
    {
      id: "seal",
      label: "Blunt force with the brass evidence seal",
      detail: "A heavy object from the evidence room set."
    },
    {
      id: "gun",
      label: "Mercer's service weapon",
      detail: "The weapon was still holstered."
    },
    {
      id: "poison",
      label: "A contaminated evidence sample",
      detail: "Something in the lab, not the room."
    },
    {
      id: "ligature",
      label: "A ligature from the evidence locker",
      detail: "No marks on the neck."
    }
  ],
  verdictRubric:
    "Return CASE CLOSED only if the accused is Mara Voss and the player supplies at least two of: the correct motive (silencing Mercer / protecting the theft), the correct method (brass evidence seal), and at least one key piece of evidence (elevator log, ledger, or voice memo). Return CHARGES DISMISSED if the accused is Mara but the case is thin. Return WRONG SUSPECT for anyone else. Be specific about what the player got right and what they missed. Do not invent facts outside the truth sheet.",
  captainBriefing:
    "3:14 AM. Detective Ray Mercer is dead in the evidence room. The storm took the uplink and the security cameras. Four people are still in the building. You're Internal Affairs; they know what that means. The local terminal still runs interviews. Central will judge the case when the line comes back. Start with the partner. She's either grieving or performing. Find out which.",
  linesOfInquiry: [
    "Mara Voss says she was in the gym. The gym is on the ground floor. June Park can pull the elevator's battery backup.",
    "The evidence room is missing its brass seal. June Park would know what that means.",
    "The key-card logger went down at 2:47. Eli Crane was at the desk.",
    "Mara called dispatch at 3:09. Eli took the call. Five minutes later, he found the body.",
    "Mercer kept a paper file on his own cases. The ledger is in it.",
    "Abe Holt was supposed to be on patrol. He has a key to the evidence room.",
    "Mercer's last memo mentions 'her' and the Mercer file."
  ]
};
