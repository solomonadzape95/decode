# DECODE / Signal Lost — UI integration spec

**Handoff for the UI owner.** Engine and content are landing in parallel. This is the contract: exact imports, state, call order, timing, and acceptance. Baseline before wiring: **60 tests pass**, `npm run typecheck` clean.

**Rule zero:** do not edit engine or content files from this spec. If a signature below is missing, stop and reconcile with that owner; do not re-implement the prompt, director, or clue graph in `App.tsx`.

## 0. Engine contract and shared state
```ts
// src/lib/director.ts
planTurn(args: {
  caseFile: CaseFile; participants: Responder[]; text: string;
  targetId: string | null; notebook: Notebook;
  recentMessages: Message[]; intents: Intent[];
}): TurnPlan; // .mode: "direct" | "roll-call" | "room"; .rollCall?: Responder[]
parseAddress(text: string, participants: Responder[]): AddressMatch | null;
phraseMatches(text: string, phrase: string): boolean;
```

`generateSuspectReply` must accept `tone?: Tone`, `intent?: Intent`, and the existing `stageDirection`. If that has not landed yet, build the request as a variable (extra properties are allowed) and flag the engine owner; do not cast the function. **Contacts are authored-only in this build**: never pass a `Contact` as `suspect`. `setInferenceOverride(mode: "auto"|"local"|"cloud"|"scripted")` is needed by Judge DEMO and must never relabel cloud/scripted as `ON_DEVICE`.

Additive state (engine owner lands in `src/types.ts`):

```ts
type ContactStatus = "hidden" | "request" | "dm" | "group";
interface AppState { contactStates: Record<string, ContactStatus>; recoveredNotes: RecoveredNote[]; }
interface RecoveredNote { id: string; label: string; text: string; at: number; }
interface Message { recoverWithClueId?: string; recovered?: boolean; }
```

`contactStates` and `recoveredNotes` must be added to `PersistedState` (`src/lib/storage.ts` is shared; coordinate). Keep `groupTarget` persisted, but clear it after every send/presentation.

## 1. `handleSend` replacement
```ts
import { planTurn, parseAddress, phraseMatches } from "./lib/director";
import { signalLostIntents } from "./data/intents";
import { signalLostContacts, INITIAL_CONTACT_REQUESTS } from "./data/contacts";
import { signalLostContactClues, signalLostContactIntents } from "./data/contactClues";
import { getVoiceProfile } from "./lib/voice";
import type { Contact, Responder, TurnMode } from "./types";
```

Build the playable case once and use it in `makeInitial`, thread/notebook creation, and every `caseFile` prop, so `getClue`/`discover`/the accusation form see contact clues:

```ts
const PLAYABLE_CASE: CaseFile = { ...signalLost, clues: [...signalLost.clues, ...signalLostContactClues] };
const PLAYABLE_INTENTS = [...signalLostIntents, ...signalLostContactIntents];
```

Helpers (local to `App.tsx`; never `getSuspect` for contacts):

```ts
const getResponder = (cf: CaseFile, cs: Contact[], id?: string | null) => id
  ? cf.suspects.find((s) => s.id === id) ?? cs.find((c) => c.id === id) : undefined;
const groupContacts = (state: AppState) => signalLostContacts.filter((c) => state.contactStates[c.id] === "group");
const groupParticipants = (state: AppState): Responder[] => [...state.caseFile.suspects, ...groupContacts(state)];
const privateIntents = (r: Responder) => PLAYABLE_INTENTS.filter((i) => !i.requiresGroupMember && (!i.ownerId || i.ownerId === r.id));
```

For a **private** thread, participants are `[responder]`, `targetId` is `responder.id`, `mode` is `"direct"`, and intents are `privateIntents(responder)`. For the **group**, participants are `groupParticipants(state)`, intents are `PLAYABLE_INTENTS`, and `targetId` is `state.groupTarget`.

