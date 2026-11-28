# DECODE — diagnosis and 64-hour rescue plan

**2026-11-28, 07:30 WAT.** Submission deadline: **Mon 30 Nov, 14:00 PT = 23:00 WAT**. About **63 hours** left. No extensions; commits after the deadline are not evaluated.

> **Coordination note:** another session was editing `src/App.tsx`, `src/components/Panels.tsx`, `src/screens/CaseDetail.tsx`, and `src/styles.css` during the runtime audit (07:14–07:28). Line numbers for those files may have shifted. The core routing/prompt bugs in `src/lib/engine.ts` and `src/lib/ai.ts` were unchanged. Do not overwrite the other session's work.

## The short version

1. **Fix the submission before the gameplay.** `casefile/` has **zero git commits and 161 untracked files**, no remote, and the Devpost draft still has placeholder hosting/repo/video URLs. The configured hosted demo returns **404**, and all three voice notes are failing with **HTTP 429** with no bundled audio fallback. The hackathon requires a public repo with an open-source license. This is a Stage 1 failure right now.
2. **The group chat is Maya-only by construction, not by chance.** `routeGroupQuestion` returns `suspects[0]` on zero matches and wins ties by array order. Maya is first. A clicked avatar becomes a sticky, invisible filter that overrides both text routing and evidence recipients.
3. **The quoted reply is the model continuing a screenplay.** The prompt formats history as `DETECTIVE: …` / `Maya Chen: …` and ends with `The investigator says: …`, without ever saying "output only your own line." `guardReply` and `splitReply` do not strip speaker labels, so the detective's line is stored and rendered under Maya's name.
4. **The fix is not a bigger model.** It is a deterministic floor director, one generated primary reply plus 1–2 authored reactions, per-character voice exemplars, and a hard output contract. The model becomes texture; the authored spine carries the plot.
5. **The offline pack you remember was never implemented.** The case is bundled in JS; only game state and TTS audio are in IndexedDB, and there is no service worker, so a cold offline reload fails. Correct this with a service worker, pre-baked audio, and a visible "case pack sealed" state — not a rebuild around IndexedDB.
6. **Best prize target: Best Web/Chrome ($3,000).** The Grand Prize likely goes to a multi-platform entry. Do not spread thin into Android/iOS with 63 hours left. Make the web app the best web app.

---

## 1. What is actually wrong

### 1.1 The router is a single-addressee system with a first-suspect default

`routeGroupQuestion` (`src/lib/engine.ts:152-186`) does this:

- If `groupTarget` is set, return it immediately; the text is ignored.
- Otherwise score every suspect: +2 per `sheet.topics` substring match, +1 per claim keyword match.
- Start with `best = suspects[0]`, `bestScore = -1`.
- Use `score > bestScore`, so ties keep the first suspect.
- If the best score is `<= 0`, return `suspects[0]`.

Maya is `suspects[0]` (`src/data/signalLost.ts:136-138`). There is no `lead` property; the comment says "the room's lead" but the code uses array order.

A read-only probe of 33 plausible detective lines found:

- **11/33 zero-match questions returned Maya** by the explicit fallback.
- **17/33 returned Maya overall**, including ties.
- Only 6 went to Devon, 4 to Elena, 6 to Marcus.
- 6 of 9 natural `Name, …` prompts reached someone other than the named suspect.

Examples that go to Maya today:

| You type | Routes to | Why |
|---|---|---|
| `hello?` | Maya | zero matches → `suspects[0]` |
| `What happened?` | Maya | zero matches |
| `What did you see?` | Maya | zero matches; Elena is the natural answer |
| `Did anyone hear anything?` | Maya | zero matches; Elena was awake |
| `Devon, where were you?` | Maya | all four tie on `where were you` |
| `Elena, what did you see?` | Maya | `Elena` is not a keyword |
| `Where were you when Julian went outside?` | Marcus | Marcus has `julian` + `where were you`; the demo script says ask Devon |
| `Show me the root audit.` | Marcus | Marcus owns `root audit`; the `admin-token` clue requires **Maya** |

Named address is not parsed. "Marcus" is a topic on Maya, Devon, and Elena — not on Marcus's own sheet. "Maya" appears only in Elena's `elena-maya` claim. So saying a name often routes to the *wrong* person.

**The bug is tested.** `src/data/signalLost.test.ts:273-279` explicitly expects `"hello?"` to route to `suspects[0]`, and `:319-320` does the same for Dead Air. Any fix must change those tests.

**The docs assume routing the code does not provide.** `docs/demo-script.md:71-81` says "Ask Devon: Where were you when Julian went outside?" — the router picks Marcus. `docs/submission.md:204-206` says ask about the root audit/admin token — the router picks Marcus, but the clue requires Maya.

