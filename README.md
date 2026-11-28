# DECODE

**A hybrid-AI murder mystery told in a group chat. The interviews run on your machine. The voice notes and the verdict come from the cloud.**

DECODE is the product; **Signal Lost** is the premiere case.

Built for [#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/).

> 7:00 AM. A remote smart cabin on Alder Ridge. The storm has cut the road and the cell signal. The CEO is dead at the bottom of the deck stairs. Four coworkers are still inside. You are the remote Operations Lead, already in `#offsite-weekend`, and the police cannot reach the cabin until the storm clears.

## The hybrid split

| Job | Where it runs | Why |
|---|---|---|
| Suspect dialogue | **On-device** via Firebase AI Logic (`PREFER_ON_DEVICE`) | Free, private, instant, works offline. The suspect's sheet never leaves the machine. |
| Suspect dialogue fallback | **Cloud** via the same hybrid request | The game still works when the local model is unavailable. |
| Voice notes | **Cloud** via Gemini TTS | The authored voice notes are rendered once and cached for offline playback. |
| Case verdict | **Cloud** via Gemini 3.5 Flash-Lite | A fast, reliable judgment against the sealed truth sheet. |
| Routing, clues, contradictions | **Client** | Deterministic, testable, no model call. |

Every suspect reply carries a stamp for the route the SDK actually used: `ON-DEVICE`, `CLOUD`, or `SCRIPTED`, with the measured latency. The header has an HQ / FIELD lamp. The Signal Log lists every call. Nothing is guessed.

## What is in the box

- **`#offsite-weekend` as the hero** — Maya Chen, Devon Reyes, Elena Sato, and Marcus Vale panic in public. The four-person avatar stack, member count, typing state, system events, deleted messages, and inline exhibits carry the room.
- **Four private DMs** — the cover stories, the deflections, and the evidence each person will not say in front of the group.
- **A case board drawer** — recovered exhibits on paper, an Orwell-style claims timeline, fielded suspect dossiers, and contradictions marked in oxblood.
- **Artifact viewer** — smart-lock CSV, cap-table memo, photo, and audio notes rendered as styled evidence, not raw files.
- **A hybrid case file** — culprit, motive, method, timeline reconstruction, evidence selection, and a closing statement. HQ returns a verdict with a logic score.
- **A diegetic offline mode** — turn the network off and the uplink drops. Interviews continue on-device. The accusation is sealed and queued until the line returns.
- **A settings room** — master / UI clicks / gesture sound, a typeface cycle, seven avatar styles including a dithered cast, reduced motion, and case restart.
- **A signal log** — the judge-facing proof that the hybrid path is real.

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
6. Use Chrome 139+ on desktop. Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` if the local model is not already available.
7. Press **ENTER THE CASE**, open **SIGNAL LOST**, choose Easy, Medium, or Hard on the case detail, then click **START CASE**. The preflight waits for the local model and starts synthesizing the voice notes through HQ.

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
  src/data/signalLost.ts      the sealed case, suspect sheets, clues, truth
  src/lib/ai.ts               hybrid model, cloud TTS, cloud verdict
  src/lib/firebase.ts         Firebase + App Check + AI Logic bootstrap
  src/lib/engine.ts           routing, clue unlocks, claims, contradictions
  src/lib/storage.ts          IndexedDB persistence and cached audio
  src/components/             messenger rail, chat, case board, artifacts
```

The suspect prompt is short and local: persona, their own account, what they are hiding, what they know, and a hard rule never to confess or name the killer. The truth sheet is never sent to a suspect. The client owns the reveals: when the smart-lock export is put in front of Marcus, the authored crack line lands, and the contradiction is logged without a model call.

Every turn is a single-turn `generateContent` request. That is deliberate: Firebase AI Logic's on-device web path does not support multi-turn chat, so the client formats the last few turns itself. The hybrid request is `PREFER_ON_DEVICE` with `gemini-3.5-flash-lite` as the cloud fallback. The reply is buffered, checked for character breaks, and only then shown. `response.inferenceSource` drives the stamp.

See `docs/submission.md` for the Devpost write-up and `docs/demo-script.md` for the three-minute shot list.

## Visual kit

- **Display:** the OpenCode six-letter face, reserved for the DECODE wordmark and landing title.
- **UI:** Instrument Sans by default, with Instrument Serif and JetBrains Mono available in Settings; JetBrains Mono carries labels, buttons, and data. Self-hosted; no runtime Google Fonts request.
- **Icons:** game-icons.net for navigation, sections, case cards, and settings; Tabler 3.53.0 for tiny utility controls.
- **Avatars:** seven DiceBear 11.x styles — Notionists, Personas, Adventurer, Micah, Lorelei, Pixel Art — plus a Bayer-dithered cast. Selectable in Settings; Lorelei is the default. Static SVGs under `public/art/avatars/`.

## Known limitations

- The case is hand-authored; runtime case generation is not included in this build.
- On-device inference is Chrome desktop only (Firebase AI Logic Preview, Chrome 139+). Other browsers and phones use the cloud fallback.
- App Check is configured with a registered debug token for the hackathon demo. Production needs reCAPTCHA Enterprise on the Hosting domains and a rotated token.
- No accounts, Firestore, leaderboard, or multiplayer. The case is stored locally in IndexedDB.
- The voice notes are synthesized by Gemini TTS at first run and cached. A cold, offline first run cannot synthesize new audio; the transcript is still available.

## Credits and licenses

Full asset inventory, per-file attribution, and license terms: **[docs/assets-and-licenses.md](docs/assets-and-licenses.md)**.

- **OpenCode display face:** supplied display asset © Anomaly / OpenCode, used only for the DECODE wordmark and landing title. It is **not covered by Apache 2.0**; confirm redistribution terms before publishing the repository.
- **Game icons:** game-icons.net, CC BY 3.0. Per-icon authors and source links are in `public/icons/game/README.md`.
- Typefaces, avatars, utility icons, and original artwork are documented in the asset inventory linked above.

## License

Apache 2.0. See `LICENSE`.
