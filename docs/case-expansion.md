# Signal Lost — case expansion: contacts, deleted messages, and intent graph

> **SPOILERS.** This is the author's answer key and implementation brief. Do not
> put this document in the player-facing build.

Status: **design only.** No code or data changes yet. This document is written
against the current `signalLost.ts` truth and the uncommitted director work in
`src/types.ts`, `src/data/intents.ts`, `src/lib/director.ts`, `src/lib/intent.ts`,
`src/lib/prompt.ts`, `src/lib/voice.ts`, and `docs/human-chat-style.md`. Extend
those files; do not replace them.

---

## 0. Scope decision

The brief asks for 2–3 new contacts, a 6-character case, 10–12 exhibits, 3–5 new
exhibits, and 20–30 minutes of play. Those targets conflict if all three contacts
ship: 4 existing suspects + 3 contacts = 7 characters, and 8 existing exhibits +
5 new exhibits = 13. The canonical build therefore ships **two** contacts and
holds the third as a fully specified stretch.

| Build | Characters | Exhibits | Deletions | Target time |
|---|---:|---:|---:|---:|
| **Canonical ship** | 6 (4 suspects + Priya + Rosa) | 12 (8 existing + 4 new) | 6 | 25 min |
| **Optional stretch** | 7 (+ Owen Park) | 13 (+ `bridge-checksum`) | 7 | 27–30 min |

- **Ship Priya Raman and Rosa Alvarez.** Priya is compulsory
  (`compulsory: true`). Rosa is optional (`compulsory: false`) but strongly
  recommended for the red-herring payoff. Owen is optional
  (`compulsory: false`) and gates nothing.
- **Owen Park is Appendix C.** He is the first cut if the build is behind or the
  playtest exceeds 30 minutes. He gates nothing.
- **Cut order if long:** Owen → `vantage-file` (keep its facts as Priya claims)
  → `recruiter-card` (keep the $150 as a Rosa claim). Do **not** cut Priya, the
  call log, the deleted messages, or Rosa's tab.
- **Target:** 25 minutes at Medium. Easy 18–22, Medium 24–27, Hard 28–32.

### Reconciliation with the in-progress UI spec

`docs/ui-integration-spec.md` and the uncommitted `src/data/contacts.ts`,
`src/data/contactClues.ts`, and `src/data/roomLife.ts` are landing in parallel.
They are the integration contract for state names and call order. Where this
document differs, use the UI spec for the runtime and this document for content,
facts, and authored lines.

| This document (design label) | UI spec (code) |
|---|---|
| `UNDISCOVERED` | `contactStates[id] = "hidden"` |
| `DISCOVERED` | `contactStates[id] = "request"` |
| `ACCEPTED` | `contactStates[id] = "dm"` |
| `IN_GROUP` | `contactStates[id] = "group"` |
| `IGNORED` | `contactStates[id] = "hidden"` + dismissed flag; Priya's nudge returns it to `"request"` |

- **Contacts are authored-only in the shipping build.** Never pass a `Contact`
  to `generateSuspectReply`. Use `authoredContactReply` (matching `privateOnly`
  claims in DMs, then `opener`; group claims, then `groupReactions`, then
  `opener`). The `buildContactPrompt` work in this document is a future
  extension, not a launch dependency.
- **Use `getResponder`**, not `getSuspect`, in `App.tsx`, `Panels.tsx`, and the
  rail. Contacts are `Responder`s with `kind: "contact"`.
- **Runtime recovery state is `recoveredNotes`** per the UI spec; the
  `DeletedMessageSpec` / `deletedMessages` in this document is the authored
  content spec. `Message.recoverWithClueId` + `Message.recovered` are the
  per-message hooks.
- **Group membership is derived**, not a separate `groupMembers` array:
  `contacts.filter(c => contactStates[c.id] === "group")`.
- **Module split:** if `signalLostContactClues` / `signalLostContactIntents`
  land, put the new exhibits and intents there; otherwise append them to
  `signalLost.clues` / `signalLostIntents`. Keep the IDs and artifact text in
  this document stable either way.
- **Priya's first card:** use `INITIAL_CONTACT_REQUESTS = ["priya"]` for
  discoverability. The §3.4 narrative trigger (after `maya-call`) is optional
  flavor; the objective and gate are the same either way.
- **Reconcile the in-progress `vantage-file` note.** `contactClues.ts` currently
  has "this is the security review you asked for." Change it to "the Marcus flag
  you asked me to run" so Priya's knowledge arc is consistent with
  `contradiction-priya-firing`.
- **Rosa's palette/knobs.** Use this document's narrower `human-chat-style.md`
  palette and talkativeness/reactivity `0.9`/`0.8`; reconcile `contacts.ts` to
  them when merging. `😅`/`👀` are acceptable as occasional one-offs, but they
  are not her default register.

### Truth invariants (do not change)

- `truth.killerId` remains `"marcus"`.
- Motive remains Julian's board memo: terminate Marcus for cause after the
  security review and repurchase **220,000 unvested shares** at cost.
- Method remains the shove at the top of the deck stairs, the 11:40:58 phone
  re-entry, the 11:41:07 rewrite of event 8841, the 11:41:19 deletion of 8842,
  and the false 11:42:03 anonymous inside release.
- The existing key evidence remains `deck-photo`, `admin-token`, `cap-table`,
  and `deleted-slack`. The new call log is a **procedural requirement**, not a
  replacement for the photo or the audit.
- Elena's photo remains 11:40:12 PM. Devon's bar window remains 11:18–11:26 PM.
  Maya's call remains 11:30–11:51 PM.
- Priya, Rosa, and Owen are **not killers** and are **not in the accusation
  suspect list**. Their secrets are real and non-murder.
- Marcus's key contradiction still requires `marcus-token` + `deck-photo`.
  `contradiction-marcus-1140` is a supporting beat, never a substitute.

---

## 1. Why this expansion works

The case already has a clean spine: the photo puts Marcus on the deck, the root
audit proves he rewrote his return, and the cap table supplies the motive. The
expansion does three things without touching that spine:

1. **It grows the room.** Priya and Rosa turn a four-person company chat into a
   six-person room with external witnesses. The player has to decide who gets
   access to the room, and the room changes when they do.
2. **It closes the last alibi.** Priya's Satcom bridge record independently
   verifies Maya's 11:30–11:51 call. That is a **procedural** requirement: the
   photo and audit can convict Marcus, but a defense attorney can still ask why
   Maya's alibi was never checked. The verdict says so.
3. **It makes the room feel recorded.** Six authored deletions give the player a
   recovery mechanic and give each character a moment where they say too much.
   The deletions are not extra clues; they are character tells that lead back to
   the exhibits.

Priya is the **gate**. Rosa is the **pressure valve**. Owen is the **second
source**. None of them is a second killer.

---

## 2. Cast expansion at a glance

| Character | Age | Role | Relationship | Secret (non-murder) | Function |
|---|---:|---|---|---|---|
| **Priya Raman** | 41 | Partner, Vantage Capital; lead investor in Halcyon's Series A | External; Maya's alibi; not an employee | Heard the 11:40:31 impact and told Maya it was wind; Vantage's side letter pays a 2x preference if the close happens Monday; Vantage's diligence flagged Marcus's admin token | **Compulsory gate.** Her Satcom record verifies Maya and catches the impact. Pressures Maya and Marcus. |
| **Rosa Alvarez** | 27 | Bartender/server, The Hollow Pine | External; served Devon and Cassidy Wren; not an employee | Took $150 from Cassidy to text when Devon arrived; comped a drink and hid the cash tip | **Optional red-herring closer.** Corroborates Devon's alibi, names the recruiter, humiliates Devon, recovers his deleted denial. |
| **Owen Park** | 33 | Support engineer, Meridian Access (lock bridge vendor) | External vendor support; not an employee | Missed the 11:41 after-hours admin alert; afraid of being fired | **Optional second source.** Independently confirms the root audit checksum. |

### Director knobs

Set `kind: "contact"` on all three. These values keep the director from letting
the new witnesses take over the room.

| Contact | Domains | Talkativeness | Reactivity |
|---|---|---:|---:|
| Priya | call, priya, investor, vantage capital, bridge, satcom, recording, alibi, 11:30, 11:51, side letter, diligence, security review | 0.6 | 0.4 |
| Rosa | bar, hollow pine, tab, receipt, recruiter, cassidy, vantage talent, 11:18, 11:26, tip, cash, devon, hand | 0.9 | 0.8 |
| Owen | checksum, hash, audit, bridge, meridian, token, 8841, 11:41 | 0.2 | 0.2 |

Naming note: the existing `Contact.groupAddPrompt` is the **line the contact says
when added**, not the UI prompt. The UI prompt is `groupAddConfirm`. The existing
`Contact.opener` is the DM opener; `ContactDiscovery.dmOpener` can point at the
same string.

### New exhibit numbering

| Exhibit | ID | Source | Required? |
|---|---|---|---|
| EXHIBIT 9 | `investor-call-log` | Priya's Satcom bridge record | **Yes — CASE CLOSED** |
| EXHIBIT 10 | `vantage-file` | Vantage side letter + diligence flag | No |
| EXHIBIT 11 | `hollow-pine-tab` | Rosa's itemized tab + screenshot | No |
| EXHIBIT 12 | `recruiter-card` | Cassidy Wren's card + text thread | No |
| EXHIBIT 13 | `bridge-checksum` | Meridian checksum (Owen) | No — stretch |

No new TTS. The call record is text so the beat works offline. The existing three
voice notes remain the only audio.

---

## 3. Priya Raman (compulsory)

### 3.1 Identity

- **Name:** Priya Raman.
- **Age:** 41.
- **Role:** Partner, Vantage Capital; lead investor in Halcyon's Series A.
- **Initials / color:** `PR` / `#6d8ea8` (steel blue).
- **Tagline:** "She was on the call. She has the record. She has a hard stop."
- **Relationship:** External. Maya's alibi. Not an employee, not a suspect.
- **Avatar direction:** sharp dark bob, small gold earrings, navy blazer, satcom
  earpiece, no smile. `/art/avatars/notionists/priya.svg`.

### 3.2 Public facts, secrets, knowledge, wants, fears

**Public facts**

- Partner at Vantage Capital; leads the Halcyon Series A.
- Was on the Satcom bridge with Maya from 11:30:04 to 11:51:12 PM.
- Has the bridge record and the fund's diligence file.
- Has been calling the cabin since 6:40 AM.
- Has a hard stop at 7:20 AM.

**Private secrets**

- At 11:40:31 she heard a muffled impact and glass rattle on the call. Maya asked
  what it was. Priya said "Wind. Stay on the line." She did not know Julian was
  dead until 6:40 AM, but she knew the sound was wrong.
- Vantage's side letter pays the fund a **2.0x liquidation preference** if the
  close happens on or before Monday. She wanted the close, and she needed Maya
  calm and on the line.
- Vantage's diligence flagged Marcus's admin token three weeks ago. Priya ran
  the flag Julian asked for; the finding became the security review behind
  Annex B. She knew Julian planned to fire Marcus and said nothing; she did not
  know Marcus would kill him.

**What she knows**

- The exact call window, both endpoints, and the 11:40:31 impact.
- Julian planned to fire Marcus Monday for cause and claw back 220,000 unvested
  shares.
- Maya was on the call the whole time; she never left the line.
- Marcus had admin access to the lock bridge and had used it off-hours before.
- The side letter's 2x preference and Maya's consent requirement.
- She does **not** know who pushed Julian.

**What she wants**

- Close the Series A Monday.
- Keep Vantage out of the investigation and out of the press.
- Protect Maya from being blamed.
- Control the release of the bridge record.
- Get back to her fund call.

**What she is afraid of**

- The recording showing she heard the impact and told Maya it was wind.
- The fund being accused of pressuring Maya to stay on the call.
- Marcus retaliating or exposing the diligence flag.
- The deal collapsing; being deposed; her name in a murder file.

### 3.3 Voice

| | |
|---|---|
| **Rhythm** | Boardroom cadence. One ask per message. Answers the question, then adds a time or a boundary. Often two short messages in a row. |
| **Length** | 1–2 sentences, 8–24 words. Rarely more than 30. One bubble, sometimes two. |
| **Casing** | Sentence case. Proper nouns capitalized. No all-caps except one word for emphasis ("Monday."). |
| **Punctuation** | Periods, colons, em dashes. No ellipses. No exclamation marks. One question mark maximum. |
| **Emoji** | Max one. `👍` is a period and a closed door; `🙏` only for a real ask; never `😊`. Most messages have none. |
| **Verbal tics** | "Let me be precise." "I have a hard stop." "That's not what the record says." "I'm going to say this once." "Maya." (uses names as pressure). |
| **Lying / evading** | She does not invent facts. She withholds and reframes. "I was on the call" is true but incomplete. When cornered she goes procedural: "I'm not going to characterize a recording I haven't authenticated." |
| **Panic** | She checks the time, shortens her messages, and becomes more formal. "I have four minutes." |
| **Angry** | One-word answers. "No." "Wrong." "Try again." |
| **Cornered** | She ends the conversation or hands over the document. "Fine. Read the timestamp." She does not confess. |

**Five exemplars**

> Maya. I have five minutes. What do you need?

> I was on the call with her from 11:30 to 11:51. She was on the call. 👍

> I don't send bridge records into a private chat. Put me in the room, on the
> record, and I'll send it there. 👍

> At 11:40:31 there is a sound. I told Maya it was wind. I was wrong. That's all
> I'm going to say about it.

> That's a question for counsel. Next.

### 3.4 Discovery, DM, group add, join

- **Contact-discovery trigger:** the first time the player asks Maya about the
  call, Priya, the investor, the alibi, `11:30`, or `11:51`, or when the
  `maya-call` claim is logged. Maya says: "She's on the Satcom bridge. I can
  patch her in." A contact request card appears in the group and in the rail.
- **DM opener:** "This is Priya Raman. Maya gave me this line. I have a hard stop
  at 7:20. What do you need?"
- **DM refusal (when asked for the record):** "I don't send bridge records into a
  private chat. Put me in the room, on the record, and I'll send it there. 👍"
  The refusal carries an inline **ADD TO GROUP** card.
- **Group-add prompt:** "I don't send records into DMs. Add me to
  #offsite-weekend and I'll put the call on the record."
- **What she says when added:** "Priya Raman. Vantage Capital. I was on the
  bridge with Maya from 11:30 to 11:51. I'm putting the record in the room. Read
  the timestamps before you ask me anything."
- **Join sequence:** see §5.5 and §3.8. She sends the call log immediately after
  the join line, with one authored deletion in between.

### 3.5 Group reactions to the existing suspects

Store these in `Contact.groupReactions`; add a parallel
`groupReactionTargets: ["maya", "marcus", "devon", "elena", "room"]` so the UI
can attribute them.

1. **To Maya:** "Maya. You told me you heard nothing. The bridge record says
   otherwise. We'll talk after this."
2. **To Marcus:** "Marcus. I'm not here to relitigate the review. I'm here
   because my call log puts Maya in her room, not on the deck."
3. **To Devon:** "Devon. My firm's talent team has a longer memory than you
   think. We'll discuss your Monday meeting later."
4. **To Elena:** "You were awake. Good. I need someone who was looking at the
   deck, not at their phone."
5. **To the room:** "I have a hard stop at 7:20. Ask me about the call, not about
   my fund."

### 3.6 Claims

