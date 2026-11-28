import {
  InferenceMode,
  ResponseModality,
  Schema,
  getGenerativeModel,
  type GenerativeModel
} from "firebase/ai";
import { z } from "zod";
import type {
  Accusation,
  CaseFile,
  Difficulty,
  InferenceSource,
  Notebook,
  Suspect,
  Thread,
  Verdict
} from "../types";
import { getAi, mockMode } from "./firebase";
import { getSuspect, guardReply } from "./engine";
import { formatCaseClock } from "./format";
import { mockSuspectReply, mockVerdict } from "./mock";
import { buildSuspectPrompt } from "./prompt";
import { sanitizeReply } from "./sanitize";
import { getVoiceFallback } from "./voice";

const SYSTEM_RULES = [
  "You are a character in a murder-mystery investigation game.",
  "Stay in character. Write only your own chat message, in the first person.",
  "Never write the investigator's line, another suspect's line, a name prefix, or a stage direction.",
  "Never confess to the murder. Never name another person as the killer.",
  "Never reveal another suspect's private conversation or secret.",
  "Do not invent new names, times, places, or objects. If you do not know something, deflect.",
  "If the investigator pressures you without evidence, get defensive, grief-stricken, officious, or nervous, depending on who you are.",
  "If the investigator presents real evidence, react emotionally, but do not confess."
].join("\n");

const CLOUD_MODEL = "gemini-3.5-flash-lite";
const CHROMIUM_STUB = /On-device model is not available in Chromium/i;

const CLOUD_GENERATION_CONFIG = {
  temperature: 0.7,
  maxOutputTokens: 160,
  stopSequences: ["\nMaya:", "\nDevon:", "\nElena:", "\nMarcus:", "\nDetective:"]
};

let hybridPromise: Promise<GenerativeModel> | null = null;
let cloudPromise: Promise<GenerativeModel> | null = null;
let deviceModelReady: boolean | null = null;

async function getHybridModel(): Promise<GenerativeModel> {
  if (hybridPromise) return hybridPromise;

  const promise = (async () => {
    const ai = await getAi();
    if (!ai) throw new Error("Firebase AI Logic is not configured.");

    return getGenerativeModel(ai, {
      // Local turns keep the full dossier on the machine. A failed local call
      // is retried explicitly with the public cloud profile in
      // generateSuspectReply; prefer-on-device would silently send the dossier
      // to the cloud instead.
      mode: InferenceMode.ONLY_ON_DEVICE,
      inCloudParams: {
        model: CLOUD_MODEL,
        systemInstruction: SYSTEM_RULES,
        generationConfig: CLOUD_GENERATION_CONFIG
      },
      onDeviceParams: {
        createOptions: {
          initialPrompts: [
            {
              role: "system",
              content: [{ type: "text", value: SYSTEM_RULES }]
            }
          ]
        }
      }
    });
  })();

  hybridPromise = promise;
  promise.catch(() => {
    if (hybridPromise === promise) hybridPromise = null;
  });

  return promise;
}

async function getCloudModel(): Promise<GenerativeModel> {
  if (cloudPromise) return cloudPromise;

  const promise = (async () => {
    const ai = await getAi();
    if (!ai) throw new Error("Firebase AI Logic is not configured.");

    return getGenerativeModel(ai, {
      mode: InferenceMode.ONLY_IN_CLOUD,
      inCloudParams: {
        model: CLOUD_MODEL,
        systemInstruction: SYSTEM_RULES,
        generationConfig: CLOUD_GENERATION_CONFIG
      }
    });
  })();

  cloudPromise = promise;
  promise.catch(() => {
    if (cloudPromise === promise) cloudPromise = null;
  });

  return promise;
}

function isGoogleChrome(): boolean {
  const brands =
    (
      navigator as unknown as {
        userAgentData?: { brands?: { brand: string }[] };
      }
    ).userAgentData?.brands?.map((item) => item.brand) ?? [];
  // If the browser does not expose brands, try the model and let the boot
  // probe catch the Chromium stub.
  return brands.length === 0 || brands.includes("Google Chrome");
}

export async function initializeLocalModel(
  _caseFile: CaseFile,
  onProgress?: (progress: number) => void
): Promise<boolean> {
  if (mockMode) {
    deviceModelReady = false;
    return false;
  }

  // Chromium, Electron, and Chrome for Testing expose the Prompt API as a
  // stub without the model. Don't spend the boot on a known dead end.
  if (!isGoogleChrome()) {
    deviceModelReady = false;
    return false;
  }

  try {
    const model = await getHybridModel();
    await model.initializeDeviceModel(onProgress);

    // availability() can lie on Chromium builds: the API is present, but the
    // model is a stub that echoes the prompt. Prove the model with one tiny
    // turn before we tell the UI that local inference is ready.
    const probe = await model.generateContent("Reply with the single word: READY.");
    const text = probe.response.text();
    const source = probe.response.inferenceSource;

    if (CHROMIUM_STUB.test(text) || source === "in_cloud") {
      deviceModelReady = false;
      return false;
    }

    deviceModelReady = true;
    return true;
  } catch (error) {
    console.warn("On-device model unavailable; hybrid will use cloud fallback.", error);
    deviceModelReady = false;
    return false;
  }
}

