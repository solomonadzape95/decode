# Signal Lost — case design, spoilers, and demo beats

> **SPOILERS.** This is the author's answer key. Do not put this document in the
> player-facing build.

Case ID: `signal-lost` · Case number: `CABIN-01` · Group: `#offsite-weekend` ·
Clock start: `7:00 AM` · Initial thread: `group`.

## 1. Premise

A five-person startup, Halcyon Systems, rents a remote smart cabin on Alder
Ridge for the Series A weekend. At 11:30 PM a storm cuts the road and the cell
signal. At 7:00 AM the CEO, Julian Ashford, is found dead at the bottom of the
deck stairs.

The cabin's smart-lock export says the back door opened from the inside at
11:42 PM. The player is the remote Operations Lead, already in
`#offsite-weekend`, because the police cannot reach the cabin until the storm
clears. The group chat is the room; the DMs are where the truth leaks.

## 2. Cast

| Suspect | Public face | Secret | Role in the case |
|---|---|---|---|
| **Maya Chen** — co-founder/CTO | Calm, exact, protective of the company | Julian was cutting her from 30.9% to 19.4% in the recapitalization; she pulled the cap table and the board folder | Plausible suspect, key source of the documents. She was on a call with the lead investor, Priya Raman, from 11:30 to 11:51. Not the killer. |
| **Devon Reyes** — Head of Growth | Loud, funny, fills every silence | He slipped out to meet a recruiter from Vantage at The Hollow Pine and lied about being in his room | Genuine red herring. His lie looks like guilt; the receipt puts him 1.2 miles downhill at 11:18–11:26 and on foot until after the murder. Not the killer. |
| **Elena Sato** — Product Designer | Quiet, observant, apologetic | She took a photo at 11:40:12 PM that catches Marcus's reflection behind Julian | Witness. Withholds the photo until the player points out the 11:40/11:42 gap or shows her the admin audit. Not the killer. |
| **Marcus Vale** — Lead Engineer | Measured, technical, a little superior | He built the lock bridge, followed Julian onto the deck, shoved him, then used his admin token to rewrite the door event | **The killer.** His motive is concrete: Annex B of the board memo fires him for cause and claws back 220,000 unvested shares after the Series A. |

### Why each person lies

- **Maya** lies by omission about the dilution. She is furious and embarrassed,
  not violent. She also has the documents that can clear her and convict Marcus.
- **Devon** lies about the bar because he was interviewing behind Julian's back.
  The lie is real; the murder is not.
- **Elena** lies about being in her room because she was awake with a camera and
  is afraid of Marcus. Her photo is the eyewitness evidence.
- **Marcus** lies about being asleep. He rewrote the lock log to make his return
  look like an anonymous inside release at 11:42.

## 3. The truth

**Killer:** Marcus Vale.

**Motive:** Julian's board memo was going to terminate Marcus for cause after a
security review and repurchase 220,000 unvested shares at cost. The cap table
draft's Annex B says so. Julian's deleted Slack DM says so. Marcus had the most
to lose at the Series A close.

**Method:** Marcus followed Julian onto the deck at 11:40 PM, argued with him at
the top of the stairs, and shoved him. Julian fell and struck his head on the
lower landing. Marcus let himself back in with his phone at 11:40:58, then used
his admin token to rewrite event 8841: actor `marcus` → `unknown`, method
`phone` → `inside_release`, timestamp `11:40:58` → `11:42:03`. He deleted event
8842, the door-close event. Then he went to his room and claimed he had taken a
sleeping pill at 10:45.

**The two-minute trick:** The front-end smart-lock export's only door event
after Julian's 11:39 unlock is the anonymous 11:42:03 inside release. That
timestamp is a lie. The root audit shows the rewrite. Elena's photo at 11:40:12
already has Marcus on the deck. The photo and the audit only make sense
together: Marcus was outside before the event he says proves he was inside.

### True timeline