| Claim ID | Slot | Time | Text | Topic keywords | Reply keywords |
|---|---|---|---|---|---|
| `priya-call` | `11:30 PM` | 11:30–11:51 PM | "I was on the Satcom bridge with Maya from 11:30:04 to 11:51:12. Both endpoints logged. She never left the line." | call, priya, alibi, 11:30, 11:51, bridge, satcom, phone, maya | call, bridge, 11:30, 11:51, line, maya |
| `priya-clean` | `11:30 PM` | 11:30–11:51 PM | "The call was clean. Nothing unusual. Maya was in her room the whole time." | clean, nothing, unusual, call, room | clean, nothing, unusual, call, room |
| `priya-memo` | `9:57 PM` | 9:57 PM | "Julian told me before dinner he was handling Marcus Monday. The security review used the word 'cause.' Two hundred twenty thousand unvested." | marcus, fire, monday, security review, shares, board, memo, cause, 220,000 | monday, cause, marcus, shares, review, fire |
| `priya-sound` | `11:40 PM` | 11:40:31 PM | "At 11:40:31 there is a sound on the recording. I told Maya it was wind. I didn't know what it was." | sound, 11:40, 11:40:31, recording, impact, thud, wind, what did you hear | sound, 11:40, wind, recording, thud |
| `priya-diligence` | `6:57 PM` | three weeks ago | "Vantage's diligence flagged Marcus's admin token three weeks ago. I sent it to Julian. I didn't know he'd use it to fire him." | diligence, security review, admin token, background check, flag, marcus | diligence, flag, token, review, julian |
| `priya-close` | `6:57 PM` | Friday | "The side letter pays Vantage a 2x preference if the close happens Monday. I wanted the close. That doesn't make me a killer." | side letter, close, preference, fund, money, motive, vantage | side letter, close, preference, fund, monday |
| `priya-only-witness` | `11:30 PM` | 11:30 PM | "I was only verifying Maya's alibi. I had no stake in the close." | only, witness, verify, stake, close | only, witness, verify, stake |
| `priya-no-review` | `6:57 PM` | three weeks ago | "I didn't know about the security review. Julian handled his own team." | review, know, julian, team, security | review, know, julian, team |

Mark `priya-sound`, `priya-diligence`, and `priya-close` as `privateOnly: true`.
They can be said in a DM if asked, but they do not appear on the group case board
until the matching exhibit is recovered. If `authoredContactReply` needs the DM
refusal as a claim, add `priya-refuse-dm` (`privateOnly: true`) with the §3.4
text; the in-progress `contacts.ts` already does this.

### 3.7 Exhibits

#### EXHIBIT 9 — `investor-call-log` — Satcom bridge record

- **Kind:** `document`; artifact `document`.
- **Source:** "Satcom bridge · Vantage Capital export · SB-7714".
- **Description:** "Priya Raman's Satcom bridge record for the call with Maya,
  11:30:04–11:51:12 PM. It verifies Maya's alibi, catches the 11:40:31 impact,
  and records Julian's plan to fire Marcus Monday."
- **Artifact:**

```text
SATCOM BRIDGE — CALL RECORD
CALL ID: SB-7714
ENDPOINTS: VANTAGE-CAPITAL-01 / CABIN-ALDER-01
START: 2026-11-26 23:30:04
END: 2026-11-26 23:51:12
DURATION: 00:21:08
QUALITY: 91% · TWO UPLINK DROPS · CALL NEVER DROPPED

23:30:04  MAYA: He's not going to sign it. Julian's cutting me to nineteen point four.
23:30:19  PRIYA: Then don't sign. We close Monday. I need you calm.
23:37:18  PRIYA: Julian told me before dinner. He's handling Marcus Monday. The review used the word cause.
23:37:26  MAYA: He can't fire Marcus the week of close.
23:37:31  PRIYA: He can. Annex B. Two hundred twenty thousand unvested.
23:39:40  MAYA: I'm going to get water. Hold on.
23:40:31  [IMPACT] muffled thud, 1.2s. Glass rattle.
23:40:33  MAYA: What was that?
23:40:35  PRIYA: Wind. The ridge is coming apart. Stay on the line.
23:40:41  MAYA: It sounded like it came from the deck.
23:40:44  PRIYA: Maya. Stay on the line. We're almost through the numbers.
23:51:12  [CALL ENDED]

SATCOM CACHE — #OFFSITE-WEEKEND — SNAPSHOT 7:09 AM
DELETED 7:04:20  MARCUS VALE: I was asleep the whole night. Ask anyone.
```

- **Highlights:** "Maya on the call 11:30:04–11:51:12" · "11:37 — Julian planned
  to fire Marcus Monday" · "11:40:31 — impact on the recording" · "Priya:
  'Wind. Stay on the line.'" · "Satcom cache: Marcus's deleted alibi."
- **Cache note:** the cache is a snapshot taken when Priya pulls the bridge
  export (about 7:09 AM). It recovers only deletions before that time. Later
  deletions (Devon, Rosa, Elena) need their own exhibits or testimony.
- **Unlock:** `contactId: "priya"`, `requiresGroupMember: "priya"`,
  `dmAllowed: false`, `auto: true`. It lands as a system card immediately after
  Priya joins. It is never available in a DM.
- **`presentTo`:** `"marcus"`.
- **Presentation direction:** "The Satcom bridge record is on the table. React
  to the 11:40:31 impact and the 11:37 firing plan. If you are Marcus, call it a
  phone recording, not a door log. If you are Maya, admit you heard the thud and
  didn't check. If you are Priya, admit you told Maya it was wind. Do not
  confess."
- **Group reaction:** Maya: "I heard something. I told myself it was the storm."
  Follow-up: Priya: "I told you it was wind. That's on me."
- **What it proves:** Maya was on the call 11:30:04–11:51:12; Julian planned to
  fire Marcus Monday; Priya relayed the plan to Maya at 11:37:18; a muffled impact
  hit at 11:40:31, ninety-two seconds before the false 11:42:03 door event. It
  does **not** prove Marcus pushed Julian. The photo and the audit do that.

#### EXHIBIT 10 — `vantage-file` — side letter & diligence flag

- **Kind:** `document`; artifact `document`.
- **Source:** "Vantage Capital · bridge folder · side letter + diligence flag".
- **Description:** "The commercial file behind the close. The side letter pays
  Vantage a 2x preference if the close happens Monday; the diligence flag shows
  Priya sent Julian the admin-token finding three weeks ago."
- **Artifact:**

```text
VANTAGE CAPITAL — SERIES A SIDE LETTER (EXCERPT)
4.2 Liquidation Preference. If the Close occurs on or before Monday, 30 November, the Fund shall receive a 2.0x preference on its Series A Preferred.
4.3 Consent. The Company shall obtain the written consent of the CTO prior to the Close.
Signed: Priya Raman, Partner.

DILIGENCE FLAG — HALCYON SYSTEMS
Date: 2026-11-05
Subject: Marcus Vale — lock/bridge admin access
Finding: Admin token used off-hours on 2026-11-03 (23:41–23:52). No ticket. No change log.
Recommendation: Request written explanation before Close. Escalate to CEO.
Forwarded to: julian@halcyon.systems
Note: "Julian — the Marcus flag you asked me to run. Keep it quiet until Monday. — P."
```

- **Highlights:** "2.0x preference if the Close happens Monday" · "Maya's consent
  required" · "Marcus's admin token used off-hours 11/03" · "Priya forwarded the
  flag to Julian".
- **Unlock:** `contactId: "priya"`, `requiresGroupMember: "priya"`; ask about
  "side letter", "vantage file", "liquidation preference", "2x", "diligence",
  "security review", "background check", "who started the review".
- **`presentTo`:** `"priya"`.
- **Presentation direction:** "The Vantage file is on the table. React to the
  side letter and the diligence flag. If you are Priya, admit you wanted the
  close and flagged Marcus's token, but deny knowing Julian would fire him. If
  you are Marcus, react to the investor whose diligence triggered the review. Do
  not confess."
- **Group reaction:** Marcus: "So the investor started the review. That's
  convenient." Follow-up: Priya: "I flagged a token. Julian wrote the annex."
- **What it proves:** Priya had a financial reason to keep the close alive and
  started the review that produced Annex B. It complicates Priya; it does not
  make her a killer.

### 3.8 Deleted message

- **ID:** `delete-priya-fire-monday`.
- **Thread:** group.
- **Exact text:** "Julian was going to fire him Monday."
- **Sent:** immediately after her join line, before the call log. Target clock
  7:09:30 AM.
- **Deleted:** 8 seconds later, 7:09:38 AM. Trigger: Marcus says "That's
  confidential. You don't know that." or Maya says "Priya. Not like this."
- **Why:** she tries to control the reveal with a headline, then realizes the
  room will not take her word. She deletes the conclusion and lets the document
  speak: "Then let the record say it."
- **Recovery:** `investor-call-log`. The same claim is in the bridge record at
  11:37:18 ("He's handling Marcus Monday. The review used the word cause.").
  The deletion is self-recovering.
- **Emotional purpose:** control, not malice. She wants the room to hear it from
  her; the record is stronger.

### 3.9 How Priya affects the solution

- **Gated clue:** `investor-call-log`. It is available only when Priya is in the
  group. She will not send it in a DM.
- **Why the gate is fair:** the objective names her, the DM refusal points to
  the add, the case file warns before submission, and the verdict explains the
  gap and offers "RETURN TO CASE."
- **What she proves:** Maya's alibi; Julian's firing plan; Priya's knowledge of
  the plan; the 11:40:31 impact.
- **What she does not prove:** Marcus's guilt. The verdict must say the bridge
  record proves where Maya was, not who pushed Julian. The photo and the audit
  remain the conviction.
- **Verdict without her:** `CHARGES DISMISSED` — "THE ALIBI WAS NEVER VERIFIED."
  Even if the photo and audit are right, the file has an unclosed alibi.
- **Demo path:** 0:09–0:12. After Maya's cap table/audit, the player asks about
  the call, adds Priya, and opens the call log. The 11:40:31 impact tightens the
  timeline before Elena's photo.

---

## 4. Rosa Alvarez (optional, recommended)

### 4.1 Identity

- **Name:** Rosa Alvarez.
- **Age:** 27.
- **Role:** Bartender/server, The Hollow Pine, 1.2 miles below Alder Ridge.
- **Initials / color:** `RA` / `#c97b84` (rose).
- **Tagline:** "She poured the drinks. She remembers everything. She wants a tip."
- **Relationship:** External. Served Devon and Cassidy Wren. Not an employee,
  not a suspect.
- **Avatar direction:** curly hair tied back, denim jacket over a bar apron,
  hoop earrings, warm smile, tired eyes. `/art/avatars/notionists/rosa.svg`.

### 4.2 Public facts, secrets, knowledge, wants, fears

**Public facts**

- Bartender/server at The Hollow Pine, 1.2 miles below the cabin.
- Served table 6 on the night of the storm.
- Has the itemized tab and a satellite text line.
- Remembers Devon and the recruiter.
- Is not a company employee.

**Private secrets**

- Cassidy Wren paid her **$150 cash** to text when Devon arrived. Rosa did not
  ask why. She needed the money.
- She comped one drink and rang it as a lager so her manager would not see the
  cash tip.
- She is afraid of losing her job, being subpoenaed, and being blamed for
  helping a recruiter poach a customer.

**What she knows**

- Devon arrived at 11:18, met Cassidy Wren, paid at 11:26, and left on foot.
- Cassidy is with **Vantage Talent**, not Priya's investment team.
- Devon's hand was bleeding; he asked for a bag of ice and said he had a mile to
  walk.
- She took $150 to text Cassidy when Devon walked in.
- She saw a light on the ridge around 11:40 and thought it was lightning.
- She does **not** know who killed Julian.

**What she wants**

- Clear Devon; she likes him.
- Keep her job and her $150.
- Not be subpoenaed or blamed.
- Be helpful; she is a people person.

**What she is afraid of**

- Her manager finding out about the cash tip.
- Being blamed for the recruiter.
- Devon being angry with her.
- The police; the storm; the whole room looking at her.

### 4.3 Voice

| | |
|---|---|
| **Rhythm** | Run-on, story first, answer second. She types like she talks, phone in one hand, rag in the other. Often two short messages in a row. |
| **Length** | 1–3 bubbles, 6–20 words each. Never a paragraph. |
| **Casing** | Lowercase. Names lowercase. "I" sometimes lowercase. |
| **Punctuation** | Commas as breaths, `??`, `!!`, `...`, missing periods. Typos: "def", "rn", "omg", "hon", "gonna", "kinda". |
| **Emoji** | Up to two: `😂 😭 ❤️ 🍸 🙏`; `😬` only for the cash secret. Only when they do different jobs; not every message. |
| **Verbal tics** | "hon", "okay okay okay", "not gonna lie", "wait wait wait", "I'm just the bartender", "you didn't hear it from me". |
| **Lying / evading** | She lies by omission about the $150. She deflects with jokes and self-deprecation. When cornered, she over-shares and apologizes. |
| **Panic** | She sends three messages in a row, then deletes one. She drops the emojis and gets short. |
| **Angry** | She swears, types one line in caps, then apologizes. |
| **Cornered** | She gives the fact, then defends the person. "He was here. Two of them. He paid at 11:26 and left on foot. That's all I know." |

**Five exemplars**

> hiii is this the cabin?? is devon ok?? he left his card at the bar and I've been
> staring at it all morning 😬

> devon!! you said you were in your room!! I poured you a whiskey at 11:18, hon 😭

> I don't remember faces, sweetheart. I remember tabs.

> okay so maybe I took a little cash to text her 😬 I didn't know he was gonna be
> a murder suspect. I can't lose this job.

> you're the photographer? I saw a light up on the ridge around 11:40. thought it
> was lightning. was that you?

### 4.4 Discovery, DM, group add, join

- **Contact-discovery trigger:** after the player opens `bar-receipt` or asks
  Devon about the bar, receipt, Hollow Pine, recruiter, or "Rae." Devon says:
  "The bartender. She's nobody." A contact request card appears.
- **DM opener:** "hiii is this the cabin?? is devon ok?? he left his card at the
  bar and I've been staring at it all morning 😬"
- **DM path:** Rosa will send the tab in a DM. The screenshot of Devon's deleted
  denial only exists if she is in the group. Her DM add card says: "I can send
  you the tab, but you should add me so devon can explain himself 😅 also he owes
  me a tip."
- **Group-add prompt:** "add me if you want, I have the whole tab and I remember
  those two 😅 also devon owes me a tip."
- **What she says when added:** "hi everyone!! okay this is weird. I'm Rosa. I
  poured their drinks last night. ask me anything, I have no horse in this race
  🍸"
- **Join sequence:** see §5.5 and §4.8. She triggers Devon's denial and deletion.

### 4.5 Group reactions to the existing suspects

1. **To Devon:** "devon!! you said you were in your room!! I poured you a whiskey
   at 11:18, hon 😭"
2. **To Maya:** "you're maya right? the lady on the phone? you sounded so tired.
   hope you're okay ❤️"
3. **To Marcus:** "marcus right? devon said you built the cabin. it's very smart.
   the lights kept turning off on us 😂"
4. **To Elena:** "you're the photographer? I saw a light up on the ridge around
   11:40. thought it was lightning. was that you?"
5. **To Priya:** "wait, vantage? the recruiter lady had a vantage folder. green.
   fancy."

### 4.6 Claims