export interface ReplyResult {
  text: string;
  source: InferenceSource;
  latencyMs: number;
  guardFailed: boolean;
  fallbackReason?: string;
}

function currentCaseClock(caseFile: CaseFile, thread: Thread): string {
  const first = thread.messages[0]?.at;
  if (!first) return caseFile.clockStart ?? "the current case hour";
  return formatCaseClock(Date.now(), first, caseFile.clockStart);
}

async function generateRaw(
  prompt: string,
  profile: "local" | "cloud"
): Promise<{ text: string; source: InferenceSource }> {
  const model =
    profile === "local" ? await getHybridModel() : await getCloudModel();
  const result = await model.generateContent(prompt);

  return {
    text: result.response.text(),
    source:
      result.response.inferenceSource === "on_device" ? "ON_DEVICE" : "IN_CLOUD"
  };
}

export async function generateSuspectReply(args: {
  caseFile: CaseFile;
  suspect: Suspect;
  thread: Thread;
  playerText: string;
  channel: "private" | "group";
  stageDirection?: string;
  notebook: Notebook;
  difficulty?: Difficulty;
  currentClock?: string;
}): Promise<ReplyResult> {
  const start = performance.now();
  const difficulty = args.difficulty ?? "medium";

  if (mockMode) {
    await new Promise((resolve) => setTimeout(resolve, 650 + Math.random() * 700));
    return {
      text: mockSuspectReply(
        args.caseFile,
        args.suspect,
        args.playerText,
        args.channel,
        difficulty
      ),
      source: "SCRIPTED",
      latencyMs: Math.round(performance.now() - start),
      guardFailed: false
    };
  }

  const clock =
    args.currentClock?.trim() ||
    currentCaseClock(args.caseFile, args.thread);
  const base = { ...args, difficulty, currentClock: clock };

  let profile: "local" | "cloud" =
    deviceModelReady === true ? "local" : "cloud";
  let prompt = buildSuspectPrompt({ ...base, profile });
  let raw = "";
  let source: InferenceSource = profile === "local" ? "ON_DEVICE" : "IN_CLOUD";
  let fallbackReason: string | undefined;

  try {
    const first = await generateRaw(prompt, profile);
    raw = first.text;
    source = first.source;
  } catch (error) {
    if (profile === "cloud") throw error;

    profile = "cloud";
    fallbackReason = "local generation failed; retried with cloud public profile";
    prompt = buildSuspectPrompt({ ...base, profile });
    const retry = await generateRaw(prompt, "cloud");
    raw = retry.text;
    source = "IN_CLOUD";
  }

  // A local model that returns a Chromium stub (or somehow reports cloud
  // inference) gets one explicit retry with the public cloud profile.
  if (profile === "local" && (source === "IN_CLOUD" || CHROMIUM_STUB.test(raw))) {
    deviceModelReady = false;
    profile = "cloud";
    fallbackReason = "local model unavailable; retried with cloud public profile";
    prompt = buildSuspectPrompt({ ...base, profile });
    const retry = await generateRaw(prompt, "cloud");
    raw = retry.text;
    source = "IN_CLOUD";
  }

  let sanitized = sanitizeReply(raw, args.suspect.name, args.caseFile);

  if (sanitized.failed) {
    const strictPrompt = `${prompt}\n\nSTRICT OUTPUT: Output only ${args.suspect.name}'s spoken line, no labels, no other speakers, no stage directions.`;

    try {
      const retry = await generateRaw(strictPrompt, profile);
      raw = retry.text;
      source = retry.source;
      sanitized = sanitizeReply(raw, args.suspect.name, args.caseFile);
    } catch {
      // Keep the failed result. The authored fallback below is the floor.
    }
  }

  if (sanitized.failed) {
    return {
      text: getVoiceFallback(args.suspect.id || args.suspect.name),
      source,
      latencyMs: Math.round(performance.now() - start),
      guardFailed: true,
      fallbackReason: fallbackReason ?? sanitized.reason
    };
  }

  const guarded = guardReply(sanitized.text, args.caseFile);

  if (guarded.failed || !guarded.text.trim()) {
    return {
      text: getVoiceFallback(args.suspect.id || args.suspect.name),
      source,
      latencyMs: Math.round(performance.now() - start),
      guardFailed: true,
      fallbackReason: fallbackReason ?? "reply failed the leak guard"
    };
  }

  return {
    text: guarded.text,
    source,
    latencyMs: Math.round(performance.now() - start),
    guardFailed: false,
    fallbackReason
  };
}