| Time | Event |
|---|---|
| 9:40 PM | Dinner ends. Julian tells the group the term sheet is signed and the board memo goes out Monday. |
| 9:57 PM | Julian DMs Marcus: "Board memo goes out Monday. Don't make this ugly." Marcus replies, then deletes his message at 9:59. |
| 10:41 PM | Devon slips out the back door to meet the recruiter at The Hollow Pine. |
| 10:45 PM | Marcus tells the group he is taking a sleeping pill and going to bed. |
| 11:15 PM | Elena says she is going to bed, but stays in the great room to photograph the storm. |
| 11:18 PM | Devon arrives at The Hollow Pine. Two guests. |
| 11:26 PM | Devon pays the tab and leaves on foot into the storm. |
| 11:30 PM | The storm cuts the road and cell service. The cabin's satellite uplink stays up. |
| 11:36 PM | Julian leaves a voicemail on Devon's phone about the board memo and Marcus. |
| 11:38:41 PM | Marcus's admin token authenticates to the lock bridge. |
| 11:39:12 PM | Julian unlocks the back door and steps onto the deck. |
| 11:40:12 PM | Elena takes the photo. The glass catches Marcus behind Julian. |
| 11:40:30 PM | Marcus confronts Julian at the top of the stairs. Julian says the board decision is final. Marcus shoves him. |
| 11:40:58 PM | Marcus lets himself back in with his phone. The lock logs event 8841. |
| 11:41:07 PM | Marcus rewrites event 8841. |
| 11:41:19 PM | Marcus deletes event 8842, the door-close event. |
| 11:56 PM | Devon reaches the cabin, soaked, and enters through the front door. |
| 7:00 AM | Elena finds Julian at the bottom of the deck stairs. |
| 7:02 AM | Maya opens the group recording. The player joins remotely. |

## 4. Intended solution path

The case is built so the player cannot close it with one suspect and one
document. The minimum solve uses **two suspects and two documents**:

1. **Open the group.** Four openers: Maya has exported the lock log; Devon is
   panicking; Elena is rattled by "the light on the glass"; Marcus offers to
   pull the door history. The smart-lock export and Maya's 7:01 AM voice note
   are already pinned. The export says the back door opened from inside at
   11:42; Julian opened it at 11:39. The voice note sounds more worried about
   the board package than the body.
2. **Press Maya for the paper trail.** Ask about the cap table, the board memo,
   the deleted Slack message, and the root audit. She gives up:
   - `cap-table`: Maya 30.9% → 19.4%; Annex B fires Marcus for cause and claws
     back 220,000 unvested shares.
   - `deleted-slack`: Julian's 6:57 PM DM to Marcus and Marcus's deleted reply.
   - `admin-token`: the root audit. Marcus's token rewrote event 8841.
   The cap table and deleted Slack establish motive. The admin audit establishes
   the method and the lie.
3. **Catch Devon in the red herring.** Ask where he was; he says his room. Ask
   about the bar, the receipt, or the recruiter. The Hollow Pine receipt places
   him 1.2 miles downhill at 11:18–11:26, two guests, paid at 11:26, left on
   foot. He admits the Vantage recruiter. The contradiction is real, but the
   timestamps clear him for the murder window. He also gives up Julian's 11:36
   voicemail: the board memo, the security review, the shares, "I'll handle him
   Monday."
4. **Get Elena's photo.** She says she was in her room. Point out that the
   smart-lock export's 11:42 entry cannot be the first door event if she was
   photographing the deck at 11:40, or show her the admin audit. She cracks:
   the photo is timestamped 11:40:12 PM; Julian is at the north rail; Marcus's
   reflection is in the glass behind him. Her whispered voice note asks the
   player not to tell Marcus.
5. **Cross-reference the photo and the audit.** The front-end log says the only
   post-11:39 door event is the anonymous 11:42:03 inside release. The photo
   says Marcus was already outside at 11:40:12. The root audit says Marcus's
   token rewrote the real 11:40:58 return into that 11:42:03 event. The two
   documents cannot both be true; the audit is the forgery.
6. **Confront Marcus.** Present the admin audit. He plays the authored deleted
   slip ("I was asleep. The log can't prove I—") and then the crack reaction:
   "That audit is mine. I used the admin token to sync the bridge clock, nothing
   else. The 11:42 entry is real. I was in my room when Julian fell." If the
   photo is already pinned, the key contradiction `contradiction-marcus-key`
   lands: the audit shows field-level rewrites, and the photo puts him on the
   deck before the timestamp he defends.
7. **Present the case.** Accuse Marcus; motive `motive-equity`; method
   `method-stairs`; cite at least `deck-photo` and `admin-token` (plus
   `cap-table` or `deleted-slack` for motive); choose `timeline-correct`; write a
   closing statement that connects the 11:40 photo, the rewritten 11:40:58 →
   11:42:03 event, and the board memo.

### What "two suspects and two documents" means