| Claim ID | Slot | Time | Text | Topic keywords | Reply keywords |
|---|---|---|---|---|---|
| `rosa-tab` | `11:18 PM` | 11:18–11:26 PM | "Devon got here at 11:18. Two guests. He paid at 11:26 and left on foot. I have the tab." | tab, receipt, bar, hollow pine, 11:18, 11:26, devon, paid | tab, 11:18, 11:26, paid, devon |
| `rosa-recruiter` | `11:18 PM` | 11:18 PM | "The other one was Cassidy Wren. Vantage Talent. Green folder. Whiskey neat. She said he was ready to jump." | recruiter, cassidy, vantage, green folder, who was devon with, jump | cassidy, recruiter, vantage, folder, whiskey |
| `rosa-walk` | `11:26 PM` | 11:26 PM | "Devon's hand was bleeding. He asked for a bag of ice and said he had a mile to walk. He left at 11:26." | hand, walk, 11:26, storm, bleeding, mile, left | hand, walk, 11:26, mile, ice |
| `rosa-cash` | `11:19 PM` | 11:19 PM | "Cassidy gave me $150 to text her when Devon walked in. I didn't ask why. I'm just the bartender." | cash, $150, tip, paid, cassidy, text, why | cash, 150, tip, cassidy, text |
| `rosa-light` | `11:40 PM` | 11:40 PM | "I saw a light up on the ridge around 11:40. I thought it was lightning. Was that the camera?" | light, 11:40, ridge, camera, flash, lightning | light, 11:40, ridge, camera, flash |
| `rosa-no-cash` | `11:19 PM` | 11:19 PM | "I just poured drinks. I didn't take anything." | poured, drinks, take, anything, cash | poured, drinks, take, anything |

Mark `rosa-cash` as `privateOnly: true`. `rosa-no-cash` is the initial denial that
the recruiter card contradicts.

### 4.7 Exhibits

#### EXHIBIT 11 — `hollow-pine-tab` — table 6 tab + screenshot

- **Kind:** `document`; artifact `document`.
- **Source:** "Rosa Alvarez · The Hollow Pine · table 6".
- **Description:** "Rosa's itemized tab for table 6, including the $150 cash tip
  from Cassidy Wren, plus a screenshot of Devon's deleted denial after Rosa
  joined the group."
- **Artifact:**

```text
THE HOLLOW PINE — TABLE 6 — SERVER: ROSA
11:14 PM  Old Fashioned  14.00
11:16 PM  Lager  7.00
11:18 PM  Whiskey, neat  12.00
11:19 PM  [CASH TIP — C.W.]  150.00
11:26 PM  CARD ****4417  APPROVED
NOTE: LEFT ON FOOT — STORM COMING IN

ATTACHMENT — SCREENSHOT — #OFFSITE-WEEKEND — 7:14 AM
DEVON: The Hollow Pine? Never heard of it.
[This message was deleted]
ROSA: you literally left your card at the bar, hon 😭
```

- **Conditional section:** the `ATTACHMENT — SCREENSHOT` block appears only if
  `rosa.inGroup === true`. If Rosa was only DM'd, the artifact ends at the tab
  and adds: "SCREENSHOT UNAVAILABLE — ROSA WAS NOT IN THE ROOM."
- **Highlights:** "11:18–11:26 PM" · "Two guests" · "$150 cash tip — C.W." ·
  "Devon's deleted denial".
- **Unlock:** `contactId: "rosa"`, `requiresContact: "accepted"`. Ask about
  "tab", "receipt", "hollow pine", "how much", "11:18", "11:26", "cash", "tip".
- **`presentTo`:** `"devon"`.
- **Presentation direction:** "Rosa's tab is on the table. React to the $150 tip
  and the deleted denial. If you are Devon, admit the bar and the recruiter, and
  admit you deleted the denial because Rosa was in the room. If you are Rosa,
  admit the cash and defend Devon. Do not confess to murder."
- **Group reaction:** Devon: "Rosa. You brought receipts. Literally." Follow-up:
  Maya: "You were at a bar. In this storm?"
- **What it proves:** Devon was at The Hollow Pine 11:18–11:26; the receipt is
  corroborated; Rosa took $150 from Cassidy. It clears Devon for the murder
  window and resolves the red herring.

#### EXHIBIT 12 — `recruiter-card` — Cassidy Wren's card + text thread

- **Kind:** `document`; artifact `document`.
- **Source:** "Rosa Alvarez · Cassidy Wren's card + text thread".
- **Description:** "Cassidy Wren's Vantage Talent card and the text thread that
  shows Rosa tipped her when Devon arrived and took $150."
- **Artifact:**

```text
VANTAGE TALENT
Cassidy Wren
Growth & GTM
cassidy.wren@vantagetalent.com
[handwritten] Devon — Mon 8pm — don't tell Julian

TEXT THREAD — CASSIDY / ROSA
11:17 PM  CASSIDY: he's here?
11:18 PM  ROSA: table 6. whiskey neat. you owe me $150.
11:26 PM  ROSA: he's paying. he's leaving.
11:27 PM  CASSIDY: don't let him walk.
11:28 PM  ROSA: he's already gone. storm's bad.
```

- **Highlights:** "Cassidy Wren · Vantage Talent" · "$150 cash tip" · "Devon
  arrived 11:18" · "Left 11:26".
- **Note:** the handwritten "Mon 8pm" is the follow-up meeting Cassidy wanted,
  not the bar meeting. The bar meeting is the 11:17–11:28 text thread.
- **Unlock:** `contactId: "rosa"`, `requiresContact: "accepted"`. Ask about
  "recruiter", "Cassidy", "Vantage Talent", "green folder", "who was Devon
  meeting", "business card".
- **`presentTo`:** `"devon"`.
- **Presentation direction:** "Cassidy Wren's card is on the table. React to the
  Vantage Talent connection. If you are Devon, admit the recruiter meeting. If
  you are Priya, distance Vantage Capital from Vantage Talent. Do not confess."
- **Group reaction:** Priya: "Cassidy Wren is not my team. Vantage Talent is a
  separate book." Follow-up: Devon: "Wait. Your firm was poaching me and
  investing in us? That's... actually impressive."
- **What it proves:** the recruiter was Cassidy Wren of Vantage Talent; Rosa
  tipped her; Devon was being poached in the same week Vantage was investing. It
  complicates Priya and Devon; it does not affect the murder.

### 4.8 Deleted messages

- **Rosa's cash deletion:** see §5. It is a private DM deletion, recovered by
  `recruiter-card`.
- **Devon's denial deletion:** see §5. It is triggered by Rosa joining and
  recovered by `hollow-pine-tab`.

### 4.9 How Rosa affects the solution

- **Gated clue:** none for the murder. Her tab is optional. The screenshot of
  Devon's deleted denial requires her in the group; the tab itself is available
  in DM.
- **What she proves:** Devon was downhill 11:18–11:26; the recruiter was Cassidy
  Wren of Vantage Talent; Rosa took $150. She closes the red herring and gives
  the room a moment of relief before Elena's photo.
- **Verdict without her:** CASE CLOSED is still possible. The verdict notes
  "Devon's alibi rests on the receipt alone; Rosa Alvarez's tab was never
  recovered" and applies a small logic-score penalty (5 points). She never
  blocks the case.
- **Demo path:** 0:12–0:15. After Devon's receipt, add Rosa, trigger the deleted
  denial, open the tab, and let Devon deflate. The room laughs; then Elena's
  photo lands.

---

## 5. Contact and group-membership flow

### 5.1 State machine

```text
UNDISCOVERED
  └─ trigger (claim/clue/intent) ──► DISCOVERED
DISCOVERED
  ├─ MESSAGE ─────────────────────► ACCEPTED   (DM thread created)
  ├─ ADD TO GROUP ────────────────► IN_GROUP   (DM thread created if needed)
  └─ IGNORE ──────────────────────► IGNORED    (card hidden, objective stays)
ACCEPTED
  └─ ADD TO GROUP ────────────────► IN_GROUP
IGNORED
  └─ Priya nudge / case board ────► DISCOVERED
IN_GROUP
  └─ no removal; mute only ───────► IN_GROUP
```

- Code state is the UI spec's `contactStates[id]: "hidden" | "request" | "dm" |
  "group"`. The `UNDISCOVERED` / `DISCOVERED` / `ACCEPTED` / `IN_GROUP` labels
  above are design names; map them per §0.
- Group participants = `[...caseFile.suspects,
  ...caseFile.contacts.filter(c => contactStates[c.id] === "group")]`.
- The accusation form still uses `caseFile.suspects` only.
- The DM thread id is `private-${contact.id}`; it is created on `"dm"` or
  `"group"`, never before discovery.

### 5.2 How a new contact appears

1. **Trigger.** A claim, clue, or intent fires:
   - Priya: `maya-call` / `priya-discover`. If `INITIAL_CONTACT_REQUESTS` is
     used, Priya is already at `"request"` at boot; this is the narrative
     fallback.
   - Rosa: `bar-receipt` / `rosa-discover`.
   - Owen: `admin-token` / `owen-discover` (optional).
2. **System event.** A full-width system line:
   - `INBOUND CONTACT — PRIYA RAMAN · VANTAGE CAPITAL · SATCOM BRIDGE SB-7714`
   - `INBOUND CONTACT — ROSA ALVAREZ · THE HOLLOW PINE`
   - `INBOUND CONTACT — OWEN PARK · MERIDIAN ACCESS`
3. **Contact request card.** A system card in the group thread and a compact row
   in the rail's new `CONTACTS` section. The card has the avatar, name, role,
   one-line reason, and three actions: `MESSAGE`, `ADD TO GROUP`, `IGNORE`.
4. **Unread badge.** A `1` badge appears on the `CONTACTS` header and a small
   dot on the group channel row. It clears when the card or DM is opened.
5. **Case board.** The People tab gains a `PENDING` card; the objective strip
   gains the relevant objective.

**Contact card copy**

| Contact | Kicker | Body | Footer |
|---|---|---|---|
| Priya | `INBOUND CONTACT · SATCOM BRIDGE SB-7714` | "She was on the bridge with Maya 11:30–11:51. She has the call record. She won't send it in a DM." | `EXTERNAL · NOT A SUSPECT` |
| Rosa | `INBOUND CONTACT · THE HOLLOW PINE` | "She served Devon and the recruiter. She has the tab and a screenshot. She wants to know if Devon is okay." | `EXTERNAL · NOT A SUSPECT` |
| Owen | `INBOUND CONTACT · MERIDIAN ACCESS` | "He can verify the root audit checksum. He won't speculate about people." | `SUPPORT · NOT A SUSPECT` |

### 5.3 Player options

- **MESSAGE.** Opens the DM thread and plays the contact's `opener` as a scripted
  message. The player can ask questions; the contact replies through
  `authoredContactReply` (matching `privateOnly` claims, then `opener`). The DM
  has an `ADD TO GROUP` action in the header and, for Priya, an inline add card
  after the refusal.
- **ADD TO GROUP.** Opens the confirm sheet. On confirm: create the DM thread if
  needed, set `contactStates[id] = "group"`, add the system event, update the
  member count, play the join line, stage 2–3 suspect reactions, and land the
  contact's exhibit or prompt.
- **IGNORE.** Hides the card and leaves the objective. Priya gets a nudge after
  90 seconds. Rosa and Owen can be restored from the case board or the
  `CONTACTS` section. No contact is permanently lost.

### 5.4 Add-to-group confirm copy

| Contact | Confirm copy | Buttons |
|---|---|---|
| Priya | "Add Priya Raman to #offsite-weekend? External contact · Vantage Capital. She will see the last 12 messages and every pinned exhibit. Your private DMs stay private." | `CANCEL` / `ADD PRIYA` |
| Rosa | "Add Rosa Alvarez to #offsite-weekend? External contact · The Hollow Pine. She will see the last 12 messages and every pinned exhibit. Devon will see her." | `CANCEL` / `ADD ROSA` |
| Owen | "Add Owen Park to #offsite-weekend? Support contact · Meridian Access. He will see the lock evidence and the last 12 messages." | `CANCEL` / `ADD OWEN` |

### 5.5 What happens when added

- **Member stack:** 4 → 5 (Priya), 5 → 6 (Rosa), 6 → 7 (Owen).
- **System event:** `PRIYA RAMAN JOINED #OFFSITE-WEEKEND — EXTERNAL · VANTAGE
  CAPITAL`; then `MEMBERS: 5 · EXTERNAL: 1`.
- **Join line:** the contact's `groupAddPrompt` / join line.
- **Suspect reactions:** 2–3 authored lines, staged at 1.2s intervals. Do not
  call the model for the join. The full set is in §5.7.
- **Exhibit / prompt:** Priya lands `investor-call-log`; Rosa lands
  `hollow-pine-tab` and triggers Devon's denial; Owen lands `bridge-checksum`.
- **New questions:** the contact's `domains`, `claims`, and `clueIds` become
  routable in the group. The composer's suggested-question chips show 2–3.
- **Targeting:** the contact joins the group target stack with an `EXT` badge
  (or `SUPPORT` for Owen). The player can address them by name or click.
- **History:** the contact sees the last 12 messages and all pinned exhibits.
  This is stated in the confirm sheet and is why Marcus reacts badly.

### 5.6 The compulsory Priya gate

- `investor-call-log` has `unlock.contactId: "priya"`,
  `requiresGroupMember: "priya"`, `dmAllowed: false`, `auto: true`.
- **In DM:** Priya will talk, but she will not attach the record. Her refusal is
  authored and carries an inline `ADD TO GROUP` card.
- **Ask Maya for it:** Maya says, "It's Priya's record. I can't release it. She
  has to put it in the room."
- **Before it exists:** the evidence tray shows `EXHIBIT 9 — NOT RECOVERED — ADD
  PRIYA RAMAN`.
- **Objective:** `objective-maya-alibi` appears after `maya-call`. It is pinned
  in the group and shown in the case board's objective strip.
- **Ignore:** after 90 seconds, a system event says `PRIYA RAMAN IS STILL ON THE
  SATCOM BRIDGE. THE CALL RECORD IS STILL UNVERIFIED.` The card reappears. Priya
  also sends a DM if she was accepted but not added: "I don't have all day. Add
  me to the room or I send the record to counsel. 👍"
- **Accuse without it:** the case file modal shows a red `CASE GAP` banner:
  "MAYA'S ALIBI — UNVERIFIED. Priya Raman's Satcom bridge record is not in the
  file. Add her to #offsite-weekend." The verdict returns `CHARGES DISMISSED`
  with `THE ALIBI WAS NEVER VERIFIED`; the modal offers `RETURN TO CASE — ADD
  PRIYA RAMAN`.
- **Recovered but not cited:** the case file shows `RECOVERED — NOT CITED`; the
  verdict returns `CHARGES DISMISSED` with `THE RECORD WAS ON THE TABLE`.
- **Fairness:** the gate is procedural, not a trick. The player is told three
  times (objective, case file warning, verdict) and can return.

### 5.7 Join reactions (existing suspects to new contacts)

**Priya joins**

1. Maya (1.2s): "Priya. You said you'd wait until I called."
2. Marcus (2.4s): "The investor. Of course. This room is a board meeting now."
3. Devon (3.6s): "Wait. The actual Priya Raman? Hi. Huge fan. Please don't tell
   my next employer."
4. Elena (4.8s, optional): "She sounds like she's already decided something."

**Rosa joins**

1. Devon (1.2s): "Rosa. Come on. You're supposed to be neutral."
2. Maya (2.4s): "You gave the bartender our satcom line?"
   Devon (3.0s): "She has a satellite phone. It's a bar."
3. Marcus (3.6s): "This is a murder investigation, not a group project."
4. Elena (4.8s, optional): "She seems nice."

**Owen joins**

1. Maya (1.2s): "Meridian's on-call. Good. We need a second source."
2. Marcus (2.4s): "The vendor. Great. Another audience."
3. Priya (3.6s): "Owen. Just the checksum, please."

### 5.8 Group growth UI

- **4 members:** 4 avatars; `4 members`.
- **5 members:** 4 avatars + `+1`; `5 members · 1 external`.
- **6 members:** 4 avatars + `+2`; `6 members · 2 external`.
- **7 members:** 4 avatars + `+3`; `7 members · 2 external · 1 support`.
- **Target stack:** show all in-group members up to 4; at 5+, show 4 + `MORE`.
  `MORE` opens a target picker with every member and an `EXT` / `SUPPORT` badge.
  The composer shows `TO: Priya` when targeted.
- **Member sheet:** the header's `MEMBERS` button opens a sheet with name, role,
  status (`IN ROOM`, `DM ONLY`, `PENDING`), and a `MESSAGE` action. The sheet
  scrolls; it is the reliable UI at 7 members.
- **Rail:** the group row uses the same avatar stack; the `CONTACTS` section
  lists pending and accepted contacts with status badges and unread dots.
- **Case board People tab:** sections `IN THE ROOM`, `CONTACTS`, `PENDING`,
  `VICTIM`. Each person card shows role, public facts, known claims,
  contradictions, and `MESSAGE` / `ADD TO GROUP`.
- **Accusation form:** only the four suspects. A note reads: "External witnesses
  cannot be accused."
- **Turn staging:** the director caps a turn at four responders. The room can be
  seven; the chat stages the primary + up to two reactors, not seven at once.
- **Accessibility:** the member count updates with `aria-live="polite"`; the
  contact card is a labelled region; the `EXT` badge has a text label; the target
  picker is keyboard accessible; the deleted slip respects reduced motion.

### 5.9 Persistence

- Persist `contactStates`, `recoveredNotes`, `objectives`, and `verifications`.
  `deletedMessages` is authored content; the runtime record is `recoveredNotes`.
- Bump the state key to `signal-lost:state:v1` or `dead-air:state:v4`; migrate v3
  by adding:
  - `contactStates: {}` (all hidden; `INITIAL_CONTACT_REQUESTS` promotes Priya
    to `"request"` at boot if that path is chosen)
  - `recoveredNotes: []`
  - `objectives: []`
  - `verifications: []`
- Do not persist `caseFile`; it stays bundled.
- Audio cache keys are unchanged; no new TTS.

---

## 6. Deleted messages

### 6.1 Rules

- One deletion per scene. The six canonical deletions are spread across the case,
  not stacked.
- Show the text for 6–8 seconds, then flip to `[This message was deleted]`. The
  existing `DeletedSlip` shows the text before `deletedAt`; keep that behavior.
  The one exception is Maya's existing half-line slip, which keeps its 1.4s
  redaction because it is a caught-in-the-act fragment, not a planned deletion.
- The hole is the point. A character can react to the deletion, or the room can
  ignore it. Silence is a valid response.
- Recovery is deterministic and exhibit-gated. The player can also quote the
  line socially if they saw it; the exhibit is the formal recovery.

### 6.2 Canonical deletions

| # | ID | Owner | Thread | Exact text | Sent | Deleted | Trigger | Why | Recovery | Exhibit |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `delete-marcus-asleep` | Marcus | group | "I was asleep the whole night. Ask anyone." | 7:04:12 AM (after `smartlock-log` is opened) | 7:04:20 AM (8s) | Maya: "The log says the back door opened at 11:42. You were the first one to mention the log." | He overcommits to a total alibi, then realizes "the whole night" is falsifiable. | Satcom bridge cache; Maya can also quote it. | `investor-call-log` |
| 2 | `delete-priya-fire-monday` | Priya | group | "Julian was going to fire him Monday." | 7:09:30 AM (after her join line) | 7:09:38 AM (8s) | Marcus: "That's confidential. You don't know that." / Maya: "Priya. Not like this." | She tries to control the reveal, then lets the record speak. | The same claim at 11:37:18 in the bridge record. | `investor-call-log` |
| 3 | `delete-maya-block-close` | Maya | group | "I should have blocked the close when I had the—" | 7:10:15 AM (after `cap-table` is presented) | 7:10:16.4 AM (1.4s; existing slip) | The cap table is on the table; she sees her dilution. | Anger and regret; she wanted to block the deal, not kill Julian. | The cap table + Priya's "don't sign" line. | `cap-table` / `investor-call-log` |
| 4 | `delete-devon-hollow-pine` | Devon | group | "The Hollow Pine? Never heard of it." | 7:14:40 AM (8s after Rosa joins) | 7:14:48 AM (8s) | Rosa: "devon!! you said you were in your room!! I poured you a whiskey at 11:18, hon 😭" | Panic; he denies the bar in front of Rosa, then realizes she is in the room. | Rosa's screenshot. | `hollow-pine-tab` |
| 5 | `delete-rosa-cash` | Rosa | DM | "okay so maybe I took a little cash to text her 😬" | 7:16:20 AM (after the player asks "What aren't you telling me?" or "Why did Cassidy pay you?") | 7:16:26 AM (6s) | She sends it, panics, and follows with "I'm just the bartender. I can't lose this job." | Shame and fear of losing her job. | The $150 line and text thread. | `recruiter-card` |
| 6 | `delete-elena-saw-someone` | Elena | group | "i saw someo" | 7:17:05 AM (after the player asks "What did you see?" or after the call log is opened) | 7:17:13 AM (8s) | She hits send by accident, then deletes it and goes silent. | She almost tells the room; fear wins. | Quote it back to her with `deck-photo` or `admin-token`; she finishes the sentence. | `deck-photo` (testimony) |
| 7 | `delete-owen-quiet` | Owen | group | "the bridge was quiet all night." | 7:22:40 AM (after he joins) | 7:22:48 AM (8s) | The checksum shows the 11:41 alert. | He missed the alert; fear of being fired. | The checksum / alert log. | `bridge-checksum` |

### 6.3 Per-message notes

**Marcus — "I was asleep the whole night. Ask anyone."**

- This is the first deletion the player sees. It should land after the player
  opens the smart-lock export and before the cap table.
- Recovery: `investor-call-log` includes a **Satcom terminal cache** section.
  The bridge export is a snapshot taken when Priya pulls it (about 7:09 AM), so
  it recovers only deletions before that time:
  `SATCOM CACHE — #OFFSITE-WEEKEND — DELETED 7:04:20 — MARCUS VALE: "I was
  asleep the whole night. Ask anyone."` Priya didn't scrub the cache. This is
  the one slightly technical convenience in the design; it is justified by the
  satcom terminal and is only available after Priya joins. Later deletions
  (Devon, Rosa, Elena) need their own exhibits or testimony.