### 1.2 The target is sticky, invisible, and overrides authored evidence

The only way to target someone is to click one of four 32 px avatar buttons in the group header (`src/components/Panels.tsx:69-106`, rendered at `:422-426`). The only selected-state feedback is a white outline (`src/styles.css:1793-1800`). There is no "ROOM" button and no `TO: Maya` label. The composer placeholder changes only while the textarea is empty (`src/components/Panels.tsx:678-684`).

The target:

- Is set only at `src/App.tsx:1538-1541`.
- Is persisted in `PersistedState` (`src/lib/storage.ts:21-22`) and restored at `src/App.tsx:219-225`.
- Is **never cleared** after a reply, a thread switch, or a reload.
- **Overrides `clue.presentTo`** in `handlePresentClue` (`src/App.tsx:753-760`). With Maya targeted, presenting the admin audit or Elena's photo goes to Maya, so Marcus/Elena never deliver their authored crack lines.

A player who clicks Maya's face to inspect her profile has silently converted the group into a Maya-only channel, possibly across reloads. That is the worst possible combination: sticky state with almost no visible state.

### 1.3 One player message = one suspect = no room

`handleSend` creates exactly one pending message for one suspect (`src/App.tsx:593`) and makes exactly one model call (`src/App.tsx:610-621`). There is no ambient chatter, no second speaker, no multi-suspect scheduler, and no "someone else chimes in" logic.

The only second voices are `clue.groupReaction` lines, and they only fire on **first-ever** clue discovery (`src/App.tsx:660-685`, `src/lib/engine.ts:206-207`). If the clue was already unlocked in a DM, asking about it in the group produces silence. The eight authored reactions are distributed **5 Maya, 3 Marcus, 0 Devon, 0 Elena** (`src/data/signalLost.ts:751-1183`). Even the scripted room reinforces the Maya/Marcus show.

Typing state is single-speaker too: `pendingName` comes from the first pending message (`src/components/Panels.tsx:371-376`). There is no set of typers.

### 1.4 The prompt is a screenplay, so the model writes one

`buildSuspectPrompt` (`src/lib/engine.ts:298-368`) formats the recent thread as:

```text
Maya Chen: I've exported the lock log...
Devon Reyes: Okay, this is not funny anymore...
DETECTIVE: Did anyone touch the lock?
Maya Chen: I exported the log at 6:58...
The investigator says: Quite convenient, isn't it? Now you get to lead the company.
```

Then it says `You are in #offsite-weekend with the other suspects. The investigator is questioning the room.` (`:327-331`) and `Reply in 2-3 short sentences of dialogue` (`:353`). It never says "only you speak", "do not write the investigator's line", or "do not prefix your name." The model reasonably continues the screenplay.

I ran the exact quoted text through the real `guardReply` and `splitReply`:

- `guardReply(...).failed === false` — it passes unchanged.
- `splitReply(...)` returns three bubbles:
  1. `Detective: Quite convenient, isn't it? For you isn't it?`
  2. `Now you get to lead the company.`
  3. `Maya Chen: The company's success is paramount...`
- All three are stored in one `Message` with `suspectId: "maya"` and rendered under Maya's name (`src/components/Panels.tsx:553-623`).

The canonical unsanitized text is stored (`src/App.tsx:641-648`) and fed back into the next prompt as `Maya Chen: Detective: …`, so the contamination compounds.

The flat corporate voice has separate causes:

- No voice examples. The prompt gives adjectives (`Clipped, technical, controlled`) but not lines Maya actually says.
- One shared `2-3 sentences` rule for all four; no per-character shape.
- No `temperature`, `maxOutputTokens`, or stop sequences on the suspect models (`src/lib/ai.ts:60-96`).
- The model's clock is frozen at `caseFile.clockStart` while the UI clock advances (`src/lib/engine.ts:336`).
- Normal group sends pass no `stageDirection` (`src/App.tsx:611-619`).
- The medium directive explicitly says "deflect", so the model picks a generic corporate deflection rather than Maya's authored ones.

### 1.5 The prompt leaks the killer's method, and the privacy claim is false

`caseFile.truth` (the sealed solution) is not sent to suspect prompts. But `buildSuspectPrompt` sends the suspect's full `sheet`, including:

- `What you actually did: ${suspect.sheet.actualNight}`
- `What you are hiding: ${suspect.sheet.hiding}`
- `What you know: ${suspect.sheet.knows.join(" ")}`

For Marcus, `actualNight` describes the murder and the log rewrite (`src/data/signalLost.ts:562-565`). The model is told exactly how he did it, then told "Never confess." A small model can leak that in a second sentence; the current regex guard does not catch paraphrases.

