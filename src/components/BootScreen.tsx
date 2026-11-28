import type { CaseFile, Difficulty } from "../types";
import { Avatar } from "./Avatar";
import { GameIcon } from "./GameIcon";
import { SiteNav } from "../screens/Chrome";

export type VoiceStatus =
  | "idle"
  | "generating"
  | "ready"
  | "partial"
  | "offline"
  | "error";

const DIFFICULTY_COPY: Record<Difficulty, string> = {
  easy: "Hints surface. Suspects give ground sooner.",
  medium: "The authored read. No hints. Press the evidence.",
  hard: "Suspects coordinate. No hints. One accusation."
};

export function BootScreen({
  caseFile,
  difficulty,
  onBoot,
  onCancel,
  onSettings,
  booting,
  localProgress,
  localReady,
  voiceStatus,
  online,
  mockMode
}: {
  caseFile: CaseFile;
  difficulty: Difficulty;
  onBoot: () => void;
  onCancel: () => void;
  onSettings: () => void;
  booting: boolean;
  localProgress: number | null;
  localReady: boolean | null;
  voiceStatus: VoiceStatus;
  online: boolean;
  mockMode: boolean;
}) {
  const localLabel =
    localReady === null
      ? "CHECKING"
      : localReady
        ? "READY"
        : "CLOUD FALLBACK";
  const voiceLabel =
    voiceStatus === "ready"
      ? "CACHED"
      : voiceStatus === "generating"
        ? "SYNTHESIZING"
        : voiceStatus === "partial"
          ? "PARTIAL CACHE"
          : voiceStatus === "offline"
            ? "NEEDS UPLINK"
            : voiceStatus === "error"
              ? "UNAVAILABLE"
              : "PENDING";

  const brands =
    (navigator as unknown as { userAgentData?: { brands?: { brand: string }[] } })
      .userAgentData?.brands?.map((item) => item.brand) ?? [];
  const isGoogleChrome = brands.length === 0 || brands.includes("Google Chrome");
  const groupName = caseFile.groupName ?? "#group-chat";
  const memberLabel = `${caseFile.suspects.length} member${
    caseFile.suspects.length === 1 ? "" : "s"
  }`;
  const progress = Math.round((localProgress ?? 0) * 100);

  return (
    <div className="decode-root boot-screen">
      <div className="boot-grid decode-grid" aria-hidden="true" />

      <SiteNav
        onHome={onCancel}
        onSettings={onSettings}
        active="case"
        back={{ label: "CASE", onClick: onCancel }}
        status="PREFLIGHT / CASE NOT OPEN"
      />

      <main className="boot-main">
        <section className="boot-copy" aria-labelledby="boot-title">
          <div className="boot-kicker">
            <span className="landing-kicker-dot" aria-hidden="true" />
            <span>
              CASE {caseFile.caseNumber} / {groupName}
            </span>
            <span className="boot-kicker-rule" aria-hidden="true" />
            <span>{online ? "HQ UPLINK AVAILABLE" : "FIELD MODE"}</span>
          </div>

          <h1 id="boot-title">{caseFile.title}</h1>
          <p className="boot-lede">{caseFile.captainBriefing}</p>

          <div className="boot-specs">
            <div>
              <span className="decode-label">SETTING</span>
              <strong>Remote smart cabin</strong>
              <span>Alder Ridge / storm</span>
            </div>
            <div>
              <span className="decode-label">CASE CLOCK</span>
              <strong>{caseFile.clockStart ?? "7:00 AM"}</strong>
              <span>Police held at the road</span>
            </div>
            <div>
              <span className="decode-label">RUN TIME</span>
              <strong>~15 minutes</strong>
              <span>Group chat + private lines</span>
            </div>
          </div>

          <div className="boot-locked">
            <div className="boot-locked-mark">
              <GameIcon name="door-locked" size={22} light />
            </div>
            <div>
              <span className="decode-label">DIFFICULTY / LOCKED</span>
              <strong>{difficulty.toUpperCase()}</strong>
              <p>{DIFFICULTY_COPY[difficulty]}</p>
            </div>
          </div>

          <div className="boot-actions">
            <button
              type="button"
              className="decode-btn decode-btn--primary"
              onClick={onBoot}
              disabled={booting}
            >
              {booting ? "CONNECTING TO THE GROUP…" : `OPEN ${groupName.toUpperCase()}`}
            </button>
            <button
              type="button"
              className="decode-btn decode-btn--secondary"
              onClick={onCancel}
            >
              BACK TO CASE
            </button>
          </div>

          {booting && (
            <div className="boot-progress" role="status">
              <div className="boot-progress-track">
                <div
                  className="boot-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="boot-progress-copy">
                <span>
                  {localProgress && localProgress > 0
                    ? `ON-DEVICE MODEL ${progress}%`
                    : "OPENING THE GROUP CHANNEL"}
                </span>
                <span>DO NOT CLOSE THE WINDOW</span>
              </div>
            </div>
          )}

          {mockMode && (
            <p className="boot-warning">
              Firebase is not configured. This build is running a scripted local
              preview; add the public Firebase config to test the hybrid route.
            </p>
          )}

          {!mockMode && !isGoogleChrome && (
            <p className="boot-warning">
              This browser is not Google Chrome, so the on-device model is not
              available. The group will use the cloud fallback. Open the demo in
              desktop Google Chrome for the on-device path.
            </p>
          )}
        </section>

        <aside className="boot-side" aria-label="Case preflight">
          <div className="boot-roster">
            <header className="boot-roster-head">
              <span className="boot-avatar-stack" aria-hidden="true">
                {caseFile.suspects.map((suspect) => (
                  <Avatar
                    key={suspect.id}
                    src={`/art/avatars/notionists/${suspect.id}.svg`}
                    initials={suspect.initials}
                    size={28}
                  />
                ))}
              </span>
              <div>
                <strong>{groupName}</strong>
                <span>{memberLabel} / group channel</span>
              </div>
              <span className={`boot-signal ${online ? "is-live" : "is-off"}`}>
                <i aria-hidden="true" />
                {online ? "LIVE" : "LOCAL"}
              </span>
            </header>

            <div className="boot-cast">
              {caseFile.suspects.map((suspect) => (
                <div className="boot-cast-row" key={suspect.id}>
                  <Avatar
                    src={`/art/avatars/notionists/${suspect.id}.svg`}
                    initials={suspect.initials}
                    size={34}
                  />
                  <div className="boot-cast-id">
                    <strong>{suspect.name}</strong>
                    <span>{suspect.role}</span>
                  </div>
                  <span className="boot-cast-state">IN CABIN</span>
                </div>
              ))}
            </div>
          </div>

          <div className="boot-victim">
            <div>
              <span className="decode-label">VICTIM</span>
              <strong>{caseFile.victim.name}</strong>
              <span>{caseFile.victim.role}</span>
            </div>
            <div>
              <span className="decode-label">FOUND</span>
              <strong>{caseFile.victim.foundAt}</strong>
              <span>{caseFile.victim.cause}</span>
            </div>
          </div>

          <div className="boot-status">
            <div>
              <span className="decode-label">HQ UPLINK</span>
              <strong className={online ? "is-good" : "is-field"}>
                {online ? "ONLINE" : "DOWN"}
              </strong>
            </div>
            <div>
              <span className="decode-label">ON-DEVICE</span>
              <strong>{localLabel}</strong>
            </div>
            <div>
              <span className="decode-label">VOICE NOTES</span>
              <strong>{voiceLabel}</strong>
            </div>
          </div>

          <p className="boot-footnote">
            The interviews run on this device. HQ writes the voice notes and
            judges the case when the uplink is available.
          </p>
        </aside>
      </main>

      <footer className="boot-foot">
        <span>DECODE / PREFLIGHT</span>
        <span>CASE {caseFile.caseNumber} · SIGNAL LOST</span>
      </footer>
    </div>
  );
}
