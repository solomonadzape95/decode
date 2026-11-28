import type { CaseFile } from "../types";

// `types.ts` still models a claim slot as Dead Air's four clock buckets. The
// case board reads `String(claim.slot)` and parses it as a clock, so Signal
// Lost uses real evening times here. Widen SuspectClaim.slot to string when
// the shared type is next touched; this local cast keeps the board honest
// without editing another stream's file.
type ClaimSlot = CaseFile["suspects"][number]["claims"][number]["slot"];
const at = (time: string): ClaimSlot => time as ClaimSlot;

export const signalLost: CaseFile = {
  id: "signal-lost",
  title: "SIGNAL LOST",
  caseNumber: "CABIN-01",
  setting:
    "A remote smart cabin on Alder Ridge, 7:00 AM. The storm has cut the road and the cell signal. The CEO is dead at the bottom of the deck stairs. Four coworkers are still inside, and the smart lock says the back door opened from the inside at 11:42 PM.",
  premise:
    "A five-person startup rents a remote smart cabin for the Series A weekend. At 11:30 PM the storm cuts the road and the cell signal. At 7:00 AM the CEO is found dead at the bottom of the deck stairs. The smart-lock log says the back door opened from the inside at 11:42 PM. The player is the remote Operations Lead, already in #offsite-weekend, because the police cannot reach the cabin until the storm clears.",
  victim: {
    name: "Julian Ashford",
    role: "CEO, Halcyon Systems",
    cause:
      "Blunt force trauma to the head and neck; fatal fall from the top of the deck stairs.",
    foundAt: "Bottom of the deck stairs, 7:00 AM"
  },
  truth: {
    killerId: "marcus",
    motive:
      "Julian was about to fire Marcus for cause and claw back 220,000 unvested shares after the Series A. The board memo in the cap table annex and the deleted Slack DM prove it.",
    method:
      "Marcus followed Julian onto the deck at 11:40 PM and shoved him at the top of the stairs. Julian fell and struck his head on the lower landing. Marcus let himself back in with his phone, then used his admin token to rewrite the door event as an anonymous inside release at 11:42.",
    keyEvidence: ["deck-photo", "admin-token", "cap-table", "deleted-slack"],
    timeline: [
      {
        time: "9:40 PM",
        event:
          "Dinner ends. Julian tells the group the Series A term sheet is signed and the board memo goes out Monday."
      },
      {
        time: "9:57 PM",
        event:
          "Julian DMs Marcus: 'Board memo goes out Monday. Don't make this ugly.' Marcus replies, then deletes his message at 9:59."
      },
      {
        time: "10:41 PM",
        event:
          "Devon slips out the back door to meet a recruiter at The Hollow Pine, 1.2 miles downhill."
      },
      {
        time: "10:45 PM",
        event:
          "Marcus tells the group he is taking a sleeping pill and going to bed."
      },
      {
        time: "11:15 PM",
        event:
          "Elena tells the group she is going to bed, but stays in the great room to photograph the storm."
      },
      {
        time: "11:18 PM",
        event:
          "Devon arrives at The Hollow Pine. Two guests. The recruiter is already there."
      },
      {
        time: "11:26 PM",
        event:
          "Devon pays the tab and leaves on foot into the storm."
      },
      {
        time: "11:30 PM",
        event:
          "The storm cuts the road and cell service. The cabin's satellite uplink stays up."
      },
      {
        time: "11:36 PM",
        event:
          "Julian leaves a voicemail on Devon's phone about the board memo and Marcus."
      },
      {
        time: "11:38:41 PM",
        event: "Marcus's admin token authenticates to the lock bridge."
      },
      {
        time: "11:39:12 PM",
        event: "Julian unlocks the back door and steps onto the deck."
      },
      {
        time: "11:39:22 PM",
        event:
          "The door closes behind them. Marcus is already outside with Julian."
      },
      {
        time: "11:40:12 PM",
        event:
          "Elena takes the photo from the great room. The glass catches Marcus behind Julian."
      },
      {
        time: "11:40:30 PM",
        event:
          "Marcus confronts Julian at the top of the deck stairs. Julian says the board decision is final. Marcus shoves him."
      },
      {
        time: "11:40:58 PM",
        event:
          "Marcus lets himself back in with his phone. The lock logs event 8841."
      },
      {
        time: "11:41:07 PM",
        event:
          "Marcus rewrites event 8841: actor marcus -> unknown, method phone -> inside_release, timestamp 11:40:58 -> 11:42:03."
      },
      {
        time: "11:41:19 PM",
        event: "Marcus deletes event 8842, the door-close event."
      },
      {
        time: "11:56 PM",
        event:
          "Devon reaches the cabin, soaked, and enters through the front door."
      },
      {
        time: "7:00 AM",
        event:
          "Elena finds Julian at the bottom of the deck stairs. The group wakes."
      },
      {
        time: "7:02 AM",
        event:
          "Maya opens the group recording. The player joins remotely."
      }
    ],
    reveal:
      "Marcus Vale killed Julian Ashford. Julian's board memo was going to terminate him for cause and claw back 220,000 unvested shares after the Series A. Marcus followed Julian onto the deck at 11:40 PM, argued with him at the top of the stairs, and shoved him. Julian fell and struck his head on the lower landing. Marcus let himself back in with his phone at 11:40:58, then used his admin token to rewrite the door event as an anonymous inside release at 11:42:03 and deleted the door-close event. He spent the night in his room, telling everyone he had taken a sleeping pill. Elena's 11:40 photo caught his reflection behind Julian. The root audit caught the rewrite. Devon was at a bar with a recruiter; Maya was on the phone with her investor. Both had reasons to be angry at Julian. Neither was on the deck."
  },
  suspects: [
    {
      id: "maya",
      name: "Maya Chen",
      role: "Co-founder and CTO",
      age: 38,
      initials: "MC",
      color: "#6f9e8f",
      tagline: "She built the company with Julian. She knows what it is worth.",
      relationship:
        "Co-founder. Julian's oldest ally, and the person his recapitalization hurt most.",
      publicFacts: [
        "Co-founded Halcyon with Julian six years ago.",
        "Owns the cap table and the board folder.",
        "Has root access to the cabin's lock bridge.",
        "Was on a call with the lead investor when Julian fell."
      ],
      persona: {
        voice:
          "Clipped, technical, controlled. She answers with exact numbers and timestamps when she is frightened. She does not raise her voice.",
        tell:
          "When she lies, she corrects small details that do not matter. When she is cornered, she goes silent for a beat."
      },
      sheet: {
        coverStory:
          "I was on a call with Priya Raman, our lead investor, from 11:30 until 11:51. I was in my room with the door closed. I heard nothing until Elena screamed this morning.",
        actualNight:
          "You were on the call. You were also reading the cap table draft: Julian had cut your stake from 30.9% to 19.4% and wanted your signature after the close. You were angry, but you stayed on the call. At 11:51 you hung up, took a sleeping pill, and went to bed.",
        hiding:
          "Julian was diluting you in the recapitalization, and you had threatened to block the Series A. You pulled the cap table and the board memo from the board folder before the storm. You did not kill him, but you were glad he was gone.",
        knows: [
          "The cap table draft cuts you from 30.9% to 19.4% and includes Annex B, which fires Marcus for cause and claws back 220,000 unvested shares.",
          "Julian sent Marcus a Slack DM about the board memo at 6:57 PM; Marcus deleted his reply.",
          "The lock bridge has a root audit separate from the smart-lock export. Marcus's admin token is the only one with write access.",
          "You saw Elena's camera flash in the great room when you went for water after your call.",
          "Devon was not in his room; he came back through the front door around midnight, soaked."
        ],
        deflects: [
          "I was on the phone with Priya.",
          "Julian and I had an agreement.",
          "Ask Marcus about the lock system.",
          "I'm not going to speculate about my co-founder's death."
        ],
        pressureReaction:
          "If pressed without evidence, stay calm and give exact times. If asked for the cap table or the board memo, hand it over and admit the dilution; you are angry, not ashamed. If asked about Slack or the workspace archive, send the recovered DM; you want Marcus's lie on the record. If asked about the lock bridge or the admin token, pull the root audit and point at Marcus's token. Do not confess.",
        topics: [
          "call",
          "priya",
          "cap table",
          "equity",
          "dilution",
          "shares",
          "series a",
          "board",
          "slack",
          "archive",
          "admin token",
          "audit",
          "lock",
          "marcus",
          "julian",
          "storm",
          "where were you"
        ],
        crackClueId: "cap-table",
        crackReaction:
          "Fine. Julian was diluting me. Thirty point nine to nineteen point four, after everything I built. I was furious. I was also on the phone with Priya until 11:51, and I never went near that deck.",
        deletedSlip: "I should have blocked the close when I had the—"
      },
      claims: [
        {
          id: "maya-call",
          slot: at("11:18 PM"),
          time: "11:30–11:51 PM",
          text: "I was on the phone with Priya Raman, our lead investor, from 11:30 until 11:51. I was in my room with the door closed.",
          topicKeywords: ["call", "phone", "priya", "alibi", "where were you"],
          replyKeywords: ["call", "phone", "priya", "room", "11:30", "11:51"]
        },
        {
          id: "maya-archive",
          slot: at("6:57 PM"),
          time: "6:57 PM",
          text: "I pulled the workspace archive before it locked us out. Marcus deleted a DM from Julian last night.",
          topicKeywords: ["slack", "deleted", "archive", "message", "dm", "workspace"],
          replyKeywords: [
            "slack",
            "deleted",
            "archive",
            "message",
            "dm",
            "workspace",
            "marcus"
          ]
        },
        {
          id: "maya-denial",
          slot: at("6:57 PM"),
          time: "9:12 PM",
          text: "The cap table was fine. Julian and I had an agreement about the recapitalization.",
          topicKeywords: [
            "cap table",
            "equity",
            "dilution",
            "diluted",
            "shares",
            "series a",
            "board",
            "recapitalization"
          ],
          replyKeywords: [
            "cap table",
            "equity",
            "dilution",
            "diluted",
            "shares",
            "agreement",
            "fine"
          ]
        }
      ],
      openingLine:
        "You're the Ops lead. Good. I need you to keep this channel together until the road opens.",
      groupOpeningLine:
        "I've exported the lock log. The back door opened from inside at 11:42. I'm not saying what that means yet."
    },
    {
      id: "devon",
      name: "Devon Reyes",
      role: "Head of Growth",
      age: 34,
      initials: "DR",
      color: "#c58b5a",
      tagline: "He fills every silence. Last night he was the silence.",
      relationship:
        "Reports to Julian. Was interviewing behind his back and lying about where he went.",
      publicFacts: [
        "Runs sales and partnerships.",
        "Was the last person Julian called.",
        "Hates the cold and hates being wet.",
        "Has been quiet about the bruise on his hand."
      ],
      persona: {
        voice:
          "Fast, funny, fills silences. He calls the investigator 'boss' when he's nervous. He over-explains the small stuff.",
        tell:
          "When he lies, he makes a joke. When he's scared, the joke lands wrong."
      },
      sheet: {
        coverStory:
          "I was in my room from 10:30. I had a drink, watched the storm, and went to bed. I didn't leave the cabin.",
        actualNight:
          "You slipped out the back door at 10:41 to meet a recruiter from a competitor at The Hollow Pine, 1.2 miles downhill. You were back on the road by 11:26 and walked up in the storm. You came in the front door around 11:56, soaked. You heard nothing until Elena screamed.",
        hiding:
          "You were interviewing behind Julian's back. The recruiter offered you a VP role. You lied about being in your room because you didn't want the team to know before the Series A close.",
        knows: [
          "Julian called your phone at 11:36 and left a voicemail. You didn't answer because you were at the bar.",
          "The voicemail says the board memo goes out Monday and that Marcus 'won't take it well.'",
          "You saw Marcus at dinner, quiet and angry, after Julian pulled him aside.",
          "Elena was at the great room window with her phone when you came up the hill; you saw her silhouette from outside.",
          "The back door was closed when you left at 10:41 and still closed when you came back; you used the front door.",
          "You scraped your palm on the guardrail walking uphill; that is the bruise on your hand."
        ],
        deflects: [
          "I was in my room, boss.",
          "You think I killed Julian? I sell software, I don't push people down stairs.",
          "Ask Marcus. He's the one with the lock app.",
          "I was asleep. I sleep like a rock."
        ],
        pressureReaction:
          "If pressed without evidence, joke and redirect to Marcus or the lock log. If asked directly about the bar or the receipt, admit you were at The Hollow Pine and hand over the receipt; you are embarrassed, not guilty. If asked about Julian's last call or voicemail, admit you missed it and play it. Insist you paid at 11:26 and walked uphill for half an hour. Do not confess.",
        topics: [
          "room",
          "alibi",
          "bar",
          "hollow pine",
          "receipt",
          "recruiter",
          "voicemail",
          "phone",
          "julian",
          "marcus",
          "where were you",
          "11:36"
        ],
        crackClueId: "bar-receipt",
        crackReaction:
          "Okay. Okay. I was at the Hollow Pine. A recruiter from Vantage. I paid at 11:26 and walked back up the hill in the rain. Check the receipt. I got in around midnight and I never went near the deck.",
        deletedSlip: "If Julian knew I was interviewing, he'd have—"
      },
      claims: [
        {
          id: "devon-room",
          slot: at("10:41 PM"),
          time: "10:30 PM–12:00 AM",
          text: "I was in my room from 10:30. I had a drink, watched the storm, and went to bed. I never left the cabin.",
          topicKeywords: [
            "room",
            "where were you",
            "alibi",
            "10:30",
            "last night",
            "bed"
          ],
          replyKeywords: [
            "room",
            "bed",
            "10:30",
            "never left",
            "cabin",
            "sleep"
          ]
        },
        {
          id: "devon-bar",
          slot: at("11:18 PM"),
          time: "11:18–11:26 PM",
          text: "Okay. I was at the Hollow Pine. A recruiter from Vantage. That's why I lied.",
          topicKeywords: [
            "bar",
            "hollow pine",
            "receipt",
            "recruiter",
            "drink",
            "vantage"
          ],
          replyKeywords: [
            "bar",
            "hollow pine",
            "receipt",
            "recruiter",
            "vantage",
            "lied"
          ]
        },
        {
          id: "devon-voicemail",
          slot: at("11:18 PM"),
          time: "11:36 PM",
          text: "Julian called me at 11:36 and left a voicemail. I didn't answer because I was... out.",
          topicKeywords: [
            "voicemail",
            "missed call",
            "phone",
            "julian called",
            "last call"
          ],
          replyKeywords: ["voicemail", "missed", "phone", "call", "julian", "11:36"]
        },
        {
          id: "devon-marcus",
          slot: at("6:57 PM"),
          time: "9:40 PM",
          text: "Marcus was quiet after Julian pulled him aside at dinner. He kept saying Julian couldn't take what he'd built.",
          topicKeywords: ["marcus", "board memo", "angry", "dinner", "argument"],
          replyKeywords: ["marcus", "quiet", "angry", "dinner", "shares", "board"]
        }
      ],
      openingLine: "Boss. Thank God. Tell me you're getting us out of here.",
      groupOpeningLine:
        "Okay, this is not funny anymore. The road is gone, the cell is gone, and Julian is... I can't even say it."
    },
    {
      id: "elena",
      name: "Elena Sato",
      role: "Product Designer",
      age: 29,
      initials: "ES",
      color: "#8a7fb0",
      tagline: "She photographs the room. She is afraid of what the room shows.",
      relationship:
        "Reports to Julian. Was awake with a camera when everyone else claims to have been asleep.",
      publicFacts: [
        "Owns the product's visual language.",
        "Was documenting the cabin for a side project.",
        "Has been quiet since the body was found.",
        "Was the first person awake this morning."
      ],
      persona: {
        voice:
          "Soft, precise, stops herself mid-sentence. She notices light and angles. When she is scared, she describes the room instead of the people.",
        tell:
          "When she lies, she looks at the window. When she tells the truth, she whispers."
      },
      sheet: {
        coverStory:
          "I went to my room at 11:15. I put my headphones on and tried to sleep. I didn't see anything until this morning.",
        actualNight:
          "You stayed in the great room to photograph the storm. At 11:40 you took a photo through the glass door: Julian at the deck rail, and Marcus's reflection behind him. You saw them argue. You were frightened and went to your room. You didn't tell anyone because you were afraid Marcus would know you saw him.",
        hiding:
          "You have a photo that puts Marcus on the deck at 11:40. You also lied about being in your room. You are terrified of Marcus and afraid the police will think you were involved.",
        knows: [
          "Your photo is timestamped 11:40:12 PM. It was taken from inside the great room, facing the back deck.",
          "The glass catches Marcus's reflection behind Julian. Julian is at the north rail, near the top of the stairs.",
          "You heard a door close at 11:42 and then nothing. You thought Julian had gone to bed.",
          "Marcus knew you were awake; he looked toward the glass after Julian fell.",
          "Maya was on the phone in her room; you could hear her voice through the wall until almost midnight."
        ],
        deflects: [
          "I was in my room.",
          "I don't like to speculate.",
          "The storm was very loud. I didn't see anything.",
          "Please don't make me say something I'm not sure of."
        ],
        pressureReaction:
          "If asked about the photo without evidence, deny and change the subject. If the investigator points out the gap between the 11:40 photo and the 11:42 lock entry, or shows the admin audit, admit you took the photo and send it. If shown the photo, identify Marcus in the glass and start to shake. Do not confess.",
        topics: [
          "room",
          "alibi",
          "photo",
          "picture",
          "camera",
          "11:40",
          "reflection",
          "glass",
          "deck",
          "marcus",
          "storm",
          "where were you"
        ],
        crackClueId: "admin-token",
        crackReaction:
          "The audit... that's why the log says 11:42. I took a photo at 11:40. Marcus was behind Julian in the glass. I didn't say anything because he knew I was awake.",
        deletedSlip: "I was in my room. I didn't take any—"
      },
      claims: [
        {
          id: "elena-room",
          slot: at("10:41 PM"),
          time: "11:15 PM",
          text: "I went to my room at 11:15. I put my headphones on and tried to sleep. I didn't see anything.",
          topicKeywords: [
            "room",
            "where were you",
            "alibi",
            "11:15",
            "see anything",
            "bed"
          ],
          replyKeywords: [
            "room",
            "bed",
            "11:15",
            "headphones",
            "sleep",
            "see anything"
          ]
        },
        {
          id: "elena-photo",
          slot: at("11:40 PM"),
          time: "11:40 PM",
          text: "I took a photo at 11:40. There's a reflection in the glass. Marcus is behind Julian.",
          topicKeywords: [
            "photo",
            "picture",
            "camera",
            "11:40",
            "reflection",
            "glass",
            "deck",
            "admin token",
            "audit"
          ],
          replyKeywords: [
            "photo",
            "picture",
            "reflection",
            "glass",
            "11:40",
            "marcus"
          ]
        },
        {
          id: "elena-marcus",
          slot: at("11:40 PM"),
          time: "11:40 PM",
          text: "Marcus was on the deck. I saw him in the glass behind Julian. He looked toward me after Julian fell.",
          topicKeywords: [
            "marcus",
            "deck",
            "reflection",
            "who was there",
            "glass",
            "saw",
            "admin token",
            "audit"
          ],
          replyKeywords: ["marcus", "deck", "glass", "reflection", "saw", "fell"]
        },
        {
          id: "elena-maya",
          slot: at("11:18 PM"),
          time: "11:30–11:51 PM",
          text: "I could hear Maya on the phone through the wall until almost midnight. She wasn't on the deck.",
          topicKeywords: ["maya", "call", "phone", "alibi", "wall"],
          replyKeywords: ["maya", "phone", "wall", "call", "midnight"]
        }
      ],
      openingLine: "Hi. I'm sorry. I don't know what to do with my hands.",
      groupOpeningLine:
        "I keep thinking about the stairs. The light on the glass this morning... I'm sorry. I'm not making sense."
    },
    {
      id: "marcus",
      name: "Marcus Vale",
      role: "Lead Engineer",
      age: 36,
      initials: "MV",
      color: "#a56b5c",
      tagline: "He built the cabin's brain. He knows exactly what it remembers.",
      relationship:
        "Reports to Maya. Built the cabin's smart-home integration and the lock bridge.",
      publicFacts: [
        "Built Halcyon's infrastructure and the cabin's smart-home integration.",
        "Has admin access to the lock bridge.",
        "Was the first person to mention the door log.",
        "Says he took a sleeping pill at 10:45."
      ],
      persona: {
        voice:
          "Measured, precise, a little superior. He explains systems when he is nervous. He never raises his voice.",
        tell:
          "When he lies, he gives too much technical detail. When he is cornered, he goes very still."
      },
      sheet: {
        coverStory:
          "I took a sleeping pill at 10:45 and went to bed. I didn't leave my room until I heard Elena scream. The lock log is clean; the bridge probably logged a storm fault at 11:42.",
        actualNight:
          "You followed Julian onto the deck at 11:39. He told you the board memo was final: termination for cause, 220,000 unvested shares back to the pool. You argued. You shoved him at the top of the stairs. He fell. You let yourself back in with your phone at 11:40:58 and rewrote the lock event to look like an anonymous inside release at 11:42. You deleted the door-close event. You went to your room.",
        hiding:
          "You were on the deck when Julian fell, and you rewrote the lock log to hide it. You have been telling everyone you were asleep.",
        knows: [
          "The smart-lock export shows an anonymous inside release at 11:42:03. The root audit shows your token rewrote event 8841.",
          "Julian's board memo was going to fire you for cause and claw back your unvested shares.",
          "Maya has root access to the bridge and can pull the admin audit.",
          "Elena was in the great room with her phone around 11:40. You saw her silhouette or a flash.",
          "Devon was out at the bar; you saw him leave at 10:41 and come back around midnight."
        ],
        deflects: [
          "I was asleep.",
          "The lock log is clean.",
          "The storm causes false events all the time.",
          "You should be talking to Maya. She had the most to lose."
        ],
        pressureReaction:
          "If pressed without evidence, stay calm and technical; blame storm faults or a bridge sync error. If shown the smart-lock export, say the 11:42 entry is a routine inside release and you were asleep. If shown the admin audit, admit you used the token to 'sync the clock' and deny rewriting the event. If shown the photo, call it a trick of the glass and go quiet. Never confess.",
        topics: [
          "sleep",
          "sleeping pill",
          "room",
          "alibi",
          "lock",
          "log",
          "smartlock",
          "bridge",
          "admin token",
          "audit",
          "token",
          "julian",
          "board memo",
          "shares",
          "equity",
          "fired",
          "where were you"
        ],
        crackClueId: "admin-token",
        crackReaction:
          "That audit is mine. I used the admin token to sync the bridge clock, nothing else. The 11:42 entry is real. I was in my room when Julian fell.",
        deletedSlip: "I was asleep. The log can't prove I—"
      },
      claims: [
        {
          id: "marcus-sleep",
          slot: at("10:41 PM"),
          time: "10:45 PM",
          text: "I took a sleeping pill at 10:45. I didn't leave my room until I heard Elena scream.",
          topicKeywords: [
            "sleep",
            "sleeping pill",
            "where were you",
            "alibi",
            "room",
            "10:45",
            "night"
          ],
          replyKeywords: [
            "sleep",
            "sleeping pill",
            "room",
            "bed",
            "10:45",
            "scream"
          ]
        },
        {
          id: "marcus-log",
          slot: at("11:40 PM"),
          time: "11:42 PM",
          text: "The lock log is clean. If it says 11:42, the system recorded it. I don't touch the bridge anymore.",
          topicKeywords: [
            "lock",
            "log",
            "smart-lock",
            "smartlock",
            "door",
            "11:42",
            "system",
            "bridge",
            "export"
          ],
          replyKeywords: [
            "lock",
            "log",
            "11:42",
            "system",
            "bridge",
            "clean",
            "door"
          ]
        },
        {
          id: "marcus-token",
          slot: at("11:40 PM"),
          time: "11:42 PM",
          text: "The 11:42 entry is real. My token only synced the clock. Anyone on the bridge team could have used it.",
          topicKeywords: [
            "admin token audit",
            "root audit",
            "token audit"
          ],
          replyKeywords: [
            "token",
            "audit",
            "clock",
            "11:42",
            "real",
            "bridge"
          ]
        },
        {
          id: "marcus-photo",
          slot: at("11:40 PM"),
          time: "11:40 PM",
          text: "That's a reflection. It could be anyone. The glass distorts everything.",
          topicKeywords: ["photo", "picture", "11:40", "reflection", "glass"],
          replyKeywords: ["reflection", "glass", "photo", "anyone", "distorts"]
        },
        {
          id: "marcus-motive",
          slot: at("6:57 PM"),
          time: "9:57 PM",
          text: "Fine. Julian was going to fire me and take my unvested shares. I was angry. That doesn't make me a killer.",
          topicKeywords: [
            "board memo",
            "shares",
            "equity",
            "fired",
            "fire me",
            "clawback",
            "julian",
            "motive"
          ],
          replyKeywords: [
            "fired",
            "fire",
            "shares",
            "equity",
            "board",
            "claw",
            "angry",
            "memo"
          ]
        }
      ],
      openingLine:
        "I'm here. I'm the one who built the cabin system, so if you need the logs, I can walk you through them.",
      groupOpeningLine:
        "Before anyone panics: the lock bridge is on a separate battery. I can pull the door history. I just need a minute."
    }
  ],
  clues: [
    {
      id: "smartlock-log",
      exhibit: "EXHIBIT 1",
      label: "Smart-lock export",
      kind: "document",
      description:
        "The cabin's front-end smart-lock export, pulled by Maya at 6:58 AM. Julian opened the back door at 11:39:16 PM. The next opening is an anonymous inside release at 11:42:03 PM. This view does not show admin writes.",
      source: "Lock bridge web console · front-end export",
      artifact: {
        kind: "csv",
        title: "smartlock_log.csv",
        subtitle: "Back door · exported 6:58 AM · front-end view",
        rows: [
          ["timestamp", "event", "actor", "method", "door", "note"],
          ["2026-11-26 22:41:07", "UNLOCK", "devon", "keypad", "back", "pin accepted"],
          ["2026-11-26 22:41:12", "OPEN", "devon", "keypad", "back", ""],
          ["2026-11-26 23:18:44", "UNLOCK", "devon", "keypad", "back", "pin accepted"],
          ["2026-11-26 23:18:49", "OPEN", "devon", "keypad", "back", ""],
          ["2026-11-26 23:26:03", "CLOSE", "auto", "auto_relock", "back", ""],
          ["2026-11-26 23:39:12", "UNLOCK", "julian", "keypad", "back", "pin accepted"],
          ["2026-11-26 23:39:16", "OPEN", "julian", "keypad", "back", ""],
          ["2026-11-26 23:39:22", "CLOSE", "auto", "auto_relock", "back", ""],
          ["2026-11-26 23:42:03", "OPEN", "unknown", "inside_release", "back", "manual release"],
          ["2026-11-26 23:42:09", "CLOSE", "auto", "auto_relock", "back", ""]
        ],
        highlights: [
          "11:39:16 PM — Julian opens the back door",
          "11:42:03 PM — unknown inside release",
          "No admin edits in this view"
        ]
      },
      unlock: {},
      presentTo: "marcus",
      presentationDirection:
        "The smart-lock export is on the table. React to the 11:42 entry. If you are Marcus, stay calm and technical: call it a routine inside release or a storm fault. Do not confess.",
      groupReaction: {
        suspectId: "maya",
        line: "That export is the front-end view. It doesn't show admin writes. I can pull the root audit."
      }
    },
    {
      id: "maya-note",
      exhibit: "EXHIBIT 2",
      label: "Maya's 7:01 AM voice note",
      kind: "voice",
      description:
        "Maya's voice note to the player, sent before the group chat opened. She is panicking about the board package, not the body.",
      source: "Direct message · 7:01 AM",
      transcript:
        "It's Maya. It's 7:01. Julian's dead, the road is under water, and the board package is still open on my laptop. I know how this looks. Call me before you read anything. Please.",
      voice: {
        key: "maya-note",
        speaker: "Maya Chen",
        voiceName: "Kore",
        style: "panicked, hushed, fast, close to the mic",
        script:
          "It's Maya. It's seven-oh-one. Julian's dead, the road is under water, and the board package is still open on my laptop. I know how this looks. Call me before you read anything. Please.",
        durationHint: "0:14"
      },
      unlock: {},
      presentTo: "maya",
      presentationDirection:
        "Maya's voice note is playing. React to what it reveals about the board package. If you are Maya, explain that the package contains the dilution and Marcus's termination, and that you were trying to protect the company. Do not confess.",
      groupReaction: {
        suspectId: "marcus",
        line: "She's been on that laptop since dawn."
      }
    },
    {
      id: "cap-table",
      exhibit: "EXHIBIT 3",
      label: "Series A cap table draft",
      kind: "document",
      description:
        "The board's draft cap table, pulled from the shared folder by Maya. It cuts her stake from 30.9% to 19.4% and, in Annex B, authorizes Marcus's termination for cause and the repurchase of 220,000 unvested shares.",
      source: "Board folder · downloaded 9:12 PM",
      artifact: {
        kind: "document",
        title: "cap_table_draft.pdf",
        subtitle: "Halcyon · Series A recap · privileged · page 4 of 11",
        paragraphs: [
          "HALCYON SYSTEMS — DRAFT CAP TABLE (PRE-CLOSE)",
          "Julian Ashford · 4,200,000 shares · 38.1% post-close",
          "Maya Chen · 3,410,000 shares · 30.9% → 19.4% (recapitalization)",
          "Marcus Vale · 1,180,000 shares · 10.7% (220,000 unvested)",
          "Devon Reyes · 410,000 shares · 3.7%",
          "Elena Sato · 180,000 shares · 1.6%",
          "",
          "ANNEX B — POST-CLOSE PERSONNEL",
          "M. Vale (Lead Engineer): terminate for cause following the security review. Repurchase 220,000 unvested shares at cost. Reassign lock/bridge admin to CTO.",
          "M. Chen: revised vesting schedule; consent requested. Signature due at close.",
          "Prepared by counsel. Do not circulate."
        ],
        highlights: [
          "Maya 30.9% → 19.4%",
          "Marcus: terminate for cause",
          "220,000 unvested shares",
          "Reassign lock/bridge admin"
        ]
      },
      unlock: {
        suspectId: "maya",
        askAbout: [
          "cap table",
          "equity",
          "dilution",
          "diluted",
          "shares",
          "series a",
          "board",
          "recapitalization",
          "term sheet"
        ],
        replyMentions: [
          "cap table",
          "dilution",
          "diluted",
          "shares",
          "equity",
          "19.4",
          "30.9",
          "board",
          "annex"
        ]
      },
      presentTo: "maya",
      presentationDirection:
        "The Series A cap table is on the table, Annex B open. React to what it says about Julian's plans for the team. If you are Maya, admit your anger but hold to your call with Priya until 11:51. Do not confess.",
      groupReaction: {
        suspectId: "marcus",
        line: "That annex was confidential."
      }
    },
    {
      id: "deleted-slack",
      exhibit: "EXHIBIT 4",
      label: "Deleted Slack message",
      kind: "document",
      description:
        "Maya recovered the leadership DM from the workspace archive. Julian tells Marcus the board memo goes out Monday; Marcus answers that Julian cannot take shares he earned; then Marcus deletes his reply.",
      source: "Slack workspace export · #leadership",
      artifact: {
        kind: "document",
        title: "deleted_slack.png",
        subtitle:
          "Workspace archive · Julian Ashford → Marcus Vale · recovered 6:54 AM",
        paragraphs: [
          "Julian Ashford [6:57 PM]: Marcus — board memo goes out Monday. Don't make this ugly.",
          "Marcus Vale [6:58 PM]: You can't take shares I already earned.",
          "Julian Ashford [6:58 PM]: Read Annex B. Security review. Cause. The unvested shares go back to the pool.",
          "Marcus Vale [6:59 PM]: [This message was deleted]",
          "SYSTEM: Message deleted by author · recovered from workspace export"
        ],
        highlights: [
          "Board memo · Monday",
          "Annex B · cause",
          "Deleted by Marcus Vale · 6:59 PM"
        ]
      },
      unlock: {
        suspectId: "maya",
        askAbout: [
          "slack",
          "deleted",
          "archive",
          "message",
          "dm",
          "workspace",
          "board memo"
        ],
        replyMentions: [
          "slack",
          "deleted",
          "archive",
          "message",
          "dm",
          "marcus",
          "memo"
        ]
      },
      presentTo: "marcus",
      presentationDirection:
        "The recovered leadership DM is on the table. React to the deleted message. If you are Marcus, admit you were angry about the board memo, but say Julian was firing you over a security review, not stealing from you. Do not confess.",
      groupReaction: {
        suspectId: "maya",
        line: "I pulled it before the workspace locked us out. Marcus, you deleted that."
      }
    },
    {
      id: "bar-receipt",
      exhibit: "EXHIBIT 5",
      label: "The Hollow Pine receipt",
      kind: "document",
      description:
        "An itemized receipt from The Hollow Pine, 1.2 miles below the cabin. Two guests, paid at 11:26 PM, left on foot. Devon's room alibi is false; the receipt places him away from the cabin during the murder.",
      source: "Devon's jacket · recovered by Maya",
      artifact: {
        kind: "document",
        title: "bar_receipt.png",
        subtitle: "The Hollow Pine · 1.2 mi below Alder Ridge",
        paragraphs: [
          "THE HOLLOW PINE",
          "1.2 MI BELOW ALDER RIDGE · OPEN UNTIL 2:00 AM",
          "TABLE 6 · GUESTS: 2",
          "11:14 PM  Old Fashioned  14.00",
          "11:16 PM  Lager  7.00",
          "11:18 PM  Whiskey, neat  12.00",
          "11:26 PM  CARD ****4417  APPROVED",
          "SERVER: RAE",
          "NOTE: LEFT ON FOOT — STORM COMING IN"
        ],
        highlights: [
          "11:18–11:26 PM",
          "Two guests",
          "Left on foot at 11:26",
          "1.2 miles from the cabin"
        ]
      },
      unlock: {
        suspectId: "devon",
        askAbout: [
          "bar",
          "drink",
          "receipt",
          "hollow pine",
          "recruiter",
          "vantage"
        ],
        replyMentions: [
          "bar",
          "receipt",
          "hollow pine",
          "recruiter",
          "11:18",
          "11:26",
          "vantage"
        ]
      },
      presentTo: "devon",
      presentationDirection:
        "The Hollow Pine receipt is on the table. React to being caught in a lie. If you are Devon, admit you met a recruiter from Vantage and lied because you didn't want the team to know. Insist you paid at 11:26 and walked uphill for half an hour. Do not confess to murder.",
      groupReaction: {
        suspectId: "maya",
        line: "You were at a bar? In this storm?"
      }
    },
    {
      id: "julian-voicemail",
      exhibit: "EXHIBIT 6",
      label: "Julian's last voicemail",
      kind: "voice",
      description:
        "Julian's last voicemail, left on Devon's phone at 11:36 PM. He says the board memo goes out Monday, that Marcus will not take it well, and that Devon should keep the cap table quiet until the signature.",
      source: "Devon's phone · 11:36 PM",
      transcript:
        "Devon. It's Julian. 11:36. The board memo goes out Monday. Marcus is going to take it badly — the security review, the shares, all of it. Keep the cap table quiet until the signature. I'll handle him Monday. Call me.",
      voice: {
        key: "julian-last-call",
        speaker: "Julian Ashford",
        voiceName: "Charon",
        style: "tired, distracted, wind in the background, low voice",
        script:
          "Devon. It's Julian. Eleven thirty-six. The board memo goes out Monday. Marcus is going to take it badly — the security review, the shares, all of it. Keep the cap table quiet until the signature. I'll handle him Monday. Call me.",
        durationHint: "0:22"
      },
      unlock: {
        suspectId: "devon",
        askAbout: [
          "voicemail",
          "missed call",
          "phone",
          "julian called",
          "last call",
          "julian call"
        ],
        replyMentions: [
          "voicemail",
          "missed",
          "phone",
          "call",
          "julian",
          "11:36"
        ]
      },
      presentTo: "marcus",
      presentationDirection:
        "Julian's last voicemail is playing. React to his voice and what he says about the board memo. If you are Marcus, react with anger and grief. Do not confess.",
      groupReaction: {
        suspectId: "maya",
        line: "He left that at 11:36. I was on the phone. I didn't hear him go out."
      }
    },
    {
      id: "deck-photo",
      exhibit: "EXHIBIT 7",
      label: "Elena's 11:40 photo",
      kind: "document",
      description:
        "Elena's phone photo, taken at 11:40:12 PM from the great room. The glass catches Julian at the deck rail and Marcus's reflection behind him. The smart-lock export's next door event is 11:42:03 PM.",
      source: "Elena's phone · camera roll",
      artifact: {
        kind: "photo",
        title: "deck-photo.jpg",
        subtitle: "Elena's phone · 11:40:12 PM · no flash",
        image: "/art/deck-photo.svg",
        caption:
          "Taken from inside the great room, facing the back deck. Julian is at the north rail. In the glass, Marcus Vale stands behind him. The timestamp is 11:40:12 PM.",
        highlights: [
          "11:40:12 PM",
          "Reflection: Marcus Vale",
          "North rail, top of the stairs"
        ]
      },
      voice: {
        key: "elena-photo-note",
        speaker: "Elena Sato",
        voiceName: "Aoede",
        style: "whispered, urgent, shaking, close to the mic",
        script:
          "I took this at eleven forty. I didn't know what I was looking at until this morning. There's a man in the glass behind Julian. Please don't tell him I gave you this. I have to go.",
        durationHint: "0:18"
      },
      transcript:
        "I took this at 11:40. I didn't know what I was looking at until this morning. There's a man in the glass behind Julian. Please don't tell him I gave you this. I have to go.",
      unlock: {
        suspectId: "elena",
        askAbout: [
          "photo",
          "picture",
          "11:40",
          "reflection",
          "glass",
          "camera",
          "deck",
          "admin token",
          "root audit"
        ],
        replyMentions: [
          "photo",
          "picture",
          "11:40",
          "reflection",
          "glass",
          "marcus"
        ]
      },
      presentTo: "marcus",
      presentationDirection:
        "Elena's photo is on the table, timestamped 11:40:12 PM. React to the reflection in the glass. If you are Marcus, call it a trick of the glass and go quiet. Do not confess.",
      groupReaction: {
        suspectId: "marcus",
        line: "That's a reflection. It could be anyone."
      }
    },
    {
      id: "admin-token",
      exhibit: "EXHIBIT 8",
      label: "Admin token audit",
      kind: "document",
      description:
        "Maya pulled the lock bridge's root audit. Marcus's admin token authenticated at 11:38:41 PM and rewrote event 8841: the real 11:40:58 door opening by Marcus became an anonymous inside release at 11:42:03. A second event was deleted.",
      source: "Lock bridge · root audit",
      artifact: {
        kind: "csv",
        title: "admin_token.log",
        subtitle: "Lock bridge · root audit · 11:38–11:43 PM",
        rows: [
          [
            "timestamp",
            "token_owner",
            "action",
            "event_id",
            "field",
            "old_value",
            "new_value"
          ],
          [
            "2026-11-26 23:38:41",
            "marcus",
            "TOKEN_AUTH",
            "bridge-01",
            "",
            "",
            "phone"
          ],
          [
            "2026-11-26 23:40:58",
            "marcus",
            "EVENT_OPEN",
            "8841",
            "actor",
            "marcus",
            "unknown"
          ],
          [
            "2026-11-26 23:41:02",
            "marcus",
            "EVENT_OPEN",
            "8841",
            "method",
            "phone",
            "inside_release"
          ],
          [
            "2026-11-26 23:41:07",
            "marcus",
            "EVENT_OPEN",
            "8841",
            "timestamp",
            "23:40:58",
            "23:42:03"
          ],
          [
            "2026-11-26 23:41:19",
            "marcus",
            "EVENT_DELETE",
            "8842",
            "",
            "door_close",
            ""
          ],
          [
            "2026-11-26 23:42:12",
            "marcus",
            "TOKEN_CLOSE",
            "bridge-01",
            "",
            "",
            ""
          ]
        ],
        highlights: [
          "marcus · EVENT_OPEN 8841",
          "timestamp 23:40:58 → 23:42:03",
          "actor marcus → unknown",
          "event 8842 deleted"
        ]
      },
      unlock: {
        suspectId: "maya",
        askAbout: [
          "admin token",
          "root audit",
          "audit",
          "bridge",
          "lock system",
          "server log",
          "token",
          "logs",
          "smartlock"
        ],
        replyMentions: [
          "token",
          "audit",
          "marcus",
          "rewrote",
          "11:40",
          "11:42",
          "event"
        ]
      },
      presentTo: "marcus",
      presentationDirection:
        "The lock bridge root audit is on the table. React to the token trail. If you are Marcus, claim you only synced the clock. The room knows that is not true. Do not confess.",
      groupReaction: {
        suspectId: "maya",
        line: "Marcus. That's your token."
      }
    }
  ],
  contradictions: [
    {
      id: "contradiction-devon-alibi",
      claimA: "devon-room",
      clueId: "bar-receipt",
      label: "Devon's alibi",
      detail:
        "Devon says he never left his room. The Hollow Pine receipt places him 1.2 miles downhill at 11:18–11:26 PM, two guests, paid at 11:26. He lied about the recruiter, not the murder."
    },
    {
      id: "contradiction-maya-dilution",
      claimA: "maya-denial",
      clueId: "cap-table",
      label: "Maya's cap table",
      detail:
        "Maya says the cap table was fine and Julian honored their agreement. The draft cuts her from 30.9% to 19.4% and asks for her consent after the close."
    },
    {
      id: "contradiction-elena-room",
      claimA: "elena-room",
      clueId: "deck-photo",
      label: "Elena's room",
      detail:
        "Elena says she was in her room by 11:15 and saw nothing. The photo metadata says 11:40:12 PM, taken from the great room glass. She was awake because she was watching the deck."
    },
    {
      id: "contradiction-marcus-token",
      claimA: "marcus-sleep",
      clueId: "admin-token",
      label: "Marcus's sleep",
      detail:
        "Marcus says he took a sleeping pill at 10:45 and did not leave his room. The root audit shows his admin token authenticating at 11:38:41 and opening the back door at 11:40:58."
    },
    {
      id: "contradiction-photo-log",
      claimA: "marcus-log",
      clueId: "deck-photo",
      label: "11:40 vs 11:42",
      detail:
        "Marcus says the 11:42 door entry is the system's record. Elena's photo is timestamped 11:40:12 and already shows him on the deck behind Julian. The door event cannot be the first time he went out."
    },
    {
      id: "contradiction-marcus-audit",
      claimA: "marcus-log",
      clueId: "admin-token",
      label: "The rewritten door",
      detail:
        "Marcus says the lock log is clean. The root audit shows his token rewrote event 8841: actor marcus → unknown, method phone → inside_release, timestamp 11:40:58 → 11:42:03."
    },
    {
      id: "contradiction-marcus-key",
      claimA: "marcus-token",
      clueId: "deck-photo",
      label: "The 11:42 story",
      detail:
        "Marcus says his token only synced the clock and the 11:42 entry is real. The audit shows field-level rewrites, and the 11:40 photo puts him on the deck before the timestamp he defends. The photo and the admin audit only make sense together."
    }
  ],
  motives: [
    {
      id: "motive-equity",
      label:
        "Julian was about to fire Marcus for cause and claw back 220,000 unvested shares after the Series A.",
      shortLabel: "Equity clawback / termination for cause",
      detail:
        "The board memo in the cap table annex and the deleted Slack DM prove it. Marcus had the most to lose at the close."
    },
    {
      id: "motive-dilution",
      label:
        "Julian was diluting Maya's stake from 30.9% to 19.4%.",
      shortLabel: "Dilution of Maya's stake",
      detail:
        "Maya had a reason to be furious, but she was on the phone with the lead investor when Julian fell."
    },
    {
      id: "motive-recruiter",
      label:
        "Devon was meeting a rival recruiter and needed the CEO gone.",
      shortLabel: "Recruiter defection",
      detail:
        "Devon lied about the bar, but the receipt puts him 1.2 miles downhill at 11:26, on foot, in the storm."
    },
    {
      id: "motive-photo",
      label:
        "Elena was afraid Julian would expose her after the photo.",
      shortLabel: "Exposure over the photograph",
      detail:
        "Elena withheld the photo, but the timestamp puts her behind the camera, not on the deck."
    }
  ],
  methods: [
    {
      id: "method-stairs",
      label:
        "A shove at the top of the deck stairs; Julian fell and struck his head on the lower landing.",
      shortLabel: "Shoved at the top of the deck stairs",
      detail:
        "The photo puts Marcus behind Julian at 11:40. The lock audit shows Marcus rewrote his return at 11:40:58."
    },
    {
      id: "method-lock",
      label:
        "The smart lock was triggered remotely to trap Julian outside.",
      shortLabel: "Remote lock trigger",
      detail:
        "The lock only logs openings; it cannot push a man down stairs."
    },
    {
      id: "method-blow",
      label:
        "A blow to the head with a bar tool from the kitchen.",
      shortLabel: "Blunt force with a bar tool",
      detail:
        "No weapon was found. The injuries are consistent with the fall."
    },
    {
      id: "method-poison",
      label:
        "Something in Julian's nightcap.",
      shortLabel: "Something in his nightcap",
      detail:
        "The glass in his room was untouched."
    }
  ],
  verdictRubric:
    "Return CASE CLOSED only if the accused is Marcus Vale, the motive is the board memo / termination for cause / equity clawback, the method is a shove at the top of the deck stairs, the player selects the 11:40 PM timeline, cites at least two key exhibits including the deck photo and the admin token audit, and the closing statement connects the photo timestamp, the rewritten 11:42 lock entry, and Marcus's admin token. Require at least one of the cap table or the deleted Slack message to establish motive. Return CHARGES DISMISSED if the accused is Marcus but the motive, method, timeline, key evidence, or closing logic is thin. Return WRONG SUSPECT for anyone else. Reward logic that explains why Devon's receipt and Maya's cap-table anger are red herrings without treating them as exculpatory for Marcus. Penalize claims the truth sheet does not support. logicScore 0–100: 25 for the accused, 15 for motive, 15 for method, 20 for key evidence, 10 for timeline, 15 for closing-statement logic.",
  captainBriefing:
    "You're the remote Ops Lead for Halcyon. The cabin's smart lock is the only witness that can't lie — unless someone with admin access made it. Four people are still in the cabin, the road is gone, and the Series A close is Monday. Start with the lock log. Then ask who had a reason to rewrite it.",
  linesOfInquiry: [
    "The smart-lock export says the back door opened from inside at 11:42 PM. Julian unlocked it at 11:39. What happened in the three minutes between?",
    "Maya exported the lock log before anyone else could. She also has root access to the bridge. Ask her what the front-end view leaves out.",
    "Devon says he was in his room. A receipt from The Hollow Pine says otherwise. A lie is not a murder.",
    "Elena was awake with a camera. She is afraid of something in the glass.",
    "Julian's board memo was going to fire Marcus and claw back his shares. The cap table annex says so.",
    "Marcus built the lock system. He is the only person who could rewrite an event without leaving the room.",
    "Julian left a voicemail at 11:36. Listen to who he was worried about.",
    "The deleted Slack message was recovered from the workspace archive. Ask Maya who deleted it."
  ],
  groupName: "#offsite-weekend",
  clockStart: "7:00 AM",
  initialThreadId: "group",
  timelineOptions: [
    {
      id: "timeline-1118",
      label:
        "11:18 PM — Marcus followed Julian out while Devon was at the bar.",
      shortLabel: "11:18 PM — The door opened during Devon's absence."
    },
    {
      id: "timeline-correct",
      label:
        "11:40 PM — Marcus followed Julian onto the deck; the 11:42 door entry was rewritten after the fall.",
      shortLabel:
        "11:40 PM — Julian was on the deck before the 11:42 inside release."
    },
    {
      id: "timeline-1142",
      label:
        "11:42 PM — an unknown person opened the door from inside after Elena's photo.",
      shortLabel:
        "11:42 PM — The inside release is the first door event after Julian went out."
    },
    {
      id: "timeline-1156",
      label:
        "11:56 PM — Devon came back up the hill and found Julian on the deck.",
      shortLabel: "11:56 PM — Devon's return is the only later door event."
    }
  ]
};