Worse, on cloud fallback the same prompt goes to Gemini cloud (`src/lib/ai.ts:191-205`). `PREFER_ON_DEVICE` can also fall back automatically if local is not ready. So the README/submission claim that "the suspect's sheet never leaves the machine" (`README.md:15`, `docs/submission.md:129-137`) is **false** on the fallback path.

This is both a judging credibility risk and a game-integrity risk. The fix is not to remove the fallback; it is to make the split honest and better:

- **Local (`ONLY_ON_DEVICE`)**: full dossier, secrets, private thread.
- **Cloud fallback**: a reduced public profile (persona, cover story, public facts, claims already revealed), never `actualNight`, `hiding`, or `knows`.
- Show the difference in the signal log: `LOCAL · FULL DOSSIER` vs `CLOUD · PUBLIC PROFILE`.

That is a stronger hybrid story than the current claim, and it is demonstrable.

### 1.6 Clue unlocks depend on the model's wording, and the clue graph disagrees with the router

`discover` requires **both** the player's `askAbout` match and the model's `replyMentions` match (`src/lib/engine.ts:206-222`). If the model gives a generic deflection that does not contain the exact keyword, the exhibit never lands. The demo's key beats are therefore hostage to small-model phrasing.

The router makes it worse. Every clue has an `unlock.suspectId` that is the only person who can unlock it (`src/lib/engine.ts:209`). But the router often sends the question to a different person:

- `admin-token` requires Maya (`src/data/signalLost.ts:1154-1176`).
- "Show me the root audit" routes to Marcus, because Marcus owns `root audit`, `admin token`, `lock`, `audit`.
- Marcus's reply is then rejected by the suspect-ID check, so the exhibit never lands.

The same mismatch can make the intended demo path fail even when the presenter follows the script. The fix is **clue-aware routing**: if the player's text matches a clue's `askAbout`, route to that clue's `unlock.suspectId` first, before topic scoring. Then make the unlock deterministic: a correctly directed question is enough; use the authored `crackReaction` if the model does not mention the keyword.

The current tests only exercise ideal replies containing the exact keywords (`src/data/signalLost.test.ts:167-247`), so they give false confidence.

### 1.7 Other high-value bugs found

| Severity | Bug | Evidence | Why it matters |
|---|---|---|---|
| High | Guard is brittle and bypassable. "It was Marcus. He did it." passes; "Marcus was on the deck…" passes; innocent lines can falsely trigger. | `src/lib/engine.ts:370-376`, `:462-477` | The killer can leak in a second sentence or paraphrase; innocent lines get a canned refusal. |
| High | Speaker labels corrupt discovery. The model's invented `Detective:` line can satisfy `replyMentions`. | `src/lib/engine.ts:218`, `:239-241` | Clues unlock without the suspect saying anything substantive. |
| High | Sticky target overrides evidence recipients. | `src/App.tsx:753-760` | Authored cracks for Marcus/Elena never fire; Maya answers the evidence beat. |
| Medium | Substring matching has no word boundaries. `lock` matches `clock`, `bar` matches `bargain`, `room` matches `broom`. | `src/lib/engine.ts:169`, `:173`, `:213`, `:218`, `:228`, `:240` | Erratic routing and false unlocks. |
| Medium | `splitReply` caps bubbles, not sentences. When the limit is reached, every remaining sentence is appended to the last bubble. | `src/lib/text.ts:51-59` | A 5-sentence reply still renders as 3 bubbles. |
| Medium | Markdown bold is mangled. `**Maya Chen:**` becomes `** I was…`. | `src/lib/engine.ts:433-435` | Visible artifacts in chat. |
| Medium | Empty model output produces a silent message. `guardReply` returns `""` with `failed:false`; `splitReply` returns `[]`. | `src/lib/engine.ts:480-486`, `src/lib/text.ts:45` | The player sends a message and gets a blank non-answer. |
| Medium | No retry for bad on-device output. Only the Chromium stub retries in cloud. | `src/lib/ai.ts:191-218` | A local demo can fail hard even when cloud is available. |
| Medium | Rejected model init promises are cached forever. | `src/lib/ai.ts:49-50`, `:53-99` | A transient failure poisons all later calls until reload. |
| Medium | No send lock in `handleSend`; no pending lock in `handleQuoteToGroup`. | `src/App.tsx:573-607`, `:1054-1060` | Rapid sends can duplicate player messages and interleave replies. |
| Medium | Prompt clock is frozen at 7:00 AM. | `src/lib/engine.ts:336` | The model never knows time has passed. |
| Low | Initial group chat has no pinned exhibit cards, contrary to the docs. | `src/lib/engine.ts:37-79` | The docs claim the smart-lock export and Maya's note are pinned; they are not. |
| Low | Persistence key is still `dead-air:state:v3`. | `src/lib/storage.ts:11` | Legacy naming; confusing and risky if cases share suspect IDs. |

