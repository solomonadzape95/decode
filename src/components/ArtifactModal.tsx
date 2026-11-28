import { useEffect, useMemo, useRef, useState } from "react";
import type { Artifact, Clue } from "../types";
import { stripTags } from "../lib/format";
import { VoiceNote } from "./VoiceNote";
import { Icon, type IconName } from "./Icon";
import "../caseboard.css";

export interface ArtifactModalProps {
  clue: Clue;
  onClose: () => void;
  onPlayVoice: (clue: Clue) => void;
  playing: boolean;
  loading: boolean;
  error?: string;
}

function resolveArtifact(clue: Clue): Artifact {
  if (clue.artifact) return clue.artifact;

  const paragraphs = [clue.description];
  if (clue.transcript) paragraphs.push(stripTags(clue.transcript));

  return {
    kind: clue.voice ? "audio" : "document",
    title: clue.label,
    subtitle: clue.exhibit,
    paragraphs,
    caption: clue.description
  };
}

function artifactLabel(kind: Artifact["kind"]): string {
  switch (kind) {
    case "csv":
      return "SPREADSHEET";
    case "document":
      return "DOCUMENT";
    case "photo":
      return "PHOTOGRAPH";
    case "audio":
      return "AUDIO NOTE";
  }
}

function artifactIcon(kind: Artifact["kind"]): IconName {
  switch (kind) {
    case "csv":
      return "Table";
    case "document":
      return "FileText";
    case "photo":
      return "Photo";
    case "audio":
      return "Waveform";
  }
}

function normalizeHighlights(highlights?: string[]): string[] {
  return (highlights ?? []).map((item) => item.trim()).filter(Boolean);
}

const HIGHLIGHT_STOPWORDS = new Set([
  "the",
  "and",
  "with",
  "from",
  "this",
  "that",
  "view",
  "for",
  "was",
  "were",
  "has",
  "have",
  "not",
  "but",
  "into",
  "onto",
  "timestamp",
  "event",
  "actor",
  "open",
  "door",
  "back"
]);