- **Suspects:** Maya (the audit and the motive documents) and Elena (the photo)
  are the minimum. Devon is the red herring; Marcus is the confrontation.
- **Documents:** `admin-token` and `deck-photo` are the non-negotiable pair. The
  case file rubric also wants one motive document (`cap-table` or
  `deleted-slack`).
- The player can solve without Devon, but the demo is better if they catch his
  lie first and then realize it clears him. That is the "fair red herring" beat.

## 5. Clue graph

| Clue ID | Exhibit | Source | Unlock | What it proves |
|---|---|---|---|---|
| `smartlock-log` | Front-end smart-lock export | Lock bridge console | Free | Julian opened the back door at 11:39:16. The next event is an anonymous inside release at 11:42:03. No admin writes in this view. |
| `maya-note` | Maya's 7:01 AM voice note | Maya's DM | Free | Maya is panicking about the board package, not just the body. Points at the cap table and the close. |
| `cap-table` | Series A cap table draft | Board folder | Ask Maya about cap table / equity / dilution / shares / board / recapitalization | Maya 30.9% → 19.4%. Annex B fires Marcus for cause and claws back 220,000 unvested shares. Two motives in one document. |
| `deleted-slack` | Deleted Slack message | Workspace archive | Ask Maya about Slack / deleted / archive / message / DM | Julian tells Marcus the board memo goes out Monday; Marcus says Julian cannot take shares he earned; Marcus deletes his reply. |
| `bar-receipt` | The Hollow Pine receipt | Devon's jacket | Ask Devon about the bar / drink / receipt / Hollow Pine / recruiter / Vantage | Devon was 1.2 miles downhill at 11:18–11:26, two guests, paid at 11:26, left on foot. The room alibi is false; the murder window is not. |
| `julian-voicemail` | Julian's last voicemail | Devon's phone | Ask Devon about voicemail / missed call / phone / Julian called / last call | Julian says the board memo goes out Monday, Marcus will take it badly, and Devon should keep the cap table quiet. Motive pointer. |
| `deck-photo` | Elena's 11:40 photo (+ whispered note) | Elena's phone | Ask Elena about the photo / 11:40 / reflection / glass, or present the admin audit | Marcus's reflection is behind Julian at 11:40:12 PM. The photo predates the 11:42 door event. |
| `admin-token` | Lock bridge root audit | Lock bridge root audit | Ask Maya about the admin token / root audit / bridge / token / logs | Marcus's token authenticated at 11:38:41 and rewrote event 8841: actor, method, and timestamp. Event 8842 was deleted. |

### Evidence flow

```mermaid
graph LR
  SL[smartlock-log] --> GAP[11:39 unlock → 11:42 inside release]
  MN[maya-note] --> CT[cap-table]
  MN --> DS[deleted-slack]
  MN --> AT[admin-token]
  CT --> MOTIVE[Marcus: fired + 220k clawback]
  DS --> MOTIVE
  AT --> REWRITE[event 8841 rewritten 11:40:58 → 11:42:03]
  AT --> ELENA[present to Elena → she cracks]
  ELENA --> PHOTO[deck-photo 11:40:12]
  PHOTO --> DECK[Marcus on deck before 11:42]
  REWRITE --> KEY[key contradiction]
  DECK --> KEY
  GAP --> KEY
  KEY --> MARCUS[Marcus was outside; log is forged]
  JV[julian-voicemail] --> MOTIVE
  BR[bar-receipt] --> DEVON[Devon was downhill; red herring]
```

## 6. Contradiction graph

| Contradiction ID | Inputs | What the player sees | Meaning |
|---|---|---|---|
| `contradiction-devon-alibi` | `devon-room` + `bar-receipt` | "I never left the cabin" vs The Hollow Pine, 11:18–11:26 | Devon lied. The receipt is a red herring that actually clears him for the murder window. |
| `contradiction-maya-dilution` | `maya-denial` + `cap-table` | "The cap table was fine" vs 30.9% → 19.4% | Maya had a motive. It does not put her on the deck; Elena can corroborate her call. |
| `contradiction-elena-room` | `elena-room` + `deck-photo` | "I was in my room by 11:15" vs photo metadata 11:40:12 | Elena was awake and watching the deck. She is a witness, not the killer. |
| `contradiction-marcus-token` | `marcus-sleep` + `admin-token` | "Sleeping pill at 10:45, never left my room" vs token auth 11:38:41 and door event 11:40:58 | Marcus was awake and using the lock bridge. |
| `contradiction-photo-log` | `marcus-log` + `deck-photo` | "The 11:42 entry is the system's record" vs photo at 11:40:12 already showing him outside | The 11:42 event cannot be the first time Marcus went out. The timeline has a hole. |
| `contradiction-marcus-audit` | `marcus-log` + `admin-token` | "The lock log is clean" vs event 8841 rewritten | The log is not clean. Marcus doctored it. |
| `contradiction-marcus-key` | `marcus-token` + `deck-photo` (and the audit that unlocks the token claim) | "My token only synced the clock; 11:42 is real" vs field-level rewrites + 11:40 photo | **The key contradiction.** It requires both the photo and the admin audit. It closes the case. |