### 1.8 Runtime reality: the demo is not currently judge-safe

A full browser audit (Chrome 158, 1440×900 and 1280×720, mock and real Firebase paths) found demo-blocking issues that are independent of the writing bugs:

| Sev | Finding | Evidence | Fix |
|---|---|---|---|
| **S0** | **The hosted URL is 404.** | The configured project's `.web.app` and `.firebaseapp.com` both return 404. `dist` is stale (bundle 04:52, source 07:14). | `npm run build && firebase deploy --only hosting`; verify 200 and a clean-profile playthrough. |
| **S0** | **All three voice notes fail with HTTP 429.** | Real run: `gemini-3.8-flash-lite-tts` returns 429; after 45 s, IndexedDB has **0** `dead-air:audio:*` keys; `public/` and `dist/` contain **0** WAV/MP3 files. | Pre-generate the three notes and bundle them; live TTS becomes optional. |
| **S0** | **Cold offline reload fails.** | Network off + reload → `net::ERR_INTERNET_DISCONNECTED`; no service worker in `src/main.tsx` or `dist`. | Add a service worker with `navigateFallback: "index.html"`; precache shell, fonts, art, audio. |
| **S1** | **Normal Chrome 158 exposes no `window.ai`.** | `window.ai` is `undefined` in headed and headless Chrome 158. `localReady=false`, so the composer is disabled offline and the Wi-Fi-off beat cannot work. | Verify the Prompt API/model on the demo laptop before recording; document the prerequisite; never fake `ON_DEVICE`. Cut or clearly label the hosted Wi-Fi beat. |
| **S1** | **Boot gates the composer for 8–11 s.** | Real path: **8.08 s / 10.48 s** to usable composer. With AI endpoints blocked: **1.34 s**. The local probe falls back to a cloud call; the progress bar sits at 0% with no step changes. | Open the desk immediately; initialise local in the background; skip the cloud probe when `window.ai` is absent. |
| **S1** | **The first exhibits are not pinned and the loop is not taught.** | `createInitialThreads` adds only system messages + openers (`src/lib/engine.ts:40-78`). The docs claim the smart-lock export and Maya's note are pinned. `linesOfInquiry` is authored (`src/data/signalLost.ts:1316`) but never rendered. | Seed the two free exhibits as chat attachments; add a 3-step objective card and suggested-question chips. |
| **S1** | **"AUDIO READY" is false.** | `ArtifactModal` shows "AUDIO READY" before checking cache (`src/components/ArtifactModal.tsx:469-477`); clicking produces "HQ COULD NOT SYNTHESIZE THIS NOTE." | Check IDB/static audio on mount; show `CACHED` / `NOT CACHED`. |
| **S2** | **Evidence popover never closes.** | Clicking the chat, Escape, and switching to a DM all leave `.evidence-pop` visible. | Close on outside click, Escape, and thread change. |
| **S2** | **The verdict can be a 30–60 s static "SEALED" wall.** | 30 s timeout × 2 attempts + 900 ms (`src/lib/ai.ts:340-358`); the overlay has no progress. | 10 s timeout, "HQ is reviewing… n s", cancel/retry. |
| **S2** | **Reload returns to the landing page; the button says START, not RESUME.** | `booted` is not persisted (`src/lib/storage.ts:14-24`); `CaseDetail` only shows RESUME when `booted` (`src/screens/CaseDetail.tsx:207`). | Persist `booted`/`savedAt`; show "CONTINUE CASE". |
| **S2** | **The case-file modal is clipped at 1280×720.** | `.cf-scroll` is 527 px visible vs. 693 px content; the third method option is cut at the fold; the scrollbar is an invisible overlay. | Compact the form at ≤720 px or add a visible scroll affordance. |
| **S2** | **Modal focus escapes to the background.** | 16 Tab presses moved focus behind the case-file modal; 18 background controls remain focusable. | Trap focus, make the backdrop inert, restore focus on close. |
| **S2** | **No channel switch at ≤760 px.** | `.rail { display:none }` (`src/styles.css:3705-3707`); no replacement. | Add a channel switcher or bottom sheet. |
| **S3** | **10 px metadata is hard to read on video.** | `.msg-name`, `.channel-role`, `.chat-sub` are 10 px; `--decode-faint #4d5558` on `#0e1011` is low contrast. | Raise to 12 px and increase contrast. |
| **S3** | **Chat replies are not announced to screen readers.** | No `aria-live` on the stream or typing state. | Add `aria-live="polite"`. |

