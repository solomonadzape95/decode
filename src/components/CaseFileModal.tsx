import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent
} from "react";
import type {
  Accusation,
  CaseFile,
  Difficulty,
  Notebook
} from "../types";
import { playCue } from "../lib/sound";
import type { GameIconName } from "../design/game-icons";
import { Avatar } from "./Avatar";
import { GameIcon } from "./GameIcon";
import { Icon } from "./Icon";
import "../caseboard.css";

export interface CaseFileModalProps {
  caseFile: CaseFile;
  notebook: Notebook;
  online: boolean;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (accusation: Accusation) => void;
  /** Retained for compatibility; the case file no longer shows difficulty. */
  difficulty?: Difficulty;
}

const FIELD_LABELS = [
  "CULPRIT",
  "MOTIVE",
  "METHOD",
  "TIMELINE",
  "EVIDENCE",
  "CLOSING"
] as const;

function SectionHeading({
  number,
  title,
  icon
}: {
  number: string;
  title: string;
  icon: GameIconName;
}) {
  return (
    <h3 className="cf-section-head">
      <span className="cf-section-num">{number}</span>
      <GameIcon name={icon} size={18} className="cf-section-icon" />
      <span className="cf-section-name">{title}</span>
    </h3>
  );
}

function splitTimelineLabel(label: string) {
  const separator = " — ";
  const index = label.indexOf(separator);
  if (index === -1) return { time: "", text: label };
  return {
    time: label.slice(0, index),
    text: label.slice(index + separator.length)
  };
}

