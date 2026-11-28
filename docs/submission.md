# Devpost submission draft — DECODE

## Tagline

A hybrid-AI murder mystery. The interviews run on your device; the voice notes
and the verdict come from the cloud. Turn the Wi-Fi off and the interrogation
keeps going.

> **Final build:** six characters (the four suspects plus Priya Raman and Rosa
> Alvarez), 12 exhibits, six deleted messages with recovery, a four-voice
> roll-call, and a gated Judge Mode. Priya's Satcom call log is a compulsory
> procedural alibi check; the 11:40 photo, the root audit, and the cap table
> remain the conviction.

## Inspiration

Most AI games stop working the moment the network does. We wanted the opposite:
a game where losing the signal is part of the fiction.

A five-person startup is at a remote smart cabin for the Series A weekend. The
storm cuts the road and the cell service. At 7:00 AM the CEO is found dead at
the bottom of the deck stairs. The player is the remote Operations Lead, already
in the group chat, because the police cannot reach the cabin until the storm
clears.

The group chat is the room. The DMs are where the truth leaks. The cloud is the
department's records office, not the room. The suspect is physically there, so
the local model performs the interview; the cloud writes the audio and judges
the case.

Firebase AI Logic's hybrid inference is the mechanic, not a checkbox. The mode
lamp and the per-message route stamp are the interface.

## What it does

**DECODE** is a complete, hand-authored mystery with an operating-system-style
shell:

- **Landing** — one centered title screen over the cabin photograph: the OpenCode
  wordmark, a one-line premise, and two CTAs. No gradients; the identity is a
  grid, a stripe, and the display face.
- **Case library** — Signal Lost is available. The Gallery Heist and Final Exam
  are locked as coming soon.
- **Case detail** — banner, premise, cast, setting, duration, and a difficulty
  choice (Easy / Medium / Hard) that locks when the case starts.
- **Work desk** — a persistent shell with `CHAT`, `CASE FILE`, `CASES`, and
  `SETTINGS`. The group chat is the hero; the four private DMs sit in the rail.
- **Group chat** — `#offsite-weekend` opens with system events, four distinct
  openers, a pinned smart-lock export, and Maya's 7:01 AM voice note. Maya,
  Devon, Elena, and Marcus panic in public. A four-voice roll-call answers
  "where were you all?" with four different rhythms, and six deleted messages
  leave holes the player can recover.
- **Contacts** — Priya Raman (lead investor) and Rosa Alvarez (Hollow Pine
  bartender) arrive as contact requests. Priya is compulsory: she refuses to
  send the Satcom bridge record in a DM, so the player has to put her in the
  room. Adding her changes the group; the room reacts.
- **Private DMs** — the cover stories, the deflections, and the evidence each
  person will not say in front of the group.
- **Case board** — a default-closed drawer with three tabs: Clues, Timeline, and
  People. Recovered exhibits sit on paper; contradictions are marked in oxblood.
- **Artifact viewer** — the smart-lock CSV, cap-table memo, deleted Slack
  message, admin audit, photo, and audio notes render as styled evidence, not
  raw files.
- **Case file** — accuse a suspect, choose a motive and method, select evidence,
  reconstruct the timeline, and write a closing statement.
- **Verdict** — the cloud returns `CASE CLOSED`, `CHARGES DISMISSED`, or
  `WRONG SUSPECT`, with what the player got right, what they missed, and the
  true timeline.
- **Offline mode** — when the uplink drops, the banner changes and interviews
  continue on-device. The accusation is sealed and queued until the line
  returns.
- **Settings** — master / UI clicks / gesture sound, a typeface cycle, seven
  avatar styles (including a dithered cast), reduced motion, and case restart.
  No sound before the first gesture.
- **Signal log** — every call, its route, and its latency. The judge-facing proof
  that the hybrid path is real.
- **Judge Mode** — `?judge=1` opens PROOF / ROUTES / CASE / STORAGE / DEMO
  tabs: actual inference source, latency, fallback reason, the director's score
  breakdown, the prompt profile (`local` vs `cloud`), the case graph, storage
  state, and an exportable session log.

## How we used Firebase AI Logic

