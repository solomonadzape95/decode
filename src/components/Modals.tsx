import type {
  Accusation,
  CaseFile,
  SignalEntry,
  Verdict
} from "../types";
import {
  formatCaseClock,
  sourceClass,
  sourceLabel
} from "../lib/format";
import { Icon } from "./Icon";
import { GameIcon } from "./GameIcon";
import "../caseboard.css";

export function VerdictReport({
  verdict,
  caseFile,
  caseBaseAt,
  accusation,
  onClose
}: {
  verdict: Verdict;
  caseFile: CaseFile;
  caseBaseAt: number;
  accusation?: Accusation | null;
  onClose: () => void;
}) {
  const stampClass =
    verdict.outcome === "CASE CLOSED"
      ? "stamp-closed"
      : verdict.outcome === "CHARGES DISMISSED"
        ? "stamp-dismissed"
        : "stamp-wrong";
  const logicScore =
    typeof verdict.logicScore === "number" && Number.isFinite(verdict.logicScore)
      ? Math.max(0, Math.min(100, Math.round(verdict.logicScore)))
      : null;
  const timelineAnswer = accusation?.timelineChoice
    ? caseFile.timelineOptions?.find(
        (option) => option.id === accusation.timelineChoice
      )?.label ?? accusation.timelineChoice
    : null;

  return (
    <div className="modal-backdrop verdict-backdrop">
      <div
        className="verdict-report"
        role="dialog"
        aria-modal="true"
        aria-label="Verdict report"
      >
        <div className="verdict-scroll">
          <header className="verdict-head">
            <div className="verdict-head-top">
              <span className="verdict-mark">
                <GameIcon name="gavel" size={28} light />
              </span>
              <span className="thread-kicker">
                HQ REVIEW · CASE {caseFile.caseNumber} · CASE CLOCK{" "}
                {formatCaseClock(Date.now(), caseBaseAt, caseFile.clockStart)}
              </span>
            </div>
            <div className={`verdict-stamp ${stampClass}`}>{verdict.outcome}</div>
            <h2>{verdict.headline}</h2>
            <p className="verdict-summary">{verdict.summary}</p>
          </header>

          <div className="verdict-columns">
            <section>
              <h3>WHAT YOU GOT RIGHT</h3>
              <ul>
                {verdict.gotRight.length > 0 ? (
                  verdict.gotRight.map((item) => <li key={item}>{item}</li>)
                ) : (
                  <li>Nothing held. HQ rejected the whole account.</li>
                )}
              </ul>
            </section>
            <section>
              <h3>WHAT YOU MISSED</h3>
              <ul>
                {verdict.missed.length > 0 ? (
                  verdict.missed.map((item) => <li key={item}>{item}</li>)
                ) : (
                  <li>Nothing. The case held.</li>
                )}
              </ul>
            </section>
          </div>

          <section className="verdict-timeline">
            <h3>THE TRUE TIMELINE</h3>
            {verdict.trueTimeline.map((entry) => (
              <div key={`${entry.time}-${entry.event}`}>
                <span>{entry.time}</span>
                <p>{entry.event}</p>
              </div>
            ))}
          </section>

          {accusation?.closingStatement && (
            <section className="verdict-closing">
              <h3>YOUR CLOSING STATEMENT</h3>
              <p>{accusation.closingStatement}</p>
              {timelineAnswer && (
                <span className="verdict-choice">
                  YOUR TIMELINE · {timelineAnswer}
                </span>
              )}
            </section>
          )}
        </div>

        <footer className="verdict-foot">
          <span className={`source-chip ${sourceClass(verdict.source)}`}>
            <i /> {sourceLabel(verdict.source)} <b>{(verdict.latencyMs / 1000).toFixed(1)}s</b>
          </span>
          {logicScore !== null && (
            <span
              className="verdict-logic"
              title="HQ's score for how well the case logic holds"
            >
              <span>LOGIC</span>
              <strong>{logicScore}</strong>
              <em>/100</em>
            </span>
          )}
          <span className="verdict-footnote">
            HQ REVIEW · COMPLETE · CASE CLOCK{" "}
            {formatCaseClock(Date.now(), caseBaseAt, caseFile.clockStart)}
          </span>
          <button className="primary-action" onClick={onClose}>
            <Icon name="ArrowLeft" size={16} />
            RETURN TO THE CASE
          </button>
        </footer>
      </div>
    </div>
  );
}

export function SignalLogModal({
  entries,
  caseBaseAt,
  clockStart,
  onClose
}: {
  entries: SignalEntry[];
  caseBaseAt: number;
  clockStart?: string;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop">
      <div
        className="modal signal-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Signal log"
      >
        <header className="modal-head signal-head">
          <div className="modal-head-id">
            <span className="modal-mark">
              <GameIcon name="signal" size={24} light />
            </span>
            <div>
              <span className="thread-kicker">
                LOCAL TERMINAL · CASE CLOCK{" "}
                {formatCaseClock(Date.now(), caseBaseAt, clockStart)}
              </span>
              <h2>Signal Log</h2>
              <p>
                Every model call, stamped with the route the SDK actually used.
              </p>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>
            <Icon name="X" size={16} />
            CLOSE
          </button>
        </header>
        <div className="signal-table">
          <div className="signal-row signal-header">
            <span>TIME</span>
            <span>FEATURE</span>
            <span>ROUTE</span>
            <span>LATENCY</span>
          </div>
          {entries.length === 0 && (
            <p className="empty-note">No transmissions recorded yet.</p>
          )}
          {entries.map((entry) => (
            <div className="signal-row" key={entry.id}>
              <span>
                {formatCaseClock(entry.at, caseBaseAt, clockStart)}
              </span>
              <span>
                {entry.feature}
                {entry.detail && <em>{entry.detail}</em>}
              </span>
              <span className={sourceClass(entry.source)}>
                <i /> {sourceLabel(entry.source)}
              </span>
              <span>{(entry.latencyMs / 1000).toFixed(2)}s</span>
            </div>
          ))}
        </div>
        <footer className="signal-foot">
          <span className="dot dot-good" /> ON-DEVICE = local model
          <span className="dot dot-cloud" /> CLOUD = HQ uplink
          <span className="dot dot-scripted" /> SCRIPTED = authored line
        </footer>
      </div>
    </div>
  );
}