**Measured time-to-play (local dev):**

| Stage | Mock | Real |
|---|---:|---:|
| Landing → case detail | ~0.45 s | ~0.45 s |
| Boot → usable composer | **0.77 s** | **8.08–10.48 s** |
| First player-triggered reply | 1.05–1.29 s | **2.54 s** |
| First exhibit card | same as reply | same as reply |
| First voice note cached | 0/3 | **0/3 (429)** |
| Verdict worst case | 1.53 s | **up to ~61 s** |

The 8–11 s boot is not fatal by itself, but the frozen progress bar reads as a hang, and it delays the TTS job. The bigger problem is that the central "Wi-Fi off, still on-device" beat is unavailable in a normal Chrome install. The video can still prove it on a prepared laptop; the hosted app must be honest about the fallback and the prerequisites.

---

## 2. What "proper" looks like

### 2.1 The floor director

Replace the single `routeGroupQuestion` decision with a deterministic director. Order:

1. **Clue match.** If the player's text matches a clue's `askAbout`, primary = that clue's `unlock.suspectId`. This makes the intended solution path work: "root audit" → Maya; "bar receipt" → Devon; "11:40 photo" → Elena; "11:42 entry" → Marcus.
2. **Named address.** Parse `@Maya`, `Maya,` or `ask Devon`. The named suspect wins over a sticky target.
3. **Explicit target.** If the player clicked a target and did not name someone else, use it.
4. **Score topics/claims/domains**, with an airtime penalty so the same person cannot answer three times in a row. No `suspects[0]` fallback.
5. **No match:** return a room response or rotate to the least-recently-spoken suspect. Never silently choose Maya.

Reactors: pick 1–2 other suspects by domain/reactivity. Reactors use **authored lines**, not model calls. They do not advance clues.

Turn budget: max 3 suspect messages per player turn (1 primary + up to 2 reactors), max 1 generated line per turn.

### 2.2 The voice bible

Adjectives are not a voice. Each suspect needs 3–4 exemplar lines in their actual rhythm, a shape, a typing pace, and a fallback.

| Character | Shape | Typing | Domains | Tell | Fallback |
|---|---|---|---|---|---|
| Maya | 1–2 full sentences, exact numbers | 1.1–2.6 s | cap table, equity, audit, lock | corrects small details | "I don't speculate. I check." |
| Devon | 2–3 short fragments, jokes | 0.7–1.6 s | bar, recruiter, alibi | calls you "boss" when nervous | "Okay. That's fair. That's fair." |
| Elena | 1–2 fragments, lowercase, ellipses | 1.6–3.4 s | photo, glass, deck, being awake | describes the room, not people | "I don't know. I'm sorry." |
| Marcus | 1 dense technical message | 1.3–2.8 s | lock, bridge, token, system | over-explains systems | "That's not what the log says." |

Use the existing authored lines as exemplars: `groupOpeningLine`, `sheet.deflects[0]`, `claims[].text`, `crackReaction`. The data is already there; the prompt is not using it as voice samples.

### 2.3 The two-beat turn

One player message should produce a small scene, not one reply:

| Time | Event |
|---|---|
| 0 ms | Player message appears |
| 400–700 ms | "Seen by 4" |
| 700–1100 ms | Reactor 1 types → short authored backchannel |
| 900–1300 ms | Primary types |
| 2.2–3.0 s | Primary first bubble (`ON-DEVICE · 1.4s`) |
| +450–800 ms | Primary second bubble |
| 3.8–5.2 s | Reactor 2 or system event |
| 6 s local / 10 s cloud | Authored fallback if the model has not returned |

Never let more than 1.5 s pass without a visible event. The composer stays open; queue up to 2 player messages. The current fixed `Promise.all([generate, sleep(900)])` (`src/App.tsx:610`) and the disabled composer are the wrong shape.

### 2.4 The authored spine, the generated texture

The case should never depend on the model to reveal a clue. When the player asks the right question:

1. The clue unlocks deterministically.
2. An exhibit card lands.
3. The suspect's authored `crackReaction` lands if the model did not say the keyword.
4. The room reactor adds one line.

The model's job is to make the interrogation feel responsive, not to carry the plot. This is how *Her Story* and *Obra Dinn* feel authored while still giving the player freedom.

### 2.5 The hybrid HUD

A 10 px source chip is not proof. Add:

