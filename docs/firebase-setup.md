# Firebase setup for DECODE (Signal Lost)

This is the exact path from an empty Firebase project to a working local hybrid build, then a hosted demo URL. The app only needs **AI Logic**, **App Check**, and **Hosting**. No Auth, Firestore, or billing account is required for the free-tier models used here.

> **Project ID, not display name.** Everywhere below, `YOUR_PROJECT_ID` means the Firebase project ID from Project settings → General. It looks like `decode-1a2b3`.

## 0. Before you start

- Google Chrome **158+** on desktop, with the Gemini Nano model downloaded and working. The probe in `../probe/` is the gate.
- Node 20.19+ or 22 LTS. The app was built on Node 26.
- At least **22 GB free** on the volume that holds the Chrome profile. Chrome removes the on-device model if free space gets too low. The probe's storage number is not a perfect disk-free number, so check Finder too.
- A Google account that can create Firebase projects.

## 1. Create the Firebase project

1. Open <https://console.firebase.google.com/>.
2. Click **Create a project**.
3. Name it `DECODE` (or anything). The project ID is generated; copy it.
4. Disable Google Analytics if offered. It is not needed.
5. Click **Create project** and wait for provisioning.

## 2. Register the web app

1. On the project overview, click the **Web** icon (`</>`).
2. Nickname it `decode-web`.
3. Do **not** enable Hosting at this step. You will deploy with the CLI later.
4. Click **Register app**.
5. Copy the `firebaseConfig` object. It looks like this:

```js
const firebaseConfig = {
  apiKey: "YOUR_PUBLIC_WEB_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_WEB_APP_ID"
};
```

The API key is a public web config value, not a secret. Never put a Gemini API key or a service-account JSON in this app.

## 3. Enable AI Logic with the Gemini Developer API

1. Open <https://console.firebase.google.com/project/YOUR_PROJECT_ID/ailogic>.
2. Click **Get started**.
3. When asked for a backend/provider, choose **Gemini Developer API**.
   - Do **not** choose Agent Platform (Vertex AI). The app initializes `GoogleAIBackend`, which is the Gemini Developer API.
   - You do **not** need to copy a Gemini API key. Firebase AI Logic manages the provider key.
4. Follow the guided workflow. It enables the required APIs and enforces App Check for AI Logic.
5. Wait for provisioning. It can take a few minutes.

Useful docs:

- Firebase AI Logic: <https://firebase.google.com/docs/ai-logic>
- Gemini Developer API: <https://ai.google.dev/gemini-api/docs>
- Hybrid web get started: <https://firebase.google.com/docs/ai-logic/hybrid/web/get-started>

## 4. Create the App Check debug token

Firebase AI Logic requires App Check. The hackathon accepts registered debug tokens.

1. Open <https://console.firebase.google.com/project/YOUR_PROJECT_ID/appcheck>.
2. Open the **Apps** tab.
3. Find `decode-web`.
4. Open the three-dot overflow menu → **Manage debug tokens**.
5. Click **Add debug token**.
6. Name it `decode-local`.
7. Firebase creates a UUID. Copy it. This is a secret.
8. (Recommended) Create a second token named `decode-hosted` for the public demo build. You can use it when you build for Hosting.
9. Open the **APIs** tab and find **Firebase AI Logic**. It should say **Enforced**. If it says **Unenforced**, open the overflow menu and enforce it.

If you do not see **Manage debug tokens**, the web app may not be registered with an App Check provider yet. The AI Logic guided setup usually registers it. If it is missing, tell me exactly what the Apps tab shows and I will walk you through it.

Docs: <https://firebase.google.com/docs/app-check/web/debug-provider>

## 5. Create `casefile/.env.local`

From `casefile/`:

```sh
cp .env.example .env.local
```

Fill it in:

```dotenv
VITE_FIREBASE_API_KEY=YOUR_PUBLIC_WEB_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_PROJECT_ID.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET=YOUR_PROJECT_ID.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=YOUR_SENDER_ID
VITE_FIREBASE_APP_ID=YOUR_WEB_APP_ID
VITE_APPCHECK_DEBUG_TOKEN=THE_UUID_FROM_STEP_4
VITE_MOCK_AI=false
VITE_RECAPTCHA_SITE_KEY=
```

- `.env.local` is already ignored by `.gitignore`.
- Never commit it, paste it into a screenshot, or put the debug token in the README.
- Restart `npm run dev` after changing it. Vite reads env at startup.
- If you want a quick first run, you can set `VITE_APPCHECK_DEBUG_TOKEN=true`; the SDK will print a fresh token in the browser console. Copy that token, register it in the console, then put the UUID in `.env.local` and restart. The UUID is more stable.

## 6. Run and verify the hybrid path

From `casefile/`:

```sh
npm run dev
```

Open <http://localhost:5181/> in **Google Chrome 158+**. Press **ENTER THE CASE**,
open **SIGNAL LOST**, choose a difficulty, and press **START CASE**.