### Hybrid suspect dialogue

Each suspect turn is a single-turn `generateContent` request created with:

```ts
getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  systemInstruction: suspectSystemPrompt,
  inCloudParams: {
    model: "gemini-3.5-flash-lite",
    systemInstruction: suspectSystemPrompt
  },
  onDeviceParams: {
    createOptions: {
      initialPrompts: [
        {
          role: "system",
          content: [{ type: "text", value: suspectSystemPrompt }]
        }
      ]
    }
  }
});
```

On-device inference via Firebase AI Logic does not support multi-turn chat, so
the client formats the last few turns into the prompt itself. That keeps the
local context small and the character consistent across the group and private
threads.

The response's `inferenceSource` drives the UI stamp. We do not guess the route:

```ts
const source =
  result.response.inferenceSource === "on_device" ? "ON_DEVICE" : "IN_CLOUD";
```

### Cloud voice notes

Gemini TTS (`gemini-3.8-flash-lite-tts`) renders Maya's 7:01 AM note, Julian's
last voicemail, and Elena's whispered photo note from authored scripts. The WAV
is stored in IndexedDB, so the same note plays with the Wi-Fi off. This is the
hybrid thesis in one object: the cloud writes it once, the device performs it
forever.

### Cloud verdict

The truth sheet never goes to a suspect prompt. It goes to the verdict prompt,
along with the player's accusation, selected evidence, timeline choice, and
closing statement. The model returns structured JSON against a schema; the
report is rendered as a case file. The truth is revealed only after the
accusation.

### App Check

The app initializes App Check with a registered debug token for localhost and the
hosted demo. Firebase AI Logic requires App Check; the token is never committed.
The hosted production path uses reCAPTCHA Enterprise, documented in the README.

## Why hybrid, specifically

- **Privacy:** a local turn uses the suspect's full dossier and stays on the
  device. The cloud fallback gets a reduced public profile — never
  `actualNight`, `hiding`, or `knows` — so the fallback is honest about what
  leaves the machine.
- **Offline:** the core loop — hundreds of dialogue turns — keeps working with no
  network.
- **Cost:** the expensive, high-volume part runs on-device for free.
- **Quality:** the parts that need reliable judgment — the verdict — and the
  parts that need audio generation — the voice notes — use the cloud.
- **Honesty:** the UI shows which path actually ran, per message, with latency,
  plus a signal log.

## Challenges

- **Character leaks.** Small models want to confess. We never put the truth sheet
  or the killer's identity in a suspect prompt. The client orchestrates the crack
  lines, and a buffered output guard catches character breaks before they reach
  the transcript.
- **Single-turn on-device inference.** The web hybrid path does not support chat
  sessions, so we built a compact turn formatter and a deterministic claim ledger
  instead of sending the whole transcript.
- **Clue detection without another model.** Clues unlock from authored
  question/reply triggers. Contradictions are computed from claim IDs and exhibit
  IDs. This is cheaper, faster, and testable.
- **The demo case.** A generated mystery is a reliability risk in a three-minute
  video. We hand-authored one tight case and kept the case JSON shaped like a
  generator output, so a generator can slot in next.
- **The offline story.** We made the network state diegetic, not an error toast.
  The local lamp stays green when Central goes dark.
- **The two-minute trick.** The killer's lie is a rewritten timestamp, not a
  missing alibi. The front-end log says the door opened inside at 11:42:03. The
  root audit says Marcus's token rewrote the real 11:40:58 return. Elena's
  11:40:12 photo puts him on the deck before the event he defends. The photo and
  the audit only close the case together.

## What we are proud of

- A complete case with six characters, twelve exhibits, three voiced notes,
  six deleted messages, a fair red herring, and a solution that requires two
  independent documents plus a procedural alibi check.
- The dual-mode loop: extract privately, confront publicly, follow the fallout
  back into private.
- A status chip driven by the SDK, not by the UI's hopes.
- Voice notes that survive the network being turned off.
- An editorial interface that feels like a case file, not a chat template:
  Beacon-style rules and stripes, a self-hosted OpenCode wordmark, game-icons
  marks, and paper evidence inside a black shell.
- A case that can be solved without the model ever being trusted with the answer.