export function CaseFileModal({
  caseFile,
  notebook,
  online,
  submitting,
  error,
  onClose,
  onSubmit
}: CaseFileModalProps) {
  const [suspectId, setSuspectId] = useState("");
  const [motiveId, setMotiveId] = useState("");
  const [methodId, setMethodId] = useState("");
  const [timelineChoice, setTimelineChoice] = useState("");
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);
  const [closingStatement, setClosingStatement] = useState("");
  const [sealing, setSealing] = useState(false);

  const sealTimer = useRef<number | null>(null);
  const sealingRef = useRef(false);

  const timelineOptions = caseFile.timelineOptions ?? [];
  const evidence = useMemo(
    () => caseFile.clues.filter((clue) => notebook.clues.includes(clue.id)),
    [caseFile.clues, notebook.clues]
  );

  const completedFields = [
    Boolean(suspectId),
    Boolean(motiveId),
    Boolean(methodId),
    Boolean(timelineChoice.trim()),
    evidenceIds.length > 0,
    Boolean(closingStatement.trim())
  ];
  const completedCount = completedFields.filter(Boolean).length;
  const allComplete = completedCount === completedFields.length;
  const canSubmit = allComplete && !submitting && !sealing;
  const busy = submitting || sealing;

  useEffect(() => {
    if (!submitting && error) {
      sealingRef.current = false;
      setSealing(false);
    }
  }, [error, submitting]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting && !sealing) {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, sealing, submitting]);

  useEffect(() => {
    return () => {
      sealingRef.current = false;
      if (sealTimer.current) window.clearTimeout(sealTimer.current);
    };
  }, []);

  const toggleEvidence = (id: string) => {
    if (busy) return;
    setEvidenceIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const beginSeal = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit || sealingRef.current) return;

    sealingRef.current = true;
    setSealing(true);
    playCue("stamp");

    const accusation: Accusation = {
      suspectId,
      motiveId,
      methodId,
      evidenceIds,
      timelineChoice: timelineChoice.trim(),
      closingStatement: closingStatement.trim()
    };

    sealTimer.current = window.setTimeout(() => {
      sealTimer.current = null;
      onSubmit(accusation);
    }, 560);
  };

  return (
    <div
      className="modal-backdrop case-file-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <form
        className={`modal accusation-modal case-file cf-modal ${busy ? "is-sealing" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-file-title"
        aria-busy={busy}
        onSubmit={beginSeal}
      >
        <header className="modal-head case-file-head">
          <div className="cf-head-main">
            <div className="modal-head-id">
              <span className="modal-mark">
                <GameIcon name="gavel" size={26} light />
              </span>
              <div>
                <span className="stamp-small">
                  HQ CASE FILE · CASE {caseFile.caseNumber}
                </span>
                <h2 id="case-file-title">State your findings</h2>
              </div>
            </div>
            <button
              type="button"
              className="modal-close"
              onClick={onClose}
              disabled={busy}
            >
              <Icon name="X" size={16} />
              CLOSE
            </button>
          </div>

          <div className="cf-index">
            <ol className="cf-index-list" aria-label="Case file sections">
              {FIELD_LABELS.map((label, index) => {
                const done = completedFields[index];
                return (
                  <li
                    key={label}
                    className={done ? "is-done" : ""}
                    aria-label={`${label}: ${done ? "complete" : "not set"}`}
                  >
                    <span className="cf-index-num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span aria-hidden="true">{label}</span>
                  </li>
                );
              })}
            </ol>
            <span
              className={`cf-index-count ${allComplete ? "is-complete" : ""}`}
              aria-live="polite"
            >
              {completedCount} / {completedFields.length} FIELDS
            </span>
          </div>
        </header>

        <div className="accusation-scroll cf-scroll">
          <div className="cf-grid">
            <div className="cf-col cf-col-left">
              <section className="accusation-section cf-section cf-section-culprit">
                <SectionHeading
                  number="01"
                  title="CULPRIT"
                  icon="mug-shot"
                />
                <p className="section-prompt">
                  Who killed {caseFile.victim.name}?
                </p>
                <div className="suspect-choice-grid">
                  {caseFile.suspects.map((suspect) => {
                    const selected = suspectId === suspect.id;
                    return (
                      <button
                        key={suspect.id}
                        type="button"
                        className={`suspect-choice ${selected ? "selected" : ""}`}
                        onClick={() => setSuspectId(suspect.id)}
                        aria-pressed={selected}
                        disabled={busy}
                      >
                        <span className={`case-mark ${selected ? "on" : ""}`}>
                          {selected ? <Icon name="Check" size={16} /> : null}
                        </span>
                        <Avatar
                          src={`/art/avatars/notionists/${suspect.id}.svg`}
                          initials={suspect.initials}
                          size={32}
                        />
                        <span>
                          <strong>{suspect.name}</strong>
                          <em>{suspect.role}</em>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="accusation-section cf-section cf-section-motive">
                <SectionHeading number="02" title="MOTIVE" icon="chart" />
                <p className="section-prompt">Why was it done?</p>
                <div className="choice-list">
                  {caseFile.motives.map((motive) => {
                    const selected = motiveId === motive.id;
                    return (
                      <button
                        key={motive.id}
                        type="button"
                        className={`choice-row ${selected ? "selected" : ""}`}
                        onClick={() => setMotiveId(motive.id)}
                        aria-pressed={selected}
                        disabled={busy}
                      >
                        <span className={`case-mark ${selected ? "on" : ""}`}>
                          {selected ? <Icon name="Check" size={16} /> : null}
                        </span>
                        <span>
                          <strong>{motive.shortLabel ?? motive.label}</strong>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="accusation-section cf-section cf-section-method">
                <SectionHeading number="03" title="METHOD" icon="knife" />
                <p className="section-prompt">How did it happen?</p>
                <div className="choice-list">
                  {caseFile.methods.map((method) => {
                    const selected = methodId === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        className={`choice-row ${selected ? "selected" : ""}`}
                        onClick={() => setMethodId(method.id)}
                        aria-pressed={selected}
                        disabled={busy}
                      >
                        <span className={`case-mark ${selected ? "on" : ""}`}>
                          {selected ? <Icon name="Check" size={16} /> : null}
                        </span>
                        <span>
                          <strong>{method.shortLabel ?? method.label}</strong>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            <div className="cf-col cf-col-right">
              <section className="accusation-section cf-section cf-section-timeline">
                <SectionHeading number="04" title="TIMELINE" icon="clock" />
                <p className="section-prompt">Which reconstruction holds?</p>
                {timelineOptions.length > 0 ? (
                  <div
                    className="cf-timeline"
                    role="radiogroup"
                    aria-label="Timeline reconstruction"
                  >
                    {timelineOptions.map((option) => {
                      const selected = timelineChoice === option.id;
                      const { time, text } = splitTimelineLabel(
                        option.shortLabel ?? option.label
                      );
                      return (
                        <label
                          key={option.id}
                          className={`cf-timeline-option ${
                            time ? "has-time" : ""
                          } ${selected ? "is-selected" : ""}`}
                        >
                          <input
                            className="cf-radio-input"
                            type="radio"
                            name="cf-timeline"
                            value={option.id}
                            checked={selected}
                            onChange={() => setTimelineChoice(option.id)}
                            disabled={busy}
                          />
                          <span className="cf-radio" aria-hidden="true" />
                          {time ? (
                            <span className="cf-timeline-time">{time}</span>
                          ) : null}
                          <span className="cf-timeline-text">{text}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div className="cf-field">
                    <label className="cf-label" htmlFor="cf-timeline">
                      RECONSTRUCT THE NIGHT
                    </label>
                    <textarea
                      id="cf-timeline"
                      className="cf-textarea"
                      rows={2}
                      maxLength={260}
                      value={timelineChoice}
                      onChange={(event) =>
                        setTimelineChoice(event.target.value)
                      }
                      placeholder="Set out the sequence: when the door opened, who moved, and what the record shows."
                      disabled={busy}
                      required
                    />
                    <p className="cf-hint">
                      No authored timeline options on file. Describe it in your
                      own words.
                    </p>
                  </div>
                )}
              </section>

              <section className="accusation-section cf-section cf-section-evidence">
                <SectionHeading number="05" title="EVIDENCE" icon="folder" />
                {evidence.length > 0 && (
                  <div className="cf-exhibit-grid">
                    {evidence.map((clue) => {
                      const selected = evidenceIds.includes(clue.id);
                      return (
                        <button
                          key={clue.id}
                          type="button"
                          className={`evidence-choice ${selected ? "selected" : ""}`}
                          onClick={() => toggleEvidence(clue.id)}
                          aria-pressed={selected}
                          disabled={busy}
                        >
                          <span className={`case-mark ${selected ? "on" : ""}`}>
                            {selected ? <Icon name="Check" size={15} /> : null}
                          </span>
                          <span>
                            <b>{clue.exhibit}</b>
                            <strong>{clue.label}</strong>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {evidence.length === 0 && (
                  <p className="empty-note">
                    No exhibits recovered yet. The file cannot be sealed without
                    evidence.
                  </p>
                )}
              </section>

              <section className="accusation-section cf-section cf-closing-section cf-section-closing">
                <SectionHeading number="06" title="CLOSING" icon="pen" />
                <textarea
                  id="cf-closing"
                  className="cf-textarea cf-closing"
                  rows={3}
                  maxLength={600}
                  value={closingStatement}
                  onChange={(event) => setClosingStatement(event.target.value)}
                  placeholder="In your own words: what happened, and why does the evidence prove it?"
                  aria-label="Closing statement"
                  disabled={busy}
                  required
                />
                <p className="cf-count">{closingStatement.length}/600</p>
              </section>
            </div>

          </div>
        </div>

        <footer className="accusation-foot cf-foot">
          {error && <p className="modal-error">{error}</p>}
          <p className="seal-note">
            {online
              ? "Sealing sends the closing statement to HQ. The logic score is final for this file."
              : "The uplink is down. The sealed file waits in the local queue until the line returns."}
          </p>
          <button
            type="submit"
            className="primary-action seal-action"
            disabled={!canSubmit}
          >
            {busy ? "SEALED" : online ? "SEAL & TRANSMIT" : "SEAL AND QUEUE"}
          </button>
        </footer>

        {busy && (
          <div className="seal-slam" aria-hidden="true">
            SEALED
          </div>
        )}
      </form>
    </div>
  );
}
