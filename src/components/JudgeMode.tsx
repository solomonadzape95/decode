import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode
} from "react";
import type {
  CaseFile,
  Clue,
  Contact,
  InferenceSource,
  Intent,
  Notebook,
  SignalEntry,
  TurnPlan
} from "../types";
import { signalLostIntents } from "../data/intents";
import { formatClock, sourceClass, sourceLabel } from "../lib/format";
import { getVoiceProfile } from "../lib/voice";
import type { JudgeStorage, TurnTrace } from "../lib/judgeTypes";
import { Icon } from "./Icon";
import "../judge.css";

export type { JudgeStorage, TurnTrace } from "../lib/judgeTypes";

export interface JudgeModeProps {
  open: boolean;
  onClose: () => void;
  caseFile: CaseFile;
  contacts: Contact[];
  notebook: Notebook;
  signalLog: SignalEntry[];
  traces: TurnTrace[];
  storage: JudgeStorage;
  localReady: boolean | null;
  online: boolean;
  appCheckConfigured: boolean;
  onForceOffline?: () => void;
  onForceCloud?: () => void;
  onForceScripted?: () => void;
  onReplayLast?: () => void;
  onResetCase?: () => void;
  onExportLog?: () => void;
}

type TabId = "proof" | "routes" | "case" | "storage" | "demo";
type JudgeTone = "ok" | "warn" | "bad" | "neutral";

interface TabSpec {
  id: TabId;
  label: string;
}

interface ClaimRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  slot: string;
  time: string;
  text: string;
  privateOnly: boolean;
}

const TABS: TabSpec[] = [
  { id: "proof", label: "PROOF" },
  { id: "routes", label: "ROUTES" },
  { id: "case", label: "CASE" },
  { id: "storage", label: "STORAGE" },
  { id: "demo", label: "DEMO" }
];

const SOURCE_ORDER: readonly InferenceSource[] = [
  "ON_DEVICE",
  "IN_CLOUD",
  "SCRIPTED",
  "CACHED"
];

const SOURCE_BLURB: Record<InferenceSource, string> = {
  ON_DEVICE: "on-device model answered",
  IN_CLOUD: "cloud model answered",
  SCRIPTED: "authored line, no model",
  CACHED: "served from cache"
};

function readPromptApi(): { languageModel: boolean; ai: boolean } {
  if (typeof window === "undefined") return { languageModel: false, ai: false };
  const scope = window as unknown as {
    LanguageModel?: unknown;
    ai?: unknown;
  };
  return {
    languageModel: typeof scope.LanguageModel !== "undefined",
    ai: typeof scope.ai !== "undefined"
  };
}

function formatBytes(bytes?: number): string {
  if (
    typeof bytes !== "number" ||
    !Number.isFinite(bytes) ||
    bytes < 0
  ) {
    return "—";
  }
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

function formatLatency(latencyMs: number): string {
  if (!Number.isFinite(latencyMs) || latencyMs < 0) return "—";
  return latencyMs >= 1000
    ? `${(latencyMs / 1000).toFixed(2)} s`
    : `${Math.round(latencyMs)} ms`;
}

function average(values: number[]): number | null {
  const finite = values.filter((value) => Number.isFinite(value));
  if (finite.length === 0) return null;
  return finite.reduce((sum, value) => sum + value, 0) / finite.length;
}

function countSources(
  entries: readonly { source: InferenceSource }[]
): Record<InferenceSource, number> {
  const counts: Record<InferenceSource, number> = {
    ON_DEVICE: 0,
    IN_CLOUD: 0,
    SCRIPTED: 0,
    CACHED: 0
  };
  for (const entry of entries) {
    if (entry.source in counts) counts[entry.source] += 1;
  }
  return counts;
}

function sanitizerLabel(trace: TurnTrace): {
  label: string;
  detail?: string;
  tone: JudgeTone;
} {
  if (!trace.sanitizer) return { label: "NOT RECORDED", tone: "neutral" };
  if (trace.sanitizer.failed) {
    return {
      label: "FAILED",
      detail: trace.sanitizer.reason,
      tone: "bad"
    };
  }
  return { label: "OK", detail: trace.sanitizer.reason, tone: "ok" };
}

function routeCheck(trace: TurnTrace): { label: string; tone: JudgeTone } {
  const planned = trace.promptProfile;
  if (!planned) return { label: "PROFILE NOT RECORDED", tone: "neutral" };

  if (planned === "local" && trace.source === "ON_DEVICE") {
    return { label: "LOCAL → ON-DEVICE", tone: "ok" };
  }
  if (planned === "cloud" && trace.source === "IN_CLOUD") {
    return { label: "CLOUD → CLOUD", tone: "ok" };
  }
  if (planned === "scripted" && trace.source === "SCRIPTED") {
    return { label: "SCRIPTED → AUTHORED", tone: "ok" };
  }
  if (planned === "local" && trace.source === "IN_CLOUD") {
    return { label: "LOCAL → CLOUD FALLBACK", tone: "warn" };
  }
  if (planned === "local" && trace.source === "SCRIPTED") {
    return { label: "LOCAL → SCRIPTED FALLBACK", tone: "warn" };
  }
  if (planned === "cloud" && trace.source === "SCRIPTED") {
    return { label: "CLOUD → SCRIPTED FALLBACK", tone: "warn" };
  }
  if (planned === "cloud" && trace.source === "ON_DEVICE") {
    return { label: "CLOUD → ON-DEVICE", tone: "warn" };
  }
  if (planned === "scripted" && trace.source !== "SCRIPTED") {
    return { label: "SCRIPTED → LIVE SOURCE", tone: "warn" };
  }
  return {
    label: `${planned.toUpperCase()} → ${sourceLabel(trace.source)}`,
    tone: "neutral"
  };
}

function serviceWorkerCard(status: JudgeStorage["serviceWorker"]): {
  value: string;
  sub: string;
  tone: JudgeTone;
} {
  switch (status) {
    case "active":
      return {
        value: "ACTIVE",
        sub: "Offline shell is under service-worker control.",
        tone: "ok"
      };
    case "installing":
      return {
        value: "INSTALLING",
        sub: "Registration exists; activation has not landed.",
        tone: "warn"
      };
    default:
      return {
        value: "UNSUPPORTED",
        sub: "No service worker; the offline shell is not guaranteed.",
        tone: "bad"
      };
  }
}

function scoreRowsFor(
  plan: TurnPlan,
  nameById: Map<string, string>
): { id: string; label: string; value: number }[] {
  return Object.entries(plan.scores)
    .map(([id, value]) => ({
      id,
      label: nameById.get(id) ?? id,
      value
    }))
    .sort((a, b) => b.value - a.value);
}

function inlineScores(
  rows: { label: string; value: number }[],
  limit = 3
): string {
  if (rows.length === 0) return "no scores recorded";
  const shown = rows
    .slice(0, limit)
    .map((row) => `${row.label} ${row.value.toFixed(2)}`);
  return rows.length > limit
    ? `${shown.join(" · ")} · +${rows.length - limit}`
    : shown.join(" · ");
}

function getFocusable(panel: HTMLElement): HTMLElement[] {
  const selector = [
    "button:not([disabled]):not([tabindex='-1'])",
    "[href]",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])"
  ].join(",");
  return Array.from(panel.querySelectorAll<HTMLElement>(selector)).filter(
    (element) => element.getClientRects().length > 0
  );
}

