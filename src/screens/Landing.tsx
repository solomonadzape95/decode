import { SiteNav, useCasePhoto } from "./Chrome";

export function Landing({
  onEnter,
  onCases,
  onSettings
}: {
  onEnter: () => void;
  onCases: () => void;
  onSettings: () => void;
}) {
  const photo = useCasePhoto();

  return (
    <div className="decode-root landing">
      <div className="landing-stage">
        <img
          className="landing-image"
          src={photo.src}
          onError={photo.onError}
          alt=""
          aria-hidden="true"
        />
        <div className="landing-overlay" aria-hidden="true" />
        <div className="landing-rules decode-grid" aria-hidden="true" />

        <SiteNav
          onHome={() => window.scrollTo({ top: 0, behavior: "auto" })}
          onCases={onCases}
          onSettings={onSettings}
          active="home"
          overlay
        />

        <main className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-copy">
            <h1
              className="decode-wordmark decode-wordmark--hero landing-title"
              id="landing-title"
            >
              DECODE
            </h1>

            <p className="landing-sub">
              A hybrid-AI murder mystery. Interviews on your device, verdict in
              the cloud.
            </p>

            <div className="landing-actions">
              <button
                type="button"
                className="decode-btn decode-btn--primary landing-cta"
                onClick={onCases}
              >
                ENTER THE CASE
              </button>
              <button
                type="button"
                className="decode-btn decode-btn--secondary landing-secondary"
                onClick={onEnter}
              >
                OPEN SIGNAL LOST
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