- A full-width route row under each generated message: `ON-DEVICE · NANO · 1.4s` or `CLOUD · FLASH-LITE · 0.8s`, with a colored left border.
- A session footer: `14 turns · 13 local · 1 cloud · avg 1.6s`.
- A labeled `SIGNAL LOG` button with a count badge, not a tiny icon.
- A header trace: `LOCAL → NANO → 1.2s` while generating.
- A visible difference between `LOCAL · FULL DOSSIER` and `CLOUD · PUBLIC PROFILE`.

### 2.6 The offline case pack

What you remember is the right idea, but the current implementation is only half there:

- The case is bundled in JS; IndexedDB holds game state and base64 TTS audio (`src/lib/storage.ts`).
- There is no service worker, so a cold offline reload fails.
- TTS is generated at first run; a failed or slow TTS call can break the demo beat.

Minimal correct version:

1. **Service worker** caches the app shell (`index.html`, hashed JS/CSS, fonts, art). A hand-written `public/sw.js` is enough; no new dependency needed.
2. **Pre-bake the three voice notes** into `public/audio/` and load them as the first fallback before TTS. The hybrid story still holds: the cloud wrote them once, the device performs them forever.
3. **Store the case pack** (case JSON + audio blobs) in IndexedDB under a versioned key. Show `CASE PACK · SEALED` in the boot screen. This is a cache, not a real download; label it honestly.
4. **Request persistence** with `navigator.storage.persist()` and show `navigator.storage.estimate()` in the signal log.
5. **Do not store base64 audio**; use `Blob`/`ArrayBuffer` to avoid the 33% size overhead.

---

## 3. The 64-hour plan

### Priority 0 — submission blockers (do today)

| Item | Why | Effort |
|---|---|---|
| Create a standalone public repo for `casefile/` | Required; currently 0 commits, 161 untracked files, no remote | 0.5 h |
| **Deploy the hosted demo** — the configured URL is currently **404** | Judges may test it; a 404 is the only unrecoverable demo failure | 0.5–1 h |
| **Bundle the three voice notes** — live TTS is returning **429** | The voice note is the emotional payoff and the offline proof; no audio is currently cached | 1–2 h |
| **Verify the local model on the demo laptop** — normal Chrome 158 has no `window.ai` | The Wi-Fi-off beat cannot run without the Prompt API/model; the hosted app must fall back honestly | 0.5 h |
| Replace placeholder URLs in `docs/submission.md` | Current draft is not submittable | 0.25 h |
| Resolve the OpenCode font license | `public/fonts/opencode.otf` is **not** Apache 2.0 and has no published license; the hackathon requires rights to third-party material | 0.5 h, or replace with a licensed display face |
| Record and upload the 3-minute video | Required; YouTube processing can take hours | 2–3 h |
| App Check on the hosted build | Cloud calls fail without it; debug tokens are accepted | 0.5 h |
| Add "built during the submission period" disclosure if applicable | Required for existing apps | 0.25 h |

### Priority 1 — the fixes that make the video convincing

| Rank | Fix | Files | Effort | Acceptance test |
|---|---|---|---|---|
| 1 | Clue-aware floor director; named address; no Maya fallback; airtime penalty; update tests | `src/lib/engine.ts:152-186`, `src/App.tsx:578-581`, `src/data/signalLost.test.ts:273-279` | M (2–3 h) | 5 different questions hit ≥3 different suspects; "Devon, where were you?" hits Devon; "hello?" does not hit Maya; "root audit" hits Maya |
| 2 | Deterministic clue unlock + authored crack fallback | `src/lib/engine.ts:194-264`, `src/data/signalLost.ts` | M (1–2 h) | The demo's cap-table, admin-token, bar-receipt, deck-photo beats land with a generic model reply |
| 3 | Output sanitizer + validator + one retry + per-suspect fallback | `src/lib/engine.ts:428-487`, `src/lib/text.ts:34-66`, `src/lib/ai.ts:210-218` | S–M (2 h) | The exact quoted sample renders as Maya-only; no `Detective:`/`Maya Chen:`/`**`; max 3 sentences; no `As an AI` |
| 4 | Prompt rewrite: one speaker, 3 voice exemplars, shape, current clock, generation config, stop sequences | `src/lib/engine.ts:298-368`, `src/lib/ai.ts:23-31`, `:60-96` | M (2–3 h) | Maya sounds clipped/numeric; Devon jokes; Elena fragments; Marcus technical; no prompt echo |
| 5 | Target UX: visible `TO:` chip, ROOM button, clear after send, evidence recipient precedence | `src/components/Panels.tsx:69-106`, `:422-426`, `:678-684`, `src/App.tsx:753-760`, `:1538-1541`, `src/styles.css:1765-1800` | S–M (1–2 h) | The player can always see who will answer; presenting the audit goes to Marcus; no sticky Maya |
| 6 | Two-beat turn + authored reactors + multi-typing | `src/App.tsx:593-730`, `src/data/signalLost.ts` | M (3–4 h) | After a room question, ≥2 suspect messages land in <5 s; no dead air >1.5 s; Devon and Elena react at least once |
| 7 | Hybrid privacy split: local full dossier, cloud public profile, route labels | `src/lib/engine.ts:298-368`, `src/lib/ai.ts:162-219` | M (2–3 h) | The submission claim is true; the signal log shows `LOCAL · FULL DOSSIER` / `CLOUD · PUBLIC PROFILE` |

