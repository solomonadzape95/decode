import { del, get, set } from "idb-keyval";
import type {
  Accusation,
  Difficulty,
  Notebook,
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
