import type { Preferences, UiFont } from "../lib/preferences";
import { UI_FONT_OPTIONS } from "../lib/preferences";
import {
  AVATAR_CAST,
  AVATAR_STYLE_OPTIONS,
  avatarSrc,
  setAvatarStyle
} from "../lib/avatarStyles";
import { playCue } from "../lib/sound";
import { Avatar } from "../components/Avatar";
import { GameIcon } from "../components/GameIcon";
import { SiteNav } from "./Chrome";

const FONT_STACKS: Record<UiFont, string> = {
  "Instrument Sans":
    '"Instrument Sans", "Inter", system-ui, -apple-system, sans-serif',
  "Instrument Serif":
    '"Instrument Serif", "Iowan Old Style", Georgia, serif',
  "JetBrains Mono":
    '"JetBrains Mono", "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace'
};

function Toggle({
  label,
  note,
  checked,
  onChange
}: {
  label: string;
  note: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="setting-row">
      <div className="setting-row-copy">
        <span className="setting-row-label">{label}</span>
        <p>{note}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`setting-toggle ${checked ? "is-on" : ""}`}
        onClick={() => {
          playCue("click");
          onChange(!checked);
        }}
      >
        <span className="setting-toggle-track" aria-hidden="true">
          <span className="setting-toggle-thumb" />
        </span>
        <span className="setting-toggle-word">{checked ? "ON" : "OFF"}</span>
      </button>
    </div>
  );
}