### Priority 2 — speed and demo polish

| Item | Why | Effort |
|---|---|---|
| Prewarm the local model on the landing/case detail; do not block play on download | A cold download can take minutes; the current boot waits 8–11 s | 1–2 h |
| Keep the composer open; queue up to 2 sends; remove the fixed 900 ms wait | The room should not freeze while someone types | 1 h |
| Audio UI: show `CACHED` / `NOT CACHED`; remove the false `AUDIO READY` | The modal currently claims audio exists before checking | 0.5 h |
| Seed the two free exhibits + a 3-step objective card; use `linesOfInquiry` as suggested-question chips | The first 60 seconds currently teach atmosphere, not the loop | 1–2 h |
| Full-width route stamps + session footer + labeled signal log | Judges need to see the hybrid split in 10 seconds | 1 h |
| Staged opening: reveal the four openers over 6–8 s | The room should feel alive on arrival | 1 h |
| Read receipts ("Seen by 3", one name missing) + one authored deleted message | Cheap realism | 1 h |
| Persist `booted`/`savedAt` and show `CONTINUE CASE` | A refresh currently looks like a full reset | 0.5–1 h |
| Fix evidence popover: close on outside click, Escape, thread change; add `OPEN` vs `PRESENT` | A stuck overlay in a 3-minute demo is embarrassing | 0.5 h |
| Verdict: 10 s timeout, "HQ is reviewing… n s", cancel/retry | The current 30–60 s static SEALED wall looks frozen at the climax | 1 h |
| Compact the case-file modal at ≤720 px height; visible scroll affordance | The third method option is cut off at 1280×720 | 0.5–1 h |
| Focus trap + `aria-live` on the chat stream | Accessibility and judge polish | 1 h |
| Raise 10 px metadata to 12 px and increase faint-label contrast | 720p video readability | 0.5 h |

### Priority 3 — offline pack

| Item | Why | Effort |
|---|---|---|
| Service worker for the app shell | Cold offline reload currently fails | 1 h |
| Case pack in IndexedDB + `CASE PACK · SEALED` status | Makes the offline story visible and true | 1–2 h |
| Blob audio + `navigator.storage.persist()` | Removes base64 overhead; protects the pack | 0.5 h |
| Diegetic offline failure: `SCRIPTED` field lines instead of "chat paused" | The current offline dead end breaks the fiction | 1 h |

### What to cut

- Do not add a second case, voice input, multiplayer, Android/iOS, or a runtime case generator.
- Do not build a vector database or an autonomous agent simulation. Keyword retrieval + authored lines is enough.
- Do not switch to the direct Chrome Prompt API. It supports multi-turn, but switching now means rebuilding the cloud fallback and route reporting.
- Do not fake an `ON_DEVICE` stamp. The judges will test it.

---

## 4. Demo script changes

The existing script (`docs/demo-script.md`) has the right bones but relies on routing that does not work. Change these beats:

1. **0:34–0:58 — Let the room answer.** Ask the room: "It's 7:04. The back door opened from inside at 11:42. Where were you?" Expect Devon first ("I was in my room, boss"), then Maya (exact times), then Marcus (technical deflection). This shows four distinct voices in one turn.
2. **0:58–1:18 — The cap table.** Ask Maya: "What does the board memo do to Marcus?" The cap table lands. Marcus reacts: "That annex was confidential."
3. **1:18–1:34 — The root audit.** Ask Maya: "Pull the root audit. Who rewrote the lock event?" The admin audit lands. This is the clue-aware routing fix in action.
4. **1:34–1:50 — The DM pressure loop.** DM Devon: "Where were you?" He admits the bar. Click **SHARE WITH #OFFSITE-WEEKEND**. The room goes quiet, then Maya reacts. This is the game's most distinctive mechanic and it is already implemented (`src/App.tsx:1054`).
5. **1:50–2:04 — Elena's photo.** Ask Elena about the 11:40 photo. The reflection lands.
6. **2:04–2:14 — Wi-Fi off (only on a verified laptop).** Ask Marcus: "You said you were asleep. Explain the 11:40 photo." The reply must still run on-device. Point at the route row and the session footer. **Do not record this beat on a normal Chrome install:** the audit found `window.ai` undefined in Chrome 158, so the composer disables offline and the beat fails. Verify the Prompt API/model on the demo laptop first, and state the prerequisite in the submission. Never label a cloud fallback `ON_DEVICE`.
7. **2:14–2:26 — Voice note.** Play Elena's whisper. It is pre-baked, so it works offline.
8. **2:26–2:50 — Accuse and verdict.** Marcus, equity clawback, stairs, photo + audit + cap table, 11:40 timeline. The cloud verdict returns.
9. **2:50–3:00 — Signal log.** Show the local/cloud split and the total.

