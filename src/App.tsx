import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { signalLost } from "./data/signalLost";
import type {
  Accusation,
  AppState,
  CaseFile,
  Clue,
  Difficulty,
  InferenceSource,
  Message,
  SignalEntry,
  Suspect,
  Thread
} from "./types";
import {
  addMessage,
  createInitialNotebook,
  createInitialThreads,
  discover,
  getClue,
  getContradiction,
  getSuspect,
  getThread,
  mergeDiscovery,
  now,
  removeMessage,
  routeGroupQuestion,
  uid,
  updateMessage
} from "./lib/engine";
import {
  generateSuspectReply,
  initializeLocalModel,
  judgeAccusation,
  synthesizeVoiceNote
} from "./lib/ai";
import { mockMode } from "./lib/firebase";
import {
  base64ToBlob,
  clearState,
  loadAudio,
  loadState,
  saveAudio,
  saveState,
  type PersistedState
} from "./lib/storage";
import { splitReply } from "./lib/text";
import {
  loadPreferences,
  savePreferences,
  type Preferences
} from "./lib/preferences";
import { initSound, playCue, setSoundSettings } from "./lib/sound";
import { BootScreen, type VoiceStatus } from "./components/BootScreen";
import { CaseRail, Messenger } from "./components/Panels";
import { CaseBoard } from "./components/CaseBoard";
import { CaseFileModal } from "./components/CaseFileModal";
import { ArtifactModal } from "./components/ArtifactModal";
import { SignalLogModal, VerdictReport } from "./components/Modals";
import { GameIcon } from "./components/GameIcon";
import { Icon } from "./components/Icon";
import { Landing } from "./screens/Landing";
import { CaseLibrary } from "./screens/CaseLibrary";
import { CaseDetail } from "./screens/CaseDetail";
import { Settings } from "./screens/Settings";

type Screen = "landing" | "library" | "case" | "desk" | "settings";

const SCREEN_NAMES: Screen[] = [
  "landing",
  "library",
  "case",
  "desk",
  "settings"
];

function isScreen(value: unknown): value is Screen {
  return SCREEN_NAMES.includes(value as Screen);
}

const MIN_TYPING_MS = 900;
const DIFFICULTY_KEY = "signal-lost:difficulty";

