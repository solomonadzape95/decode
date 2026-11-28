import type { CaseFile, Difficulty } from "../types";
import { Avatar } from "../components/Avatar";
import { GameIcon } from "../components/GameIcon";
import type { GameIconName } from "../design/game-icons";
import { SiteNav, useCasePhoto } from "./Chrome";

const DIFFICULTIES: {
  id: Difficulty;
  label: string;
  detail: string;
}[] = [
  {
    id: "easy",
    label: "EASY",
    detail: "Hints surface. Suspects give ground sooner."
  },
  {
    id: "medium",
    label: "MEDIUM",
    detail: "The authored read. No hints. Press the evidence."
  },
  {
    id: "hard",
    label: "HARD",
    detail: "Suspects coordinate. No hints. One accusation."
  }
];

/**
 * Public, atmospheric beats only. The solution path, the photograph, and the
 * lock audit stay out of the pre-case briefing.
 */
const PUBLIC_TIMELINE: {
  time: string;
  icon: GameIconName;
  line: string;
  detail: string;
}[] = [
  {
    time: "9:40 PM",
    icon: "files",
    line: "Dinner ends. Julian calls the room to attention.",
    detail: "The term sheet is signed. Nobody claps."
  },
  {
    time: "10:45 PM",
    icon: "door-locked",
    line: "The house goes quiet.",
    detail: "Four doors close. One stays awake."
  },
  {
    time: "11:30 PM",
    icon: "signal",
    line: "The storm cuts the road and the cell signal.",
    detail: "The uplink holds."
  },
  {
    time: "11:39 PM",
    icon: "key",
    line: "Julian unlocks the back door and steps onto the deck.",
    detail: "The log starts here."
  },
  {
    time: "11:42 PM",
    icon: "router",
    line: "The back door logs an inside release.",
    detail: "The door says someone came back."
  },
  {
    time: "7:00 AM",
    icon: "chalk-outline",
    line: "Julian is found at the bottom of the deck stairs.",
    detail: "The storm has not cleared."
  }
];

const FACTS: { icon: GameIconName; label: string; value: string }[] = [
  {
    icon: "map",
    label: "SETTING",
    value: "Remote cabin, Alder Ridge"
  },
  {
    icon: "clock",
    label: "RUN TIME",
    value: "About 15 minutes"
  },
  {
    icon: "target",
    label: "SUSPECTS",
    value: "Four people, one room"
  },
  {
    icon: "signal",
    label: "MODE",
    value: "On-device / cloud"
  }
];