```ts
async function runTurn(send: { text: string; targetId: string | null; threadId: string }) {
  const thread = getThread(state.threads, send.threadId); if (!thread) return;
  const responder = getResponder(state.caseFile, signalLostContacts, thread.suspectId);
  if (!responder && thread.kind === "private") return;
  const participants = thread.kind === "group" ? groupParticipants(state) : [responder!];
  const plan = planTurn({
    caseFile: PLAYABLE_CASE, participants, text: send.text,
    targetId: thread.kind === "group" ? send.targetId : responder!.id,
    notebook: state.notebook, recentMessages: thread.messages,
    intents: thread.kind === "group" ? PLAYABLE_INTENTS : privateIntents(responder!)
  });
  const mode: TurnMode = thread.kind === "group" ? plan.mode ?? "direct" : "direct";
  const primary = getResponder(state.caseFile, signalLostContacts, plan.primary.id) ?? responder!;
  const cleanText = parseAddress(send.text, participants)?.text ?? send.text;
  const stageDirection = mode === "direct" ? (plan.intent ? `The investigator is asking about: ${plan.intent.label}.` : undefined) : "Answer first in the room. One short message; the others will react.";
  // append player + clear target; set typing; then schedule primary/reactors per §2
  const suspect = PLAYABLE_CASE.suspects.find((s) => s.id === primary.id);
  const result = suspect ? await generateSuspectReply({ caseFile: PLAYABLE_CASE, suspect, thread,
    playerText: cleanText, channel: thread.kind, stageDirection, notebook: state.notebook,
    difficulty: state.difficulty, tone: plan.tone, intent: plan.intent })
    : authoredContactReply(primary, cleanText, thread.kind);
}
```

`authoredContactReply` checks matching `privateOnly` claims in DMs, then `opener`; in groups it checks non-private claims, then `groupReactions`, then `opener`.

**Direct:** one primary reply. **Roll-call / room:** use `plan.rollCall` (not `plan.reactors`) for the full order; `rollCall[0]` is primary. Generate only the primary; every other voice is authored.

**`getResponder` is mandatory** in `App.tsx`, `Panels.tsx`, and the rail. Contacts use `contact.color` + initials/`Avatar` fallback; never assume `/art/avatars/.../priya.svg` exists.

**Clue gating (keep `discover`):**

```ts
const clue = plan.clueId ? getClue(PLAYABLE_CASE, plan.clueId) : undefined;
const askMatch = !clue?.unlock.askAbout?.length || clue.unlock.askAbout.some((k) => phraseMatches(cleanText, k));
const mayForce = Boolean(clue && clue.unlock.suspectId === primary.id && askMatch);
const discovery = discover(PLAYABLE_CASE, state.notebook, primary.id, cleanText, result.text);
if (mayForce && !discovery.clues.includes(clue!.id)) discovery.clues.push(clue!.id);
```

This is why `plan.clueId` is **not** blindly unlocked: `marcus-token` routes to Marcus but `admin-token` is owned by Maya. If `mayForce` and the reply lacks every `clue.unlock.replyMentions`, append the owner's authored line: `owner.sheet.crackReaction` when `owner.sheet.crackClueId === clue.id`, otherwise `owner.sheet.deflects[0]`; for a contact use its matching non-private claim, then `groupReactions[0]`, then `opener`. If generation failed/empty, that authored line becomes the reply (never a blank bubble). Pin the exhibit exactly as today (`EXHIBIT PINNED — …`) and merge discovery.

**Judge trace:** push `{ reason: plan.reason, scores: plan.scores, intentId: plan.intent?.id, clueId: discovery.clues[0] ?? (mayForce ? clue!.id : undefined), tone: plan.tone, mode, primaryId: primary.id, reactorIds: ... }` to a session-only `routeLog`. `plan.reason`/`scores` are judge-only and must never render in normal chat.
## 2. Multi-voice turn orchestration
Replace the single pending message with a typing set: `typingByThread: Record<string, string[]>`, exposed as `typing = typingByThread[activeThread.id] ?? []`. Keep `Message.pending` for old saves only; new turns append real messages as each line lands. Direct turns are player → primary (plus fallback); the reactor rows below apply only to roll-call/room.