The video must show a **real** local turn, not a badge. Record on the demo laptop with the model already downloaded. Upload early.

---

## 5. Judging and prize strategy

Judging criteria are equally weighted (1–5):

| Criterion | DECODE today | What to strengthen |
|---|---|---|
| **Technological Implementation** — effective use of Firebase AI Logic hybrid inference | Strong in code; live proof unverified | Show a real on-device turn offline, a real cloud turn online, and the actual `inferenceSource`/latency. Add the privacy split. |
| **Design** — complete, coherent product, not a proof of concept | Strong on paper; the chat feels dead in play | Fix the group room, the target UX, and the clue beats. |
| **Potential Impact** — credible problem for a real audience | Weakest. A murder mystery is entertainment | Frame the audience: interactive-fiction players with unreliable connections; privacy-conscious players; a template for narrative apps with private character state. |
| **Quality of the Idea** — creative, non-obvious use of hybrid inference | Strong. "The network drop is the story" | Make the split legible in the first 30 seconds. |

**Prize target: Best Web/Chrome ($3,000).** The Grand Prize likely goes to a multi-platform entry; a strong single-platform app can win, but do not bet the remaining time on it. The official FAQ says one platform is enough.

**Submission checklist:**

- Public GitHub/GitLab repo, Apache 2.0, no secrets, setup instructions.
- Hosted URL (strongly encouraged; test in a clean Chrome profile).
- Public YouTube video ≤3 minutes, English, showing the app running.
- Devpost write-up with real URLs, testing instructions, Firebase AI Logic usage, App Check notes, Chrome/model prerequisites, and an honest fallback description.
- If the app predates Nov 11, a summary of work done during the submission period.
- Rights to all third-party assets, including the OpenCode font.

---

## 6. Decisions I need from you

1. **Create a standalone public repo for `casefile/`?** `gh` is authenticated as `solomonadzape95`. I would initialize inside `casefile/`, commit, and push — not the platformer root.
2. **Deploy the hosted demo?** The local `.firebaserc` points at `deadair-30303`. Is that the project you want to use, or a new one?
3. **OpenCode font:** do you have permission to redistribute it, or should I replace it with a licensed display face before the repo goes public?
4. **Approve Priority 1?** I would start with the floor director + deterministic clue unlock + output sanitizer + target UX + tests, then the voice prompt and two-beat turn.
5. **Offline pack:** do you want the visible "case pack sealed" beat, or is reliable offline play enough?
6. **Video:** are you recording it, or should I prepare the exact shot list and click path?

---

## Appendix: verified technical facts

- `gemini-3.5-flash-lite` and `gemini-3.8-flash-lite-tts` are valid, current model IDs. Do not change them.
- Firebase AI Logic's on-device **web** path is single-turn. The recent-turns-in-prompt workaround is correct.
- Chrome 139+ is the minimum, not a guarantee. The model may still be downloading, unavailable, or purged. Probe the runtime and never equate "Chrome detected" with "local ready."
- The direct Chrome Prompt API supports multi-turn sessions, system prompts, streaming, and JSON schema. It is a viable future upgrade, not a 63-hour change.
- `response.inferenceSource` returns the SDK literal `"on_device"` / `"in_cloud"`; the current lowercase comparison is correct.
- App Check tokens are required for cloud calls; local inference does not need a cloud request. Offline cloud calls cannot refresh a token.
- IndexedDB alone does not make the app load offline. A service worker is required.
- The 22 GB figure in `docs/firebase-setup.md` is a free-disk requirement, not the model's download size.
- The README says Chrome 139+ and a flag; the setup doc says Chrome 158+ and 22 GB. Reconcile these to the exact browser/model you test before submitting.
- Runtime audit on Chrome 158: `window.ai` is `undefined`, the configured hosted URL returns 404, all three TTS calls return 429, and a cold offline reload fails. These are measured, not inferred. Re-test after any parallel edits settle.