function readDifficulty(): Difficulty {
  if (typeof window === "undefined") return "medium";
  try {
    const stored = window.localStorage.getItem(DIFFICULTY_KEY);
    return stored === "easy" || stored === "medium" || stored === "hard"
      ? stored
      : "medium";
  } catch {
    return "medium";
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function crackContradictionsFor(
  caseFile: CaseFile,
  clueId: string,
  target: Suspect
) {
  const claimIds = new Set(target.claims.map((claim) => claim.id));
  return caseFile.contradictions.filter(
    (contradiction) =>
      contradiction.clueId === clueId &&
      (claimIds.has(contradiction.claimA) ||
        Boolean(contradiction.claimB && claimIds.has(contradiction.claimB)))
  );
}

function makeInitial(): AppState {
  return {
    caseFile: signalLost,
    threads: createInitialThreads(signalLost),
    notebook: createInitialNotebook(signalLost),
    signalLog: [],
    accusation: null,
    verdict: null,
    sealed: false,
    activeThreadId: signalLost.initialThreadId ?? "group",
    groupTarget: null,
    booted: false,
    localReady: null,
    online: typeof navigator === "undefined" ? true : navigator.onLine,
    difficulty: readDifficulty()
  };
}

function signalEntry(
  feature: string,
  source: InferenceSource,
  latencyMs: number,
  detail?: string
): SignalEntry {
  return { id: uid("sig"), at: now(), feature, source, latencyMs, detail };
}

export default function App() {
  const [state, setState] = useState<AppState>(makeInitial);
  const [booting, setBooting] = useState(false);
  const [localProgress, setLocalProgress] = useState<number | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const [caseFileOpen, setCaseFileOpen] = useState(false);
  const [verdictOpen, setVerdictOpen] = useState(false);
  const [signalOpen, setSignalOpen] = useState(false);
  const [artifactClueId, setArtifactClueId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [playingClueId, setPlayingClueId] = useState<string | null>(null);
  const [loadingClueId, setLoadingClueId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<{ clueId: string; message: string } | null>(null);
  const [sequenceLock, setSequenceLock] = useState(false);
  const [caseBoardOpen, setCaseBoardOpen] = useState(false);
  const [railCollapsed, setRailCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem("decode:rail-collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [screen, setScreen] = useState<Screen>("landing");
  const [preferences, setPreferences] = useState<Preferences>(loadPreferences);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const restoredRef = useRef(false);
  const wasOfflineRef = useRef(!state.online);
  const epochRef = useRef(0);
  const submitLockRef = useRef(false);
  const screenRef = useRef<Screen>("landing");
  const historyIndex = useRef(0);

  const activeThread =
    getThread(state.threads, state.activeThreadId) ?? state.threads[0];
  const activeThreadPending =
    sequenceLock || activeThread.messages.some((message) => message.pending);
  const groupThread = state.threads.find((thread) => thread.kind === "group");
  const caseBaseAt =
    groupThread?.messages[0]?.at ??
    state.threads[0]?.messages[0]?.at ??
    Date.now();
  const mode = state.online ? "hq" : "field";
  const caseTitle = state.caseFile.title;
  const offlineNotice =
    state.localReady === true
      ? "Offline. Chat continues on-device; voice notes and the verdict wait for HQ."
      : state.localReady === false
        ? "Offline. The on-device model is unavailable; chat is paused until HQ returns."
        : "Offline. Checking for the on-device model…";

  const unlockedClues = useMemo(
    () => state.caseFile.clues.filter((clue) => state.notebook.clues.includes(clue.id)),
    [state.caseFile.clues, state.notebook.clues]
  );
  const artifactClue = artifactClueId
    ? getClue(state.caseFile, artifactClueId)
    : undefined;

  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    void loadState().then((persisted) => {
      if (!persisted) return;
      // Ignore archives from a previous case. Thread ids are derived from the
      // current cast, so an older save cannot leak into Signal Lost.
      const compatible =
        persisted.threads.some((thread) => thread.kind === "group") &&
        signalLost.suspects.every((suspect) =>
          persisted.threads.some((thread) => thread.id === `private-${suspect.id}`)
        );
      if (!compatible) return;
      const threadIds = new Set(persisted.threads.map((thread) => thread.id));
      setState((current) => ({
        ...current,
        ...persisted,
        threads: persisted.threads.map((thread) => ({
          ...thread,
          messages: thread.messages.filter((message) => !message.pending)
        })),
        activeThreadId: threadIds.has(persisted.activeThreadId)
          ? persisted.activeThreadId
          : current.activeThreadId,
        groupTarget:
          persisted.groupTarget &&
          current.caseFile.suspects.some(
            (suspect) => suspect.id === persisted.groupTarget
          )
            ? persisted.groupTarget
            : null,
        caseFile: current.caseFile,
        booted: false,
        localReady: null,
        online: navigator.onLine
      }));
    });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(DIFFICULTY_KEY, state.difficulty);
    } catch {
      // Difficulty still applies for this session.
    }
  }, [state.difficulty]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "decode:rail-collapsed",
        String(railCollapsed)
      );
    } catch {
      // The rail still collapses for this session.
    }
  }, [railCollapsed]);

  useEffect(() => {
    setSoundSettings(preferences.sound);
    savePreferences(preferences);
    document.documentElement.dataset.uiFont = preferences.uiFont;
    document.documentElement.dataset.reduceMotion = String(
      preferences.reduceMotion
    );
  }, [preferences]);

  useEffect(() => {
    // A hard reload always returns to the landing page; in-session navigation
    // still uses pushState/popstate for the browser back button.
    window.history.replaceState(
      { decodeScreen: "landing", decodeIndex: 0 },
      ""
    );
    historyIndex.current = 0;

    const onPopState = (event: PopStateEvent) => {
      const next = event.state as
        | { decodeScreen?: unknown; decodeIndex?: unknown }
        | null;
      const target = isScreen(next?.decodeScreen)
        ? next.decodeScreen
        : "landing";
      screenRef.current = target;
      historyIndex.current =
        typeof next?.decodeIndex === "number" ? next.decodeIndex : 0;
      setScreen(target);
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const unlock = () => initSound();
    const options: AddEventListenerOptions = { once: true, passive: true };
    window.addEventListener("pointerdown", unlock, options);
    window.addEventListener("keydown", unlock, options);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  useEffect(() => {
    if (screen !== "desk") window.scrollTo({ top: 0, behavior: "auto" });
    const titles: Record<Screen, string> = {
      landing: "DECODE — A Hybrid-AI Murder Mystery",
      library: "Case Files — DECODE",
      case: "Signal Lost — DECODE",
      desk: "Work Desk — DECODE",
      settings: "Settings — DECODE"
    };
    document.title = titles[screen];
  }, [screen]);

  useEffect(() => {
    const handleOnline = () => {
      if (!wasOfflineRef.current) return;
      wasOfflineRef.current = false;
      playCue("relayOn");
      setState((current) => ({
        ...current,
        online: true,
        threads: addMessage(current.threads, {
          id: uid("sys"),
          threadId: current.activeThreadId,
          role: "system",
          text: "HQ UPLINK RESTORED — GROUP CHAT SYNCED",
          at: now()
        })
      }));
    };
    const handleOffline = () => {
      if (wasOfflineRef.current) return;
      wasOfflineRef.current = true;
      playCue("relayOff");
      setState((current) => ({
        ...current,
        online: false,
        threads: addMessage(current.threads, {
          id: uid("sys"),
          threadId: current.activeThreadId,
          role: "system",
          text: "HQ UPLINK LOST — FIELD MODE ENGAGED",
          at: now()
        })
      }));
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!caseBoardOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // A modal above the drawer owns Escape while it is open.
      if (caseFileOpen || verdictOpen || signalOpen || artifactClueId) return;
      setCaseBoardOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [caseBoardOpen, caseFileOpen, verdictOpen, signalOpen, artifactClueId]);

  useEffect(() => {
    if (!state.booted) return;
    const persisted: PersistedState = {
      threads: state.threads,
      notebook: state.notebook,
      signalLog: state.signalLog,
      accusation: state.accusation,
      verdict: state.verdict,
      sealed: state.sealed,
      activeThreadId: state.activeThreadId,
      groupTarget: state.groupTarget
    };
    void saveState(persisted);
  }, [
    state.booted,
    state.threads,
    state.notebook,
    state.signalLog,
    state.accusation,
    state.verdict,
    state.sealed,
    state.activeThreadId,
    state.groupTarget
  ]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  const navigateTo = useCallback(
    (next: Screen, options?: { replace?: boolean }) => {
      if (screenRef.current === next && !options?.replace) return;
      screenRef.current = next;
      const index = options?.replace
        ? historyIndex.current
        : historyIndex.current + 1;
      historyIndex.current = index;
      window.history[options?.replace ? "replaceState" : "pushState"](
        { decodeScreen: next, decodeIndex: index },
        ""
      );
      setScreen(next);
    },
    []
  );

  const goBack = useCallback(
    (fallback: Screen) => {
      if (historyIndex.current > 0) {
        window.history.back();
        return;
      }
      navigateTo(fallback, { replace: true });
    },
    [navigateTo]
  );

  const openSettings = useCallback(() => {
    if (screenRef.current === "settings") return;
    playCue("click");
    setCaseBoardOpen(false);
    navigateTo("settings");
  }, [navigateTo]);

  const addSignal = useCallback((entry: SignalEntry) => {
    setState((current) => ({
      ...current,
      signalLog: [entry, ...current.signalLog]
    }));
  }, []);

  const appendSystem = useCallback(
    (threadId: string, text: string, extra?: Partial<Message>) => {
      setState((current) => ({
        ...current,
        threads: addMessage(current.threads, {
          id: uid("sys"),
          threadId,
          role: "system",
          text,
          at: now(),
          ...extra
        })
      }));
    },
    []
  );

  const generateVoiceNotes = useCallback(
    async (caseFile: CaseFile) => {
      const voiceClues = caseFile.clues.filter((clue) => clue.voice);
      const entries: SignalEntry[] = [];
      let cached = 0;
      let generated = 0;
      let failed = 0;

      for (const clue of voiceClues) {
        const note = clue.voice;
        if (!note) continue;
        const existing = await loadAudio(note.key);
        if (existing) {
          cached += 1;
          continue;
        }
        if (!navigator.onLine) {
          failed += 1;
          continue;
        }
        let audio: string | null = null;
        let latency = 0;
        let lastError: unknown = null;

        for (let attempt = 0; attempt < 3 && !audio; attempt += 1) {
          try {
            const start = performance.now();
            audio = await synthesizeVoiceNote({
              voiceName: note.voiceName,
              style: note.style,
              script: note.script
            });
            latency = Math.round(performance.now() - start);
          } catch (error) {
            lastError = error;
            if (attempt < 2) await sleep(2500 * (attempt + 1));
          }
        }

        if (!audio) {
          console.warn("Voice note failed", clue.id, lastError);
          failed += 1;
          continue;
        }

        await saveAudio(note.key, audio);
        generated += 1;
        entries.push(
          signalEntry(
            `Voice note · ${note.speaker}`,
            "IN_CLOUD",
            latency,
            clue.label
          )
        );
        // Space the TTS calls out; the free-tier TTS model rate-limits bursts.
        await sleep(1200);
      }

      if (entries.length > 0) {
        setState((current) => ({
          ...current,
          signalLog: [...entries, ...current.signalLog]
        }));
      }

      if (failed === 0) setVoiceStatus("ready");
      else if (cached + generated > 0) setVoiceStatus("partial");
      else setVoiceStatus(navigator.onLine ? "error" : "offline");
    },
    []
  );

  const handleBoot = async (difficulty?: Difficulty) => {
    if (booting) return;
    if (difficulty) {
      setState((current) => ({ ...current, difficulty }));
    }
    initSound();
    playCue("stamp");
    setBooting(true);
    setLocalProgress(null);
    const ready = await initializeLocalModel(state.caseFile, (progress) => {
      setLocalProgress(progress);
    });
    setState((current) => ({ ...current, booted: true, localReady: ready }));
    setBooting(false);
    setVoiceStatus("generating");
    void generateVoiceNotes(state.caseFile);
  };

  const handleStartCase = () => {
    if (state.booted) {
      playCue("click");
      navigateTo("desk");
      return;
    }
    if (booting) return;
    navigateTo("desk");
    void handleBoot(state.difficulty);
  };

  const handleDifficulty = (difficulty: Difficulty) => {
    if (state.booted) return;
    playCue("click");
    setState((current) => ({ ...current, difficulty }));
  };

  const handleSelectThread = (id: string) => {
    playCue("click");
    setState((current) => ({ ...current, activeThreadId: id }));
  };

  const handleOpenCaseFile = () => {
    playCue("click");
    setCaseBoardOpen(false);
    if (state.verdict) {
      playCue("verdict");
      setVerdictOpen(true);
      return;
    }
    setCaseFileOpen(true);
  };

  const handleOpenArtifact = (clue: Clue) => {
    playCue("click");
    setArtifactClueId(clue.id);
  };

  const handleSend = async (text: string) => {
    if (activeThreadPending) return;
    const thread = getThread(state.threads, state.activeThreadId);
    if (!thread) return;

    const suspect =
      thread.kind === "group"
        ? routeGroupQuestion(state.caseFile, text, state.groupTarget)
        : getSuspect(state.caseFile, thread.suspectId ?? "");
    if (!suspect) return;

    const epoch = epochRef.current;
    playCue("send");
    const playerMessage: Message = {
      id: uid("msg"),
      threadId: thread.id,
      role: "player",
      text,
      at: now()
    };
    const pendingId = uid("msg");
    const pendingMessage: Message = {
      id: pendingId,
      threadId: thread.id,
      role: "suspect",
      suspectId: suspect.id,
      text: "",
      at: now(),
      pending: true
    };

    setState((current) => ({
      ...current,
      threads: addMessage(addMessage(current.threads, playerMessage), pendingMessage)
    }));

    try {
      const [result] = await Promise.all([
        generateSuspectReply({
          caseFile: state.caseFile,
          suspect,
          thread,
          playerText: text,
          channel: thread.kind,
          notebook: state.notebook,
          difficulty: state.difficulty
        }),
        sleep(MIN_TYPING_MS)
      ]);

      if (epochRef.current !== epoch) return;

      const bubbles = result.guardFailed
        ? [result.text]
        : splitReply(result.text);
      const preview = discover(
        state.caseFile,
        state.notebook,
        suspect.id,
        text,
        result.text
      );

      playCue(thread.kind === "group" ? "chime" : "pop");
      if (preview.clues.length > 0) playCue("pin");
      if (preview.contradictions.length > 0) playCue("stamp");

      setState((current) => {
        let threads = updateMessage(current.threads, pendingId, {
          text: result.text,
          bubbles,
          source: result.source,
          latencyMs: result.latencyMs,
          pending: false,
          guardFailed: result.guardFailed
        });

        const discovery = discover(
          current.caseFile,
          current.notebook,
          suspect.id,
          text,
          result.text
        );
        const notebook = mergeDiscovery(current.notebook, discovery);
        const extras: Message[] = [];

        for (const clueId of discovery.clues) {
          const clue = getClue(current.caseFile, clueId);
          if (!clue) continue;
          extras.push({
            id: uid("sys"),
            threadId: thread.id,
            role: "system",
            text: `EXHIBIT PINNED — ${clue.exhibit} · ${clue.label}`,
            at: now(),
            clueId
          });
          if (thread.kind === "group" && clue.groupReaction) {
            const reactor = getSuspect(current.caseFile, clue.groupReaction.suspectId);
            if (reactor) {
              extras.push({
                id: uid("msg"),
                threadId: thread.id,
                role: "suspect",
                suspectId: reactor.id,
                text: clue.groupReaction.line,
                at: now(),
                source: "SCRIPTED"
              });
            }
          }
        }

        for (const contradictionId of discovery.contradictions) {
          const contradiction = getContradiction(current.caseFile, contradictionId);
          if (!contradiction) continue;
          extras.push({
            id: uid("sys"),
            threadId: thread.id,
            role: "system",
            text: `CONTRADICTION FLAGGED — ${contradiction.label}`,
            at: now(),
            contradictionId
          });
        }

        if (result.guardFailed) {
          extras.push({
            id: uid("sys"),
            threadId: thread.id,
            role: "system",
            text: "SIGNAL GLITCH — the model tried to break character.",
            at: now()
          });
        }

        for (const extra of extras) threads = addMessage(threads, extra);

        return {
          ...current,
          threads,
          notebook,
          signalLog: [
            signalEntry(
              thread.kind === "group"
                ? `Group chat · ${suspect.name}`
                : `Direct message · ${suspect.name}`,
              result.source,
              result.latencyMs,
              [result.fallbackReason, result.guardFailed ? "guarded" : undefined]
                .filter(Boolean)
                .join(" · ") || undefined
            ),
            ...current.signalLog
          ]
        };
      });
    } catch (error) {
      console.error(error);
      setState((current) => ({
        ...current,
        threads: removeMessage(current.threads, pendingId)
      }));
      appendSystem(
        thread.id,
        navigator.onLine
          ? "SIGNAL LOST — the model could not answer. Try again."
          : "NO ON-DEVICE MODEL AND NO UPLINK — the chat cannot continue."
      );
    }
  };

  const handlePresentClue = async (clueId: string) => {
    if (activeThreadPending) return;
    const clue = getClue(state.caseFile, clueId);
    const thread = getThread(state.threads, state.activeThreadId);
    if (!clue || !thread) return;
    if (!state.notebook.clues.includes(clue.id)) return;

    const target =
      thread.kind === "group"
        ? state.groupTarget
          ? getSuspect(state.caseFile, state.groupTarget)
          : clue.presentTo
            ? getSuspect(state.caseFile, clue.presentTo)
            : routeGroupQuestion(state.caseFile, clue.label, null)
        : getSuspect(state.caseFile, thread.suspectId ?? "");
    if (!target) return;

    const epoch = epochRef.current;
    playCue("click");
    const exhibitMessage: Message = {
      id: uid("sys"),
      threadId: thread.id,
      role: "system",
      text: `${clue.exhibit} — ${clue.label} — PRESENTED`,
      at: now(),
      exhibitId: clue.id
    };
    const playerMessage: Message = {
      id: uid("msg"),
      threadId: thread.id,
      role: "player",
      text:
        thread.kind === "group"
          ? `I'm putting ${clue.label} in front of all of you.`
          : `I'm showing you ${clue.label}.`,
      at: now()
    };
    const pendingId = uid("msg");
    const pendingMessage: Message = {
      id: pendingId,
      threadId: thread.id,
      role: "suspect",
      suspectId: target.id,
      text: "",
      at: now(),
      pending: true
    };

    setState((current) => {
      let threads = addMessage(current.threads, exhibitMessage);
      threads = addMessage(threads, playerMessage);
      threads = addMessage(threads, pendingMessage);
      return { ...current, threads };
    });

    if (clue.id === target.sheet.crackClueId) {
      const crackContradictions = crackContradictionsFor(
        state.caseFile,
        clue.id,
        target
      );
      const alreadyLogged = crackContradictions.some((contradiction) =>
        state.notebook.contradictions.includes(contradiction.id)
      );
      const slipAlreadyShown = Boolean(
        target.sheet.deletedSlip &&
          thread.messages.some(
            (message) =>
              message.deleted && message.text === target.sheet.deletedSlip
          )
      );
      // The demo order often flags the contradiction as soon as another
      // suspect reveals the log. The authored slip is still worth playing the
      // first time the exhibit is put in front of the killer, so gate on
      // "has the slip been shown?" rather than on the notebook state.
      const needsSlip = Boolean(target.sheet.deletedSlip) && !slipAlreadyShown;

      if (needsSlip && target.sheet.deletedSlip) {
        setSequenceLock(true);
        await sleep(900);
        if (epochRef.current !== epoch) return;
        setState((current) => ({
          ...current,
          threads: updateMessage(current.threads, pendingId, {
            text: target.sheet.deletedSlip ?? "",
            pending: false,
            deleted: true,
            deletedAt: Date.now() + 1400,
            source: "SCRIPTED"
          })
        }));
        await sleep(1500);
        if (epochRef.current !== epoch) return;
        playCue("click");
      }

      setState((current) => {
        let threads = needsSlip
          ? current.threads
          : removeMessage(current.threads, pendingId);
        const reaction: Message = {
          id: uid("msg"),
          threadId: thread.id,
          role: "suspect",
          suspectId: target.id,
          text: target.sheet.crackReaction,
          at: now(),
          source: "SCRIPTED"
        };
        threads = addMessage(threads, reaction);

        if (thread.kind === "group" && clue.groupReaction) {
          const reactor = getSuspect(state.caseFile, clue.groupReaction.suspectId);
          if (reactor) {
            threads = addMessage(threads, {
              id: uid("msg"),
              threadId: thread.id,
              role: "suspect",
              suspectId: reactor.id,
              text: clue.groupReaction.line,
              at: now(),
              source: "SCRIPTED"
            });
          }
        }

        const discovery = discover(
          current.caseFile,
          current.notebook,
          target.id,
          clue.label,
          target.sheet.crackReaction
        );
        const forcedNew = crackContradictions
          .map((contradiction) => contradiction.id)
          .filter(
            (id) =>
              !current.notebook.contradictions.includes(id) &&
              !discovery.contradictions.includes(id)
          );
        const forcedClaims = target.claims
          .filter((claim) =>
            crackContradictions.some(
              (contradiction) =>
                contradiction.claimA === claim.id ||
                contradiction.claimB === claim.id
            )
          )
          .map((claim) => claim.id)
          .filter((id) => !current.notebook.claims.includes(id));
        const notebook = mergeDiscovery(current.notebook, {
          ...discovery,
          claims: [...discovery.claims, ...forcedClaims],
          contradictions: [...discovery.contradictions, ...forcedNew]
        });

        // The contradiction may already be in the notebook from another
        // thread. Still land the card in the chat where the suspect cracks.
        const currentThread = current.threads.find(
          (item) => item.id === thread.id
        );
        const alreadyInThread = new Set(
          (currentThread?.messages ?? [])
            .map((message) => message.contradictionId)
            .filter((value): value is string => Boolean(value))
        );
        const shown = new Set<string>();

        for (const contradiction of crackContradictions) {
          if (alreadyInThread.has(contradiction.id)) continue;
          threads = addMessage(threads, {
            id: uid("sys"),
            threadId: thread.id,
            role: "system",
            text: `CONTRADICTION FLAGGED — ${contradiction.label}`,
            at: now(),
            contradictionId: contradiction.id
          });
          shown.add(contradiction.id);
        }

        for (const contradictionId of [
          ...discovery.contradictions,
          ...forcedNew
        ]) {
          if (shown.has(contradictionId)) continue;
          const contradiction = getContradiction(current.caseFile, contradictionId);
          if (!contradiction) continue;
          threads = addMessage(threads, {
            id: uid("sys"),
            threadId: thread.id,
            role: "system",
            text: `CONTRADICTION FLAGGED — ${contradiction.label}`,
            at: now(),
            contradictionId
          });
        }

        return { ...current, threads, notebook };
      });

      if (!alreadyLogged || needsSlip) playCue("stamp");
      setSequenceLock(false);
      return;
    }

    try {
      const [result] = await Promise.all([
        generateSuspectReply({
          caseFile: state.caseFile,
          suspect: target,
          thread,
          playerText: clue.label,
          channel: thread.kind,
          stageDirection:
            clue.presentationDirection ??
            `The investigator drops ${clue.label} into the chat for everyone to see. React to it.`,
          notebook: state.notebook,
          difficulty: state.difficulty
        }),
        sleep(MIN_TYPING_MS)
      ]);

      if (epochRef.current !== epoch) return;

      const bubbles = result.guardFailed
        ? [result.text]
        : splitReply(result.text);
      const preview = discover(
        state.caseFile,
        state.notebook,
        target.id,
        clue.label,
        result.text
      );

      playCue(thread.kind === "group" ? "chime" : "pop");
      if (preview.clues.length > 0) playCue("pin");
      if (preview.contradictions.length > 0) playCue("stamp");

      setState((current) => {
        let threads = updateMessage(current.threads, pendingId, {
          text: result.text,
          bubbles,
          source: result.source,
          latencyMs: result.latencyMs,
          pending: false,
          guardFailed: result.guardFailed
        });
        const discovery = discover(
          current.caseFile,
          current.notebook,
          target.id,
          clue.label,
          result.text
        );
        const notebook = mergeDiscovery(current.notebook, discovery);
        const notes: Message[] = [];
        for (const clueFound of discovery.clues) {
          const found = getClue(current.caseFile, clueFound);
          if (!found) continue;
          notes.push({
            id: uid("sys"),
            threadId: thread.id,
            role: "system",
            text: `EXHIBIT PINNED — ${found.exhibit} · ${found.label}`,
            at: now(),
            clueId: found.id
          });
        }
        for (const contradictionId of discovery.contradictions) {
          const contradiction = getContradiction(current.caseFile, contradictionId);
          if (!contradiction) continue;
          notes.push({
            id: uid("sys"),
            threadId: thread.id,
            role: "system",
            text: `CONTRADICTION FLAGGED — ${contradiction.label}`,
            at: now(),
            contradictionId
          });
        }
        for (const note of notes) threads = addMessage(threads, note);
        return {
          ...current,
          threads,
          notebook,
          signalLog: [
            signalEntry(
              `Evidence · ${clue.label}`,
              result.source,
              result.latencyMs,
              result.fallbackReason
            ),
            ...current.signalLog
          ]
        };
      });
    } catch (error) {
      console.error(error);
      setState((current) => ({
        ...current,
        threads: removeMessage(current.threads, pendingId)
      }));
      appendSystem(thread.id, "THE LINE WENT DEAD — Central could not be reached.");
    }
  };

  const handleQuoteToGroup = async (message: Message) => {
    if (!message.text || message.role !== "suspect" || !message.suspectId) return;
    const suspect = getSuspect(state.caseFile, message.suspectId);
    if (!suspect) return;
    const groupThread = getThread(state.threads, "group");
    const privateThread = getThread(state.threads, message.threadId);
    if (!groupThread || !privateThread) return;

    const epoch = epochRef.current;
    playCue("click");
    const quoteText = `You drop ${suspect.name}'s private message into the group: "${message.text}"`;
    const playerMessage: Message = {
      id: uid("msg"),
      threadId: "group",
      role: "player",
      text: quoteText,
      at: now()
    };
    const roomMessage: Message = {
      id: uid("sys"),
      threadId: "group",
      role: "system",
      text: "THE GROUP CHAT GOES QUIET",
      at: now()
    };
    const privateNote: Message = {
      id: uid("sys"),
      threadId: privateThread.id,
      role: "system",
      text: "YOU SHARED THIS WITH THE GROUP CHAT.",
      at: now()
    };
    const pendingId = uid("msg");
    const pendingMessage: Message = {
      id: pendingId,
      threadId: "group",
      role: "suspect",
      suspectId: suspect.id,
      text: "",
      at: now(),
      pending: true
    };

    setState((current) => {
      let threads = addMessage(current.threads, playerMessage);
      threads = addMessage(threads, roomMessage);
      threads = addMessage(threads, privateNote);
      threads = addMessage(threads, pendingMessage);
      return { ...current, threads, activeThreadId: "group" };
    });

    try {
      const [result] = await Promise.all([
        generateSuspectReply({
          caseFile: state.caseFile,
          suspect,
          thread: groupThread,
          playerText: quoteText,
          channel: "group",
          stageDirection:
            "Your private message has just been dropped into the group chat. React with anger, fear, or betrayal. Do not confess.",
          notebook: state.notebook,
          difficulty: state.difficulty
        }),
        sleep(MIN_TYPING_MS)
      ]);
      if (epochRef.current !== epoch) return;
      const bubbles = result.guardFailed
        ? [result.text]
        : splitReply(result.text);
      playCue("chime");
      setState((current) => ({
        ...current,
        threads: updateMessage(current.threads, pendingId, {
          text: result.text,
          bubbles,
          source: result.source,
          latencyMs: result.latencyMs,
          pending: false,
          guardFailed: result.guardFailed
        }),
        signalLog: [
          signalEntry(
            `Quoted in group · ${suspect.name}`,
            result.source,
            result.latencyMs,
            result.fallbackReason
          ),
          ...current.signalLog
        ]
      }));
    } catch (error) {
      console.error(error);
      setState((current) => ({
        ...current,
        threads: removeMessage(current.threads, pendingId)
      }));
      appendSystem("group", "NO ONE ANSWERED IN THE GROUP CHAT.");
    }
  };

  const handleSubmitAccusation = async (accusation: Accusation) => {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitError(null);
    if (!navigator.onLine) {
      playCue("stamp");
      setState((current) => ({
        ...current,
        accusation,
        sealed: true
      }));
      setCaseFileOpen(false);
      setState((current) => ({ ...current, activeThreadId: "group" }));
      appendSystem("group", "CASE SEALED — QUEUED FOR HQ.");
      submitLockRef.current = false;
      return;
    }

    setSubmitting(true);
    const epoch = epochRef.current;
    try {
      const verdict = await judgeAccusation({
        caseFile: state.caseFile,
        accusation,
        notebook: state.notebook
      });
      if (epochRef.current !== epoch) return;
      playCue("verdict");
      setState((current) => ({
        ...current,
        accusation,
        sealed: false,
        verdict,
        signalLog: [
          signalEntry("Case verdict", verdict.source, verdict.latencyMs),
          ...current.signalLog
        ]
      }));
      setCaseFileOpen(false);
      setVerdictOpen(true);
      setSubmitting(false);
      submitLockRef.current = false;
    } catch (error) {
      console.error(error);
      setSubmitting(false);
      submitLockRef.current = false;
      setSubmitError(
        error instanceof Error
          ? error.message
          : "HQ rejected the transmission."
      );
    }
  };

  const handleTransmitSealed = () => {
    if (!state.accusation) return;
    playCue("click");
    void handleSubmitAccusation(state.accusation);
  };

  const stopAudio = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setPlayingClueId(null);
  };

  const handlePlayVoice = async (clue: Clue) => {
    if (!clue.voice) return;
    if (playingClueId === clue.id) {
      stopAudio();
      return;
    }
    if (loadingClueId) return;

    playCue("click");
    stopAudio();
    setAudioError(null);
    setLoadingClueId(clue.id);

    try {
      let audio = await loadAudio(clue.voice.key);
      if (!audio) {
        if (!navigator.onLine) {
          setAudioError({
            clueId: clue.id,
            message: "AUDIO NOT CACHED — the uplink is down."
          });
          setLoadingClueId(null);
          return;
        }
        const start = performance.now();
        audio = await synthesizeVoiceNote({
          voiceName: clue.voice.voiceName,
          style: clue.voice.style,
          script: clue.voice.script
        });
        const latency = Math.round(performance.now() - start);
        await saveAudio(clue.voice.key, audio);
        addSignal(
          signalEntry(`Voice note · ${clue.voice.speaker}`, "IN_CLOUD", latency, clue.label)
        );
        setVoiceStatus((current) => (current === "ready" ? current : "partial"));
      }

      const blob = base64ToBlob(audio);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      const element = new Audio(url);
      audioRef.current = element;
      element.onended = () => stopAudio();
      element.onerror = () => {
        setAudioError({ clueId: clue.id, message: "AUDIO PLAYBACK FAILED." });
        stopAudio();
      };
      setPlayingClueId(clue.id);
      await element.play();
    } catch (error) {
      console.error(error);
      setAudioError({
        clueId: clue.id,
        message: "HQ COULD NOT SYNTHESIZE THIS NOTE."
      });
    } finally {
      setLoadingClueId(null);
    }
  };

  const handleRestart = async () => {
    const confirmed = window.confirm(
      "Restart the case? The group chat, exhibits, and notes will be cleared."
    );
    if (!confirmed) return;
    playCue("click");
    stopAudio();
    epochRef.current += 1;
    await clearState();
    setState(makeInitial());
    setVoiceStatus("idle");
    setLocalProgress(null);
    setCaseFileOpen(false);
    setVerdictOpen(false);
    setSignalOpen(false);
    setArtifactClueId(null);
    setSubmitError(null);
    setCaseBoardOpen(false);
    setSequenceLock(false);
    setSubmitting(false);
    submitLockRef.current = false;
    navigateTo("case", { replace: true });
  };

  const openLibrary = () => {
    playCue("click");
    setCaseBoardOpen(false);
    navigateTo("library");
  };

  const openLanding = () => {
    playCue("click");
    setCaseBoardOpen(false);
    navigateTo("landing");
  };

  const openCaseDetail = () => {
    playCue("click");
    navigateTo("case");
  };

  if (screen === "settings") {
    return (
      <Settings
        preferences={preferences}
        onChange={setPreferences}
        onBack={() => goBack("landing")}
        onHome={openLanding}
        onRestart={() => void handleRestart()}
        onCases={openLibrary}
        onResume={() => navigateTo("desk")}
        booted={state.booted}
      />
    );
  }

  if (screen === "landing") {
    return (
      <Landing
        onEnter={openCaseDetail}
        onCases={openLibrary}
        onSettings={openSettings}
      />
    );
  }

  if (screen === "library") {
    return (
      <CaseLibrary
        caseFile={state.caseFile}
        onOpenCase={openCaseDetail}
        onBack={() => goBack("landing")}
        onHome={openLanding}
        onSettings={openSettings}
      />
    );
  }

  if (screen === "case") {
    return (
      <CaseDetail
        caseFile={state.caseFile}
        difficulty={state.difficulty}
        difficultyLocked={state.booted}
        booted={state.booted}
        onDifficulty={handleDifficulty}
        onStart={handleStartCase}
        onBack={() => goBack("library")}
        onHome={openLanding}
        onSettings={openSettings}
      />
    );
  }

  if (!state.booted) {
    return (
      <BootScreen
        caseFile={state.caseFile}
        difficulty={state.difficulty}
        onBoot={() => void handleBoot()}
        onCancel={() => goBack("case")}
        onSettings={openSettings}
        booting={booting}
        localProgress={localProgress}
        localReady={state.localReady}
        voiceStatus={voiceStatus}
        online={state.online}
        mockMode={mockMode}
      />
    );
  }

  return (
    <div className="app decode-root" data-mode={mode}>
      <header className="desk-bar">
        <button
          type="button"
          className="desk-wordmark"
          onClick={openLanding}
          aria-label="DECODE home"
        >
          DECODE
        </button>

        <div className="desk-case-id">
          <span>CASE {state.caseFile.caseNumber}</span>
          <strong>{caseTitle}</strong>
        </div>

        {railCollapsed && (
          <button
            type="button"
            className="desk-rail-restore"
            onClick={() => {
              playCue("click");
              setRailCollapsed(false);
            }}
            aria-label="Show channels"
            aria-expanded={false}
            aria-controls="channels-rail"
          >
            <Icon name="ChevronRight" size={14} />
            CHANNELS
          </button>
        )}

        <nav className="desk-nav" aria-label="Work desk">
          <button
            type="button"
            className={`desk-nav-item ${!caseBoardOpen ? "is-active" : ""}`}
            onClick={() => {
              playCue("click");
              setCaseBoardOpen(false);
            }}
            aria-current={!caseBoardOpen ? "page" : undefined}
          >
            <GameIcon name="chat-bubble" size={16} light />
            CHAT
          </button>
          <button
            type="button"
            className={`desk-nav-item ${caseBoardOpen ? "is-active" : ""}`}
            onClick={() => {
              playCue(caseBoardOpen ? "click" : "drawer");
              setCaseBoardOpen((value) => !value);
            }}
            aria-expanded={caseBoardOpen}
            aria-controls="case-drawer"
          >
            <GameIcon name="folder-open" size={16} light />
            CASE FILE
          </button>
          <button
            type="button"
            className="desk-nav-item"
            onClick={openSettings}
          >
            <Icon name="Settings" size={16} />
            SETTINGS
          </button>
          <button type="button" className="desk-nav-item" onClick={openLibrary}>
            <GameIcon name="briefcase" size={16} light />
            CASES
          </button>
        </nav>

        <div className="desk-tools">
          <span
            className={`mode-lamp is-${mode}`}
            title={
              state.online
                ? "HQ uplink live. Cloud features are available."
                : state.localReady === true
                  ? "Field mode. Offline; chat runs on-device."
                  : state.localReady === false
                    ? "Field mode. Offline; the on-device model is unavailable."
                    : "Field mode. Offline; checking the on-device model."
            }
          >
            <i aria-hidden="true" />
            {state.online ? "HQ UPLINK" : "FIELD MODE"}
          </span>

          <button
            type="button"
            className="desk-icon-btn"
            onClick={() => {
              playCue("click");
              setSignalOpen(true);
            }}
            aria-label="Signal log"
            title="Signal log"
          >
            <GameIcon name="signal" size={17} light />
          </button>
        </div>
      </header>

      {!state.online && (
        <div className="offline-banner" role="status">
          <Icon name="WifiOff" size={16} />
          <span className="offline-banner-copy">{offlineNotice}</span>
        </div>
      )}

      {state.sealed && state.accusation && !state.verdict && (
        <div className="queue-banner" role="status">
          <Icon name="Send" size={16} />
          <span>
            CASE SEALED — queued locally
            {state.online ? ". HQ is reachable." : " until the uplink returns."}
          </span>
          <button
            type="button"
            className="decode-btn decode-btn--secondary decode-btn--sm"
            onClick={handleTransmitSealed}
            disabled={!state.online}
          >
            {state.online ? "TRANSMIT SEALED CASE" : "WAITING FOR UPLINK"}
          </button>
        </div>
      )}

      <main className={`desk ${railCollapsed ? "is-rail-collapsed" : ""}`}>
        {!railCollapsed && (
          <CaseRail
            caseFile={state.caseFile}
            threads={state.threads}
            activeThreadId={state.activeThreadId}
            online={state.online}
            onSelectThread={handleSelectThread}
            onCollapse={() => {
              playCue("click");
              setRailCollapsed(true);
            }}
          />
        )}
        <Messenger
          caseFile={state.caseFile}
          thread={activeThread}
          unlockedClues={unlockedClues}
          groupTarget={state.groupTarget}
          caseBaseAt={caseBaseAt}
          onGroupTarget={(id: string | null) => {
            playCue("click");
            setState((current) => ({ ...current, groupTarget: id }));
          }}
          onSend={(text) => void handleSend(text)}
          onPresentClue={(id) => void handlePresentClue(id)}
          onOpenArtifact={handleOpenArtifact}
          onQuoteToGroup={(message) => void handleQuoteToGroup(message)}
          pending={activeThreadPending}
          localReady={state.localReady}
          online={state.online}
        />
      </main>

      {caseBoardOpen && (
        <>
          <div
            className="case-drawer-scrim"
            onClick={() => setCaseBoardOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="case-drawer"
            id="case-drawer"
            aria-label="Case file"
          >
            <header className="case-drawer-head">
              <div className="case-drawer-title">
                <GameIcon name="files" size={18} light />
                <span className="case-drawer-kicker">CASE FILE</span>
                <span className="case-drawer-case">
                  {state.caseFile.caseNumber}
                </span>
              </div>
              <button
                type="button"
                className="case-drawer-close"
                onClick={() => {
                  playCue("click");
                  setCaseBoardOpen(false);
                }}
                aria-label="Close case file"
              >
                <Icon name="X" size={16} />
                CLOSE
              </button>
            </header>
            <div className="case-drawer-body">
              <CaseBoard
                caseFile={state.caseFile}
                notebook={state.notebook}
                onOpenArtifact={handleOpenArtifact}
              />
            </div>
            <footer className="case-drawer-foot">
              <button
                type="button"
                className="case-drawer-present"
                onClick={handleOpenCaseFile}
              >
                {state.verdict ? "VIEW VERDICT" : "PRESENT CASE"}
                <Icon
                  name={state.verdict ? "FileText" : "Send"}
                  size={16}
                />
              </button>
            </footer>
          </aside>
        </>
      )}

      {caseFileOpen && !state.verdict && (
        <CaseFileModal
          caseFile={state.caseFile}
          notebook={state.notebook}
          online={state.online}
          submitting={submitting}
          error={submitError}
          difficulty={state.difficulty}
          onClose={() => setCaseFileOpen(false)}
          onSubmit={(accusation) => void handleSubmitAccusation(accusation)}
        />
      )}

      {artifactClue && (
        <ArtifactModal
          clue={artifactClue}
          onClose={() => setArtifactClueId(null)}
          onPlayVoice={(clue) => void handlePlayVoice(clue)}
          playing={playingClueId === artifactClue.id}
          loading={loadingClueId === artifactClue.id}
          error={
            audioError?.clueId === artifactClue.id
              ? audioError.message
              : undefined
          }
        />
      )}

      {state.verdict && verdictOpen && (
        <VerdictReport
          verdict={state.verdict}
          caseFile={state.caseFile}
          caseBaseAt={caseBaseAt}
          accusation={state.accusation}
          onClose={() => setVerdictOpen(false)}
        />
      )}

      {signalOpen && (
        <SignalLogModal
          entries={state.signalLog}
          caseBaseAt={caseBaseAt}
          clockStart={state.caseFile.clockStart}
          onClose={() => setSignalOpen(false)}
        />
      )}
    </div>
  );
}