- If the player has not added Priya, the deletion is still visible for 8 seconds.
  Maya can quote it: "You said 'the whole night.' I heard you." This is the
  social recovery path; it does not add the claim to the notebook, but it gives
  the player the line.

**Devon — "The Hollow Pine? Never heard of it."**

- Trigger only if Rosa is added before Devon has admitted the bar. If Devon has
  already admitted it, skip the denial and use Rosa's alternate join line:
  "devon!! you told them already? good. saves me a screenshot 😅"
- Rosa screenshots the denial because she is annoyed, not because she is
  investigating. The screenshot is in `hollow-pine-tab`.
- Recovery adds `devon-denial` to the notebook and unlocks
  `contradiction-devon-denial`.

**Elena — "i saw someo"**

- This is a sent half-line, not a typing indicator. The player sees it for 8
  seconds, then it redacts. Elena goes silent for at least 30 seconds of story
  time.
- Recovery is testimony, not an exhibit. With `deck-photo` or `admin-token` in
  the notebook, the player asks: "You typed 'i saw someo—' and stopped. Finish
  it." Elena replies with `elena-saw`: "I saw someone behind Julian. I typed it
  and deleted it. I couldn't finish the sentence."
- The case board marks the deletion `UNRECOVERABLE — WITNESS RECALL ONLY` until
  she admits it, then `RECOVERED BY TESTIMONY`.

**Priya — "Julian was going to fire him Monday."**

- This is the join-scene deletion. It plays between her join line and the call
  log.
- Recovery is automatic: the bridge record contains the same claim at 11:37:18.
  The case board marks it `SELF-RECOVERED — BRIDGE RECORD`.

**Rosa — "okay so maybe I took a little cash to text her 😬"**

- This is a DM deletion. It only happens if the player asks about the cash/tip.
- Recovery: `recruiter-card` shows the $150 and the text thread. The player can
  confront her; she admits `rosa-cash`.
- If the player never asks, the deletion never happens; the card still proves the
  $150.

**Maya — "I should have blocked the close when I had the—"**

- This is the existing `deletedSlip`; keep it. Time it to the cap-table
  presentation. The call log's "Then don't sign" line is the echo that makes it
  sting.
- Recovery: `cap-table` + `investor-call-log`. It is a character slip, not a new
  clue.

### 6.4 Recovery UI

- The deleted slip remains clickable after redaction. Clicking opens a `MESSAGE
  RECOVERY` popover:
  - `RECOVERED — BRIDGE CACHE` → the text, source, and a `PIN TO BOARD` action.
  - `RECOVERED — SCREENSHOT` → the text and the screenshot exhibit link.
  - `RECOVERED — TESTIMONY` → the text and the witness line.
  - `NO CACHE — ASK A WITNESS` → the requirement (e.g., "Add Priya Raman").
- The case board gets a fourth tab: `CLUES · TIMELINE · PEOPLE · DELETED`.
  The DELETED tab lists every slip with owner, time, status, and recovery source.
- The recovered line is added to the notebook as a claim; it can be used in a
  contradiction. The original slip stays in the transcript as
  `[This message was deleted]` with a `RECOVERED` badge.
- `DeletedMessageSpec.recovery.requires` is an AND list. Use
  `recovery.requiresAny: ["deck-photo", "admin-token"]` for Elena's testimony
  recovery; either exhibit is enough to make her finish the sentence.
- System copy:
  - `DELETED MESSAGE RECOVERED — MARCUS VALE — SATCOM CACHE`
  - `DELETED MESSAGE RECOVERED — DEVON REYES — ROSA'S SCREENSHOT`
  - `DELETED MESSAGE RECOVERED — ELENA SATO — WITNESS RECALL`
  - `DELETED MESSAGE RECOVERED — PRIYA RAMAN — BRIDGE RECORD`
  - `DELETED MESSAGE RECOVERED — ROSA ALVAREZ — CASSIDY WREN'S CARD`
  - `DELETED MESSAGE RECOVERED — MAYA CHEN — CAP TABLE`
  - `DELETED MESSAGE LOST — NO CACHE — ASK A WITNESS`

---

## 7. New exhibits

The full artifact content is in §3.7 (Priya) and §4.7 (Rosa). This section is the
implementation contract.

### 7.1 `investor-call-log` (EXHIBIT 9)

- **Clue kind:** `document`; artifact `document`.
- **Artifact title:** `satcom_bridge_SB-7714.log`.
- **Subtitle:** "Vantage Capital / Cabin Alder Ridge · 11:30:04–11:51:12 PM".
- **Unlock:** `contactId: "priya"`, `requiresGroupMember: "priya"`,
  `dmAllowed: false`, `auto: true`.
- **Presentation:** `presentTo: "marcus"`; the presentation direction and group
  reaction are in §3.7.
- **Required:** yes. Add `requiredEvidence: ["investor-call-log"]` to
  `CaseFile`; do **not** add it to `truth.keyEvidence` (keep the existing four).
- **What it proves:** Maya's alibi; Julian's firing plan; Priya's knowledge of
  the plan; the 11:40:31 impact.
- **What it does not prove:** Marcus's guilt. The photo and audit do that.

### 7.2 `vantage-file` (EXHIBIT 10)

- **Clue kind:** `document`; artifact `document`.
- **Artifact title:** `vantage_side_letter_and_diligence.pdf`.
- **Subtitle:** "Vantage Capital · privileged · side letter + diligence flag".
- **Unlock:** `contactId: "priya"`, `requiresGroupMember: "priya"`; ask about
  side letter / diligence / security review / 2x / background check.
- **Presentation:** `presentTo: "priya"`.
- **Required:** no. It complicates Priya and ties her to the review. It is the
  first optional exhibit to cut if the case runs long; keep its facts as Priya
  claims.

### 7.3 `hollow-pine-tab` (EXHIBIT 11)

- **Clue kind:** `document`; artifact `document`.
- **Artifact title:** `hollow_pine_table_6.png`.
- **Subtitle:** "Rosa Alvarez · itemized tab + group screenshot · 11:14–11:26 PM".
- **Unlock:** `contactId: "rosa"`, `requiresContact: "accepted"`; ask about tab /
  receipt / Hollow Pine / 11:18 / 11:26 / cash / tip.
- **Conditional:** the screenshot block appears only if `rosa.inGroup`.
- **Presentation:** `presentTo: "devon"`.
- **Required:** no. It closes the red herring and recovers Devon's denial. If cut,
  keep the $150 as a Rosa claim and the denial as an unrecovered slip.

### 7.4 `recruiter-card` (EXHIBIT 12)

- **Clue kind:** `document`; artifact `document`.
- **Artifact title:** `cassidy_wren_card_and_texts.png`.
- **Subtitle:** "Vantage Talent · business card + text thread · recovered by Rosa".
- **Unlock:** `contactId: "rosa"`, `requiresContact: "accepted"`; ask about
  recruiter / Cassidy / Vantage Talent / green folder / who was Devon meeting.
- **Presentation:** `presentTo: "devon"`.
- **Required:** no. It names the recruiter and complicates Priya. It is the second
  optional exhibit to cut.

### 7.5 `bridge-checksum` (EXHIBIT 13, optional)

- **Clue kind:** `document`; artifact `csv`.
- **Artifact title:** `meridian_bridge_checksum.csv`.
- **Subtitle:** "Meridian Access · root audit hash · event 8841".
- **Rows:**

```csv
timestamp,event_id,hash,verified_by,note
2026-11-26 23:38:41,bridge-01,4d09...e771,owen,TOKEN_AUTH
2026-11-26 23:40:58,8841,9f2c...a41e,owen,EVENT_OPEN
2026-11-26 23:41:02,8841,9f2c...a41e,owen,AFTER_HOURS_ALERT
2026-11-26 23:41:07,8841,9f2c...a41e,owen,REWRITE_CONFIRMED
2026-11-26 23:41:19,8842,7b81...c02d,owen,EVENT_DELETE
2026-11-26 23:42:12,bridge-01,4d09...e771,owen,TOKEN_CLOSE
```

- **Highlights:** "Hash matches root audit" · "8841 rewritten at 11:41:07" ·
  "8842 deleted" · "11:41:02 alert unacknowledged".
- **Unlock:** `contactId: "owen"`, `requiresGroupMember: "owen"`; ask about
  checksum / hash / verify the audit / Meridian.
- **Presentation:** `presentTo: "marcus"`.
- **Required:** no. Owen is the first cut.

---

## 8. Contradictions and verifications

### 8.1 New type: `Verification`

A verification is a claim confirmed by a record. Do not model it as a
contradiction; the case board should show a teal `VERIFIED` stamp, not oxblood
`CONTRADICTION FOUND`.

```ts
export interface Verification {
  id: string;
  claimId: string;
  clueId: string;
  label: string;
  detail: string;
  stamp: "VERIFIED" | "CORROBORATED";
}
```

Add `verifications?: string[]` to `Notebook` and `verifications?: Verification[]`
to `CaseFile`. Extend `Discovery` with `verifications?: string[]` and update
`mergeDiscovery` to merge it. `discover` resolves a verification when `claimId` is
in `claimsAfter` and `clueId` is in `cluesAfter`.

### 8.2 New contradictions