| Time from send | Event |
|---|---|
| 0 ms | Player message lands; `groupTarget` clears; primary starts typing |
| 700–1100 ms | Reactor 1 lands (authored) |
| 2.2–3.0 s local | Primary first bubble lands; remove primary typing |
| +450–800 ms | Primary second bubble lands |
| 3.8–5.2 s | Reactor 2 lands (authored) |
| 5.4–6.2 / 6.4–7.2 s | Reactors 3–4, only if `rollCall.length > 3` |
| 6 s local / 10 s cloud | Authored primary fallback if the model has not returned |

`const ms = (id, text) => clamp(700, 2600, text.length * avg(getVoiceProfile(id)?.typing ?? { minMsPerChar: 24, maxMsPerChar: 48 }))`. Start a reactor's typing at `landAt - ms`; never let more than 1.5 s pass without a visible event.

- Reactor lines are authored: `AMBIENT_LINES[speaker.id]?.[n % len] ?? sheet.deflects[n]` for suspects, `groupReactions` for contacts. `AMBIENT_LINES` comes from `src/data/roomLife.ts`.
- Append the player message **before** awaiting generation. Append each NPC message when it lands, not when typing starts.
- Generate the primary with `Promise.all([generateSuspectReply(request), sleep(minPrimaryDelay)])`, where `minPrimaryDelay` is 2200–3000 ms. If generation takes longer, show it when it returns.
- Use `splitReply(result.text)`; append bubble 1, then bubble 2 after 450–800 ms as a second `Message` (same `suspectId`) or as `bubbles` with equivalent visual delay. Record `source`, `latencyMs`, `guardFailed` on the message.
- At the fallback deadline, append the authored primary line and mark the turn's late result ignored. Never append a second primary after the fallback.
- Composer stays open. Queue at most 2 sends: `queue: { text: string; targetId: string | null; threadId: string }[]`; show `QUEUED 1/2` above the composer. Process the queue only when the turn (including reactors) completes, and send each reply to its captured `threadId`. Disable evidence presentation while busy, not typing.
- `CaseRail`/`Messenger` props add `contacts`, `contactStates`, `typingIds`, `onContactAction`; resolve names with `getResponder` instead of deriving `pendingName` from one pending message. `aria-live="polite"` on the stream.

## 3. Target UX
- Add a `ROOM` button to the target stack. It is active when `groupTarget === null`; clicking it clears the target.
- Show a persistent chip in the group header **and** directly above the composer: `TO: ROOM` or `TO: MAYA ×`. While the composer contains a parsed name, show `TO: DEVON · NAMED` even if a target is pinned; the named address wins.
- Run `parseAddress(input, groupParticipants)` on every composer change. `@Maya`, `Maya,`, `hey Priya`, and `ask Devon` are supported. Chip click clears the pinned target; named text is not cleared.
- Clear `groupTarget` after send and after evidence presentation (or offer a pinned-target X). Persist it and restore against `getResponder` (suspects + contacts), not `caseFile.suspects` alone.
- `handlePresentClue` precedence:

```ts
const authored = clue.presentTo ? getResponder(caseFile, contacts, clue.presentTo) : undefined;
const targeted = state.groupTarget ? getResponder(caseFile, contacts, state.groupTarget) : undefined;
const target = thread.kind === "private"
  ? getResponder(caseFile, contacts, thread.suspectId)
  : authored ?? targeted ?? getResponder(caseFile, contacts, planTurn({
      caseFile: PLAYABLE_CASE, participants: groupParticipants(state), text: clue.label,
      targetId: null, notebook: state.notebook, recentMessages: thread.messages,
      intents: PLAYABLE_INTENTS
    }).primary.id);
```

Authored `presentTo` wins over a mismatched target. Contact targets are authored-only: append their matching non-private claim / `groupReactions`; do not access `target.sheet`. Keep the existing crack sequence for suspects.

## 4. Intent chips
Above the composer, render 2–4 chips from `Intent.label` (as text, not menu options). Clicking **fills** the composer and focuses it; it never sends.