Expected:

- The work desk opens on `#offsite-weekend` with the four suspects in the rail.
- The header mode lamp reads **HQ** when the cloud is reachable and **FIELD**
  when the app is offline or local-only.
- Ask Maya a question. The reply stamp says **ON-DEVICE** with the actual
  latency.
- Open the overflow menu and choose **SIGNAL LOG**. The row should say
  **ON-DEVICE**.
- If the stamp says **CLOUD**, the local model was not available, but the game
  still works through the fallback. Check the Chrome/model setup before
  recording.

The first on-device call can take a few seconds. The probe measured about 6 seconds for a structured extraction on this machine; a 2–3 sentence suspect reply should be in the same range. The typing indicator is intentional.

If the cloud calls fail with 403, App Check or AI Logic is not configured. See Troubleshooting.

## 7. Deploy the hosted demo

From `casefile/`:

```sh
npx firebase-tools login
npx firebase-tools use YOUR_PROJECT_ID
npm run build
npx firebase-tools deploy --only hosting
```

- `login` opens a browser. Sign in with the same Google account.
- `use` updates `.firebaserc` to the real project ID.
- `build` reads `.env.local` and bundles the public Firebase config.
- The Hosting URL is `https://YOUR_PROJECT_ID.web.app`.

### Hosted App Check

For the hackathon demo, the simplest path is a registered debug token:

1. Create the `decode-hosted` debug token in the console (step 4).
2. Put that UUID in `.env.local` as `VITE_APPCHECK_DEBUG_TOKEN`.
3. Rebuild and redeploy.
4. Rotate or delete the token after judging.

The token is embedded in the hosted JavaScript bundle. That is why it is a **demo-only** choice; the hackathon accepts it, but production should not ship a debug token.

The production path is reCAPTCHA Enterprise:

1. In Google Cloud console → **Fraud Defense / reCAPTCHA**, create a score-based **Web** key for `YOUR_PROJECT_ID.web.app` (and `.firebaseapp.com` if you use it). Do not add `localhost` to a production key.
2. Register the web app in App Check with **reCAPTCHA Enterprise** and that key.
3. Put the public site key in `.env.local` as `VITE_RECAPTCHA_SITE_KEY`.
4. Rebuild and redeploy.
5. Never commit the key? The site key is public, but the debug token is not.

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `403` from AI Logic | App Check not enforced/registered, or AI Logic not enabled | Register the debug token, enforce App Check for AI Logic, confirm the AI Logic provider is Gemini Developer API. |
| LOCAL lamp off, stamp says CLOUD | On-device model unavailable or the browser is not Google Chrome | Run the probe in Google Chrome 158+, check `chrome://on-device-internals`, free disk space. |
| “This is Chromium, not Google Chrome” in the probe | You are in the OpenCode in-app browser, Arc, Electron, or Chrome for Testing | Open the page in the installed Google Chrome app. Chromium does not ship the model. |
| Chrome says the model is downloadable | First run; the model is not on disk | Leave the page open and click the probe button; wait for the download. |
| Chrome says unavailable | Hardware/OS, disk space, or on-device AI disabled | Check macOS 13+, 16 GB RAM + 4 cores or >4 GB VRAM, 22 GB free, Settings → AI. |
| Voice notes missing | TTS call failed or the app is offline on a cold first run | Stay online, open the case, wait for `AUDIO CACHED`; the transcript still works. |
| Hosted app 403 but local works | The hosted build has no registered token or the domain is not registered | Build with the hosted debug token, or configure reCAPTCHA for the Hosting domains. |
| `permission-denied` / `auth/*` | The app does not use Auth or Firestore | Those errors are not expected; check the Firebase config values. |

## 9. Security and cleanup

- Never commit `.env.local`, a debug token, a service-account JSON, or a Gemini API key.
- The Firebase web config (API key, app ID, etc.) is public by design.
- Rotate/delete the hosted debug token after judging.
- For a real launch, use reCAPTCHA Enterprise and a production App Check provider.

## 10. Links

- Firebase console: <https://console.firebase.google.com/>
- AI Logic console: <https://console.firebase.google.com/project/YOUR_PROJECT_ID/ailogic>
- App Check console: <https://console.firebase.google.com/project/YOUR_PROJECT_ID/appcheck>
- App Check debug tokens: <https://firebase.google.com/docs/app-check/web/debug-provider>
- Firebase AI Logic docs: <https://firebase.google.com/docs/ai-logic>
- Hybrid web docs: <https://firebase.google.com/docs/ai-logic/hybrid/web/get-started>
- Gemini Developer API docs: <https://ai.google.dev/gemini-api/docs>
- Firebase Hosting docs: <https://firebase.google.com/docs/hosting>
- Chrome Prompt API docs: <https://developer.chrome.com/docs/ai/prompt-api>
- Hackathon: <https://firebasehybridaihackathon.devpost.com/>