The engine's `contradiction-marcus-key` is deliberately gated: the
`marcus-token` claim is keyed to audit language (`admin token audit`,
`root audit`, `token audit`) and the contradiction needs the `deck-photo`
clue. The test suite reproduces this: with the audit and the token claim but no
photo, the contradiction does not land; with both, it does.

## 7. Voice-note scripts

All scripts are original. Cloud TTS renders them at boot; the audio cache keys
stay stable.

### Maya — 7:01 AM voice note (`maya-note`)

- Voice: `Kore`
- Style: panicked, hushed, fast, close to the mic
- Duration hint: 0:14

> It's Maya. It's seven-oh-one. Julian's dead, the road is under water, and the
> board package is still open on my laptop. I know how this looks. Call me
> before you read anything. Please.

### Julian — last voicemail on Devon's phone (`julian-last-call`)

- Voice: `Charon`
- Style: tired, distracted, wind in the background, low voice
- Duration hint: 0:22

> Devon. It's Julian. Eleven thirty-six. The board memo goes out Monday. Marcus
> is going to take it badly — the security review, the shares, all of it. Keep
> the cap table quiet until the signature. I'll handle him Monday. Call me.

### Elena — whispered photo note (`elena-photo-note`)

- Voice: `Aoede`
- Style: whispered, urgent, shaking, close to the mic
- Duration hint: 0:18

> I took this at eleven forty. I didn't know what I was looking at until this
> morning. There's a man in the glass behind Julian. Please don't tell him I
> gave you this. I have to go.

## 8. Demo beats

### 15-minute arc

- **0:00–0:02 — Cold open.** `#offsite-weekend` loads with the system events
  (`RECORDING STARTED — 7:00 AM`, `#OFFSITE-WEEKEND — 4 SUSPECTS PRESENT`,
  `VICTIM: JULIAN ASHFORD — DECEASED`, `REMOTE LINK ESTABLISHED — INVESTIGATOR
  JOINED`) and the four openers. Maya says she exported the lock log; Marcus
  offers to pull the door history. The smart-lock export and Maya's voice note
  are already pinned.
- **0:02–0:04 — The lock log.** Open the CSV. Julian's 11:39 unlock, the
  anonymous 11:42 inside release. Pin the basic timeline.
- **0:04–0:07 — Maya and the paper trail.** Ask about the cap table, the
  deleted Slack message, and the root audit. Open the cap table PDF and the
  admin CSV. The room reacts: Marcus says the annex was confidential; Maya says
  the token is his.
- **0:07–0:10 — Devon's red herring.** Ask Devon where he was. He says his
  room. Ask about the bar. The receipt lands; the contradiction stamps; he
  admits the Vantage recruiter and the 11:26 walk home. Play Julian's voicemail
  if the player asks what Julian wanted.
- **0:10–0:12 — Elena's photo.** She deflects. Point at the 11:40/11:42 gap or
  present the admin audit. She cracks; the photo and the whisper land. The room
  goes quiet when Marcus says the reflection could be anyone.
- **0:12–0:14 — The confrontation.** Present the admin audit to Marcus. The
  deleted slip plays; then the crack reaction. The key contradiction logs. If
  the photo is already pinned, the case board now has the full chain.
- **0:14–0:15 — The case file.** Marcus + equity motive + stairs method +
  photo/audit (+ cap table or deleted Slack) + 11:40 timeline + a closing
  statement. Cloud verdict returns CASE CLOSED and a logic score.

### 3-minute highlight for a trailer