```ts
function suggestIntents(a: { thread: Thread; responder?: Responder; notebook: Notebook; groupIds: string[] }) {
  const pool = PLAYABLE_INTENTS.filter((i) => (!i.requiresGroupMember || a.groupIds.includes(i.requiresGroupMember))
    && (a.thread.kind === "group" || (!i.requiresGroupMember && (!i.ownerId || i.ownerId === a.responder?.id))));
  return pool.map((i) => ({ i, score: (i.clueId && !a.notebook.clues.includes(i.clueId) ? 2 : 0)
      + (i.ownerId === a.responder?.id ? 3 : 0)
      + (i.id === "accusation" && a.notebook.clues.length < 3 ? -5 : 0) }))
    .sort((x, y) => y.score - x.score).slice(0, 4).map((x) => x.i);
}
```

If fewer than 2 remain, fill with `caseFile.linesOfInquiry` as plain chips. Hide chips while the input is non-empty or a turn is busy. After Priya joins, `priya-call` becomes eligible; before that it is filtered by `requiresGroupMember`.

## 5. Contacts and group membership
Content contract (`src/data/contacts.ts`, `src/data/contactClues.ts`):

```ts
export const signalLostContacts: Contact[]; export const INITIAL_CONTACT_REQUESTS: string[]; // ["priya"]
export const CONTACT_ADD_REACTIONS: Record<string, { suspectId: string; line: string }[]>;
export const signalLostContactClues: Clue[]; export const signalLostContactIntents: Intent[];
```

`Contact` fields used: `opener`, `groupAddPrompt`, `groupReactions`, `claims` (the `privateOnly` DM refusal), `clueIds`.

`makeInitial()` sets all contacts `"hidden"`; the discovery trigger (`maya-call`/`priya-discover`) flips Priya to `"request"` and appends `INBOUND CONTACT — PRIYA RAMAN · VANTAGE CAPITAL`; `INITIAL_CONTACT_REQUESTS` is a demo seed. Persist it; on restore default missing ids to `"hidden"` and drop ids not in `signalLostContacts`. Contact DM threads use `threadId: \`private-${contact.id}\`` and the existing `thread.suspectId` field as the responder id until the engine adds a generic field.

**Rail:** a `CONTACT AVAILABLE — PRIYA RAMAN` card with role and two actions. `MESSAGE PRIVATELY` sets `"dm"`, creates the DM thread if needed, appends `contact.opener`, and selects it. `ADD TO GROUP` shows an inline confirm (`ADD PRIYA TO #OFFSITE-WEEKEND? [ADD] [CANCEL]`), then: set `"group"`; append system `PRIYA RAMAN ADDED TO #OFFSITE-WEEKEND`; append `contact.groupAddPrompt` as Priya's first group message (`source: "SCRIPTED"`); append 2–3 authored suspect reactions from `CONTACT_ADD_REACTIONS[contact.id]` (fallback: `sheet.deflects[0..2]` of the three highest-`reactivity` suspects); land `investor-call-log` automatically (`auto: true`) as an exhibit card and merge it into the notebook; refresh the member stack/header.