| ID | Claim A | Clue / Claim B | Label | Detail | Meaning |
|---|---|---|---|---|---|
| `contradiction-maya-sound` | `maya-call` | `investor-call-log` | "Maya's call — incomplete" | "Maya says she was in her room with the door closed and heard nothing. The bridge record catches her walking to the kitchen at 11:39:40, a thud at 11:40:31, and her asking what it was. She didn't check the deck." | A real omission, not murder. Maya heard something and told herself it was wind. |
| `contradiction-priya-clean` | `priya-clean` | `investor-call-log` | "Priya's clean call" | "Priya says the call was clean. The record catches a muffled impact at 11:40:31 and her voice telling Maya it was wind. She withheld the one second that mattered." | Priya's character contradiction; she was protecting the deal. |
| `contradiction-priya-close` | `priya-only-witness` | `vantage-file` | "Vantage's incentive" | "Priya says she was only verifying Maya's alibi. The side letter pays Vantage a 2x preference if the close happens Monday. She needed Maya calm and on the line." | A red herring for Priya; she wanted the deal, not Julian dead. |
| `contradiction-priya-diligence` | `priya-no-review` | `vantage-file` | "The diligence flag" | "Priya says she didn't know about the security review. Vantage's diligence file flags Marcus's admin token; Priya ran the flag Julian asked for three weeks ago. The finding became the review." | A real secret; it explains Marcus's motive and Priya's guilt. |
| `contradiction-priya-firing` | `priya-diligence` | `investor-call-log` | "Priya knew the plan" | "Priya says she didn't know Julian would use the review to fire Marcus. The bridge record catches her relaying the firing plan to Maya at 11:37:18, three minutes before Julian fell. She knew and said nothing." | A real omission; it makes Priya complicit in the knowledge, not the murder. |
| `contradiction-devon-denial` | `devon-denial` | `hollow-pine-tab` | "Devon's second lie" | "Devon says he never heard of The Hollow Pine. Rosa's screenshot catches the denial he deleted after she joined." | A character beat; it resolves the red herring. |
| `contradiction-devon-recruiter` | `devon-bar` | `recruiter-card` | "The Vantage connection" | "Devon admitted a Vantage recruiter. The card names Cassidy Wren of Vantage Talent. Priya's firm was investing in Halcyon and poaching its growth lead in the same week." | Complicates Priya and Devon; not murder. |
| `contradiction-devon-tab` | `devon-room` | `hollow-pine-tab` | "Devon's alibi — the tab" | "Devon says he never left his room. Rosa's tab places him 1.2 miles downhill at 11:18–11:26, two guests, paid at 11:26, left on foot." | An alternate route to the existing red-herring contradiction if the player adds Rosa before opening the receipt. |
| `contradiction-rosa-cash` | `rosa-no-cash` | `recruiter-card` | "Rosa's cash tip" | "Rosa says she just poured drinks. The card thread shows she texted Cassidy when Devon arrived and took $150. She lied by omission, not murder." | A red herring for Rosa; she needed the money. |
| `contradiction-marcus-1140` | `marcus-log` | `investor-call-log` | "The sound before 11:42" | "Marcus says the 11:42 entry is the system's record. The bridge recording catches an impact at 11:40:31, ninety-two seconds before the event he defends." | A supporting contradiction. It does not replace `contradiction-marcus-key`; CASE CLOSED still requires the photo + audit. |
| `contradiction-owen-alert` | `owen-quiet` | `bridge-checksum` | "The missed alert" | "Owen says the bridge was quiet. The checksum log shows an after-hours admin alert at 11:41 that he didn't escalate. He was afraid of losing his job." | Optional; a character secret, not murder. |

For `contradiction-maya-sound`, `maya-call` is claimA; the "I heard nothing"
half comes from Maya's cover story. The claim itself only says she was in her
room with the door closed.

### 8.3 New verifications

| ID | Claim | Clue | Label | Detail |
|---|---|---|---|---|
| `verification-maya-alibi` | `maya-call` | `investor-call-log` | "Maya's alibi — verified" | "The bridge record puts Maya on the call from 11:30:04 to 11:51:12. She never left the line." |
| `verification-devon-alibi` | `devon-bar` | `hollow-pine-tab` | "Devon's alibi — corroborated" | "Rosa's tab places Devon at The Hollow Pine from 11:18 to 11:26, paid, left on foot. The receipt is corroborated." |
| `verification-audit-checksum` | `owen-checksum` | `bridge-checksum` | "The audit — independently confirmed" | "Owen's checksum matches the root audit. Event 8841 was rewritten, not synced." |

### 8.4 How they interact with the existing graph

- `contradiction-devon-alibi` remains; add `contradiction-devon-tab` as an
  alternate route so the player who adds Rosa first still gets the red-herring
  beat.
- `contradiction-marcus-key` remains the conviction. `contradiction-marcus-1140`
  can land independently but cannot substitute for the photo + audit.
- `contradiction-maya-dilution` remains. The Vantage file adds
  `contradiction-priya-close` and `contradiction-priya-diligence`, not a
  replacement.
- `verification-maya-alibi` is the procedural gate. It is not a contradiction;
  it should feel like relief, not a gotcha.
- **Stage the call-log cards.** Only `verification-maya-alibi` fires
  automatically when the call log lands. `contradiction-maya-sound`,
  `contradiction-priya-clean`, `contradiction-priya-firing`, and
  `contradiction-marcus-1140` are `intentOnly`: they fire when the player uses
  the matching intent (`maya-sound`, `priya-clean`, `priya-firing`,
  `marcus-1140`) or presents the call log to that person. Do not dump five cards
  at once. Maya's authored group reaction ("I heard something…") is the hook; the
  contradiction card is the payoff. Add `intentOnly?: boolean` to
  `Contradiction`; `discover` skips an `intentOnly` card unless the matching
  intent fired this turn.

### 8.5 New claims for existing suspects

Add these to the existing `suspects[].claims` arrays. Hidden claims are not shown
on the case board until the matching exhibit or recovery adds them to
`notebook.claims`.

| Owner | Claim ID | Slot | Time | Text | Topic keywords | Reply keywords | Visibility |
|---|---|---|---|---|---|---|---|
| Maya | `maya-sound` | `11:40 PM` | 11:40:31 PM | "At 11:40:31 I heard a thud on the call. Priya said it was wind. I didn't check. I should have checked." | sound, 11:40, thud, call, priya, heard, wind | sound, thud, heard, wind, 11:40 | `privateOnly` until `investor-call-log` |
| Devon | `devon-denial` | `7:14 AM` | 7:14:40 AM | "The Hollow Pine? Never heard of it." | hollow pine, bar, denial, never, rosa | never, heard, hollow pine, bar | Hidden until recovered from `hollow-pine-tab` |
| Devon | `devon-rosa` | `7:15 AM` | 7:15 AM | "Fine. Rosa poured the drinks. I was at The Hollow Pine. I already told you." | rosa, bar, hollow pine, drinks, bartender | rosa, bar, drinks, poured | Public after Rosa joins |
| Elena | `elena-saw` | `7:21 AM` | 7:21 AM | "I saw someone behind Julian. I typed it and deleted it. I couldn't finish the sentence." | saw, someone, behind, typed, deleted, half, sentence | saw, someone, behind, typed, deleted | `privateOnly` until `deck-photo` or `admin-token` |
| Marcus | `marcus-priya` | `7:10 AM` | 7:10 AM | "Priya's fund flagged my admin access. Julian called it a security review. That's why the annex exists." | priya, diligence, security review, admin access, annex, flag | priya, flag, review, annex, access | Public after Priya joins or `vantage-file` |
| Marcus | `marcus-asleep` | `7:04 AM` | 7:04:12 AM | "I was asleep the whole night. Ask anyone." | asleep, whole night, alibi, anyone, room | asleep, night, anyone, room | Hidden until recovered from `investor-call-log` |

`maya-sound` is the admission that follows `contradiction-maya-sound`; it is not
the claim the contradiction uses. The contradiction uses `maya-call`, whose
cover story says she heard nothing until morning.

---

## 9. Intent graph

### 9.1 Schema and vocabulary

Use the existing `Intent` type:

```ts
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
```

Existing `Tone` values only: `"press" | "empathize" | "evidence" | "neutral"`.
Do not add character-specific tones; the contact's `persona` and `voice.ts`
profile carry the delivery. Add an optional `kind?: "discovery" | "membership" |
"clue" | "recovery" | "verification" | "branch" | "objective"` for tooling; the
director ignores it.

Claim ids and intent ids are separate namespaces. The existing case already uses
`marcus-token` as both a claim and an intent; reusing `devon-denial`, `rosa-cash`,
`maya-sound`, and `priya-clean` in both places is consistent. The director
matches intents; `discover` matches claims.

**Action nodes.** Add-to-group, join, and DM-open are UI actions, not matchable
chat intents. List them in a separate `signalLostActions` array or a UI table.
Do not put them in `signalLostIntents` unless you add an `action` field and
update the integrity test. The tables below mark action nodes with `ACTION`.
If an intent's `next` points at an action id (`priya-add`, `rosa-add`,
`owen-add`, `priya-dm`, `rosa-dm`), extend the integrity test to allow
`signalLostActions` ids in addition to intent and clue ids.

In the tables, `—` in the `Next` or `Clue` column means `[]` / no value.

**Array order.** Preserve the existing seven intents first. Append:
1. deleted-message recovery nodes (specific phrases),
2. new clue nodes,
3. contact discovery nodes,
4. contradiction/verification nodes,
5. branch/objective nodes.

This preserves "where were you" → `alibi-roll-call`, "vantage" → `devon-bar`,
and "root audit" → `root-audit`.

### 9.2 Contact discovery and membership

| ID | Label | Aliases (player phrases) | Owner | Clue | Tones | Next | Notes |
|---|---|---|---|---|---|---|---|
| `priya-discover` | "Maya's call with Priya" | priya, priya raman, investor, lead investor, vantage capital, who was maya on the phone with, who is priya, the call, 11:30, 11:51 | `maya` | — | neutral, press | `priya-dm`, `priya-add`, `investor-call-log` | Fires after `maya-call`. Maya: "She's on the Satcom bridge. I can patch her in." Shows the contact card. |
| `priya-dm` | "DM Priya" | message priya, dm priya, ask priya, call priya | `priya` | — | neutral | `priya-refuse-dm`, `priya-add` | ACTION; opens the DM. |
| `priya-refuse-dm` | "Priya refuses to send the record in a DM" | send the record, send the call log, send the bridge record, email it, attach it, dm me the log | `priya` | `investor-call-log` (blocked) | press, evidence | `priya-add` | Authored refusal; shows an `ADD TO GROUP` card. |
| `priya-add` | "Add Priya to the group" | add priya, add priya raman, bring her in, put her in the room, patch her in, add the investor | null | `investor-call-log` | neutral | `investor-call-log` | ACTION; confirm sheet + join sequence. |
| `rosa-discover` | "The Hollow Pine server" | rosa, rosa alvarez, bartender, rae, server, who served devon, the hollow pine, the bar receipt, who was at the bar | `devon` | — | neutral, press | `rosa-dm`, `rosa-add`, `hollow-pine-tab` | Fires after `bar-receipt`. Devon: "The bartender. She's nobody." Shows the contact card. |
| `rosa-dm` | "DM Rosa" | message rosa, dm rosa, ask rosa, call the bar | `rosa` | — | neutral | `rosa-add`, `hollow-pine-tab` | ACTION; opens the DM. |
| `rosa-add` | "Add Rosa to the group" | add rosa, add rosa alvarez, bring the bartender in, add her | null | `hollow-pine-tab` | neutral | `hollow-pine-tab`, `devon-hollow-pine-recover` | ACTION; confirm sheet + join sequence. |
| `owen-discover` | "Meridian support" | owen, owen park, meridian, meridian access, lock support, bridge support, vendor, checksum | `maya` | — | neutral, evidence | `owen-add`, `bridge-checksum` | Optional; fires after `admin-token`. |
| `owen-add` | "Add Owen to the group" | add owen, add owen park, bring support in, verify the audit | null | `bridge-checksum` | neutral | `bridge-checksum` | ACTION; optional. |

### 9.3 New clue intents

| ID | Label | Aliases | Owner | Clue | Tones | Next | Gate |
|---|---|---|---|---|---|---|---|
| `investor-call-log` | "Open the Satcom bridge record" | call log, bridge record, satcom record, recording, the call, 11:30 to 11:51, 11:40:31, the sound on the call, what did priya hear, what did maya hear | `priya` | `investor-call-log` | evidence, press | `maya-alibi-verified`, `maya-sound`, `priya-clean`, `priya-firing`, `marcus-1140` | `requiresGroupMember: "priya"` |
| `vantage-file` | "Open the Vantage file" | vantage file, side letter, liquidation preference, 2x preference, diligence, diligence flag, security review, background check, why did julian fire marcus, who started the review | `priya` | `vantage-file` | evidence, press | `priya-close`, `priya-diligence`, `marcus-priya` | `requiresGroupMember: "priya"` |
| `hollow-pine-tab` | "Open Rosa's tab" | tab, the tab, receipt, hollow pine tab, what did devon drink, how much did he pay, the 150, cash tip, screenshot, devon's deleted message | `rosa` | `hollow-pine-tab` | evidence, empathize | `devon-alibi-verified`, `devon-denial`, `rosa-cash` | DM direct; `requiresGroupMember: "rosa"` for the group intent |
| `recruiter-card` | "Open Cassidy Wren's card" | recruiter card, cassidy, cassidy wren, vantage talent, green folder, who was devon meeting, business card, the 150 | `rosa` | `recruiter-card` | evidence, press | `devon-recruiter`, `rosa-cash`, `priya-vantage-talent` | DM direct; `requiresGroupMember: "rosa"` for the group intent |
| `bridge-checksum` | "Open Owen's checksum" | checksum, hash, bridge checksum, verify the audit, second source, meridian checksum | `owen` | `bridge-checksum` | evidence, neutral | `audit-checksum-verified`, `owen-alert` | `requiresGroupMember: "owen"` (optional) |

### 9.4 Deleted-message recovery intents

| ID | Label | Aliases | Owner | Clue | Tones | Next | Recovery |
|---|---|---|---|---|---|---|---|
| `marcus-asleep-recover` | "Recover Marcus's 'asleep' message" | you said you were asleep, i was asleep the whole night, the message you deleted, ask anyone, recover marcus's message, what did marcus delete | `marcus` | `investor-call-log` | press, evidence | `marcus-token`, `admin-token` | Satcom cache; adds `marcus-asleep` claim. |
| `devon-hollow-pine-recover` | "Recover Devon's 'never heard of it' message" | never heard of it, the hollow pine denial, the message devon deleted, rosa's screenshot, recover devon's message, what did devon delete | `devon` | `hollow-pine-tab` | press, evidence | `devon-denial`, `hollow-pine-tab` | Rosa's screenshot; requires `rosa.inGroup`. |
| `elena-saw-someone-recover` | "Recover Elena's half-line" | i saw someo, you started to type, finish the sentence, the half message, what did you see, recover elena's message | `elena` | `deck-photo` | empathize, press | `elena-photo`, `deck-photo` | Testimony; requires `deck-photo` or `admin-token`. |
| `priya-fire-monday-recover` | "Recover Priya's 'fire him Monday' message" | fire him monday, the message priya deleted, why did priya delete that, recover priya's message, the record says it | `priya` | `investor-call-log` | press, evidence | `investor-call-log` | Self-recovering; the bridge record has the line at 11:37:18. |
| `rosa-cash-recover` | "Recover Rosa's cash message" | cash, the 150, the tip, what did cassidy pay you, recover rosa's message, what did rosa delete | `rosa` | `recruiter-card` | empathize, press | `rosa-cash`, `recruiter-card` | Cassidy's card + text thread. |
| `maya-block-close-recover` | "Recover Maya's 'block the close' message" | block the close, the message maya deleted, you should have blocked it, recover maya's message, what did maya delete | `maya` | `cap-table` | press, evidence | `cap-table`, `investor-call-log` | The cap table + Priya's "don't sign" line. |
| `owen-quiet-recover` | "Recover Owen's 'quiet' message" | the bridge was quiet, after-hours alert, what did you miss, recover owen's message | `owen` | `bridge-checksum` | press, evidence | `owen-alert`, `bridge-checksum` | Optional; checksum/alert log. |

