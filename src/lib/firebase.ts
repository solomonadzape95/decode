import { getApps, initializeApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider
} from "firebase/app-check";
import { GoogleAIBackend, getAI, type AI } from "firebase/ai";

const env = import.meta.env;

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY ?? "",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? "",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: env.VITE_FIREBASE_APP_ID ?? ""
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

export const mockMode = env.VITE_MOCK_AI === "true" || !firebaseConfigured;

let aiPromise: Promise<AI | null> | null = null;

export function getAi(): Promise<AI | null> {
  if (!firebaseConfigured) return Promise.resolve(null);
  if (!aiPromise) aiPromise = initAi();
  return aiPromise;
}

async function initAi(): Promise<AI> {
  const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);

  const debugToken = env.VITE_APPCHECK_DEBUG_TOKEN;
  if (debugToken) {
    const scope = self as unknown as {
      FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean;
    };
    scope.FIREBASE_APPCHECK_DEBUG_TOKEN =
      debugToken === "true" ? true : debugToken;
  }

  const siteKey = env.VITE_RECAPTCHA_SITE_KEY;
  if (!debugToken && !siteKey) {
    console.warn(
      "App Check is not configured. Add VITE_APPCHECK_DEBUG_TOKEN for localhost or VITE_RECAPTCHA_SITE_KEY for hosting."
    );
  }

  // In debug mode the SDK exchanges the debug token directly and never calls
  // this provider, so a placeholder site key is safe for localhost.
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey || "debug"),
    isTokenAutoRefreshEnabled: true
  });

  return getAI(app, {
    backend: new GoogleAIBackend(),
    useLimitedUseAppCheckTokens: true
  });
}
