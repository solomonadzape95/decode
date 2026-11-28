#!/usr/bin/env node
/**
 * Pre-bake the three Signal Lost voice notes with Gemini TTS.
 *
 * Usage:
 *   GEMINI_API_KEY=... npm run audio
 *   # or put GEMINI_API_KEY / VITE_GEMINI_API_KEY / VITE_FIREBASE_API_KEY
 *   # in .env.local
 *
 * The app looks for /audio/<key>.wav, then .mp3, then .b64. Pre-baking is the
 * reliable demo path: the cloud writes the note once, the device plays it
 * forever. If the TTS quota is exhausted, run this again later; the app falls
 * back to live TTS and then to a system-voice transcript.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, "public", "audio");
const MODEL = "gemini-3.8-flash-lite-tts";

const NOTES = [
  {
    key: "maya-note",
    speaker: "Maya Chen",
    voiceName: "Kore",
    style: "panicked, hushed, fast, close to the mic",
    script:
      "It's Maya. It's seven-oh-one. Julian's dead, the road is under water, and the board package is still open on my laptop. I know how this looks. Call me before you read anything. Please."
  },
  {
    key: "julian-last-call",
    speaker: "Julian Ashford",
    voiceName: "Charon",
    style: "tired, distracted, wind in the background, low voice",
    script:
      "Devon. It's Julian. 11:36. The board memo goes out Monday. Marcus is going to take it badly. The security review, the shares, all of it. Keep the cap table quiet until the signature. I'll handle him Monday. Call me."
  },
  {
    key: "elena-photo-note",
    speaker: "Elena Sato",
    voiceName: "Aoede",
    style: "whispered, urgent, shaking, close to the mic",
    script:
      "I took this at eleven forty. I didn't know what I was looking at until this morning. There's a man in the glass. Behind Julian. Please don't tell him I gave you this. I have to go."
  }
];

function readEnvFile() {
  const file = path.join(ROOT, ".env.local");
  if (!existsSync(file)) return {};
  const text = readFileSync(file, "utf8");
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
  return env;
}

const fileEnv = readEnvFile();
const apiKey =
  process.env.GEMINI_API_KEY ||
  process.env.VITE_GEMINI_API_KEY ||
  fileEnv.GEMINI_API_KEY ||
  fileEnv.VITE_GEMINI_API_KEY;

if (!apiKey) {
  console.error(
    "No Gemini API key. Set GEMINI_API_KEY or VITE_GEMINI_API_KEY. " +
      "Use a key from Google AI Studio, not the Firebase web API key."
  );
  process.exit(1);
}

function wavFromPcm(pcm, sampleRate = 24000, channels = 1, bits = 16) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE((sampleRate * channels * bits) / 8, 28);
  header.writeUInt16LE((channels * bits) / 8, 32);
  header.writeUInt16LE(bits, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function generate(note) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;
  const body = {
    contents: [
      {
        parts: [
          {
            text: `Say the following in a ${note.style} voice. Do not read the direction aloud.\n\n${note.script}`
          }
        ]
      }
    ],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: note.voiceName }
        },
        languageCode: "en-US"
      }
    }
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `${note.key}: HTTP ${response.status} — ${text.slice(0, 300)}`
    );
  }

  const json = await response.json();
  const parts = json.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.find((part) => part.inlineData)?.inlineData;
  if (!inline?.data) {
    throw new Error(`${note.key}: no inline audio in the response`);
  }

  const mime = String(inline.mimeType ?? "audio/wav");
  const bytes = Buffer.from(inline.data, "base64");

  if (mime.includes("wav")) {
    const file = path.join(OUT_DIR, `${note.key}.wav`);
    await writeFile(file, bytes);
    return file;
  }

  if (mime.includes("mpeg") || mime.includes("mp3")) {
    const file = path.join(OUT_DIR, `${note.key}.mp3`);
    await writeFile(file, bytes);
    return file;
  }

  // audio/L16;rate=24000 or audio/pcm
  const rateMatch = mime.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const file = path.join(OUT_DIR, `${note.key}.wav`);
  await writeFile(file, wavFromPcm(bytes, sampleRate));
  return file;
}

await mkdir(OUT_DIR, { recursive: true });
console.log(`Writing voice notes to ${OUT_DIR}`);

let failures = 0;
for (const note of NOTES) {
  try {
    const file = await generate(note);
    console.log(`ok ${note.key} (${note.speaker}) -> ${path.relative(ROOT, file)}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${note.key}: ${error.message}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 2000));
}

if (failures > 0) {
  console.error(
    `${failures} note(s) failed. If this is a 429, the free-tier TTS quota is exhausted; retry later or use a billing-enabled key.`
  );
  process.exitCode = 1;
}