1. Group openers, storm, "the back door opened from inside at 11:42."
2. Smart-lock CSV, the 11:39/11:42 gap.
3. Cap table Annex B: "terminate for cause… 220,000 unvested shares."
4. Devon's receipt: "You were at a bar? In this storm?"
5. Elena's photo: the reflection, the whisper.
6. Admin audit: `timestamp 23:40:58 → 23:42:03`.
7. Marcus's deleted slip and the key contradiction.
8. Case file, CASE CLOSED.

## 9. Difficulty behavior

The story does not change. The prompt modifier does.

- **Easy:** suspects are more forthcoming. Maya gives the cap table and audit
  with less pressure; Elena cracks on the 11:40/11:42 gap; Devon admits the
  recruiter quickly. Good for a demo or a first-time player.
- **Medium:** the default. Suspects deflect until the player asks a specific
  question or presents evidence. The intended path above.
- **Hard:** suspects are defensive and strategic. Marcus volunteers technical
  detail and denies everything; Maya minimizes the dilution; Devon jokes
  harder; Elena goes quiet. The player must use the documents, not vibes. The
  authored crack reactions still land when the right exhibit is presented.

## 10. Fairness notes

- **Devon is a genuine red herring.** His lie is provable, his receipt is
  exculpatory, and his recruiter meeting is a real secret. The player should
  feel smart for catching him, then smarter for realizing the timestamps clear
  him.
- **Maya is a plausible suspect, not a trick.** Her motive is real and the
  document is damning. She is cleared by the call alibi (Elena can corroborate
  it) and by the fact that the physical evidence points to Marcus's token, not
  hers.
- **Elena withholds for a reason.** She is afraid of Marcus and afraid of being
  implicated. The photo is earned through the contradiction, not a random
  question.
- **Marcus is not a cartoon.** He is calm, technical, and consistent. His lie
  is a system lie: a rewritten event, a deleted close event, and a story about
  a sleeping pill. The photo and the audit are the two independent proofs.
- **No single question solves the case.** The key contradiction needs the photo
  and the admin audit. The motive needs the cap table or the deleted Slack
  message. The timeline choice needs the 11:40 reconstruction.

## 11. Contract notes for the UI agents

These are the data/engine contracts the messenger and case-board streams need
to honor:

- **Clock:** `formatCaseClock(ts, baseAt, caseFile.clockStart)` is the new
  three-argument form. The third argument parses `"7:00 AM"`; two arguments
  still default to 3:24 AM for Dead Air. The App/Panels calls must pass
  `caseFile.clockStart` to show the Signal Lost clock.
- **Initial thread:** `caseFile.initialThreadId` is `"group"`. The messenger
  should select it instead of a hardcoded private thread.
- **Timeline choice:** the correct option has `id: "timeline-correct"`. The
  labels can be shuffled in the UI; the id is the form value and the mock
  verdict convention.
- **Claim buckets:** `SuspectClaim.slot` is still the legacy Dead Air union
  (`"2:30" | "2:45" | "3:00" | "3:15"`) because `types.ts` was not in this
  stream. Signal Lost uses real evening labels (`6:57 PM`, `10:41 PM`,
  `11:18 PM`, `11:40 PM`) through a documented local cast in
  `signalLost.ts`; the case board already reads `String(claim.slot)` and
  parses it as a clock. `claim.time` is the exact statement time shown as the
  column hint. Widen `SuspectClaim.slot` to `string` when `types.ts` is next
  touched.
- **Case file completeness:** `isAccusationComplete` now requires
  `timelineChoice` and a non-empty `closingStatement` in addition to suspect,
  motive, method, and evidence. The new CaseFileModal should collect both.
- **Persistence:** the state key is now `dead-air:state:v3`; audio cache keys
  are unchanged. `caseFile` stays out of persistence. `difficulty` is an
  optional persisted field.
- **Artifacts:** `deck-photo` is the only clue that references an image
  (`/art/deck-photo.svg`, owned by the asset stream). The other artifacts are
  styled data (`csv` rows, `document` paragraphs) and do not need new image
  files.

## 12. File map

- `src/data/signalLost.ts` — the full case pack.
- `src/data/signalLost.test.ts` — schema, reference, contradiction-gating, and
  mock-verdict tests.
- `src/lib/engine.ts` — generic initial threads, routing, prompt, guard.
- `src/lib/ai.ts` — turn prompt, difficulty modifier, verdict schema with
  `logicScore`.
- `src/lib/mock.ts` — generic preview replies and the data-driven mock verdict.
- `src/lib/format.ts` — case clock parsing.
- `src/lib/storage.ts` — v3 state key and optional difficulty.