function SectionTitle({
  index,
  title,
  meta
}: {
  index: string;
  title: string;
  meta?: string;
}) {
  return (
    <h3 className="judge-section-title">
      <span className="judge-section-index" aria-hidden="true">
        {index}
      </span>
      <span>{title}</span>
      <span className="judge-section-rule" aria-hidden="true" />
      {meta && <span className="judge-section-meta">{meta}</span>}
    </h3>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className="judge-empty">{children}</p>;
}

function SourceMark({ source }: { source: InferenceSource }) {
  return (
    <span className={`judge-source ${sourceClass(source)}`}>
      <i aria-hidden="true" />
      {sourceLabel(source)}
    </span>
  );
}

function StatusCard({
  label,
  value,
  sub,
  tone
}: {
  label: string;
  value: string;
  sub: string;
  tone: JudgeTone;
}) {
  return (
    <div className="judge-paper judge-status-card">
      <span className="judge-status-label">{label}</span>
      <span className={`judge-status-value judge-tone-${tone}`}>{value}</span>
      <span className="judge-status-sub">{sub}</span>
    </div>
  );
}

function DemoButton({
  label,
  description,
  onClick,
  danger = false
}: {
  label: string;
  description: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  const unavailable = !onClick;
  return (
    <span
      className="judge-demo-wrap"
      title={
        unavailable
          ? "Not wired by the host in this build."
          : description
      }
    >
      <button
        type="button"
        className={`judge-demo-btn${danger ? " judge-demo-btn--danger" : ""}`}
        onClick={onClick}
        disabled={unavailable}
      >
        <span className="judge-demo-label">{label}</span>
        <span className="judge-demo-desc">
          {unavailable ? "Not wired by the host in this build." : description}
        </span>
      </button>
    </span>
  );
}

function TraceDetail({
  trace,
  nameById,
  clueLabel
}: {
  trace: TurnTrace;
  nameById: Map<string, string>;
  clueLabel: (id: string) => string;
}) {
  const plan = trace.plan;
  const sanitizer = sanitizerLabel(trace);
  const check = routeCheck(trace);
  const scores = plan ? scoreRowsFor(plan, nameById) : [];
  const maxScore = Math.max(1, ...scores.map((row) => Math.abs(row.value)));
  const profile = plan
    ? getVoiceProfile(plan.primary.id) ?? getVoiceProfile(plan.primary.name)
    : undefined;
  const reactors = plan?.reactors ?? [];
  const rollCall = plan?.rollCall ?? [];

  return (
    <section className="judge-detail" aria-label="Selected trace detail">
      <div className="judge-detail-head">
        <div>
          <span className="judge-detail-kicker">
            TRACE {trace.id} · {formatClock(trace.at)} · {trace.threadId}
          </span>
          <h4>
            {plan
              ? `${plan.primary.name} — primary speaker`
              : "NO PLAN RECORDED"}
          </h4>
        </div>
        <span className={`judge-flag judge-tone-${check.tone}`}>{check.label}</span>
      </div>

      {!plan && (
        <div className="judge-no-plan-block">
          NO PLAN RECORDED — this trace has an execution result, but the
          director output is missing. Treat the route and timing as real and
          the speaker reasoning as unavailable.
        </div>
      )}

      <div className="judge-detail-grid">
        <div>
          <h5>PLAYER INPUT</h5>
          <blockquote>{trace.playerText}</blockquote>

          {plan ? (
            <>
              <h5>PLAN REASON</h5>
              <p className="judge-reason">{plan.reason}</p>

              <h5>SCORE BREAKDOWN</h5>
              {scores.length === 0 ? (
                <p className="judge-note">No scores recorded.</p>
              ) : (
                <div className="judge-scores">
                  {scores.map((row) => (
                    <div className="judge-score" key={row.id}>
                      <span className="judge-score-name">{row.label}</span>
                      <span className="judge-score-bar">
                        <span
                          className={row.value < 0 ? "judge-score-bar-fill--negative" : undefined}
                          style={{
                            width: `${Math.max(
                              3,
                              (Math.abs(row.value) / maxScore) * 100
                            )}%`
                          }}
                        />
                      </span>
                      <span className="judge-score-value">
                        {row.value.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="judge-note">
              No director reason or score breakdown was recorded for this turn.
            </p>
          )}
        </div>

        <div>
          <h5>EXECUTION</h5>
          <dl className="judge-kv">
            <div>
              <dt>INTENT</dt>
              <dd>
                {plan?.intent
                  ? `${plan.intent.label} (${plan.intent.id})`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>CLUE ROUTED</dt>
              <dd>{plan?.clueId ? clueLabel(plan.clueId) : "—"}</dd>
            </div>
            <div>
              <dt>MODE</dt>
              <dd>{plan?.mode ?? "—"}</dd>
            </div>
            <div>
              <dt>TONE</dt>
              <dd>{plan?.tone ?? "—"}</dd>
            </div>
            <div>
              <dt>PRIMARY</dt>
              <dd>
                {plan
                  ? `${plan.primary.name} — ${plan.primary.role}`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>REACTORS</dt>
              <dd>
                {reactors.length > 0
                  ? reactors.map((responder) => responder.name).join(" · ")
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>ROLL CALL</dt>
              <dd>
                {rollCall.length > 0
                  ? rollCall
                      .map(
                        (responder, index) =>
                          `${index + 1}. ${responder.name}`
                      )
                      .join(" · ")
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>PROMPT PROFILE</dt>
              <dd>
                {trace.promptProfile
                  ? trace.promptProfile.toUpperCase()
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>ACTUAL SOURCE</dt>
              <dd>
                <SourceMark source={trace.source} />
              </dd>
            </div>
            <div>
              <dt>LATENCY</dt>
              <dd>{formatLatency(trace.latencyMs)}</dd>
            </div>
            <div>
              <dt>SANITIZER</dt>
              <dd>
                {sanitizer.label}
                {sanitizer.detail ? ` — ${sanitizer.detail}` : ""}
              </dd>
            </div>
            <div>
              <dt>FALLBACK</dt>
              <dd>{trace.fallbackReason ?? "—"}</dd>
            </div>
          </dl>

          {plan && (
            <>
              <h5>VOICE PROFILE</h5>
              {profile ? (
                <div className="judge-voice">
                  <p>
                    <strong>{profile.name}</strong> — {profile.role}
                  </p>
                  <p className="judge-voice-meta">
                    TYPING {profile.typing.minMsPerChar}–
                    {profile.typing.maxMsPerChar} ms/char
                  </p>
                  <p className="judge-voice-meta">
                    DOMAINS {profile.domains.join(" · ")}
                  </p>
                  <p className="judge-voice-shape">{profile.shape}</p>
                </div>
              ) : (
                <p className="judge-note">
                  No voice profile in the bible for this speaker. The line is
                  authored or speaks through the generic fallback.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function TruthSheet({
  caseFile,
  contacts,
  clueById,
  onHide
}: {
  caseFile: CaseFile;
  contacts: Contact[];
  clueById: Map<string, Clue>;
  onHide: () => void;
}) {
  const killer =
    caseFile.suspects.find(
      (suspect) => suspect.id === caseFile.truth.killerId
    ) ??
    contacts.find((contact) => contact.id === caseFile.truth.killerId);
  const evidence = caseFile.truth.keyEvidence.map((id) => {
    const clue = clueById.get(id);
    return {
      id,
      label: clue?.label ?? id,
      exhibit: clue?.exhibit
    };
  });

  return (
    <div className="judge-paper judge-truth">
      <div className="judge-truth-head">
        <div>
          <span className="judge-paper-label">
            CASE TRUTH · {caseFile.caseNumber} · REVEALED
          </span>
          <h4>{caseFile.title}</h4>
        </div>
        <button type="button" className="judge-paper-btn" onClick={onHide}>
          HIDE AGAIN
        </button>
      </div>

      <dl className="judge-truth-top">
        <div>
          <dt>VICTIM</dt>
          <dd>
            {caseFile.victim.name} — {caseFile.victim.role}
          </dd>
        </div>
        <div>
          <dt>KILLER</dt>
          <dd>
            {killer?.name ?? caseFile.truth.killerId}
            {killer ? ` — ${killer.role}` : ""}
          </dd>
        </div>
        <div>
          <dt>CAUSE</dt>
          <dd>{caseFile.victim.cause}</dd>
        </div>
      </dl>

      <div className="judge-truth-block">
        <h5>MOTIVE</h5>
        <p>{caseFile.truth.motive}</p>
      </div>

      <div className="judge-truth-block">
        <h5>METHOD</h5>
        <p>{caseFile.truth.method}</p>
      </div>

      <div className="judge-truth-block">
        <h5>KEY EVIDENCE</h5>
        {evidence.length > 0 ? (
          <ol>
            {evidence.map((item) => (
              <li key={item.id}>
                {item.label}
                {item.exhibit ? ` — ${item.exhibit}` : ""}
                <span className="judge-truth-id"> ({item.id})</span>
              </li>
            ))}
          </ol>
        ) : (
          <p>No key evidence listed in the case pack.</p>
        )}
      </div>

      <div className="judge-truth-block">
        <h5>TIMELINE</h5>
        {caseFile.truth.timeline.length > 0 ? (
          <div className="judge-truth-timeline">
            {caseFile.truth.timeline.map((entry) => (
              <div key={`${entry.time}-${entry.event}`}>
                <span>{entry.time}</span>
                <p>{entry.event}</p>
              </div>
            ))}
          </div>
        ) : (
          <p>No truth timeline recorded.</p>
        )}
      </div>

      {caseFile.truth.reveal && (
        <blockquote className="judge-truth-reveal">
          {caseFile.truth.reveal}
        </blockquote>
      )}
    </div>
  );
}

/**
 * Judge Mode overlay. The parent controls `open`; this component owns the tab,
 * spoiler reveal, selected-trace, focus trap, and Escape/backdrop handling.
 */
export function JudgeMode(props: JudgeModeProps): JSX.Element {
  if (!props.open) return <></>;
  return <JudgeOverlay {...props} />;
}

function JudgeOverlay({
  onClose,
  caseFile,
  contacts,
  notebook,
  signalLog,
  traces,
  storage,
  localReady,
  online,
  appCheckConfigured,
  onForceOffline,
  onForceCloud,
  onForceScripted,
  onReplayLast,
  onResetCase,
  onExportLog
}: JudgeModeProps) {
  const [tab, setTab] = useState<TabId>("proof");
  const [revealed, setRevealed] = useState(false);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const truthRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  onCloseRef.current = onClose;

  const titleId = useId();
  const panelId = useId();
  const detailId = useId();

  const requestClose = useCallback(() => {
    onCloseRef.current();
  }, []);

  useEffect(() => {
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        requestClose();
        return;
      }
      if (event.key !== "Tab") return;

      const panel = panelRef.current;
      if (!panel) return;
      const focusable = getFocusable(panel);
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!panel.contains(active)) {
        event.preventDefault();
        first.focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (previous && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [requestClose]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [tab]);

  useEffect(() => {
    if (revealed && tab === "case") truthRef.current?.focus();
  }, [revealed, tab]);

  useEffect(() => {
    if (!selectedTraceId) return;
    document
      .getElementById(detailId)
      ?.scrollIntoView({ block: "start" });
  }, [selectedTraceId, detailId]);

  const promptApi = useMemo(() => readPromptApi(), []);

  const nameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const suspect of caseFile.suspects) {
      map.set(suspect.id, suspect.name);
    }
    for (const contact of contacts) map.set(contact.id, contact.name);
    for (const trace of traces) {
      if (!trace.plan) continue;
      map.set(trace.plan.primary.id, trace.plan.primary.name);
      for (const responder of [
        ...trace.plan.reactors,
        ...(trace.plan.rollCall ?? [])
      ]) {
        map.set(responder.id, responder.name);
      }
    }
    return map;
  }, [caseFile.suspects, contacts, traces]);

  const clueById = useMemo(
    () => new Map(caseFile.clues.map((clue) => [clue.id, clue])),
    [caseFile.clues]
  );

  const claimIndex = useMemo(() => {
    const map = new Map<string, ClaimRecord>();
    for (const owner of [...caseFile.suspects, ...contacts]) {
      for (const claim of owner.claims) {
        map.set(claim.id, {
          id: claim.id,
          ownerId: owner.id,
          ownerName: owner.name,
          slot: String(claim.slot),
          time: claim.time,
          text: claim.text,
          privateOnly: Boolean(claim.privateOnly)
        });
      }
    }
    return map;
  }, [caseFile.suspects, contacts]);

  const intents = useMemo(() => {
    const map = new Map<string, Intent>();
    if (caseFile.id === "signal-lost") {
      for (const intent of signalLostIntents) map.set(intent.id, intent);
    }
    for (const trace of traces) {
      if (trace.plan?.intent) map.set(trace.plan.intent.id, trace.plan.intent);
    }
    return Array.from(map.values());
  }, [caseFile.id, traces]);

  const sortedTraces = useMemo(
    () => [...traces].sort((a, b) => b.at - a.at),
    [traces]
  );

  const recentSignal = useMemo(
    () => [...signalLog].sort((a, b) => b.at - a.at).slice(0, 20),
    [signalLog]
  );

  const selectedTrace = useMemo(
    () =>
      selectedTraceId
        ? traces.find((trace) => trace.id === selectedTraceId) ?? null
        : null,
    [selectedTraceId, traces]
  );

  const traceCounts = useMemo(() => countSources(traces), [traces]);
  const logCounts = useMemo(() => countSources(signalLog), [signalLog]);
  const counts = traces.length > 0 ? traceCounts : logCounts;
  const countBasis =
    traces.length > 0 ? "route traces" : "signal log entries";

  const latencySource: readonly { latencyMs: number }[] =
    traces.length > 0 ? traces : signalLog;
  const averageLatency = average(
    latencySource.map((entry) => entry.latencyMs)
  );
  const fallbackCount =
    traces.length > 0
      ? traces.filter((trace) => Boolean(trace.fallbackReason)).length
      : null;
  const sanitizerFlagCount = traces.filter(
    (trace) => trace.sanitizer?.failed
  ).length;
  const plannedCount = traces.filter((trace) => Boolean(trace.plan)).length;
  const voiceProfileCount = [...caseFile.suspects, ...contacts].filter(
    (responder) =>
      Boolean(
        getVoiceProfile(responder.id) ?? getVoiceProfile(responder.name)
      )
  ).length;

  const storagePercent =
    typeof storage.usageBytes === "number" &&
    Number.isFinite(storage.usageBytes) &&
    typeof storage.quotaBytes === "number" &&
    Number.isFinite(storage.quotaBytes) &&
    storage.quotaBytes > 0
      ? Math.min(
          100,
          Math.max(0, (storage.usageBytes / storage.quotaBytes) * 100)
        )
      : null;

  const serviceWorker = serviceWorkerCard(storage.serviceWorker);
  const casePackStatus =
    storage.casePackStatus.trim() || "NOT REPORTED";

  const storageSummaryParts: string[] = [];
  if (
    typeof storage.usageBytes === "number" &&
    Number.isFinite(storage.usageBytes)
  ) {
    storageSummaryParts.push(`${formatBytes(storage.usageBytes)} used`);
  }
  if (
    typeof storage.quotaBytes === "number" &&
    Number.isFinite(storage.quotaBytes)
  ) {
    storageSummaryParts.push(`${formatBytes(storage.quotaBytes)} quota`);
  }
  const storageSummary =
    storageSummaryParts.length > 0
      ? storageSummaryParts.join(" · ")
      : "Usage and quota not reported by the host.";

  const localModel =
    localReady === true
      ? {
          value: "READY",
          sub: "Boot reported an on-device model for this browser.",
          tone: "ok" as JudgeTone
        }
      : localReady === false
        ? {
            value: "NOT AVAILABLE",
            sub: "No on-device model. Cloud or authored lines carry the turn.",
            tone: "warn" as JudgeTone
          }
        : {
            value: "CHECKING",
            sub: "Boot readiness has not resolved yet.",
            tone: "neutral" as JudgeTone
          };

  const promptApiCard =
    promptApi.languageModel && promptApi.ai
      ? {
          value: "BOTH PRESENT",
          sub: "window.LanguageModel · window.ai",
          tone: "ok" as JudgeTone
        }
      : promptApi.languageModel
        ? {
            value: "LANGUAGE MODEL",
            sub: "window.LanguageModel · window.ai not found",
            tone: "ok" as JudgeTone
          }
        : promptApi.ai
          ? {
              value: "WINDOW.AI",
              sub: "window.ai · window.LanguageModel not found",
              tone: "ok" as JudgeTone
            }
          : {
              value: "NOT FOUND",
              sub: "Neither Prompt API entry point is present.",
              tone: "warn" as JudgeTone
            };

  const cachedAudio = new Set(storage.audioKeys);
  const voiceKeys = caseFile.clues.flatMap((clue) =>
    clue.voice
      ? [
          {
            key: clue.voice.key,
            label: clue.label,
            speaker: clue.voice.speaker
          }
        ]
      : []
  );
  const expectedVoiceKeys = new Set(
    voiceKeys.map((entry) => entry.key)
  );
  const extraAudioKeys = storage.audioKeys.filter(
    (key) => !expectedVoiceKeys.has(key)
  );

  const clueLabel = (id: string) => clueById.get(id)?.label ?? id;

  const selectTab = (next: TabId) => {
    if (next === tab) return;
    setTab(next);
    setRevealed(false);
  };

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const tabList = event.currentTarget.parentElement;
    if (!tabList) return;
    const tabButtons = Array.from(
      tabList.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    );
    const index = tabButtons.indexOf(event.currentTarget);
    if (index < 0) return;

    let nextIndex = index;
    switch (event.key) {
      case "ArrowRight":
        nextIndex = (index + 1) % tabButtons.length;
        break;
      case "ArrowLeft":
        nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabButtons.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextButton = tabButtons[nextIndex];
    nextButton?.focus();
    nextButton?.click();
  };

  const activeTabId = `${titleId}-tab-${tab}`;

  return (
    <div
      className="judge-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div
        className="judge-shell"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={panelRef}
      >
        <header className="judge-head">
          <div className="judge-head-main">
            <div className="judge-head-kicker">
              <span className="judge-head-tag">JUDGE MODE</span>
              <span>{caseFile.caseNumber}</span>
              <span>{caseFile.title}</span>
            </div>
            <h2 id={titleId}>Route evidence room</h2>
            <p>
              Hybrid inference proof, director decisions, and hidden case
              state. Session-only; no player-facing affordance.
            </p>
          </div>
          <button
            type="button"
            className="judge-close"
            onClick={requestClose}
            ref={closeRef}
            title="Close Judge Mode (Escape)"
          >
            <Icon name="X" size={16} />
            CLOSE
          </button>
        </header>

        <nav
          className="judge-tabs"
          role="tablist"
          aria-label="Judge mode sections"
        >
          {TABS.map((item, index) => {
            const active = tab === item.id;
            return (
              <button
                type="button"
                className="judge-tab"
                role="tab"
                id={`${titleId}-tab-${item.id}`}
                aria-selected={active}
                aria-controls={panelId}
                tabIndex={active ? 0 : -1}
                key={item.id}
                onClick={() => selectTab(item.id)}
                onKeyDown={handleTabKeyDown}
              >
                <span className="judge-tab-index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <div
          className="judge-body"
          role="tabpanel"
          id={panelId}
          aria-labelledby={activeTabId}
          tabIndex={0}
          ref={bodyRef}
        >
          {tab === "proof" && (
            <>
              <section className="judge-section">
                <SectionTitle
                  index="01"
                  title="Live environment"
                  meta={caseFile.caseNumber}
                />
                <div className="judge-status-grid">
                  <StatusCard
                    label="LOCAL MODEL"
                    value={localModel.value}
                    sub={localModel.sub}
                    tone={localModel.tone}
                  />
                  <StatusCard
                    label="PROMPT API"
                    value={promptApiCard.value}
                    sub={promptApiCard.sub}
                    tone={promptApiCard.tone}
                  />
                  <StatusCard
                    label="HQ UPLINK"
                    value={online ? "ONLINE" : "OFFLINE"}
                    sub={
                      online
                        ? "The host's online flag is true; cloud calls are allowed."
                        : "The host's online flag is false; field mode is active."
                    }
                    tone={online ? "ok" : "warn"}
                  />
                  <StatusCard
                    label="APP CHECK"
                    value={
                      appCheckConfigured ? "CONFIGURED" : "NOT CONFIGURED"
                    }
                    sub="Environment presence only. Tokens are never printed."
                    tone={appCheckConfigured ? "ok" : "neutral"}
                  />
                  <StatusCard
                    label="SERVICE WORKER"
                    value={serviceWorker.value}
                    sub={serviceWorker.sub}
                    tone={serviceWorker.tone}
                  />
                  <StatusCard
                    label="PERSISTED STORAGE"
                    value={storage.persisted ? "PERSISTED" : "NOT PERSISTED"}
                    sub={storageSummary}
                    tone={storage.persisted ? "ok" : "warn"}
                  />
                </div>
                <p className="judge-fine">
                  Presence checks only. This panel never starts a model
                  session, generates a token, or calls the Prompt API.
                </p>
              </section>

              <section className="judge-section">
                <SectionTitle
                  index="02"
                  title="Turn routes"
                  meta={`${countBasis} · ${latencySource.length} sampled`}
                />
                <div className="judge-metric-grid">
                  {SOURCE_ORDER.map((source) => (
                    <div className="judge-metric" key={source}>
                      <span className="judge-metric-label">
                        <SourceMark source={source} />
                      </span>
                      <strong className="judge-metric-value">
                        {counts[source]}
                      </strong>
                      <span className="judge-metric-sub">
                        {source} · {SOURCE_BLURB[source]}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="judge-stat-row">
                  <div className="judge-stat">
                    <span>AVERAGE LATENCY</span>
                    <strong>
                      {averageLatency === null
                        ? "—"
                        : formatLatency(averageLatency)}
                    </strong>
                    <em>
                      {latencySource.length > 0
                        ? `${latencySource.length} samples`
                        : "no samples yet"}
                    </em>
                  </div>
                  <div className="judge-stat">
                    <span>FALLBACKS</span>
                    <strong>
                      {fallbackCount === null ? "—" : fallbackCount}
                    </strong>
                    <em>
                      {fallbackCount === null
                        ? "no route traces recorded"
                        : "traces with a fallback reason"}
                    </em>
                  </div>
                  <div className="judge-stat">
                    <span>SANITIZER FLAGS</span>
                    <strong>{sanitizerFlagCount}</strong>
                    <em>traces where the sanitizer failed</em>
                  </div>
                </div>
                {traces.length === 0 && (
                  <p className="judge-note">
                    No route traces recorded yet. The counts and average above
                    come from the signal log instead.
                  </p>
                )}
                <p className="judge-fine">
                  VOICE BIBLE · {voiceProfileCount} named{" "}
                  {voiceProfileCount === 1 ? "profile" : "profiles"} in the
                  cast. ROUTES shows the primary speaker&apos;s typing cadence
                  and domains.
                </p>
              </section>

              <section className="judge-section">
                <SectionTitle index="03" title="What this proves" />
                <div className="judge-paper judge-proof-copy">
                  <span className="judge-paper-label">PLAIN ENGLISH</span>
                  <p>
                    Every turn is stamped with the route the browser actually
                    used. <strong>ON-DEVICE</strong> means the on-device model
                    answered on this machine. <strong>CLOUD</strong> means the
                    request went through HQ. <strong>SCRIPTED</strong> means an
                    authored line answered with no model call.{" "}
                    <strong>CACHED</strong> means the result came from local
                    cache. The director picks the speaker and the room order
                    with a deterministic score before generation starts, so the
                    routing can be reproduced and audited. The tables below are
                    the same session log the app writes at runtime, alongside
                    the cached assets and storage state that keep the case
                    playable offline. No route label is inferred, rewritten, or
                    upgraded for the demo.
                  </p>
                </div>
              </section>

              <section className="judge-section">
                <SectionTitle
                  index="04"
                  title="Signal log — last 20"
                  meta={`${signalLog.length} total`}
                />
                {recentSignal.length === 0 ? (
                  <EmptyState>
                    NO SIGNAL ENTRIES RECORDED IN THIS SESSION
                  </EmptyState>
                ) : (
                  <div className="judge-table-scroll">
                    <table
                      className="judge-table judge-signal-table"
                      aria-label="Last 20 signal log entries"
                    >
                      <thead>
                        <tr>
                          <th scope="col">Local time</th>
                          <th scope="col">Feature</th>
                          <th scope="col">Route</th>
                          <th scope="col">Latency</th>
                          <th scope="col">Detail / fallback</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentSignal.map((entry) => (
                          <tr key={entry.id}>
                            <td>{formatClock(entry.at)}</td>
                            <td className="judge-cell-strong">
                              {entry.feature}
                            </td>
                            <td>
                              <SourceMark source={entry.source} />
                            </td>
                            <td>{formatLatency(entry.latencyMs)}</td>
                            <td>{entry.detail ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="judge-section">
                <SectionTitle
                  index="05"
                  title="Offline assets"
                  meta={`${storage.audioKeys.length} audio keys`}
                />
                <div className="judge-two-col">
                  <div className="judge-panel">
                    <h4 className="judge-panel-title">
                      AUDIO CACHE KEYS <span>{storage.audioKeys.length}</span>
                    </h4>
                    {storage.audioKeys.length === 0 ? (
                      <p className="judge-note">
                        No cached audio keys reported by the host.
                      </p>
                    ) : (
                      <ul className="judge-key-list">
                        {storage.audioKeys.map((key) => (
                          <li key={key}>{key}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="judge-panel">
                    <h4 className="judge-panel-title">STORAGE + SHELL</h4>
                    <dl className="judge-kv">
                      <div>
                        <dt>SERVICE WORKER</dt>
                        <dd>
                          <span
                            className={`judge-state judge-tone-${serviceWorker.tone}`}
                          >
                            {serviceWorker.value}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt>PERSIST</dt>
                        <dd>{storage.persisted ? "GRANTED" : "NOT GRANTED"}</dd>
                      </div>
                      <div>
                        <dt>USAGE</dt>
                        <dd>{formatBytes(storage.usageBytes)}</dd>
                      </div>
                      <div>
                        <dt>QUOTA</dt>
                        <dd>{formatBytes(storage.quotaBytes)}</dd>
                      </div>
                    </dl>
                    {storagePercent !== null && (
                      <div className="judge-usage">
                        <div className="judge-usage-head">
                          <span>INDEXEDDB / CACHE</span>
                          <span>{storagePercent.toFixed(1)}%</span>
                        </div>
                        <div className="judge-bar">
                          <span
                            style={{ width: `${storagePercent}%` }}
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </>
          )}

          {tab === "routes" && (
            <>
              <section className="judge-section">
                <SectionTitle
                  index="01"
                  title="Route inspector"
                  meta={`${traces.length} traces`}
                />
                <div className="judge-inline-stats">
                  <span>{traces.length} recorded</span>
                  <span>{plannedCount} with plans</span>
                  <span>{traces.length - plannedCount} without plans</span>
                  <span>{sanitizerFlagCount} sanitizer flags</span>
                </div>
                <div id={detailId}>
                  {selectedTrace ? (
                    <TraceDetail
                      trace={selectedTrace}
                      nameById={nameById}
                      clueLabel={clueLabel}
                    />
                  ) : (
                    <p className="judge-note">
                      Select DETAIL on a row to inspect the full plan, score
                      breakdown, actual route, and voice profile.
                    </p>
                  )}
                </div>
              </section>

              <section className="judge-section">
                <SectionTitle
                  index="02"
                  title="Recorded turns"
                  meta="NEWEST FIRST"
                />
                {sortedTraces.length === 0 ? (
                  <EmptyState>
                    NO ROUTE TRACES RECORDED — TURNS APPEAR HERE AFTER THE
                    DIRECTOR RUNS
                  </EmptyState>
                ) : (
                  <div className="judge-table-scroll">
                    <table
                      className="judge-table judge-routes-table"
                      aria-label="Recorded routed turns"
                    >
                      <thead>
                        <tr>
                          <th scope="col">Local time / detail</th>
                          <th scope="col">Player text</th>
                          <th scope="col">Matched / speakers</th>
                          <th scope="col">Plan reason / scores</th>
                          <th scope="col">Profile / source / latency</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedTraces.map((trace) => {
                          const plan = trace.plan;
                          const sanitizer = sanitizerLabel(trace);
                          const scores = plan
                            ? scoreRowsFor(plan, nameById)
                            : [];
                          const selected = selectedTraceId === trace.id;
                          return (
                            <tr
                              key={trace.id}
                              className={selected ? "judge-trace-selected" : undefined}
                            >
                              <td>
                                <button
                                  type="button"
                                  className="judge-trace-open"
                                  onClick={() =>
                                    setSelectedTraceId((current) =>
                                      current === trace.id ? null : trace.id
                                    )
                                  }
                                  aria-expanded={selected}
                                  aria-controls={detailId}
                                  aria-label={`${
                                    selected ? "Hide" : "Show"
                                  } trace detail for ${trace.playerText}`}
                                >
                                  {selected ? "SELECTED" : "DETAIL"}
                                </button>
                                <span className="judge-cell-meta">
                                  {formatClock(trace.at)}
                                </span>
                                <span className="judge-cell-meta">
                                  {trace.threadId}
                                </span>
                              </td>
                              <td>
                                <span
                                  className="judge-cell-strong judge-clamp"
                                  title={trace.playerText}
                                >
                                  {trace.playerText}
                                </span>
                              </td>
                              <td>
                                {plan ? (
                                  <>
                                    <span className="judge-cell-strong">
                                      {plan.intent?.label ?? "NO INTENT MATCH"}
                                    </span>
                                    <span className="judge-cell-meta">
                                      intent: {plan.intent?.id ?? "—"}
                                    </span>
                                    <span className="judge-cell-meta">
                                      primary: {plan.primary.name}
                                    </span>
                                    <span className="judge-cell-meta">
                                      reactors:{" "}
                                      {plan.reactors.length > 0
                                        ? plan.reactors
                                            .map(
                                              (responder) => responder.name
                                            )
                                            .join(" · ")
                                        : "—"}
                                    </span>
                                    <span className="judge-cell-meta">
                                      tone: {plan.tone}
                                      {plan.mode ? ` · mode: ${plan.mode}` : ""}
                                    </span>
                                  </>
                                ) : (
                                  <span className="judge-no-plan">
                                    NO PLAN RECORDED
                                  </span>
                                )}
                              </td>
                              <td>
                                {plan ? (
                                  <>
                                    <span className="judge-cell-reason">
                                      {plan.reason}
                                    </span>
                                    <span className="judge-cell-meta">
                                      {inlineScores(scores)}
                                    </span>
                                  </>
                                ) : (
                                  <span className="judge-cell-meta">—</span>
                                )}
                              </td>
                              <td>
                                <span className="judge-cell-meta">
                                  profile:{" "}
                                  {trace.promptProfile?.toUpperCase() ?? "—"}
                                </span>
                                <SourceMark source={trace.source} />
                                <span className="judge-cell-meta">
                                  latency: {formatLatency(trace.latencyMs)}
                                </span>
                                <span
                                  className={`judge-flag judge-tone-${sanitizer.tone}`}
                                >
                                  sanitizer: {sanitizer.label}
                                </span>
                                <span className="judge-cell-meta">
                                  fallback: {trace.fallbackReason ?? "—"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {tab === "case" && (
            <>
              <section className="judge-section">
                <SectionTitle
                  index="01"
                  title="Case truth"
                  meta="SPOILERS"
                />
                {!revealed ? (
                  <div className="judge-spoiler">
                    <div className="judge-spoiler-inner">
                      <span className="judge-spoiler-stamp">SPOILERS</span>
                      <h4>CASE TRUTH — HIDDEN</h4>
                      <p>
                        SPOILERS — case truth. Click to reveal. This tab holds
                        the killer, method, evidence chain, timeline, clue
                        graph, intent graph, and hidden notebook state.
                      </p>
                      <button
                        type="button"
                        className="judge-btn judge-btn--danger"
                        onClick={() => setRevealed(true)}
                      >
                        REVEAL TRUTH
                      </button>
                      <span className="judge-spoiler-note">
                        JUDGE-ONLY · DO NOT PROJECT THIS TAB TO PLAYERS
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    className="judge-truth-focus"
                    tabIndex={-1}
                    ref={truthRef}
                    aria-label="Revealed case truth"
                  >
                    <TruthSheet
                      caseFile={caseFile}
                      contacts={contacts}
                      clueById={clueById}
                      onHide={() => {
                        setRevealed(false);
                        bodyRef.current?.focus();
                      }}
                    />
                  </div>
                )}
              </section>

              {revealed && (
                <>
                  <section className="judge-section">
                    <SectionTitle
                      index="02"
                      title="Clue graph"
                      meta={`${caseFile.clues.length} clues`}
                    />
                    {caseFile.clues.length === 0 ? (
                      <EmptyState>NO CLUES IN THIS CASE PACK</EmptyState>
                    ) : (
                      <div className="judge-table-scroll">
                        <table
                          className="judge-table judge-graph-table"
                          aria-label="Clue graph"
                        >
                          <thead>
                            <tr>
                              <th scope="col">Clue id</th>
                              <th scope="col">Label</th>
                              <th scope="col">Unlock owner</th>
                              <th scope="col">Contradiction</th>
                            </tr>
                          </thead>
                          <tbody>
                            {caseFile.clues.map((clue) => {
                              const ownerId =
                                clue.unlock.suspectId ??
                                clue.unlock.contactId;
                              const owner = ownerId
                                ? nameById.get(ownerId) ?? ownerId
                                : "ANY";
                              const linked =
                                caseFile.contradictions.filter(
                                  (contradiction) =>
                                    contradiction.clueId === clue.id
                                );
                              return (
                                <tr key={clue.id}>
                                  <td>
                                    <code className="judge-code">
                                      {clue.id}
                                    </code>
                                  </td>
                                  <td>
                                    <span className="judge-cell-strong">
                                      {clue.label}
                                    </span>
                                    <span className="judge-cell-meta">
                                      {clue.exhibit} · {clue.kind}
                                    </span>
                                  </td>
                                  <td>
                                    {owner}
                                    {clue.unlock.requiresGroupMember && (
                                      <span className="judge-cell-meta">
                                        requires group:{" "}
                                        {nameById.get(
                                          clue.unlock.requiresGroupMember
                                        ) ??
                                          clue.unlock.requiresGroupMember}
                                      </span>
                                    )}
                                    {clue.unlock.dmAllowed === false && (
                                      <span className="judge-cell-meta">
                                        DM refused: group only
                                      </span>
                                    )}
                                    {clue.presentTo && (
                                      <span className="judge-cell-meta">
                                        present to:{" "}
                                        {nameById.get(clue.presentTo) ??
                                          clue.presentTo}
                                      </span>
                                    )}
                                  </td>
                                  <td>
                                    {linked.length > 0 ? (
                                      linked.map((contradiction) => (
                                        <span
                                          className="judge-cell-strong"
                                          key={contradiction.id}
                                        >
                                          {contradiction.label}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="judge-cell-meta">—</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <section className="judge-section">
                    <SectionTitle
                      index="03"
                      title="Intent graph"
                      meta={`${intents.length} intents`}
                    />
                    {intents.length === 0 ? (
                      <EmptyState>
                        NO INTENTS RECORDED FOR THIS CASE PACK
                      </EmptyState>
                    ) : (
                      <div className="judge-table-scroll">
                        <table
                          className="judge-table judge-graph-table"
                          aria-label="Intent graph"
                        >
                          <thead>
                            <tr>
                              <th scope="col">Id</th>
                              <th scope="col">Label</th>
                              <th scope="col">Owner</th>
                              <th scope="col">Clue</th>
                              <th scope="col">Next</th>
                            </tr>
                          </thead>
                          <tbody>
                            {intents.map((intent) => (
                              <tr key={intent.id}>
                                <td>
                                  <code className="judge-code">
                                    {intent.id}
                                  </code>
                                </td>
                                <td className="judge-cell-strong">
                                  {intent.label}
                                </td>
                                <td>
                                  {intent.ownerId
                                    ? nameById.get(intent.ownerId) ??
                                      intent.ownerId
                                    : "ANY"}
                                </td>
                                <td>
                                  {intent.clueId ? (
                                    <>
                                      <span className="judge-cell-strong">
                                        {clueLabel(intent.clueId)}
                                      </span>
                                      <span className="judge-cell-meta">
                                        {intent.clueId}
                                      </span>
                                    </>
                                  ) : (
                                    "—"
                                  )}
                                </td>
                                <td>{intent.next.join(" → ") || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <p className="judge-note">
                      {caseFile.id === "signal-lost"
                        ? "Signal Lost intent graph plus any intent observed in this session's traces."
                        : "Intents observed in this session's traces. No static intent pack is registered for this case."}
                    </p>
                  </section>

                  <section className="judge-section">
                    <SectionTitle
                      index="04"
                      title="Notebook"
                      meta={`${notebook.clues.length} clues · ${notebook.claims.length} claims · ${notebook.contradictions.length} contradictions`}
                    />
                    <div className="judge-notebook-grid">
                      <div className="judge-panel">
                        <h4 className="judge-panel-title">
                          CLUES <span>{notebook.clues.length}</span>
                        </h4>
                        {notebook.clues.length === 0 ? (
                          <p className="judge-note">No clues pinned yet.</p>
                        ) : (
                          <ul className="judge-note-list">
                            {notebook.clues.map((id) => {
                              const clue = clueById.get(id);
                              return (
                                <li key={id}>
                                  <strong>{clue?.label ?? id}</strong>
                                  <span>
                                    {clue
                                      ? `${clue.exhibit} · ${clue.kind}`
                                      : id}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      <div className="judge-panel">
                        <h4 className="judge-panel-title">
                          CLAIMS <span>{notebook.claims.length}</span>
                        </h4>
                        {notebook.claims.length === 0 ? (
                          <p className="judge-note">No claims recorded yet.</p>
                        ) : (
                          <ul className="judge-note-list">
                            {notebook.claims.map((id) => {
                              const claim = claimIndex.get(id);
                              return (
                                <li key={id}>
                                  <strong>{claim?.text ?? id}</strong>
                                  <span>
                                    {claim
                                      ? `${claim.ownerName} · ${claim.slot} · ${claim.time}`
                                      : id}
                                  </span>
                                  {claim?.privateOnly && <em>PRIVATE</em>}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      <div className="judge-panel">
                        <h4 className="judge-panel-title">
                          CONTRADICTIONS{" "}
                          <span>{notebook.contradictions.length}</span>
                        </h4>
                        {notebook.contradictions.length === 0 ? (
                          <p className="judge-note">
                            No contradictions recorded yet.
                          </p>
                        ) : (
                          <ul className="judge-note-list">
                            {notebook.contradictions.map((id) => {
                              const contradiction =
                                caseFile.contradictions.find(
                                  (item) => item.id === id
                                );
                              return (
                                <li key={id}>
                                  <strong>
                                    {contradiction?.label ?? id}
                                  </strong>
                                  <span>
                                    {contradiction?.detail ??
                                      "Not found in the case pack."}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    </div>
                  </section>

                  <section className="judge-section">
                    <SectionTitle
                      index="05"
                      title="Contacts"
                      meta={`${contacts.length} contacts`}
                    />
                    {contacts.length === 0 ? (
                      <EmptyState>NO CONTACTS IN THIS CASE PACK</EmptyState>
                    ) : (
                      <div className="judge-table-scroll">
                        <table
                          className="judge-table judge-contact-table"
                          aria-label="Contacts"
                        >
                          <thead>
                            <tr>
                              <th scope="col">Name</th>
                              <th scope="col">Role</th>
                              <th scope="col">Clue ids</th>
                              <th scope="col">Claims</th>
                            </tr>
                          </thead>
                          <tbody>
                            {contacts.map((contact) => (
                              <tr key={contact.id}>
                                <td>
                                  <span className="judge-cell-strong">
                                    {contact.name}
                                  </span>
                                  <span className="judge-cell-meta">
                                    {contact.id} · {contact.kind}
                                  </span>
                                </td>
                                <td>{contact.role}</td>
                                <td>
                                  {contact.clueIds.length === 0 ? (
                                    "—"
                                  ) : (
                                    <span className="judge-chip-row">
                                      {contact.clueIds.map((id) => (
                                        <span
                                          className="judge-chip"
                                          key={id}
                                          title={id}
                                        >
                                          {clueLabel(id)}
                                        </span>
                                      ))}
                                    </span>
                                  )}
                                </td>
                                <td>
                                  {contact.claims.length === 0 ? (
                                    "—"
                                  ) : (
                                    <ul className="judge-claim-list">
                                      {contact.claims.map((claim) => (
                                        <li key={claim.id}>
                                          <span>
                                            {String(claim.slot)} · {claim.time}
                                          </span>
                                          {claim.text}
                                          {claim.privateOnly && (
                                            <em>PRIVATE</em>
                                          )}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </>
              )}
            </>
          )}

          {tab === "storage" && (
            <>
              <section className="judge-section">
                <SectionTitle
                  index="01"
                  title="Case pack"
                  meta={casePackStatus}
                />
                <div className="judge-panel judge-storage-hero">
                  <span className="judge-panel-label">
                    CASE PACK STATUS
                  </span>
                  <strong className="judge-storage-status">
                    {casePackStatus}
                  </strong>
                  <span className="judge-cell-meta">
                    {caseFile.title} · {caseFile.caseNumber} ·{" "}
                    {caseFile.clues.length} clues ·{" "}
                    {caseFile.suspects.length} suspects · {contacts.length}{" "}
                    contacts
                  </span>
                </div>
              </section>

              <section className="judge-section">
                <SectionTitle
                  index="02"
                  title="Storage state"
                  meta="HOST SNAPSHOT"
                />
                <div className="judge-status-grid">
                  <StatusCard
                    label="SERVICE WORKER"
                    value={serviceWorker.value}
                    sub={serviceWorker.sub}
                    tone={serviceWorker.tone}
                  />
                  <StatusCard
                    label="PERSIST"
                    value={storage.persisted ? "GRANTED" : "NOT GRANTED"}
                    sub={
                      storage.persisted
                        ? "Storage is protected from routine eviction."
                        : "The browser may evict IndexedDB or cache entries."
                    }
                    tone={storage.persisted ? "ok" : "warn"}
                  />
                  <StatusCard
                    label="USAGE"
                    value={formatBytes(storage.usageBytes)}
                    sub={`of ${formatBytes(storage.quotaBytes)} reported quota`}
                    tone="neutral"
                  />
                </div>
                {storagePercent !== null && (
                  <div className="judge-storage-meter">
                    <div className="judge-usage-head">
                      <span>USED / QUOTA</span>
                      <span>{storagePercent.toFixed(1)}%</span>
                    </div>
                    <div className="judge-bar">
                      <span
                        style={{ width: `${storagePercent}%` }}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                )}
              </section>

              <section className="judge-section">
                <SectionTitle
                  index="03"
                  title="Audio cache"
                  meta={`${storage.audioKeys.length} keys`}
                />
                <div className="judge-panel">
                  <h4 className="judge-panel-title">
                    VOICE NOTES <span>{voiceKeys.length} in case pack</span>
                  </h4>
                  {voiceKeys.length === 0 ? (
                    <p className="judge-note">
                      This case pack defines no voice notes.
                    </p>
                  ) : (
                    <ul className="judge-key-list">
                      {voiceKeys.map((entry) => (
                        <li key={entry.key}>
                          <span>
                            <strong>{entry.label}</strong>
                            <em>
                              {entry.speaker} · {entry.key}
                            </em>
                          </span>
                          <span
                            className={`judge-flag ${
                              cachedAudio.has(entry.key)
                                ? "judge-tone-ok"
                                : "judge-tone-warn"
                            }`}
                          >
                            {cachedAudio.has(entry.key)
                              ? "CACHED"
                              : "MISSING"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {extraAudioKeys.length > 0 && (
                    <>
                      <h4 className="judge-panel-title judge-panel-title--gap">
                        EXTRA KEYS <span>{extraAudioKeys.length}</span>
                      </h4>
                      <ul className="judge-key-list">
                        {extraAudioKeys.map((key) => (
                          <li key={key}>{key}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </section>
            </>
          )}

          {tab === "demo" && (
            <>
              <section className="judge-section">
                <SectionTitle
                  index="01"
                  title="Demo controls"
                  meta="CALLBACKS ARE OPTIONAL"
                />
                <div className="judge-demo-state">
                  <span>
                    UPLINK <b>{online ? "ONLINE" : "OFFLINE"}</b>
                  </span>
                  <span>
                    LOCAL MODEL <b>{localModel.value}</b>
                  </span>
                  <span>
                    APP CHECK{" "}
                    <b>{appCheckConfigured ? "CONFIGURED" : "OFF"}</b>
                  </span>
                  <span>
                    TRACES <b>{traces.length}</b>
                  </span>
                  <span>
                    SIGNAL LOG <b>{signalLog.length}</b>
                  </span>
                </div>
                <div className="judge-demo-grid">
                  <DemoButton
                    label="SIMULATE OFFLINE"
                    description="Use the host's offline path. Simulation only; it does not disable Wi-Fi."
                    onClick={onForceOffline}
                  />
                  <DemoButton
                    label="FORCE CLOUD"
                    description="Pin the cloud inference override until the host resets it."
                    onClick={onForceCloud}
                  />
                  <DemoButton
                    label="FORCE SCRIPTED"
                    description="Pin authored-only responses until the host resets it. No model call should be labelled live."
                    onClick={onForceScripted}
                  />
                  <DemoButton
                    label="REPLAY LAST TURN"
                    description="Re-send the most recent player message through the director."
                    onClick={onReplayLast}
                  />
                  <DemoButton
                    label="RESET CASE"
                    description="Clear the saved run and restart the case. The host owns confirmation."
                    onClick={onResetCase}
                    danger
                  />
                  <DemoButton
                    label="EXPORT SIGNAL LOG"
                    description="Download the host's JSON export of the run."
                    onClick={onExportLog}
                  />
                </div>
                <p className="judge-fine">
                  The demo can force a route. It cannot change the label. A
                  forced cloud or scripted turn still reads CLOUD or SCRIPTED,
                  never ON-DEVICE.
                </p>
              </section>

              <section className="judge-section">
                <SectionTitle
                  index="02"
                  title="How to demo this in 60 seconds"
                />
                <div className="judge-paper judge-checklist">
                  <ol>
                    <li>
                      Open <strong>PROOF</strong>. Point at LOCAL MODEL, PROMPT
                      API, and the route mix. Say which route answered.
                    </li>
                    <li>
                      Open <strong>ROUTES</strong>. Pick a planned turn. Read
                      plan.reason and the score breakdown; if PROFILE is LOCAL,
                      verify SOURCE is ON-DEVICE or a labelled fallback.
                    </li>
                    <li>
                      In the app, send a room question. Return to ROUTES and show
                      the new intent, primary, and reactor order.
                    </li>
                    <li>
                      In <strong>DEMO</strong>, run SIMULATE OFFLINE. Send one
                      turn. PROOF must show ON-DEVICE if the local model is
                      ready, otherwise SCRIPTED. Never a cloud label.
                    </li>
                    <li>
                      Run FORCE SCRIPTED. Send one turn. The log must say
                      SCRIPTED and no model hand-waving is allowed.
                    </li>
                    <li>
                      Open <strong>CASE</strong> and reveal the truth. Read the
                      killer and key evidence, then show cached audio under
                      STORAGE.
                    </li>
                  </ol>
                </div>
              </section>
            </>
          )}
        </div>

        <footer className="judge-foot">
          <span>JUDGE MODE · SESSION ONLY · NOT SHIPPED TO PLAYERS</span>
          <span>ESC CLOSES · FOCUS TRAPPED</span>
        </footer>
      </div>
    </div>
  );
}