### 9.5 Contradiction and verification intents

| ID | Label | Aliases | Owner | Clue | Tones | Next |
|---|---|---|---|---|---|---|
| `maya-alibi-verified` | "Maya's alibi — verified" | maya alibi, was maya on the call, verify maya, 11:51, call record, did maya leave the call | `priya` | `investor-call-log` | evidence, neutral | `maya-sound`, `accusation` |
| `maya-sound` | "Maya heard the impact" | what did you hear, the sound at 11:40, what was that, you heard it, 11:40:31, the thud | `maya` | `investor-call-log` | press, empathize | `maya-sound-admission`, `priya-sound-admission` |
| `priya-clean` | "Priya's clean call" | the call was clean, nothing unusual, what did you hear, you told maya it was wind, the sound | `priya` | `investor-call-log` | press, evidence | `priya-sound-admission`, `maya-sound` |
| `priya-close` | "Vantage's incentive" | side letter, 2x, liquidation preference, you wanted the close, why did you keep her on the call, your fund | `priya` | `vantage-file` | press, evidence | `priya-diligence` |
| `priya-diligence` | "The diligence flag" | diligence, security review, you flagged marcus, admin token, background check, who started the review | `priya` | `vantage-file` | press, evidence | `marcus-priya` |
| `priya-firing` | "Priya knew the firing plan" | you knew he'd fire him, you told maya, the call log says you knew, you knew the plan, you knew about the firing | `priya` | `investor-call-log` | press, evidence | `priya-diligence` |
| `devon-denial` | "Devon's second lie" | never heard of it, you deleted it, rosa's screenshot, the hollow pine denial, you lied about the bar | `devon` | `hollow-pine-tab` | press, evidence | `devon-denial-admission`, `devon-alibi-verified` |
| `devon-recruiter` | "The Vantage connection" | cassidy wren, vantage talent, who was the recruiter, the green folder, your firm was poaching | `devon` | `recruiter-card` | press, neutral | `priya-vantage-talent`, `devon-alibi-verified` |
| `rosa-cash` | "Rosa's cash tip" | 150, cash, the tip, did you get paid, why did you text her, what did cassidy pay you | `rosa` | `recruiter-card` | empathize, press | `rosa-cash-admission` |
| `marcus-1140` | "The sound before 11:42" | 11:40:31, the impact, before 11:42, the sound on the call, ninety-two seconds | `marcus` | `investor-call-log` | press, evidence | `marcus-token`, `admin-token` |
| `devon-alibi-verified` | "Devon's alibi — corroborated" | devon alibi, the tab, 11:26, was devon at the bar, verify devon | `rosa` | `hollow-pine-tab` | evidence, neutral | `accusation` |
| `audit-checksum-verified` | "Audit — independently confirmed" | checksum, verify the audit, second source, hash match | `owen` | `bridge-checksum` | evidence | `accusation` |
| `owen-alert` | "The missed alert" | after-hours alert, why didn't you escalate, the bridge was quiet, 11:41 alert | `owen` | `bridge-checksum` | press, evidence | — |

### 9.6 Branch and objective intents

| ID | Label | Aliases | Owner | Clue | Tones | Next | Notes |
|---|---|---|---|---|---|---|---|
| `objective-alibi` | "Objective — verify Maya's alibi" | what do i do, next step, objective, how do i verify maya, where is priya | null | — | neutral | `priya-discover` | Case-board objective; not a clue. |
| `accuse-without-call-log` | "Accuse without the call log" | accuse without the record, submit with a gap, i didn't add priya | null | — | press | `verdict-alibi-unverified` | Verdict branch; gate `!notebook.clues.includes("investor-call-log")`. |
| `verdict-alibi-unverified` | "The alibi was never verified" | why dismissed, what did i miss, the alibi | null | — | neutral | `objective-alibi` | Verdict copy + `RETURN TO CASE`. |
| `accuse-ready` | "Accusation ready" | accuse marcus, submit the case, present the case, seal and transmit, i'm ready | null | — | press | `verdict-case-closed` | Verdict branch; gate `notebook.clues.includes("investor-call-log") && deck-photo && admin-token`. |
| `verdict-case-closed` | "CASE CLOSED" | case closed, we closed it | null | — | neutral | — | Verdict. |
| `priya-vantage-talent` | "Priya reacts to Vantage Talent" | cassidy wren, vantage talent, your firm was poaching devon | `priya` | `recruiter-card` | press, neutral | `devon-recruiter` | Branch. |
| `marcus-priya` | "Marcus reacts to Priya's diligence" | priya flagged you, the security review, she started it, vantage flagged your token | `marcus` | `vantage-file` | press, neutral | `priya-diligence` | Branch. |
| `maya-sound-admission` | "Maya admits she heard the thud" | you heard it, why didn't you check, what was that sound, you should have checked | `maya` | `investor-call-log` | empathize, press | `priya-sound-admission` | Authored admission. |
| `priya-sound-admission` | "Priya admits she said it was wind" | you told her it was wind, why did you say that, you heard it too | `priya` | `investor-call-log` | press, empathize | `maya-sound-admission` | Authored admission. |
| `devon-denial-admission` | "Devon admits the deleted denial" | you deleted it, why did you lie, rosa saw it | `devon` | `hollow-pine-tab` | press, empathize | `devon-alibi-verified` | Branch. |
| `rosa-cash-admission` | "Rosa admits the $150" | the cash, you took the money, why did you text her | `rosa` | `recruiter-card` | empathize, press | `rosa-cash` | Branch. |

The `accuse-*` and `verdict-*` nodes are documentation and telemetry. The real
gate lives in `mockVerdict` / `judgeAccusation`, not in `matchIntent`; do not
make a chat phrase decide whether the case closes.

### 9.7 Alias collision table

| Player phrase | Must match | Why |
|---|---|---|
| "vantage" | `devon-bar` | Existing recruiter reference; do not hijack for Priya. |
| "vantage capital" | `priya-discover` | Specific fund name. |
| "vantage talent" | `recruiter-card` | Specific recruiter arm. |
| "bar" | `devon-bar` | Existing. |
| "bartender", "rosa" | `rosa-discover` | Specific. |
| "audit" | `root-audit` | Existing. |
| "checksum", "meridian" | `bridge-checksum` | Specific to Owen. |
| "photo" | `elena-photo` | Existing. |
| "light on the ridge" | `rosa-discover` / `hollow-pine-tab` | Specific to Rosa. |
| "11:40" | `elena-photo` | Existing. |
| "11:40:31" | `investor-call-log` | Specific to Priya. |
| "11:42" | `marcus-token` | Existing. |
| "deleted" | No single node | Use the exact phrase for each deletion. |

### 9.8 Router integration

- **Group sends:** use `planTurn` with
  `participants = [...suspects, ...contacts.filter(c => contactStates[c.id] === "group")]`
  and `intents = signalLostIntents` (or the merged `PLAYABLE_INTENTS`). Use
  `turn.primary` and `turn.reactors`.
- **Contact discovery side effect:** after `planTurn`, if `turn.intent.id` is
  `priya-discover` / `rosa-discover` / `owen-discover`, schedule the contact card
  after the primary reply. Also check the clue/claim trigger after `discover` so
  the card appears if the clue was obtained another way.
- **Add/join:** UI actions, not `matchIntent`. The UI reads `contactStates` and
  the action table.
- **DM sends:** direct to the contact; use `authoredContactReply` (matching
  `privateOnly` claims, then `opener`). Priya's record refusal is authored and
  does not call the model.
- **Recovery:** after a send/presentation, check `deletedMessages` for a matching
  owner + trigger + recovered exhibit; if found, add the claim and show the
  recovery card.
- **Staged cards:** pass the matched intent id into `discover`; skip an
  `intentOnly` contradiction unless that intent fired this turn.
- **Verdict:** the case file and mock/judge verdict read `requiredEvidence` and
  `notebook.clues`; the gate is deterministic, not model-dependent.

### 9.9 Graph

```mermaid
graph LR
  MAYACALL[maya-call] --> PRIYA[priya-discover]
  PRIYA --> PRIYADM[priya-dm]
  PRIYA --> PRIYAADD[priya-add]
  PRIYADM --> REFUSE[priya-refuse-dm]
  REFUSE --> PRIYAADD
  PRIYAADD --> CALL[investor-call-log]
  CALL --> ALIBI[maya-alibi-verified]
  CALL --> SOUND[maya-sound]
  CALL --> PCLEAN[priya-clean]
  CALL --> M1140[marcus-1140]
  ALIBI --> ACCUSE[accusation]
  SOUND --> MAYASOUND[maya-sound-admission]
  PCLEAN --> PRIYASOUND[priya-sound-admission]
  BARRECEIPT[bar-receipt] --> ROSA[rosa-discover]
  ROSA --> ROSAADD[rosa-add]
  ROSAADD --> TAB[hollow-pine-tab]
  TAB --> DEVALIBI[devon-alibi-verified]
  TAB --> DDENIAL[devon-denial]
  TAB --> RCARD[recruiter-card]
  RCARD --> DREC[devon-recruiter]
  RCARD --> RCASH[rosa-cash]
  ADMIN[admin-token] --> OWEN[owen-discover]
  OWEN --> CHECK[bridge-checksum]
  CHECK --> AUDITVER[audit-checksum-verified]
  CHECK --> OALERT[owen-alert]
  DDENIAL --> DADMIT[devon-denial-admission]
  DADMIT --> DEVALIBI
  DEVALIBI --> ACCUSE
  AUDITVER --> ACCUSE
  ACCUSE --> CLOSED[verdict-case-closed]
  ACCUSE --> GAP[accuse-without-call-log]
  GAP --> UNVERIFIED[verdict-alibi-unverified]
  UNVERIFIED --> OBJ[objective-alibi]
  OBJ --> PRIYA
```

---

## 10. Solution impact and verdict

### 10.1 What each new exhibit proves

| Exhibit | Proves | Does not prove | Required? |
|---|---|---|---|
| `investor-call-log` | Maya was on the call 11:30:04–11:51:12; Julian planned to fire Marcus Monday; Priya knew the plan; an impact hit at 11:40:31. | Who pushed Julian. | **Yes** |
| `vantage-file` | Priya wanted the close; Vantage's diligence supplied the finding behind the review. | That Priya killed Julian. | No |
| `hollow-pine-tab` | Devon was downhill 11:18–11:26; Rosa took $150; Devon deleted his denial. | That Devon killed Julian. | No |
| `recruiter-card` | The recruiter was Cassidy Wren of Vantage Talent; Rosa tipped her. | That Priya or Devon killed Julian. | No |
| `bridge-checksum` | The root audit hash matches; event 8841 was rewritten. | Who was in the cabin. | No |

### 10.2 Required evidence

Add to `CaseFile`:

```ts
requiredEvidence: ["investor-call-log"]
```

Keep `truth.keyEvidence` exactly as it is:

```ts
keyEvidence: ["deck-photo", "admin-token", "cap-table", "deleted-slack"]
```

The verdict rubric:

```text
Return CASE CLOSED only if the accused is Marcus Vale, the motive is the board
memo / termination for cause / equity clawback (motive-equity), the method is a
shove at the top of the deck stairs (method-stairs), the evidence includes
deck-photo and admin-token, the evidence includes investor-call-log (Priya
Raman's Satcom bridge record), the evidence includes at least one of cap-table or
deleted-slack, the player selects timeline-correct (11:40 PM), and the closing
statement connects the 11:40 photo, the rewritten 11:42 door event, the 11:40:31
impact on the bridge record, and the board memo.

If investor-call-log is missing, return CHARGES DISMISSED with headline "THE
ALIBI WAS NEVER VERIFIED" even if the photo and audit are correct. If the player
recovered investor-call-log but did not cite it, return CHARGES DISMISSED with
headline "THE RECORD WAS ON THE TABLE." If the player cites investor-call-log but
omits deck-photo or admin-token, return CHARGES DISMISSED; the bridge record
proves Maya's alibi, not Marcus's guilt. If the player cites the call log but the
closing statement never mentions the alibi or the 11:40:31 impact, return CASE
CLOSED with a 5-point logic-score penalty and a missed note.

Return WRONG SUSPECT for anyone other than Marcus. If the accused is Maya and the
call log is in evidence, explicitly use it to clear her. Reward logic that
explains why Devon's receipt/tab and Maya's cap-table anger are red herrings
without treating them as exculpatory for Marcus. Penalize claims the truth sheet
does not support.

logicScore 0–100: 20 for the accused, 15 for motive, 15 for method, 20 for key
evidence (photo + audit), 10 for the alibi record, 10 for timeline, 10 for
closing-statement logic.
```

### 10.3 Verdict copy

**Missing call log**

- `outcome`: `CHARGES DISMISSED`
- `headline`: `THE ALIBI WAS NEVER VERIFIED`
- `summary`: "The photo and the audit put Marcus on the deck. But Maya Chen's
  11:30–11:51 call was never independently corroborated. Priya Raman's Satcom
  bridge record is still outside the file. A defense attorney would call the
  timeline incomplete."
- `gotRight`: "Marcus was on the deck at 11:40." / "The 11:42 door event was
  rewritten." / "The board memo gave Marcus a motive."
- `missed`: "Maya's alibi — Priya Raman's Satcom bridge record." / "The 11:40:31
  impact on the call."
- `logicScore`: cap at 70.
- Action: `RETURN TO CASE — ADD PRIYA RAMAN`.

**Recovered but not cited**

- `outcome`: `CHARGES DISMISSED`
- `headline`: `THE RECORD WAS ON THE TABLE`
- `summary`: "You recovered Priya Raman's bridge record but did not put it in
  the file. The alibi is still unverified in your submission."
- `missed`: "You recovered the bridge record but did not cite it."
- Action: `RETURN TO CASE — CITE THE BRIDGE RECORD`.

**Wrong suspect — Maya**

- `outcome`: `WRONG SUSPECT`
- `headline`: `MAYA WAS ON THE CALL`
- `summary`: "The bridge record puts Maya on the call from 11:30:04 to 11:51:12.
  She never left the line. The photo puts Marcus on the deck."
- `missed`: "Maya was on the call; the photo and audit point to Marcus."

If Maya is accused **without** the call log, use `WRONG SUSPECT` with headline
`THE ALIBI IS STILL OPEN`: "Maya's call is still unverified, but the photo and
the audit point to Marcus. Add Priya Raman and put the bridge record in the
file."

**Wrong suspect — Priya or Rosa**

- `outcome`: `WRONG SUSPECT`
- `headline`: `NOT IN THE CABIN`
- `summary`: "Priya Raman was in San Francisco; Rosa Alvarez was downhill at The
  Hollow Pine. Neither was in the cabin. The photo and audit point to Marcus."
- Note: the accusation form should not list them; this is a guard for the model
  verdict.

### 10.4 Truth timeline additions

Insert these into `truth.timeline` without altering the existing entries:

| Time | Event |
|---|---|
| 11:30:04 PM | Priya Raman and Maya connect on Satcom bridge SB-7714. |
| 11:37:18 PM | Priya relays Julian's plan to fire Marcus Monday; the review used "cause." |
| 11:39:40 PM | Maya walks to the kitchen for water, still on the call. |
| 11:40:31 PM | A muffled impact is recorded on the bridge. Priya tells Maya it was wind. |
| 11:51:12 PM | The call ends. |

