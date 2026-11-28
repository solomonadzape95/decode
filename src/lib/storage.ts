import { del, get, set } from "idb-keyval";
import type {
  Accusation,
  ContactStatus,
  Difficulty,
  Notebook,
  RecoveredNote,
  SignalEntry,
  Thread,
  Verdict
} from "../types";

const STATE_KEY = "dead-air:state:v3";
const AUDIO_PREFIX = "dead-air:audio:";

export interface PersistedState {
  threads: Thread[];
  notebook: Notebook;
  signalLog: SignalEntry[];
  accusation: Accusation | null;
  verdict: Verdict | null;
  sealed: boolean;
  activeThreadId: string;
  groupTarget: string | null;
  difficulty?: Difficulty;
  contactStates?: Record<string, ContactStatus>;
  recoveredNotes?: RecoveredNote[];
}

export async function loadState(): Promise<PersistedState | null> {
  try {
    return (await get<PersistedState>(STATE_KEY)) ?? null;
  } catch {
    return null;
  }
}

export async function saveState(state: PersistedState): Promise<void> {
  try {
    await set(STATE_KEY, state);
  } catch {
    // Storage is best-effort; the game still works in-memory.
  }
}

export async function clearState(): Promise<void> {
  await del(STATE_KEY);
}

export async function saveAudio(key: string, base64Wav: string): Promise<void> {
  await set(AUDIO_PREFIX + key, base64Wav);
}

export async function loadAudio(key: string): Promise<string | null> {
  try {
    return (await get<string>(AUDIO_PREFIX + key)) ?? null;
  } catch {
    return null;
  }
}

export function base64ToBlob(base64: string, mimeType = "audio/wav"): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Pre-baked voice notes live in public/audio and are the reliable fallback
 * when the cloud TTS quota is exhausted or the app is cold-starting offline.
 * The app accepts a WAV, MP3, or a raw base64 file; the first hit wins.
 */
export async function loadStaticAudio(key: string): Promise<string | null> {
  const candidates = [
    `/audio/${key}.wav`,
    `/audio/${key}.mp3`,
    `/audio/${key}.b64`
  ];

  for (const url of candidates) {
    try {
      const response = await fetch(url, { cache: "force-cache" });
      if (!response.ok) continue;
      if (url.endsWith(".b64")) {
        const text = (await response.text()).trim();
        if (text) return text;
        continue;
      }
      const blob = await response.blob();
      if (blob.size === 0) continue;
      return await blobToBase64(blob);
    } catch {
      // Try the next format.
    }
  }

  return null;
}