export function CaseDetail({
  caseFile,
  difficulty,
  difficultyLocked,
  booted,
  onDifficulty,
  onStart,
  onBack,
  onHome,
  onSettings
}: {
  caseFile: CaseFile;
  difficulty: Difficulty;
  difficultyLocked: boolean;
  booted: boolean;
  onDifficulty: (difficulty: Difficulty) => void;
  onStart: () => void;
  onBack: () => void;
  onHome: () => void;
  onSettings: () => void;
}) {
  const photo = useCasePhoto();
  const selected =
    DIFFICULTIES.find((option) => option.id === difficulty) ?? DIFFICULTIES[1];

  return (
    <div className="decode-root screen-page detail-page">
      <SiteNav
        onHome={onHome}
        onSettings={onSettings}
        active="case"
        back={{ label: "CASE FILES", onClick: onBack }}
        status={`CASE ${caseFile.caseNumber}`}
      />

      <main>
        <div className="detail-banner">
          <img
            className="detail-banner-image"
            src={photo.src}
            onError={photo.onError}
            alt=""
            aria-hidden="true"
          />
          <div className="detail-banner-scrim" aria-hidden="true" />
          <div className="detail-banner-grid decode-grid" aria-hidden="true" />
          <div className="detail-banner-inner">
            <h1>{caseFile.title}</h1>
            <div className="detail-banner-mark">
              <GameIcon name="crime-scene-tape" size={24} light />
              <span>SCENE SEALED</span>
            </div>
          </div>
        </div>

        <section className="detail-actionbar" aria-label="Start the case">
          <div className="detail-actionbar-inner">
            <div className="detail-difficulty">
              <div className="detail-difficulty-head">
                <span className="detail-difficulty-label">
                  <GameIcon name="target" size={15} light />
                  DIFFICULTY
                </span>
                {difficultyLocked && (
                  <span className="detail-difficulty-state">LOCKED</span>
                )}
              </div>

              <div
                className="difficulty-options"
                role="radiogroup"
                aria-label="Case difficulty"
              >
                {DIFFICULTIES.map((option) => {
                  const isSelected = difficulty === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      className={`difficulty-option ${
                        isSelected ? "is-selected" : ""
                      }`}
                      onClick={() => onDifficulty(option.id)}
                      disabled={difficultyLocked}
                    >
                      <span className="difficulty-mark" aria-hidden="true" />
                      <strong>{option.label}</strong>
                    </button>
                  );
                })}
              </div>

              <p className="difficulty-note">
                {difficultyLocked
                  ? "The case is open. Difficulty is fixed for this run."
                  : `${selected.detail} Locked once the case opens.`}
              </p>
            </div>

            <div className="detail-start">
              <button
                type="button"
                className="decode-btn decode-btn--primary detail-start-btn"
                onClick={onStart}
              >
                {booted ? "RESUME CASE" : "START CASE"}
                <span className="detail-start-arrow" aria-hidden="true">
                  →
                </span>
              </button>
            </div>
          </div>
        </section>

        <div className="detail-content">
          <section className="detail-intro" aria-label="Case synopsis">
            <p className="detail-premise">{caseFile.premise}</p>
          </section>

          <div className="detail-dossier">
            <section className="victim-card" aria-labelledby="victim-name">
              <div className="victim-body">
                <figure className="victim-portrait">
                  <Avatar
                    src="/art/avatars/notionists/julian.svg"
                    initials="JA"
                    size={200}
                    alt="Portrait of Julian Ashford"
                  />
                  <figcaption>DECEASED / 07:00 AM</figcaption>
                </figure>

                <div className="victim-copy">
                  <h2 id="victim-name">{caseFile.victim.name}</h2>
                  <p className="victim-role">{caseFile.victim.role}</p>

                  <dl className="victim-meta">
                    <div>
                      <dt>
                        <GameIcon name="clock" size={14} light />
                        FOUND
                      </dt>
                      <dd>{caseFile.victim.foundAt}</dd>
                    </div>
                    <div>
                      <dt>
                        <GameIcon name="chalk-outline" size={14} light />
                        CAUSE
                      </dt>
                      <dd>{caseFile.victim.cause}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>

            <section className="detail-facts" aria-label="Case file facts">
              <dl className="fact-grid">
                {FACTS.map((fact) => (
                  <div className="fact-tile" key={fact.label}>
                    <dt className="fact-label">
                      <span className="fact-icon">
                        <GameIcon name={fact.icon} size={26} light />
                      </span>
                      <span>{fact.label}</span>
                    </dt>
                    <dd className="fact-value">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <section className="detail-cast" aria-labelledby="detail-cast-title">
            <div className="detail-section-head">
              <span className="detail-section-icon">
                <GameIcon name="mug-shot" size={20} light />
              </span>
              <div className="detail-section-title">
                <h2 id="detail-cast-title">Four alibis</h2>
              </div>
            </div>

            <div className="character-row">
              {caseFile.suspects.map((suspect) => (
                <article className="character-card" key={suspect.id}>
                  <div className="character-top">
                    <Avatar
                      src={`/art/avatars/notionists/${suspect.id}.svg`}
                      initials={suspect.initials}
                      size={64}
                    />
                    <div className="character-id">
                      <h3>{suspect.name}</h3>
                      <p>{suspect.role}</p>
                    </div>
                  </div>
                  <p className="character-note">{suspect.tagline}</p>
                </article>
              ))}
            </div>
          </section>

          <section
            className="detail-timeline"
            aria-labelledby="detail-timeline-title"
          >
            <div className="detail-section-head">
              <span className="detail-section-icon">
                <GameIcon name="clock" size={20} light />
              </span>
              <div className="detail-section-title">
                <h2 id="detail-timeline-title">The night, in order</h2>
              </div>
            </div>

            <ol className="timeline-list">
              {PUBLIC_TIMELINE.map((event, index) => (
                <li
                  className={`timeline-row ${
                    index % 2 === 0 ? "is-left" : "is-right"
                  }`}
                  key={event.time}
                >
                  <div className="timeline-panel">
                    <div className="timeline-meta">
                      <GameIcon name={event.icon} size={24} light />
                      <span className="timeline-time">{event.time}</span>
                      <span className="timeline-index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <p className="timeline-beat">{event.line}</p>
                    <p className="timeline-detail">{event.detail}</p>
                  </div>
                  <span className="timeline-node" aria-hidden="true" />
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
    </div>
  );
}