function normalizeTime(token: string): string | null {
  const match = token.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const suffix = (match[4] ?? "").toUpperCase();
  if (suffix === "PM" && hour !== 12) hour += 12;
  if (suffix === "AM" && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${match[2]}${
    match[3] ? `:${match[3]}` : ""
  }`;
}

function timesIn(value: string): Set<string> {
  const found = new Set<string>();
  const pattern = /\b(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?\b/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(value)) !== null) {
    const normalized = normalizeTime(match[0]);
    if (!normalized) continue;
    found.add(normalized);
    if (!match[4] && Number(match[1]) < 12) {
      const [hours, minutes, seconds] = normalized.split(":");
      found.add(
        `${String(Number(hours) + 12).padStart(2, "0")}:${minutes}${
          seconds ? `:${seconds}` : ""
        }`
      );
    }
  }
  return found;
}

function highlightTokens(value: string): string[] {
  const text = value
    .replace(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?\b/gi, " ")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/[^a-z0-9]+/g, " ");
  return [
    ...new Set(
      text
        .split(/\s+/)
        .filter((token) => token.length >= 3 && !HIGHLIGHT_STOPWORDS.has(token))
    )
  ];
}

function tokenMatches(left: string, right: string): boolean {
  if (left === right) return true;
  if (left.length < 4 || right.length < 4) return false;
  return left.startsWith(right) || right.startsWith(left);
}

function cellMatchesHighlight(cell: string, highlight: string): boolean {
  const direct = highlight.trim().toLowerCase();
  if (direct && cell.toLowerCase().includes(direct)) return true;
  const cellTimes = timesIn(cell);
  for (const time of timesIn(highlight)) {
    if (cellTimes.has(time)) return true;
  }
  const cellTokens = highlightTokens(cell);
  return highlightTokens(highlight).some((token) =>
    cellTokens.some((candidate) => tokenMatches(token, candidate))
  );
}

function rowMatchesHighlight(row: string[], highlight: string): boolean {
  const rowText = row.join(" ");
  const rowTimes = timesIn(rowText);
  for (const time of timesIn(highlight)) {
    if (rowTimes.has(time)) return true;
  }
  const tokens = highlightTokens(highlight);
  if (tokens.length === 0) return false;
  const rowTokens = highlightTokens(rowText);
  const matched = tokens.filter((token) =>
    rowTokens.some((candidate) => tokenMatches(token, candidate))
  ).length;
  if (tokens.length === 1) return matched === 1;
  return matched >= 2 && matched / tokens.length >= 0.5;
}

function ArtifactTable({
  rows,
  highlights,
  variant
}: {
  rows: string[][];
  highlights?: string[];
  variant: "csv" | "document";
}) {
  const width = Math.max(...rows.map((row) => row.length), 1);
  const header = rows[0] ?? [];
  const body = rows.slice(1);
  const marks = normalizeHighlights(highlights);

  return (
    <div className={`art-table-wrap is-${variant}`}>
      <table>
        <thead>
          <tr>
            <th className="art-gutter" scope="col">
              #
            </th>
            {Array.from({ length: width }, (_, index) => (
              <th key={index} scope="col">
                {header[index] ?? ""}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rowIndex) => {
            const matchedHighlights = marks.filter((highlight) =>
              rowMatchesHighlight(row, highlight)
            );
            const marked = matchedHighlights.length > 0;
            return (
              <tr
                key={rowIndex}
                className={marked ? "is-highlighted" : ""}
                title={marked ? matchedHighlights.join(" · ") : undefined}
              >
                <td className="art-gutter">
                  {String(rowIndex + 1).padStart(2, "0")}
                </td>
                {Array.from({ length: width }, (_, columnIndex) => {
                  const cell = row[columnIndex] ?? "";
                  const cellMarked =
                    marked &&
                    matchedHighlights.some((highlight) =>
                      cellMatchesHighlight(cell, highlight)
                    );
                  return (
                    <td key={columnIndex} className={cellMarked ? "is-marked" : ""}>
                      {cell}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      {body.length === 0 && (
        <p className="art-empty">NO ROWS ON FILE.</p>
      )}
    </div>
  );
}

export function ArtifactModal({
  clue,
  onClose,
  onPlayVoice,
  playing,
  loading,
  error
}: ArtifactModalProps) {
  const artifact = useMemo(() => resolveArtifact(clue), [clue]);
  const [imageFailed, setImageFailed] = useState(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;

  useEffect(() => {
    setImageFailed(false);
  }, [artifact.image]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeHandler.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    closeButton.current?.focus();
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const rows = artifact.rows ?? [];
  const paragraphs = artifact.paragraphs ?? [];

  return (
    <div
      className="modal-backdrop art-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="art-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="artifact-title"
        aria-describedby="artifact-subtitle"
        data-kind={artifact.kind}
      >
        <header className="art-head">
          <div className="art-head-copy">
            <span className="art-kicker">
              EVIDENCE VIEWER · {clue.exhibit}
            </span>
            <h2 id="artifact-title">{artifact.title}</h2>
            <div className="art-subline" id="artifact-subtitle">
              <span className="art-kind">
                <Icon name={artifactIcon(artifact.kind)} size={16} />
                {artifactLabel(artifact.kind)}
              </span>
              {artifact.subtitle && <span>{artifact.subtitle}</span>}
            </div>
          </div>
          <button
            ref={closeButton}
            type="button"
            className="art-close"
            onClick={onClose}
            aria-label="Close evidence viewer"
          >
            <Icon name="X" size={16} />
            CLOSE <kbd>ESC</kbd>
          </button>
        </header>

        <div className="art-body">
          {artifact.kind === "csv" && (
            <section className="art-csv" aria-label="Spreadsheet evidence">
              <div className="art-toolbar">
                <span>READ-ONLY COPY</span>
                <span>
                  {Math.max(rows.length - 1, 0)} ROWS ·{" "}
                  {normalizeHighlights(artifact.highlights).length} FLAGGED
                </span>
              </div>
              <ArtifactTable
                rows={rows}
                highlights={artifact.highlights}
                variant="csv"
              />
              {paragraphs.length > 0 && (
                <div className="art-notes">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              )}
              {artifact.caption && (
                <p className="art-caption">{artifact.caption}</p>
              )}
              {(artifact.highlights?.length ?? 0) > 0 && (
                <div className="art-highlights">
                  <span>FLAGGED</span>
                  {artifact.highlights?.map((highlight) => (
                    <mark key={highlight}>{highlight}</mark>
                  ))}
                </div>
              )}
            </section>
          )}

          {artifact.kind === "document" && (
            <section className="art-document" aria-label="Document evidence">
              <article className="art-paper">
                <div className="art-paper-head">
                  <span>EVIDENCE COPY</span>
                  <span>{clue.exhibit}</span>
                </div>
                <h3>{artifact.title}</h3>
                {artifact.subtitle && (
                  <p className="art-paper-sub">{artifact.subtitle}</p>
                )}
                {paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className={index === 0 ? "art-lead" : undefined}
                  >
                    {paragraph}
                  </p>
                ))}
                {rows.length > 0 && (
                  <ArtifactTable
                    rows={rows}
                    highlights={artifact.highlights}
                    variant="document"
                  />
                )}
                {paragraphs.length === 0 && rows.length === 0 && (
                  <p className="art-empty">NO TEXT ON FILE.</p>
                )}
                {artifact.caption && (
                  <p className="art-caption">{artifact.caption}</p>
                )}
                <div className="art-paper-foot">
                  <span>RECEIVED · {clue.source}</span>
                  <span>DO NOT REMOVE</span>
                </div>
              </article>
            </section>
          )}

          {artifact.kind === "photo" && (
            <section className="art-photo" aria-label="Photographic evidence">
              <figure className="art-photo-card">
                <div className="art-photo-frame">
                  {artifact.image && !imageFailed ? (
                    <img
                      src={artifact.image}
                      alt={artifact.caption ?? artifact.title}
                      onError={() => setImageFailed(true)}
                    />
                  ) : (
                    <div className="art-photo-missing">
                      <span>NO IMAGE ON FILE</span>
                      <p>
                        {artifact.caption ??
                          clue.description ??
                          "The photograph did not survive the transfer."}
                      </p>
                    </div>
                  )}
                </div>
                <figcaption className="art-photo-meta">
                  <span className="art-timestamp">
                    {artifact.subtitle ?? "TIMESTAMP UNRECORDED"}
                  </span>
                  {artifact.caption && <p>{artifact.caption}</p>}
                  {clue.transcript && (
                    <p className="art-transcript">
                      {stripTags(clue.transcript)}
                    </p>
                  )}
                </figcaption>
              </figure>
            </section>
          )}

          {artifact.kind === "audio" && (
            <section className="art-audio" aria-label="Audio evidence">
              <div className="art-audio-card">
                <div className="art-audio-head">
                  <span>AUDIO EXHIBIT</span>
                  <span>{artifact.subtitle ?? "VOICE NOTE"}</span>
                </div>
                {clue.voice ? (
                  <VoiceNote
                    clue={clue}
                    playing={playing}
                    loading={loading}
                    error={error}
                    onPlay={() => onPlayVoice(clue)}
                  />
                ) : (
                  <p className="art-empty">
                    NO PLAYABLE AUDIO ON FILE. TRANSCRIPT BELOW.
                  </p>
                )}
                {paragraphs.length > 0 && (
                  <div className="art-audio-transcript">
                    {paragraphs.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                )}
                {paragraphs.length === 0 && clue.transcript && (
                  <p className="art-audio-transcript">
                    {stripTags(clue.transcript)}
                  </p>
                )}
                {artifact.caption && (
                  <p className="art-caption">{artifact.caption}</p>
                )}
              </div>
            </section>
          )}
        </div>

        <footer className="art-foot">
          <span>
            EXHIBIT {clue.exhibit} · {clue.source}
          </span>
          <span className="art-foot-right">
            {artifact.kind === "audio" && (
              <em>
                {playing
                  ? "PLAYING"
                  : loading
                    ? "SYNTHESIZING"
                    : error
                      ? "AUDIO ERROR"
                      : "AUDIO READY"}
              </em>
            )}
            <span className="art-readonly">READ ONLY</span>
          </span>
        </footer>
      </div>
    </div>
  );
}
