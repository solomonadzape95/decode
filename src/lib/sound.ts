export type SoundCue =
  | "click"
  | "drawer"
  | "send"
  | "pop"
  | "chime"
  | "pin"
  | "stamp"
  | "relayOff"
  | "relayOn"
  | "verdict";

export interface SoundSettings {
  master: boolean;
  clicks: boolean;
  gestures: boolean;
}

/** Clicks are navigation/control feedback; gestures are deliberate game beats. */
const CLICK_CUES = new Set<SoundCue>(["click"]);
const GESTURE_CUES = new Set<SoundCue>([
  "drawer",
  "send",
  "pin",
  "stamp",
  "relayOff",
  "relayOn",
  "verdict"
]);

const SOUND_KEYS = {
  master: "decode:sound:master",
  clicks: "decode:sound:clicks",
  gestures: "decode:sound:gestures"
} as const;

/** Pre-DECODE builds stored a single mute flag. Read it once, then migrate. */
const LEGACY_MUTE_KEY = "dead-air:muted";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

function readBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === "true";
  } catch {
    return fallback;
  }
}

function readMaster(): boolean {
  try {
    const current = localStorage.getItem(SOUND_KEYS.master);
    if (current !== null) return current === "true";
    const legacy = localStorage.getItem(LEGACY_MUTE_KEY);
    if (legacy !== null) {
      const value = legacy !== "true";
      localStorage.setItem(SOUND_KEYS.master, String(value));
      return value;
    }
  } catch {
    // Storage may be unavailable; keep the default.
  }
  return true;
}

function persistSetting(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // The toggle still works for this session.
  }
}

let settings: SoundSettings = {
  master: readMaster(),
  clicks: readBool(SOUND_KEYS.clicks, true),
  gestures: readBool(SOUND_KEYS.gestures, true)
};

export function getSoundSettings(): SoundSettings {
  return { ...settings };
}

export function setSoundSettings(next: Partial<SoundSettings>): void {
  settings = { ...settings, ...next };
  if (next.master !== undefined) persistSetting(SOUND_KEYS.master, next.master);
  if (next.clicks !== undefined) persistSetting(SOUND_KEYS.clicks, next.clicks);
  if (next.gestures !== undefined) {
    persistSetting(SOUND_KEYS.gestures, next.gestures);
  }
}

function audioContextCtor(): typeof AudioContext | undefined {
  if (typeof window === "undefined") return undefined;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  );
}

export function initSound(): void {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const Ctor = audioContextCtor();
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
}

export function isMuted(): boolean {
  return !settings.master;
}

export function setMuted(value: boolean): void {
  setSoundSettings({ master: !value });
}


function tone(args: {
  freq: number;
  endFreq?: number;
  gain: number;
  duration: number;
  start?: number;
  type?: OscillatorType;
  attack?: number;
}): void {
  if (!ctx || !master) return;
  const {
    freq,
    endFreq,
    gain,
    duration,
    start = 0,
    type = "sine",
    attack = 0.006
  } = args;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const envelope = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
  }

  envelope.gain.setValueAtTime(0.0001, t0);
  envelope.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(envelope).connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function noiseSource(): AudioBufferSourceNode | null {
  if (!ctx) return null;
  if (!noiseBuffer) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
  }
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  return source;
}

function noise(args: {
  gain: number;
  duration: number;
  start?: number;
  frequency?: number;
  filter?: BiquadFilterType;
}): void {
  if (!ctx || !master) return;
  const {
    gain,
    duration,
    start = 0,
    frequency = 1200,
    filter = "highpass"
  } = args;
  const source = noiseSource();
  if (!source) return;

  const t0 = ctx.currentTime + start;
  const filterNode = ctx.createBiquadFilter();
  const envelope = ctx.createGain();

  filterNode.type = filter;
  filterNode.frequency.setValueAtTime(frequency, t0);

  envelope.gain.setValueAtTime(0.0001, t0);
  envelope.gain.exponentialRampToValueAtTime(gain, t0 + 0.004);
  envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  source.connect(filterNode).connect(envelope).connect(master);
  source.start(t0);
  source.stop(t0 + duration + 0.02);
}

export function playCue(cue: SoundCue): void {
  if (!ctx || !settings.master) return;
  if (CLICK_CUES.has(cue) && !settings.clicks) return;
  if (GESTURE_CUES.has(cue) && !settings.gestures) return;
  if (ctx.state === "suspended") void ctx.resume();

  switch (cue) {
    case "click":
      noise({ gain: 0.035, duration: 0.028, frequency: 1800 });
      tone({ freq: 220, gain: 0.018, duration: 0.02, type: "triangle" });
      break;
    case "drawer":
      noise({ gain: 0.045, duration: 0.03, frequency: 1200, filter: "bandpass" });
      tone({ freq: 150, endFreq: 110, gain: 0.07, duration: 0.08, type: "triangle" });
      break;
    case "send":
      noise({ gain: 0.03, duration: 0.022, frequency: 2000 });
      tone({ freq: 300, endFreq: 420, gain: 0.05, duration: 0.09 });
      break;
    case "pop":
      tone({ freq: 190, endFreq: 105, gain: 0.12, duration: 0.09 });
      noise({ gain: 0.035, duration: 0.018, frequency: 900, filter: "lowpass" });
      break;
    case "chime":
      tone({ freq: 660, gain: 0.065, duration: 0.18 });
      tone({ freq: 880, gain: 0.055, duration: 0.18, start: 0.08 });
      break;
    case "pin":
      tone({ freq: 96, endFreq: 58, gain: 0.16, duration: 0.13 });
      noise({ gain: 0.055, duration: 0.045, frequency: 1500, filter: "bandpass" });
      break;
    case "stamp":
      noise({ gain: 0.09, duration: 0.13, frequency: 850, filter: "bandpass" });
      tone({ freq: 72, endFreq: 48, gain: 0.15, duration: 0.16 });
      break;
    case "relayOff":
      tone({ freq: 120, endFreq: 55, gain: 0.07, duration: 0.07, type: "square" });
      noise({ gain: 0.045, duration: 0.32, frequency: 1100, filter: "lowpass" });
      tone({ freq: 82, endFreq: 44, gain: 0.1, duration: 0.18, start: 0.03 });
      break;
    case "relayOn":
      noise({ gain: 0.035, duration: 0.025, frequency: 1800 });
      tone({ freq: 330, endFreq: 660, gain: 0.055, duration: 0.16, start: 0.03 });
      tone({ freq: 880, gain: 0.05, duration: 0.14, start: 0.16 });
      break;
    case "verdict":
      noise({ gain: 0.05, duration: 0.022, frequency: 2200 });
      noise({ gain: 0.05, duration: 0.022, start: 0.07, frequency: 2000 });
      noise({ gain: 0.05, duration: 0.022, start: 0.14, frequency: 2400 });
      tone({ freq: 78, endFreq: 44, gain: 0.18, duration: 0.22, start: 0.18 });
      break;
  }
}
