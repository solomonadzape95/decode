import { Icon } from "../components/Icon";

export type MarketingScreen = "home" | "library" | "case" | "settings";

/**
 * The generated cabin hero did not land; the deck photograph is the canonical
 * case image. Keeping the path in one place makes a later swap a one-line edit.
 */
export function useCasePhoto() {
  return {
    src: "/art/deck-photo.svg",
    onError: () => undefined
  };
}

export function SiteNav({
  onHome,
  onSettings,
  onCases,
  onHowItWorks,
  active,
  back,
  status,
  overlay = false
}: {
  onHome: () => void;
  onSettings: () => void;
  onCases?: () => void;
  onHowItWorks?: () => void;
  active?: MarketingScreen;
  back?: { label: string; onClick: () => void };
  status?: string;
  overlay?: boolean;
}) {
  return (
    <header className={`site-nav ${overlay ? "is-overlay" : ""}`}>
      <div className="site-nav-inner">
        <div className="site-nav-brand">
          <button
            type="button"
            className="wordmark-link"
            onClick={onHome}
            aria-label="DECODE home"
          >
            DECODE
          </button>
          {status && (
            <>
              <span className="site-nav-divider" aria-hidden="true" />
              <span className="site-nav-meta">{status}</span>
            </>
          )}
        </div>

        <div className="site-nav-right">
          {back && (
            <button type="button" className="site-nav-back" onClick={back.onClick}>
              <Icon name="ArrowLeft" size={14} />
              {back.label}
            </button>
          )}
          {onCases && (
            <button
              type="button"
              className={`site-nav-link ${active === "library" ? "is-active" : ""}`}
              onClick={onCases}
            >
              CASES
            </button>
          )}
          {onHowItWorks && (
            <button
              type="button"
              className="site-nav-link"
              onClick={onHowItWorks}
            >
              HOW IT WORKS
            </button>
          )}
          <button
            type="button"
            className={`site-nav-gear ${active === "settings" ? "is-active" : ""}`}
            onClick={onSettings}
            aria-label="Settings"
            aria-current={active === "settings" ? "page" : undefined}
          >
            <Icon name="Settings" size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