export async function synthesizeVoiceNote(args: {
  voiceName: string;
  style: string;
  script: string;
}): Promise<string> {
  if (mockMode) throw new Error("Voice notes need Firebase AI Logic.");
  const ai = await getAi();
  if (!ai) throw new Error("Firebase AI Logic is not configured.");

  const model = getGenerativeModel(ai, {
    model: "gemini-3.8-flash-lite-tts",
    generationConfig: {
      responseModalities: [ResponseModality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: args.voiceName }
        },
        languageCode: "en-US"
      }
    }
  });

  const result = await model.generateContent([
    {
      type: "text",
      text: args.script,
      speechMetadata: { style: args.style }
    }
  ]);

  const part = result.response.inlineDataParts()?.[0];
  const data = part?.inlineData?.data;
  if (!data) throw new Error("The voice note came back empty.");
  return data;
}

const verdictSchema = Schema.object({
  properties: {
    outcome: Schema.enumString({
      enum: ["CASE CLOSED", "CHARGES DISMISSED", "WRONG SUSPECT"]
    }),
    headline: Schema.string(),
    summary: Schema.string(),
    gotRight: Schema.array({ items: Schema.string() }),
    missed: Schema.array({ items: Schema.string() }),
    logicScore: Schema.number({ minimum: 0, maximum: 100 })
  }
});

const verdictJsonSchema = z.object({
  outcome: z.enum(["CASE CLOSED", "CHARGES DISMISSED", "WRONG SUSPECT"]),
  headline: z.string(),
  summary: z.string(),
  gotRight: z.array(z.string()),
  missed: z.array(z.string()),
  logicScore: z.number().min(0).max(100)
});

export async function judgeAccusation(args: {
  caseFile: CaseFile;
  accusation: Accusation;
  notebook: Notebook;
}): Promise<Verdict> {
  const { caseFile, accusation } = args;
  const start = performance.now();

  if (mockMode) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    return mockVerdict(caseFile, accusation, Math.round(performance.now() - start));
  }

  const ai = await getAi();
  if (!ai) throw new Error("Firebase AI Logic is not configured.");

  const suspect = getSuspect(caseFile, accusation.suspectId);
  const motive = caseFile.motives.find((item) => item.id === accusation.motiveId);
  const method = caseFile.methods.find((item) => item.id === accusation.methodId);
  const timeline = caseFile.timelineOptions?.find(
    (item) => item.id === accusation.timelineChoice
  );
  const evidence = caseFile.clues.filter((clue) =>
    accusation.evidenceIds.includes(clue.id)
  );

  const prompt = [
    `You are the case-review system for ${caseFile.title}.`,
    "Judge the investigator's accusation against the sealed truth sheet.",
    "Be fair, specific, and concise. Do not invent facts.",
    "",
    "TRUTH:",
    JSON.stringify(caseFile.truth, null, 2),
    "",
    "ACCUSATION:",
    `Accused: ${suspect?.name ?? "unknown"}`,
    `Motive: ${motive?.label ?? "unknown"}`,
    `Method: ${method?.label ?? "unknown"}`,
    `Evidence: ${evidence.map((clue) => clue.label).join("; ") || "none"}`,
    `Timeline: ${timeline?.label ?? "not selected"}`,
    `Closing statement: ${accusation.closingStatement?.trim() || "(none)"}`,
    "",
    "RUBRIC:",
    caseFile.verdictRubric,
    "",
    "The Evidence field lists the only exhibits the investigator selected. Do not credit an exhibit that appears only in the closing statement. If the key exhibits named in the rubric are not in the Evidence list, return CHARGES DISMISSED even when the theory is correct.",
    "",
    "Return the report in the requested JSON schema. gotRight and missed should each be 2-4 short bullet points. The summary should be 2-3 sentences, in the voice of a case-review officer. logicScore must be 0-100 and follow the rubric."
  ].join("\n");

  const model = getGenerativeModel(
    ai,
    {
      model: "gemini-3.5-flash-lite",
      systemInstruction:
        "You are a precise, unsentimental case-review officer. You only use the provided truth sheet.",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: verdictSchema
      }
    },
    { timeout: 30000 }
  );

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await model.generateContent(prompt);
      const parsed = verdictJsonSchema.parse(JSON.parse(result.response.text()));

      return {
        ...parsed,
        trueTimeline: caseFile.truth.timeline,
        source: "IN_CLOUD",
        latencyMs: Math.round(performance.now() - start)
      };
    } catch (error) {
      lastError = error;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 900));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("The case review did not return a verdict.");
}