## What's next

- A constrained cloud case generator that fills the same schema, with a
  validation and repair pass.
- The two locked cases: The Gallery Heist and Final Exam.
- Remote Config for suspect prompts and model names.
- A production App Check setup with reCAPTCHA Enterprise and no debug token.
- An Android build using the same hybrid contract.

## Built with

Firebase AI Logic, Gemini Nano 4, Gemini 3.5 Flash-Lite, Gemini 3.8 Flash-Lite
TTS, Firebase App Check, Firebase Hosting, React, TypeScript, Vite, IndexedDB,
CSS.

## Try it

- Hosted demo: <https://deadair-30303.web.app>
- Judge Mode: <https://deadair-30303.web.app/?judge=1>
- Repo: <https://github.com/solomonadzape95/decode>
- Video: `YOUR_YOUTUBE_URL`

## Testing instructions

1. Open the hosted URL in Chrome 139+ on desktop.
2. Press **ENTER THE CASE**, open **SIGNAL LOST**, and press **START CASE**.
3. Choose **Medium** difficulty and start. Difficulty is locked for the run.
4. The desk opens after at most 2.5 seconds; the local model keeps warming in
   the background. The mode lamp reads `HQ` when the cloud is available and
   `FIELD` when the app is running offline/local-only.
5. Priya's contact request is at the top of the group. Click **ADD PRIYA TO THE
   GROUP**. Her Satcom bridge record pins as `investor-call-log`. Ask "Priya,
   what did you hear on the 11:30 call?" to see the authored alibi line.
6. Ask the room "Where were you all at 11:30?" to see the four-voice roll-call.
7. Ask Maya about the cap table and the board memo. The `cap-table` exhibit
   lands. Ask about the root audit or the admin token for the `admin-token`
   exhibit.
8. Ask Devon where he was. Ask about the bar, the receipt, or The Hollow Pine.
   The receipt is a real contradiction and a red herring: it puts him downhill
   during the murder window.
9. Ask Elena about the photo, the 11:40 timestamp, or the reflection. If she
   deflects, present the admin audit. The 11:40:12 photo lands.
10. Open **CASE FILE** and show the Clues / Timeline / People board. The key
    contradiction is the photo plus the audit.
11. Turn Wi-Fi off. The banner changes; ask Marcus a question in the group. The
    reply still runs on-device. Turn Wi-Fi back on. Only do this on a laptop
    where the Prompt API/model is verified; otherwise skip it and do not label
    a cloud reply as on-device.
12. Play Maya's note or Elena's whisper from the evidence viewer. It uses a
    pre-baked file when present, then the cached TTS, then a system-voice
    transcript.
13. Present the case: **Marcus Vale**, equity clawback motive, stairs method,
    **deck photo** + **admin audit** + **cap table** + **investor call log**,
    the 11:40 timeline, and a closing statement that connects the photo, the
    11:40:58 → 11:42:03 rewrite, Annex B, and the 11:40:31 sound on Priya's
    bridge record. Without the call log, the verdict is `CHARGES DISMISSED —
    THE ALIBI WAS NEVER VERIFIED` even if the photo and audit are correct.
14. Open the **Signal Log** to see every route and latency. Add `?judge=1` to
    the URL to open Judge Mode; the PROOF and ROUTES tabs show the actual
    source, latency, fallback, and director trace.

If the local model is unavailable, the app still works through the cloud
fallback; the stamp will say `CLOUD`. That is the fallback, not a failure.

## Credits

- Case, code, and art: original work for the hackathon.
- **OpenCode** display face for the wordmark, supplied from
  <https://opencode.ai/font>; not covered by the code license.
- **game-icons.net** icons, CC BY 3.0 — Lorc, Delapouite, Skoll, Andy Meneely,
  Sbed, DarkZaitzev, Seregacthtuf.
- **Notionists** avatars by Zoish via DiceBear, CC0 1.0.
- **Instrument Sans / Serif**, **JetBrains Mono**, **Inter**, **IBM Plex Mono**,
  **Lora** via Fontsource, SIL OFL 1.1.
- Full asset notes: `docs/assets-and-licenses.md`.