**Priya gate.** Encode her DM refusal as a `privateOnly` claim in `contacts.ts` (e.g. “I'm not sending the call log over a DM. Add me to the group.”). The contact reply resolver checks matching `privateOnly` claims first in DMs, then `opener`; in the group it checks non-private claims, then `groupReactions`, then `opener`. `priya-call` must have `ownerId: "priya"`, `clueId: "investor-call-log"`, `requiresGroupMember: "priya"`. The clue must expose `unlock.contactId: "priya"`/`requiresGroupMember`/`auto` (engine extends `ClueUnlock`), or, if types stay minimal, use `unlock.suspectId: "priya"` and treat `investor-call-log` as auto on add; `replyMentions` may be empty so the authored ask alone unlocks.

**Case board gate:** render a new `CaseObjective` above `<CaseBoard>`: `VERIFY MAYA'S ALIBI — ADD PRIYA TO THE GROUP` until Priya is `"group"`, then `ASK PRIYA FOR THE CALL LOG` until `notebook.clues` contains `investor-call-log`, then nothing. `CaseBoard.tsx` is shared; do the wrapper in `App.tsx` if needed.

**Verdict gate:** after `judgeAccusation`, if `!notebook.clues.includes("investor-call-log")`, set `outcome: "CHARGES DISMISSED"`, put `THE ALIBI WAS NEVER VERIFIED` in the headline/summary, and append the missed line `"Maya's alibi was never verified — Priya Raman was never added to the group."` (guard against duplicates). This follows `docs/case-expansion.md`; if product rejects the outcome override, still add the missed line.

**Dynamic membership:** replace every `caseFile.suspects.length` member label with `groupParticipants(state).length`; `AvatarStack`, target stack, chat header, and `planTurn` participants all use suspects + `groupContacts`. Contacts can be DM'd and be in the group independently.

## 6. Deleted messages
The other session owns `DeletedSlip`; extend it, do not duplicate. Content contract (`src/data/roomLife.ts`):

```ts
interface DeletedMessageSpec { id: string; suspectId: string; text: string;
  trigger: { intentId?: string; clueId?: string; afterPlayerText?: string };
  delayMs: number; deleteAfterMs: number; recoverWithClueId?: string;
  recoveryText?: string; purpose: string; }
export const DELETED_MESSAGES: DeletedMessageSpec[];
export const AMBIENT_LINES: Record<string, string[]>;
```

All current specs are group-thread beats. Schedule once per spec, using `spec.id` as the message id. Trigger when `notebook.clues` contains `trigger.clueId`, the last `routeLog` intent matches `trigger.intentId`, or the player text contains `trigger.afterPlayerText`. Append after `spec.delayMs` with `{ role: "suspect", suspectId: spec.suspectId, text: spec.text, deleted: true, deletedAt: now() + spec.deleteAfterMs, recoverWithClueId: spec.recoverWithClueId, source: "SCRIPTED" }`. `DeletedSlip` flips from `deletedAt`; do not add a second timer.

Extend `DeletedSlip` with `canRecover` and `onRecover` props. Show `RECOVER` only when redacted, `message.recoverWithClueId` is in `notebook.clues`, and `!message.recovered`. On click: mark `recovered: true`; add `{ id, label: "RECOVERED MESSAGE", text: spec.recoveryText ?? spec.text, at: now() }` to `state.recoveredNotes`; append `DELETED MESSAGE RECOVERED — ${spec.id}`; `playCue("pin")`. Render `recoveredNotes` in a `RECOVERED` section above/inside the case drawer so the text reaches the board.

## 7. Judge Mode
Gate: `?judge=1` unlocks for the session (persist `decode:judge-unlocked`), and a Settings toggle (`JUDGE MODE — SPOILERS`) enables it. Turning on requires an explicit warning: “Reveals the solution, routing scores, and hidden state.” Normal play stays diegetic; no judge affordance is visible when off. `Settings.tsx` is shared; add a new `JudgeSettings` component and mount it rather than silently editing shared screens.

`JudgePanel.tsx` (new UI component) tabs:

| Tab | Shows |
|---|---|
| PROOF | `localReady`; Prompt API presence (`"ai" in window` / `"LanguageModel"`); `firebaseConfigured`/`mockMode`; App Check env presence (never print tokens); last 20 `routeLog` turns + `signalLog` rows with `inferenceSource`, latency, fallback reason; per-source counts; `caches.keys()`; `navigator.serviceWorker.controller`; `navigator.storage.estimate()`; cached audio per `clue.voice.key`. |
| ROUTES | One row per `RouteTrace`: `plan.reason`, `plan.scores`, intent, clue unlocked, planned prompt profile (`local`/`cloud`), sanitizer result (`ok`/`fallback`/`guard`), actual `source`, latency. |
| CASE | Truth sheet, clue graph, intent graph, notebook, contradictions. Starts redacted; `REVEAL TRUTH` requires a second click. |
| STORAGE | Case pack id/version (content export), audio keys, `navigator.storage.persist()` + `persisted()`, IndexedDB usage/quota, service-worker state. |
| DEMO | `setInferenceOverride` auto/local/cloud/scripted; force offline (simulated; label it); replay a `RouteTrace.text`; jump to beats (`cap-table`, `root-audit`, `priya-added`, `deleted-slip`, `verdict`); reset via `handleRestart`; export JSON. |

```ts
interface RouteTrace {
  id: string; at: number; threadId: string; text: string; mode: TurnMode;
  primaryId: string; reactorIds: string[]; reason: string; scores: Record<string, number>;
  intentId?: string; clueId?: string; tone: Tone; promptProfile: "local" | "cloud";
  sanitizer: "ok" | "fallback" | "guard"; source?: InferenceSource; latencyMs?: number; fallbackReason?: string;
}
```

DEMO reset increments `epochRef`, calls `clearState()`, and restores `makeInitial()`. Export `{ caseId, notebook, routeLog, signalLog, threads }` as a downloaded JSON file. Never label a forced cloud/scripted turn `ON_DEVICE`.

## 8. Acceptance tests
- **1.** Group, no target, “Devon, where were you?” → primary Devon; reason contains `named address: devon`; no Maya primary.
- **2.** Group, no target, “Show me the root audit” → primary Maya; `admin-token` pinned; if the model omits the keyword, an authored Maya line lands; bubble non-empty.
- **3.** Group, no target, “Where were you all at 11:30?” → `mode` roll-call; `rollCall.length` 3–4; ≥3 distinct voices land in sequence; Devon primary.
- **4.** Group, no target, “hello?” → primary **not** Maya; reason starts `rotation:`; current fixture rotates to Devon.
- **5.** Target Maya, type “Devon, where were you?” → Devon answers, not Maya.
- **6.** Present `admin-token` with no target → Marcus receives it via `clue.presentTo`, not Maya; Marcus's authored crack line is used.
- **7.** Add Priya to the group → `investor-call-log` pins automatically; asking about the call routes to Priya; no DM will produce it.
- **8.** Accuse without `investor-call-log` → verdict says `THE ALIBI WAS NEVER VERIFIED` (CHARGES DISMISSED); with the clue it does not.
- **9.** Deleted beat → text appears, flips after `deleteAfterMs`, `RECOVER` only with the right clue; recovery adds a case-board note and plays a cue.
- **10.** Any generated reply → no `Name:`, `Detective:`, `**`, or stage directions in a bubble; no blank primary; `splitReply`/`sanitizeReply` output only.
- **11.** Target/intent UX → `TO: ROOM`/`TO: MAYA` chip updates; `ROOM` resets; `@Name` shows NAMED; intent chip fills without sending; 2 queued sends process serially.
- **12.** Merge gate → `npm test` (60+), `npm run typecheck`, `npm run build` pass.

UI behaviour has no React test harness in this repo; add engine/data tests for routing, contact gating, and deleted/recovery helpers where possible. Manual checks cover the rest.

## 9. File ownership and merge protocol
- **UI owner:** `src/App.tsx`, `src/components/Panels.tsx`, `src/screens/CaseDetail.tsx`, `src/styles.css`, new UI components (`JudgePanel.tsx`, `ContactRequest.tsx`, `TargetChip.tsx`, `IntentChips.tsx`, `CaseObjective.tsx`, `RecoveredNotes.tsx`).
- **Engine owner:** `src/lib/director.ts`, `src/lib/intent.ts`, `src/data/intents.ts`, `src/lib/prompt.ts`, `src/lib/sanitize.ts`, `src/lib/voice.ts`, `src/lib/ai.ts`, `src/types.ts`.
- **Content owner:** `src/data/signalLost.ts`, `src/data/roomLife.ts`, `src/data/contacts.ts`, `src/data/contactClues.ts`.
- **Shared, not in your lane:** `Settings.tsx`, `CaseBoard.tsx`, `storage.ts`, `firebase.ts`, `engine.ts`, `text.ts`, `preferences.ts`. Prefer new components/props; if a shared edit is unavoidable, announce it before touching the file.

Before each file: re-read it, preserve fields and behaviours you did not add, and keep the diff to the task. Do not overwrite the other session's DeletedSlip, contact work, or prompt changes. If an engine signature in §0 is absent, leave the UI call site behind a clearly named adapter and flag it; do not fork prompt logic. Run `npm test`, `npm run typecheck`, and `npm run build` after the merge and report the exact results.