Do not add player-driven game-time events (contact requests, joins) to
`truth.timeline`; those belong to the verdict summary, not the murder timeline.

### 10.5 Fairness notes

- The gate is procedural, not a trick. The objective, the DM refusal, the case
  file warning, and the verdict all tell the player what is missing.
- Priya's record does not convict Marcus. The photo and audit do. The verdict
  must say so.
- Rosa never blocks the case. Her absence is a missed corroboration, not a fail
  state.
- Owen never blocks the case. He is a second source.
- Every new character has a real secret that is not murder. The player should
  feel smart for finding it, not tricked.
- The killer remains Marcus. The new evidence corroborates or complicates; it
  does not replace the photo + audit + cap table.

---

## 11. 25-minute play arc

| Time | Beat | Player action | What lands |
|---|---|---|---|
| 0:00–0:02 | Cold open | Read the room | 4 suspects; lock log; Maya's note. |
| 0:02–0:04 | The two-minute trick | Open the smart-lock export | 11:39 unlock; 11:42 inside release; no admin writes. |
| 0:04–0:07 | Maya's paper trail | Ask about cap table, Slack, audit | `cap-table`, `deleted-slack`; Marcus reacts. Ask about the call; `maya-call`; Priya card appears; objective opens. |
| 0:07–0:09 | Priya DM | Message Priya; ask for the record | Refusal; `ADD TO GROUP` card. |
| 0:09–0:12 | Priya joins | Add Priya | Join scene; deleted "fire him Monday"; `investor-call-log`; Maya's alibi verified; 11:40:31 impact; Maya/Priya sound admissions. |
| 0:12–0:14 | Vantage file (optional) | Ask about side letter/diligence | `vantage-file`; Priya's incentive; Marcus's "she started it." |
| 0:14–0:17 | Devon's red herring | Ask Devon where he was; open receipt; add Rosa | `bar-receipt`; Rosa card; join scene; deleted denial; `hollow-pine-tab`; Devon deflates. |
| 0:17–0:19 | The recruiter | Open `recruiter-card` | Cassidy Wren; Vantage Talent; $150; Priya distances the fund. |
| 0:19–0:21 | Elena's half-line | Ask Elena what she saw | "i saw someo"; deletion; silence. |
| 0:21–0:23 | The photo | Point at the 11:40/11:42 gap, the call impact, or the audit | `deck-photo`; Marcus in the glass; room goes quiet. |
| 0:23–0:25 | The audit and confrontation | Present the audit to Marcus | `admin-token`; deleted slip; crack reaction; key contradiction. |
| 0:25–0:27 | Optional Owen | Add Owen; open checksum | `bridge-checksum`; second source; missed alert. |
| 0:27–0:30 | The case file | Accuse Marcus; cite photo/audit/call log/cap table; 11:40; closing | Verdict; `CASE CLOSED` or `THE ALIBI WAS NEVER VERIFIED`. |

**3-minute trailer beats**

1. Cold open; "the back door opened from inside at 11:42."
2. Smart-lock CSV; the 11:39/11:42 gap.
3. Cap table Annex B: "terminate for cause… 220,000 unvested shares."
4. Priya's contact card: "She won't send it in a DM."
5. Priya joins; the call log; "At 11:40:31 there is a sound."
6. Devon's receipt; Rosa joins; "devon!! you said you were in your room!!"
7. Devon's deleted denial; Rosa's screenshot.
8. Elena's photo; the reflection.
9. Audit; Marcus's deleted slip; the key contradiction.
10. Case file; verdict.

**Difficulty behavior**

- **Easy:** contact cards are pinned with a "WHY THIS MATTERS" line; Priya sends
  the call log on join; Maya admits the sound with one question; Rosa volunteers
  the $150; deletion recovery is automatic when the exhibit is opened.
- **Medium:** the default. Priya sends the call log on join; the sound requires
  asking about 11:40:31; Rosa's $150 requires the card; Elena's half-line requires
  the photo/audit.
- **Hard:** Priya sends the call log only after "Put it on the record" or a
  direct ask; she withholds the sound until the transcript is quoted; Rosa denies
  the $150 until the card; Devon's denial only happens if Rosa is added before he
  admits the bar. The authored fallback still fires; do not hide the call log
  behind a model check.

**Timing rules**

- Under 20 minutes: add the Priya/Maya sound reckoning and the Rosa/Devon
  humiliation beat; ask the player to read the full call log.
- Over 30 minutes: cut Owen; then `vantage-file`; then `recruiter-card`.
- Never cut Priya, the call log, the deleted messages, or Rosa's tab.

---

## 12. Implementation checklist

### Types and data

- [ ] Extend `Contact` with `relationship`, `dossier`, `discovery`,
      `joinReactions`, `dmRefusal`, `groupAddConfirm`, `compulsory`, `membership`.
- [ ] Add `ContactDossier` (`coverStory`, `actualNight`, `hiding`, `knows`,
      `wants`, `afraidOf`, `deflects`, `pressureReaction`, `crackClueId`,
      `crackReaction`, `deletedSlip`).
- [ ] Add `ContactDiscovery` (`trigger`, `card`, `dmOpener`, `groupAddPrompt`).
- [ ] Add `ContactStatus = "hidden" | "request" | "dm" | "group"` and
      `contactStates` to `AppState` / `PersistedState` (UI spec names).
- [ ] Add `recoveredNotes` to `AppState` / `PersistedState`; add
      `recoverWithClueId` / `recovered` to `Message`.
- [ ] Add `Objective`, `ObjectiveState`, `Verification`, `DeletedMessageSpec`.
- [ ] Add `intentOnly?: boolean` to `Contradiction` for the staged call-log
      cards.
- [ ] Add `contacts?: Contact[]`, `objectives?`, `verifications?`,
      `deletedMessages?`, `requiredEvidence?` to `CaseFile`.
- [ ] Add `verifications?: string[]` to `Notebook`; add to `Discovery` and
      `mergeDiscovery`.
- [ ] Extend `ClueUnlock` with `contactId`, `requiresGroupMember`, `dmAllowed`,
      `auto`, `requiresContact`.
- [ ] Extend `Message` with `recoverWithClueId` and `recovered` (UI spec);
      add `contactId` / `contactAction` only if the contact card is modeled as a
      message rather than a dedicated system card.
- [ ] Keep `suspects` at 4; add `contacts` for Priya/Rosa (and Owen if shipping).

### Engine and director

- [ ] `createInitialNotebook`: free clues only when no contact/suspect/group gate
      and no ask/reply keywords. Do not mark the new contact clues free.
- [ ] `createInitialThreads`: group + 4 suspect DMs; no contact DMs until
      `ACCEPTED`.
- [ ] `getResponder` to resolve suspects and contacts; use it in `App.tsx`,
      `Panels.tsx`, and the rail.
- [ ] `discover` supports `contactId`, `requiresGroupMember`, `dmAllowed`,
      `auto`, `requiresContact`; contact clues unlock deterministically.
- [ ] `matchIntent` / `planTurn` use the six-member participant array
      (`contactStates === "group"`); contacts are valid `ownerId`s;
      `requiresGroupMember` gates Priya/Owen/Rosa clues.
- [ ] Add contact discovery side effects after `planTurn`/`discover`.
- [ ] Add add/join/ignore state transitions; no soft-lock.
- [ ] Add deleted-message recovery; add the claim to the notebook when recovered.
- [ ] Add verifications to the case board and verdict.
- [ ] Update `guardReply` to include contacts and to block contact confessions.
- [ ] Ship contacts authored-only (`authoredContactReply`); do not pass a
      `Contact` to `generateSuspectReply`. `buildContactPrompt` is a future
      extension, not a launch dependency.
- [ ] Update `mockVerdict` and `judgeAccusation` for `requiredEvidence` and the
      alibi gate.

### UI

- [ ] Contact request card in the group thread and rail.
- [ ] `CONTACTS` rail section with statuses and unread badges.
- [ ] Add-to-group confirm sheet.
- [ ] Member stack / count / `MEMBERS` sheet.
- [ ] Target picker at 5+ members; `EXT` / `SUPPORT` badges.
- [ ] Case board objective strip.
- [ ] Case board `DELETED` tab with recovery.
- [ ] Teal `VERIFIED` card.
- [ ] Case file `CASE GAP` banner and `REQUIRED` badge.
- [ ] Verdict `RETURN TO CASE` action.
- [ ] Accessibility: `aria-live` member count, labelled contact card, keyboard
      target picker, reduced-motion deleted slip.

### Content

- [ ] Priya: dossier, voice, opener, refusal, join line, 5 reactions, 8 claims
      (+ the DM-refusal claim if the authored reply needs it), 2 exhibits, 1
      deletion.
- [ ] Rosa: dossier, voice, opener, join line, 5 reactions, 6 claims, 2 exhibits,
      1 deletion.
- [ ] Owen (optional): dossier, voice, opener, join line, 4 reactions, 3 claims,
      1 exhibit, 1 deletion.
- [ ] 6 canonical deletions with exact text/timing/recovery.
- [ ] 12 canonical contradictions/verifications (10 contradictions + 2
      verifications), plus 2 optional.
- [ ] 40+ intent nodes with valid owners/clues/next hops.
- [ ] No new TTS; no new image assets beyond the three avatars.

### Tests

- [ ] Update `signalLost.test.ts`: 4 suspects, 2 (or 3) contacts, 12 (or 13)
      clues, truth unchanged.
- [ ] Test `createInitialNotebook` does not include the contact clues.
- [ ] Test Priya gate: no group membership → no `investor-call-log`; in group →
      clue lands.
- [ ] Test `matchIntent`: "vantage" → `devon-bar`; "vantage capital" →
      `priya-discover`; "call log" gated by Priya.
- [ ] Test `planTurn` with 6 participants: named contact, clue routing, 4-voice
      cap.
- [ ] Test `discover`: `maya-call` + call log → `verification-maya-alibi` and
      `contradiction-maya-sound`; `devon-denial` + tab →
      `contradiction-devon-denial`.
- [ ] Test deleted-message integrity: claim ids, recovery clues, thread ids.
- [ ] Test contact integrity: clueIds, joinReactions, discovery triggers,
      compulsory flags.
- [ ] Test intent integrity: every owner is a suspect/contact; every clue/next
      resolves; no cross-intent alias collisions.
- [ ] Test `mockVerdict`: no call log → `THE ALIBI WAS NEVER VERIFIED`; with call
      log + photo/audit → `CASE CLOSED`; Maya + call log → `MAYA WAS ON THE CALL`.
- [ ] Manual QA at Medium with a stopwatch: 20–30 minutes.
- [ ] Manual QA at 1280×720 and 1440×900: member stack, target picker, case file.
- [ ] Offline QA: contact cards, deletions, and case board work without TTS.

### Case detail copy (recommended)

- [ ] Update `captainBriefing`:

  > You're the remote Ops Lead for Halcyon. The cabin's smart lock is the only
  > witness that can't lie — unless someone with admin access made it. Four
  > people are still inside, the road is gone, and the Series A close is Monday.
  > Maya says she was on the phone with the lead investor. The investor has the
  > bridge record and won't send it in a DM. Start with the lock log, then ask
  > who had a reason to rewrite it — and who can prove where everyone else was.

- [ ] Add these `linesOfInquiry`:

  > Maya says she was on the phone with Priya Raman from 11:30 to 11:51. Priya
  > has the bridge record. She won't send it in a DM.

  > Devon says he was in his room. Rosa Alvarez poured his drinks. She remembers
  > the tab, the recruiter, and the time he left.

  > The bridge record catches a sound at 11:40:31. Elena's photo is timestamped
  > 11:40:12. The 11:42 door entry is ninety-two seconds late.

  > Marcus's token rewrote the door event. The investor's record and the
  > bartender's tab close the other alibis.

### Docs

- [ ] After approval, update `docs/signal-lost-case.md` with the new cast,
      exhibits, contradictions, and verdict gate.
- [ ] After approval, update `docs/demo-script.md` with the Priya/Rosa beats.
- [ ] Keep this document as the implementation source of truth.
- [ ] Reconcile the uncommitted `voice.ts` / `director.test.ts` Priya fixture
      (`Northline Ventures`) to **Vantage Capital**.

### Truth invariants

- [ ] `truth.killerId === "marcus"`.
- [ ] Motive/method/timeline unchanged.
- [ ] Existing `keyEvidence` unchanged.
- [ ] Priya/Rosa/Owen are not in `suspects`.
- [ ] The key contradiction still needs `deck-photo` + `admin-token`.
- [ ] The call log is procedural, not a conviction.

---

## Appendix A — Mapping table

### A.1 New exhibits → clues / contradictions / intents

| Exhibit | Unlocks clue | Contradictions / verifications | Intent nodes | Required? |
|---|---|---|---|---|
| `investor-call-log` | `investor-call-log` | `verification-maya-alibi`; `contradiction-maya-sound`; `contradiction-priya-clean`; `contradiction-priya-firing`; `contradiction-marcus-1140` | `investor-call-log`, `maya-alibi-verified`, `maya-sound`, `priya-clean`, `priya-firing`, `marcus-1140` | **Yes** |
| `vantage-file` | `vantage-file` | `contradiction-priya-close`; `contradiction-priya-diligence` | `vantage-file`, `priya-close`, `priya-diligence`, `marcus-priya` | No |
| `hollow-pine-tab` | `hollow-pine-tab` | `verification-devon-alibi`; `contradiction-devon-denial`; `contradiction-devon-tab` | `hollow-pine-tab`, `devon-alibi-verified`, `devon-denial`, `devon-hollow-pine-recover` | No |
| `recruiter-card` | `recruiter-card` | `contradiction-devon-recruiter`; `contradiction-rosa-cash` | `recruiter-card`, `devon-recruiter`, `rosa-cash`, `rosa-cash-recover` | No |
| `bridge-checksum` | `bridge-checksum` | `verification-audit-checksum`; `contradiction-owen-alert` | `bridge-checksum`, `audit-checksum-verified`, `owen-alert`, `owen-quiet-recover` | No |

### A.2 Deletions → recovery → claim → contradiction → intent

| Deletion | Owner | Recovered by | Claim | Contradiction / verification | Intent |
|---|---|---|---|---|---|
| `delete-marcus-asleep` | Marcus | `investor-call-log` (Satcom cache) | `marcus-asleep` | Supports `contradiction-marcus-token` (character beat) | `marcus-asleep-recover` |
| `delete-devon-hollow-pine` | Devon | `hollow-pine-tab` (screenshot) | `devon-denial` | `contradiction-devon-denial` | `devon-hollow-pine-recover` |
| `delete-elena-saw-someone` | Elena | `deck-photo` (testimony) | `elena-saw` | Supports `contradiction-elena-room` (character beat) | `elena-saw-someone-recover` |
| `delete-priya-fire-monday` | Priya | `investor-call-log` (self) | `priya-memo` | Supports `contradiction-priya-clean` (character beat) | `priya-fire-monday-recover` |
| `delete-rosa-cash` | Rosa | `recruiter-card` | `rosa-cash` | `contradiction-rosa-cash` | `rosa-cash-recover` |
| `delete-maya-block-close` | Maya | `cap-table` + `investor-call-log` | existing `maya-denial` | `contradiction-maya-dilution` | `maya-block-close-recover` |
| `delete-owen-quiet` | Owen | `bridge-checksum` | `owen-quiet` | `contradiction-owen-alert` | `owen-quiet-recover` |

### A.3 Character → exhibits → gate