export function Settings({
  preferences,
  onChange,
  onBack,
  onHome,
  onRestart,
  onCases,
  onResume,
  booted,
  judgeEnabled = false,
  onJudge
}: {
  preferences: Preferences;
  onChange: (preferences: Preferences) => void;
  onBack: () => void;
  onHome: () => void;
  onRestart: () => void;
  onCases: () => void;
  onResume: () => void;
  booted: boolean;
  /** Gated by `?judge=1`; never shown in normal play. */
  judgeEnabled?: boolean;
  onJudge?: () => void;
}) {
  const setSound = (patch: Partial<Preferences["sound"]>) => {
    onChange({
      ...preferences,
      sound: { ...preferences.sound, ...patch }
    });
  };

  return (
    <div className="decode-root screen-page settings-page">
      <SiteNav
        onHome={onHome}
        onSettings={() => undefined}
        active="settings"
        back={{ label: "BACK", onClick: onBack }}
      />

      <main className="screen-inner settings-inner">
        <header className="page-head settings-head">
          <h1 className="page-title">SETTINGS</h1>
        </header>

        <div className="settings-list">
          <section className="settings-section" aria-labelledby="settings-sound">
            <div className="settings-mark">
              <GameIcon name="sound" size={30} light />
            </div>
            <div className="settings-copy">
              <h2 id="settings-sound">SOUND</h2>
              <p>Audio starts on your first gesture.</p>
            </div>
            <div className="settings-controls">
              <Toggle
                label="MASTER"
                note="All interface and game audio."
                checked={preferences.sound.master}
                onChange={(next) => setSound({ master: next })}
              />
              <Toggle
                label="UI CLICKS"
                note="Navigation, cards, and controls."
                checked={preferences.sound.clicks}
                onChange={(next) => setSound({ clicks: next })}
              />
              <Toggle
                label="GESTURES"
                note="Evidence pins, stamps, and the verdict."
                checked={preferences.sound.gestures}
                onChange={(next) => setSound({ gestures: next })}
              />
            </div>
          </section>

          <section className="settings-section" aria-labelledby="settings-interface">
            <div className="settings-mark">
              <GameIcon name="book" size={30} light />
            </div>
            <div className="settings-copy">
              <h2 id="settings-interface">INTERFACE</h2>
            </div>
            <div className="settings-controls">
              <div
                className="font-options"
                role="radiogroup"
                aria-label="Interface typeface"
              >
                {UI_FONT_OPTIONS.map((option) => {
                  const selected = preferences.uiFont === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`font-option ${selected ? "is-selected" : ""}`}
                      onClick={() => {
                        playCue("click");
                        onChange({ ...preferences, uiFont: option.id });
                      }}
                    >
                      <span
                        className="font-option-sample"
                        style={{ fontFamily: FONT_STACKS[option.id] }}
                      >
                        Aa
                      </span>
                      <span className="font-option-copy">
                        <strong>{option.label}</strong>
                        <em>{option.note}</em>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="settings-section" aria-labelledby="settings-avatars">
            <div className="settings-mark">
              <GameIcon name="fingerprint" size={30} light />
            </div>
            <div className="settings-copy">
              <h2 id="settings-avatars">AVATARS</h2>
            </div>
            <div className="settings-controls">
              <div
                className="avatar-options"
                role="radiogroup"
                aria-label="Avatar style"
              >
                {AVATAR_STYLE_OPTIONS.map((option) => {
                  const selected = preferences.avatarStyle === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`${option.label} avatars, ${option.license}`}
                      title={option.credit}
                      className={`avatar-option ${selected ? "is-selected" : ""}`}
                      onClick={() => {
                        playCue("click");
                        setAvatarStyle(option.id);
                        onChange({ ...preferences, avatarStyle: option.id });
                      }}
                    >
                      <span className="avatar-option-previews" aria-hidden="true">
                        {AVATAR_CAST.map((member) => (
                          <Avatar
                            key={member.id}
                            src={avatarSrc(option.id, member.id)}
                            initials={member.initials}
                            size={36}
                            styleId={option.id}
                          />
                        ))}
                      </span>
                      <span className="avatar-option-copy">
                        <strong>{option.label}</strong>
                        <em>{option.note}</em>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="settings-section" aria-labelledby="settings-display">
            <div className="settings-mark">
              <GameIcon name="eye" size={30} light />
            </div>
            <div className="settings-copy">
              <h2 id="settings-display">DISPLAY</h2>
            </div>
            <div className="settings-controls">
              <Toggle
                label="REDUCE MOTION"
                note="Disable animations and smooth scrolling."
                checked={preferences.reduceMotion}
                onChange={(next) =>
                  onChange({ ...preferences, reduceMotion: next })
                }
              />
            </div>
          </section>

          <section className="settings-section" aria-labelledby="settings-case">
            <div className="settings-mark">
              <GameIcon name="folder" size={30} light />
            </div>
            <div className="settings-copy">
              <h2 id="settings-case">CASE</h2>
            </div>
            <div className="settings-controls">
              <div className="case-setting">
                <div>
                  <span className="setting-row-label">STATUS</span>
                  <strong>{booted ? "CASE OPEN" : "CASE NOT OPENED"}</strong>
                </div>
                <div className="case-setting-actions">
                  {booted && (
                    <button
                      type="button"
                      className="decode-btn decode-btn--primary decode-btn--sm"
                      onClick={onResume}
                    >
                      RESUME CASE
                    </button>
                  )}
                  <button
                    type="button"
                    className="decode-btn decode-btn--secondary decode-btn--sm"
                    onClick={onCases}
                  >
                    BACK TO CASES
                  </button>
                  <button
                    type="button"
                    className="decode-btn decode-btn--secondary decode-btn--sm is-restart"
                    onClick={onRestart}
                  >
                    RESTART CASE
                  </button>
                </div>
              </div>
            </div>
          </section>

          {judgeEnabled && onJudge && (
            <section className="settings-section" aria-labelledby="settings-judge">
              <div className="settings-mark">
                <GameIcon name="fingerprint" size={30} light />
              </div>
              <div className="settings-copy">
                <h2 id="settings-judge">JUDGE MODE</h2>
                <p>
                  Reveals the solution, routing scores, and hidden state. Keep
                  it off the player screen.
                </p>
              </div>
              <div className="settings-controls">
                <div className="case-setting">
                  <div>
                    <span className="setting-row-label">SPOILERS</span>
                    <strong>SESSION ONLY</strong>
                  </div>
                  <div className="case-setting-actions">
                    <button
                      type="button"
                      className="decode-btn decode-btn--secondary decode-btn--sm"
                      onClick={onJudge}
                    >
                      OPEN JUDGE MODE
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
