# Pre-baked voice notes

The app looks for these files before it calls Gemini TTS:

| File | Speaker | Gemini voice | Duration hint |
|---|---|---|---|
| `maya-note.wav` | Maya Chen | Kore | 0:14 |
| `julian-last-call.wav` | Julian Ashford | Charon | 0:22 |
| `elena-photo-note.wav` | Elena Sato | Aoede | 0:18 |

The fallback order in the app is:

1. IndexedDB cache (`dead-air:audio:<key>`).
2. `/audio/<key>.wav`, then `.mp3`, then `.b64`.
3. Live Gemini TTS (online only).
4. System-voice transcript via `speechSynthesis`.

## Generate

```sh
cd casefile
GEMINI_API_KEY=... npm run audio
```

Or put `GEMINI_API_KEY` (or `VITE_GEMINI_API_KEY`) in `.env.local` and run
`npm run audio`. Use a **Gemini API key from Google AI Studio**, not the
Firebase web API key; the Firebase web key is not authorized for the raw TTS
endpoint and returns 403. The script writes WAV files here. It handles WAV,
MP3, and 16-bit PCM responses (PCM is wrapped in a WAV header).

If the free-tier TTS quota is exhausted (429), wait and retry, or use a
billing-enabled key. The app still works without these files: it falls back to
live TTS, then to a system-voice transcript. The demo is more convincing with
the pre-baked Gemini voices, and the voice-note beat then works offline.

Do not commit an API key. The audio files themselves are fine to commit; they
are part of the game.
