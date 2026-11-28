import type { CaseFile } from "../types";
import { GameIcon } from "../components/GameIcon";
import type { GameIconName } from "../design/game-icons";
import { SiteNav, useCasePhoto } from "./Chrome";

interface LockedCase {
  id: string;
  number: string;
  title: string;
  line: string;
  icon: GameIconName;
}

const LOCKED_CASES: LockedCase[] = [
  {
    id: "gallery-heist",
    number: "CASE 02",
    title: "THE GALLERY HEIST",
    line: "Six paintings. One guard. A service door that was never forced.",
    icon: "robber-mask"
  },
  {
    id: "final-exam",
    number: "CASE 03",
    title: "FINAL EXAM",
    line: "A scholarship, a locked hall, and an answer key in the wrong hand.",
    icon: "book"
  }
];

export function CaseLibrary({
  caseFile,
  onOpenCase,
  onBack,
  onHome,
  onSettings
}: {
  caseFile: CaseFile;
  onOpenCase: () => void;
  onBack: () => void;
  onHome: () => void;
  onSettings: () => void;
}) {
  const photo = useCasePhoto();

  return (
    <div className="decode-root screen-page">
      <SiteNav
        onHome={onHome}
        onSettings={onSettings}
        active="library"
        back={{ label: "LANDING", onClick: onBack }}
      />

      <main className="screen-inner">
        <header className="page-head">
          <div>
            <h1 className="page-title">CASE FILES</h1>
          </div>
          <p className="page-lede">
            A room, a record, and a version of events that does not hold.
          </p>
        </header>

        <div className="case-grid">
          <button
            type="button"
            className="case-card is-available"
            onClick={onOpenCase}
            aria-label={`Open ${caseFile.title}`}
          >
            <div className="case-card-banner">
              <img
                src={photo.src}
                onError={photo.onError}
                alt=""
                aria-hidden="true"
              />
              <div className="case-card-scrim" aria-hidden="true" />
              <span className="case-card-tag">CASE 01</span>
              <span className="case-card-live">
                <i aria-hidden="true" />
                AVAILABLE
              </span>
            </div>
            <div className="case-card-body">
              <div className="case-card-heading">
                <h2>{caseFile.title}</h2>
                <span className="case-card-arrow" aria-hidden="true">
                  →
                </span>
              </div>
              <p>
                A remote smart cabin, a cut road, and a CEO at the bottom of the
                deck stairs. Four coworkers are still inside.
              </p>
              <div className="case-card-foot">
                <span className="case-card-meta">~15 MIN / 4 SUSPECTS</span>
              </div>
            </div>
          </button>

          {LOCKED_CASES.map((item) => (
            <article className="case-card is-locked" key={item.id}>
              <div className="case-card-banner is-locked">
                <div className="case-card-icon">
                  <GameIcon name={item.icon} size={56} light />
                </div>
                <span className="case-card-tag">{item.number}</span>
                <span className="case-card-live is-locked">
                  <GameIcon name="door-locked" size={14} light />
                  SEALED
                </span>
              </div>
              <div className="case-card-body">
                <div className="case-card-heading">
                  <h2>{item.title}</h2>
                  <GameIcon name="door-locked" size={20} light />
                </div>
                <p>{item.line}</p>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