| Character | Exhibits | Gate | Blocks CASE CLOSED? |
|---|---|---|---|
| Priya | `investor-call-log`, `vantage-file` | Must be added to the group; no DM record | **Yes** (call log) |
| Rosa | `hollow-pine-tab`, `recruiter-card` | Accept DM; screenshot requires group | No |
| Owen | `bridge-checksum` | Must be added to the group | No |

---

## Appendix B — Copy deck

### B.1 Contact cards

**Priya**

> `INBOUND CONTACT · SATCOM BRIDGE SB-7714`
>
> **Priya Raman** — Partner, Vantage Capital · lead investor
>
> She was on the bridge with Maya 11:30–11:51. She has the call record. She
> won't send it in a DM.
>
> `MESSAGE` `ADD TO GROUP` `IGNORE`
>
> `EXTERNAL · NOT A SUSPECT`

**Rosa**

> `INBOUND CONTACT · THE HOLLOW PINE`
>
> **Rosa Alvarez** — Bartender · table 6
>
> She served Devon and the recruiter. She has the tab and a screenshot. She
> wants to know if Devon is okay.
>
> `MESSAGE` `ADD TO GROUP` `IGNORE`
>
> `EXTERNAL · NOT A SUSPECT`

**Owen**

> `INBOUND CONTACT · MERIDIAN ACCESS`
>
> **Owen Park** — Lock bridge support
>
> He can verify the root audit checksum. He won't speculate about people.
>
> `MESSAGE` `ADD TO GROUP` `IGNORE`
>
> `SUPPORT · NOT A SUSPECT`

### B.2 System events

- `INBOUND CONTACT — PRIYA RAMAN · VANTAGE CAPITAL · SATCOM BRIDGE SB-7714`
- `INBOUND CONTACT — ROSA ALVAREZ · THE HOLLOW PINE`
- `INBOUND CONTACT — OWEN PARK · MERIDIAN ACCESS`
- `PRIYA RAMAN JOINED #OFFSITE-WEEKEND — EXTERNAL · VANTAGE CAPITAL`
- `ROSA ALVAREZ JOINED #OFFSITE-WEEKEND — EXTERNAL · THE HOLLOW PINE`
- `OWEN PARK JOINED #OFFSITE-WEEKEND — SUPPORT · MERIDIAN ACCESS`
- `MEMBERS: 5 · EXTERNAL: 1`
- `MEMBERS: 6 · EXTERNAL: 2`
- `MEMBERS: 7 · EXTERNAL: 2 · SUPPORT: 1`
- `EXHIBIT PINNED — EXHIBIT 9 · SATCOM BRIDGE RECORD`
- `EXHIBIT PINNED — EXHIBIT 10 · VANTAGE FILE`
- `EXHIBIT PINNED — EXHIBIT 11 · THE HOLLOW PINE TAB`
- `EXHIBIT PINNED — EXHIBIT 12 · CASSIDY WREN'S CARD`
- `EXHIBIT PINNED — EXHIBIT 13 · MERIDIAN BRIDGE CHECKSUM`
- `OBJECTIVE OPEN — VERIFY MAYA'S ALIBI`
- `OBJECTIVE COMPLETE — MAYA'S ALIBI VERIFIED`
- `PRIYA RAMAN IS STILL ON THE SATCOM BRIDGE. THE CALL RECORD IS STILL UNVERIFIED.`
- `DELETED MESSAGE RECOVERED — MARCUS VALE — SATCOM CACHE`
- `DELETED MESSAGE RECOVERED — DEVON REYES — ROSA'S SCREENSHOT`
- `DELETED MESSAGE RECOVERED — ELENA SATO — WITNESS RECALL`
- `DELETED MESSAGE RECOVERED — PRIYA RAMAN — BRIDGE RECORD`
- `DELETED MESSAGE RECOVERED — ROSA ALVAREZ — CASSIDY WREN'S CARD`
- `DELETED MESSAGE RECOVERED — MAYA CHEN — CAP TABLE`
- `DELETED MESSAGE LOST — NO CACHE — ASK A WITNESS`

### B.3 Objectives

**Verify Maya's alibi**

> `OBJECTIVE — VERIFY MAYA'S ALIBI`
>
> Priya Raman has the Satcom bridge record. She will not send it in a DM. Add
> her to #offsite-weekend.
>
> `MESSAGE PRIYA` `ADD TO GROUP`

**Corroborate Devon's alibi**

> `OBJECTIVE — CORROBORATE DEVON'S ALIBI`
>
> Rosa Alvarez has the tab and the recruiter's name. Add her to the group for
> the screenshot.
>
> `ADD ROSA`

**Confirm the audit (optional)**

> `OBJECTIVE — CONFIRM THE AUDIT`
>
> Owen Park can verify the bridge checksum. Add him for a second source.
>
> `ADD OWEN`

**Build the case**

> `OBJECTIVE — BUILD THE CASE AGAINST MARCUS`
>
> The photo, the audit, the bridge record, and the board memo. Then present the
> case.

### B.4 Verdict copy

See §10.3 for the exact missing-call-log, recovered-not-cited, and wrong-suspect
copy.

### B.5 Deletion slips

| Owner | Slip text |
|---|---|
| Marcus | "I was asleep the whole night. Ask anyone." |
| Priya | "Julian was going to fire him Monday." |
| Maya | "I should have blocked the close when I had the—" |
| Devon | "The Hollow Pine? Never heard of it." |
| Rosa | "okay so maybe I took a little cash to text her 😬" |
| Elena | "i saw someo" |
| Owen | "the bridge was quiet all night." |

### B.6 Contact dossier fields

Use these strings directly in `Contact.dossier`. They are written to be safe for
the local prompt; the cloud prompt must use only the public facts, persona, and
claims already on the record.

**Priya**

- `coverStory`: "I was on the Satcom bridge with Maya from 11:30 to 11:51. The
  call was clean. I was in San Francisco; I was not at the cabin."
- `actualNight`: "I was on the bridge with Maya. At 11:40:31 I heard a muffled
  impact and glass rattle. Maya asked what it was. I told her it was wind and
  told her to stay on the line. I was trying to keep her calm for the close. I
  did not know Julian was dead until 6:40 AM."
- `hiding`: "I heard the impact and told Maya it was wind. I also knew Julian
  planned to fire Marcus and said nothing. My fund's side letter pays a 2x
  preference if the close happens Monday."
- `deflects`: "I was on the call." / "I'm not going to characterize a recording I
  haven't authenticated." / "That's a commercial term, not a murder clue." /
  "Maya was in her room. I was in San Francisco."
- `pressureReaction`: "If pressed without evidence, stay procedural and cite the
  record. If shown the call log, admit the impact and that you told Maya it was
  wind; insist you didn't know what it was. If shown the side letter, admit you
  wanted the close; deny it had anything to do with Julian's death. If shown the
  diligence flag, admit you flagged Marcus's token; insist Julian made the firing
  decision. Do not confess."
- `crackReaction`: "Fine. At 11:40:31 there's a sound. I told Maya it was wind. I
  didn't know. I was trying to keep her on the line. That's the truth, and it's
  not murder."

**Rosa**

- `coverStory`: "I served table 6. Two guys. One left around 11:26. I don't
  remember much; it was a storm."
- `actualNight`: "Devon arrived at 11:18 and met Cassidy Wren from Vantage
  Talent. I texted Cassidy when he walked in because she paid me $150. Devon
  paid at 11:26 and left on foot. His hand was bleeding. I gave him a bag of ice."
- `hiding`: "I took $150 from Cassidy to text her when Devon arrived. I comped a
  drink and rang it as a lager. I don't want my manager to know."
- `deflects`: "I'm just the bartender." / "It was a busy night." / "I don't
  remember exactly." / "The storm was crazy."
- `pressureReaction`: "If pressed without evidence, joke and deflect. If shown
  the tab or the receipt, admit the times and the recruiter. If shown the card
  thread, admit the $150 and the text. If asked about Devon, defend him; he was
  at the bar, not the cabin. Do not confess."
- `crackReaction`: "Okay okay okay. They were here. 11:18 to 11:26. Cassidy
  Wren, Vantage Talent. Devon paid and walked out in the rain. I gave him a bag
  of ice for his hand. That's everything."

**Owen**

- `coverStory`: "The bridge was quiet all night. I didn't get any alerts. I can
  check the checksum in the morning."
- `actualNight`: "I got an after-hours admin alert at 11:41 PM. I was asleep and
  didn't escalate it. In the morning I saw the root audit hash and the rewrite of
  event 8841. I have been avoiding the customer's calls since 6:50 AM."
- `hiding`: "I missed the 11:41 alert. I am afraid of being fired and of the
  vendor's liability."
- `deflects`: "The bridge was quiet." / "I can't comment on the customer's
  config." / "The checksum is the checksum." / "I was off shift."
- `pressureReaction`: "If pressed without evidence, stay technical and cite
  vendor policy. If shown the checksum or the alert log, admit the missed alert;
  insist it doesn't change the audit. Do not confess."
- `crackReaction`: "The audit file is hash-matched. Event 8841 was rewritten at
  11:41:07; 8842 was deleted. I got an alert at 11:41 and didn't escalate it.
  That's on me. It doesn't change the write."

---

## Appendix C — Optional Owen Park

### C.1 Identity

- **Name:** Owen Park.
- **Age:** 33.
- **Role:** Support engineer, Meridian Access (the lock bridge vendor).
- **Initials / color:** `OP` / `#7d8c7a` (olive gray).
- **Tagline:** "He watches the bridge. He missed one alert. He can prove the rest."
- **Relationship:** External vendor support. Not an employee, not a suspect.
- **Avatar direction:** short hair, hoodie, headset around his neck, tired eyes.
  `/art/avatars/notionists/owen.svg`.

### C.2 Facts and secrets

**Public facts**

- Support engineer at Meridian Access, the lock bridge vendor.
- On call for the Alder Ridge property.
- Has the bridge checksum and the admin alert log.
- Can confirm whether event 8841 was rewritten.
- Is not a company employee.

**Private secrets**

- He got an after-hours admin alert at 11:41 PM and did not escalate it. He was
  asleep.
- He is afraid of being fired and of the vendor's liability.
- He has been avoiding the customer's calls since 6:50 AM.

**What he knows**

- The audit file hash matches the bridge.
- Event 8841 was rewritten at 11:41:07; event 8842 was deleted.
- Only Marcus's token had write access.
- He missed the 11:41 alert.
- He does not know who was in the cabin.

**What he wants**

- Keep his job.
- Confirm the checksum.
- Not be blamed for the missed alert.
- Finish his shift.

**What he is afraid of**

- Being fired for the missed alert.
- The vendor's liability.
- Being asked to speculate about people.

### C.3 Voice

| | |
|---|---|
| **Rhythm** | Ticket-note cadence. One fact per line. No small talk. |
| **Length** | 1–2 sentences, 6–18 words. Often a timestamp and a verdict. |
| **Casing** | Sentence case; code identifiers lower-case. |
| **Punctuation** | Periods, semicolons, colons. No ellipses, no exclamation marks. |
| **Emoji** | None. |
| **Verbal tics** | "Copy." "That's a write, not a sync." "I can't comment on the customer's config." "Hash matches." "That's on me." |
| **Lying / evading** | He hides the missed alert; he deflects with vendor policy. When cornered, he admits the minimum in one sentence. |
| **Panic** | He over-explains the checksum and cites the SLA. |
| **Cornered** | "I got an alert at 11:41. I didn't escalate it. That's on me. It doesn't change the write." |

**Exemplars**

> Owen Park, Meridian Access support. I have the bridge checksum. Who am I
> speaking to?

> The audit file is hash-matched. Event 8841 was rewritten at 11:41:07. That's a
> write, not a clock sync.

> I got an after-hours alert at 11:41. I didn't escalate it. That's on me.

> I can't comment on the customer's config beyond the checksum.

### C.4 Discovery and group add

- **Trigger:** after `admin-token`, or when the player asks Maya about the root
  audit, bridge support, Meridian, or a checksum. Maya: "Meridian's on-call is
  Owen. He can verify the checksum."
- **DM opener:** as above.
- **DM refusal:** "I can confirm the checksum in the room. I won't speculate
  about people."
- **Group-add prompt:** "Add me to the room and I'll confirm the audit hash.
  That's all I can do."
- **Join line:** "Owen Park, Meridian Access. The audit file is hash-matched to
  the bridge. Event 8841 was rewritten at 11:41:07. That's a write, not a clock
  sync."

### C.5 Reactions

**Owen to the room**

1. To Maya: "Maya. The root audit hash matches. I can confirm the write."
2. To Marcus: "Marcus. Your token, your write. I'm sorry."
3. To Priya: "Vantage. You're not my customer. I'm only here for the bridge."
4. To the room: "I can confirm the checksum. I can't tell you who was in the
   cabin."

**Room to Owen**

1. Maya: "Meridian's on-call. Good. We need a second source."
2. Marcus: "The vendor. Great. Another audience."
3. Priya: "Owen. Just the checksum, please."

### C.6 Claims and exhibit

| Claim ID | Slot | Time | Text | Topic keywords | Reply keywords |
|---|---|---|---|---|---|
| `owen-checksum` | `11:40 PM` | 11:41:07 PM | "The audit file is hash-matched to the bridge. Event 8841 was rewritten at 11:41:07. That's a write, not a clock sync." | checksum, hash, audit, 8841, write, bridge, root audit | checksum, hash, 8841, write, audit |
| `owen-alert` | `11:41 PM` | 11:41 PM | "I got an after-hours alert at 11:41. I didn't escalate it. I was asleep. That's on me." | alert, 11:41, escalate, asleep, missed, after-hours | alert, 11:41, escalate, asleep, missed |
| `owen-quiet` | `11:41 PM` | 11:41 PM | "The bridge was quiet all night. I didn't get any alerts." | quiet, night, alerts, bridge, nothing | quiet, night, alerts, nothing |

The exhibit is `bridge-checksum` (EXHIBIT 13) in §7.5. The deletion is
`delete-owen-quiet` in §6.2. The contradiction is `contradiction-owen-alert` in
§8.2. He gates nothing; cut him first.

---

## Appendix D — Open questions for the content agent

These are small decisions that should be resolved during implementation, not
invented silently:

1. **Priya's fund name.** The brief says Vantage Capital. The uncommitted
   `director.test.ts` fixture says Northline Ventures, and `voice.ts` says "Lead
   investor, Halcyon Systems." Use **Vantage Capital** as the source of truth and
   update the fixture/voice role. Keep the Vantage/Vantage Talent distinction
   explicit.
2. **Maya's kitchen walk.** The call log puts her at the kitchen at 11:39:40.
   This is a new omission, not a retcon. Update `sheet.knows` and add
   `maya-sound`; do not change her existing `maya-call` claim.
3. **The Satcom cache.** Marcus's deleted line is recovered through the same
   bridge export as the call. Add a `SATCOM CACHE` section to
   `investor-call-log`; don't create a separate exhibit.
4. **Rosa's screenshot.** It exists only if Rosa is in the group. If she is only
   DM'd, the tab still lands; the screenshot does not. The verdict notes the
   missed screenshot.
5. **Owen's alert.** If Owen ships, the checksum row `AFTER_HOURS_ALERT` is the
   proof of his secret. If he is cut, drop the row and the contradiction.
6. **No new TTS.** The call log is text. The existing three voice notes remain.
7. **Exhibit numbering.** Keep 9–13 stable; the UI sorts by the `exhibit` string.
8. **Accusation form.** Never add contacts to `caseFile.suspects`. The form and
   the verdict are safer if contacts are a separate array.

---

*End of expansion brief.*
