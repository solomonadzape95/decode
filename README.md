# DECODE

**A hybrid-AI murder mystery told in a group chat. The interviews run on your machine. The voice notes and the verdict come from the cloud.**

DECODE is the product; **Signal Lost** is the premiere case.

Built for [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/).

> 7:00 AM. A remote smart cabin on Alder Ridge. The storm has cut the road and the cell signal. The CEO is dead at the bottom of the deck stairs. Four coworkers are still inside. Two outside witnesses hold the records that can clear them. You are the remote Operations Lead, already in `#offsite-weekend`, and the police cannot reach the cabin until the storm clears.

## The hybrid split

| Job | Where it runs | Why |
|---|---|---|
| Suspect dialogue | **On-device** via Firebase AI Logic (`ONLY_ON_DEVICE`) | Free, private, instant, works offline. A local turn uses the full dossier and never leaves the machine. |
| Suspect dialogue fallback | **Cloud** via a public-safe profile | The game still works when the local model is unavailable. The cloud prompt omits `actualNight`, `hiding`, and `knows`. |
| Witness/contact dialogue | **Client** | Priya and Rosa are authored, deterministic, and never need a model call. |
| Voice notes | **Cloud** via Gemini TTS, or a pre-baked file | Rendered once and cached for offline playback. The app falls back to a system-voice transcript if HQ is down. |
| Case verdict | **Cloud** via Gemini 3.5 Flash-Lite | A fast, reliable judgment against the sealed truth sheet. |
| Routing, clues, contradictions | **Client** | A deterministic room director and intent graph. No model call. |

Every suspect reply carries a stamp for the route the SDK actually used: `ON-DEVICE`, `CLOUD`, `SCRIPTED`, or `CACHED`, with the measured latency. The header has an HQ / FIELD lamp. The Signal Log lists every call. `?judge=1` opens a Judge Mode with the route trace, prompt profile, case graph, and storage state. Nothing is guessed.

## What is in the box

- **`#offsite-weekend` as the hero** — Maya Chen, Devon Reyes, Elena Sato, and Marcus Vale panic in public. Priya Raman and Rosa Alvarez arrive as contact requests; adding them changes the room. Six characters, a 12-exhibit case, a four-voice roll-call, six deleted messages with recovery, and inline exhibits carry the room.
- **Four private DMs** — the cover stories, the deflections, and the evidence each person will not say in front of the group.
- **A case board drawer** — recovered exhibits on paper, an Orwell-style claims timeline, fielded dossiers, and contradictions marked in oxblood.
- **Artifact viewer** — smart-lock CSV, cap-table memo, the Satcom call log, Devon's bar tab, the photo, and audio notes rendered as styled evidence, not raw files.
- **A hybrid case file** — culprit, motive, method, timeline reconstruction, evidence selection, and a closing statement. The investor's call log is a procedural alibi check; without it, the verdict is `CHARGES DISMISSED — THE ALIBI WAS NEVER VERIFIED`.
- **A diegetic offline mode** — turn the network off and the uplink drops. Interviews continue on-device. The accusation is sealed and queued until the line returns.
- **A settings room** — master / UI clicks / gesture sound, a typeface cycle, seven avatar styles including a dithered cast, reduced motion, and case restart.
- **A signal log** — the judge-facing proof that the hybrid path is real.
- **Judge Mode (`?judge=1`)** — PROOF, ROUTES, CASE, STORAGE, and DEMO tabs: actual inference source, latency, fallback reason, routing scores, prompt profile, case graph, and an exportable session log.

The case is hand-authored and hand-checked. The pack is the shape a cloud generator would produce; the build ships the sealed file rather than generating a fresh mystery at runtime. That is a deliberate reliability choice for the demo.

## Quick start

```sh
cd casefile
npm install
npm run dev
```

Open <http://localhost:5181>. Without a Firebase config the app runs in a clearly labelled scripted preview so the UI and case are still playable.

To test the real hybrid path, follow the full walkthrough in **[docs/firebase-setup.md](docs/firebase-setup.md)**. The short version:

1. Create a Firebase project and a web app.
2. Enable **AI Logic** with the **Gemini Developer API** (the no-cost tier is enough; TTS is also no-cost at the time of writing).
3. Copy `.env.example` to `.env.local` and fill in the public web config.
4. Set `VITE_APPCHECK_DEBUG_TOKEN=true` for the first run, open the app, and copy the `App Check debug token:` line from the browser console.
5. Register that token in **App Check → Apps → Manage debug tokens**, put it in `.env.local`, and restart the dev server.
6. Use Chrome desktop with the Prompt API (Chrome 139+ minimum; the setup doc lists the exact tested build and model). Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` if the local model is not already available.
7. Press **ENTER THE CASE**, open **SIGNAL LOST**, choose Easy, Medium, or Hard on the case detail, then click **START CASE**. The preflight warms the local model for up to 2.5 seconds, then the desk opens on the cloud fallback and flips to on-device when ready.
8. Optional: pre-bake the voice notes with `GEMINI_API_KEY=... npm run audio` (see `public/audio/README.md`). The app falls back to live TTS and then to a system-voice transcript, so the beat survives a quota failure.

For hosting:

```sh
npm run build
npx firebase-tools use YOUR_PROJECT_ID
npx firebase-tools deploy --only hosting
```

The hackathon accepts registered App Check debug tokens for submissions. For a public production build, register the Hosting domains with reCAPTCHA Enterprise, put the public site key in `VITE_RECAPTCHA_SITE_KEY`, rebuild, and rotate or delete the debug token after judging. Never commit `.env.local` or a debug token.

## How it works

```
casefile/
  src/data/signalLost.ts          the four suspects, clues, truth
  src/data/signalLostExpanded.ts  the six-character, twelve-exhibit build
  src/data/contacts.ts            Priya and Rosa, their claims and join lines
  src/data/intents.ts             the authored intent graph
  src/data/roomLife.ts            ambient lines and deleted-message beats
  src/lib/director.ts             the deterministic room director
  src/lib/prompt.ts               local full-dossier vs cloud public profile
  src/lib/sanitize.ts             speaker-label and stage-direction guard
  src/lib/ai.ts                   on-device/cloud calls, TTS, verdict
  src/lib/firebase.ts             Firebase + App Check + AI Logic bootstrap
  src/lib/engine.ts               contact-aware discovery, clues, contradictions
  src/lib/storage.ts              IndexedDB state, cached and static audio
  src/components/JudgeMode.tsx    PROOF / ROUTES / CASE / STORAGE / DEMO
```

The sealed `caseFile.truth` is never sent to a suspect. A local turn gets the suspect's own full dossier, including what they are hiding; a cloud fallback gets a public-safe profile with `actualNight`, `hiding`, and `knows` removed. The client owns the reveals: when the smart-lock export is put in front of Marcus, the authored crack line lands, and the contradiction is logged without a model call. Priya and Rosa are authored-only; they never need a model call.

Every suspect turn is a single-turn `generateContent` request. That is deliberate: Firebase AI Logic's on-device web path does not support multi-turn chat, so the client formats the last few turns itself. Local turns use `ONLY_ON_DEVICE`; cloud fallback uses `gemini-3.5-flash-lite`. The reply is buffered, sanitized, checked for character breaks, and only then shown. `response.inferenceSource` drives the stamp.

See `docs/submission.md` for the Devpost write-up, `docs/demo-script-v2.md` for the six-character shot list, `docs/human-chat-style.md` for the writing contract, and `docs/case-expansion.md` for the contact/deletion design.

## Visual kit

- **Display:** the OpenCode six-letter face, reserved for the DECODE wordmark and landing title.
- **UI:** Instrument Sans by default, with Instrument Serif and JetBrains Mono available in Settings; JetBrains Mono carries labels, buttons, and data. Self-hosted; no runtime Google Fonts request.
- **Icons:** game-icons.net for navigation, sections, case cards, and settings; Tabler 3.53.0 for tiny utility controls.
- **Avatars:** seven DiceBear 11.x styles — Notionists, Personas, Adventurer, Micah, Lorelei, Pixel Art — plus a Bayer-dithered cast. Selectable in Settings; Lorelei is the default. Static SVGs under `public/art/avatars/`.

## Known limitations

- The case is hand-authored; runtime case generation is not included in this build.
- On-device inference is Chrome desktop only (Firebase AI Logic Preview, Chrome 139+ minimum; model availability varies by build, hardware, and download state). Other browsers and phones use the cloud fallback.
- Priya and Rosa are authored-only contacts. They never call the model; their lines are deterministic.
- App Check is configured with a registered debug token for the hackathon demo. Production needs reCAPTCHA Enterprise on the Hosting domains and a rotated token.
- No accounts, Firestore, leaderboard, or multiplayer. The case is bundled; progress, contact state, recovered notes, and cached audio are in IndexedDB.
- Voice notes use pre-baked files when present, then live Gemini TTS, then a system-voice transcript. A cold, offline first run with no pre-baked file still has the transcript.
- Judge Mode is gated behind `?judge=1`; it is not part of the normal player flow.

## Credits and licenses

Full asset inventory, per-file attribution, and license terms: **[docs/assets-and-licenses.md](docs/assets-and-licenses.md)**.

- **OpenCode display face:** supplied display asset © Anomaly / OpenCode, used only for the DECODE wordmark and landing title. It is **not covered by Apache 2.0**; confirm redistribution terms before publishing the repository.
- **Game icons:** game-icons.net, CC BY 3.0. Per-icon authors and source links are in `public/icons/game/README.md`.
- Typefaces, avatars, utility icons, and original artwork are documented in the asset inventory linked above.

## License

Apache 2.0. See `LICENSE`.
