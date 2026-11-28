import { useMemo, useState } from "react";
import type {
  CaseFile,
  Clue,
  Contradiction,
  Difficulty,
  Notebook,
  Thread
} from "../types";
import { getContradiction } from "../lib/engine";
import type { GameIconName } from "../design/game-icons";
import { Avatar } from "./Avatar";
import { GameIcon } from "./GameIcon";
import { Icon, type IconName } from "./Icon";
import "../caseboard.css";

type BoardTab = "clues" | "timeline" | "people";

export interface CaseBoardProps {
  caseFile: CaseFile;
  notebook: Notebook;
  onOpenArtifact: (clue: Clue) => void;
  /**
   * Legacy shell props are accepted so the messenger can migrate the drawer
   * without breaking the build. The drawer no longer renders status, present
   * targets, counts, or a present-case action.
   */
  activeThread?: Thread;
  online?: boolean;
  localReady?: boolean | null;
  voiceStatus?: string;
  difficulty?: Difficulty;
  playingClueId?: string | null;
  loadingClueId?: string | null;
  audioError?: { clueId: string; message: string } | null;
  onPresentClue?: (clueId: string) => void;
  onPlayVoice?: (clue: Clue) => void;
  onPresentCase?: () => void;
}

const TABS: { id: BoardTab; label: string; icon: GameIconName }[] = [
  { id: "clues", label: "CLUES", icon: "fingerprint" },
  { id: "timeline", label: "TIMELINE", icon: "clock" },
  { id: "people", label: "PEOPLE", icon: "spy" }
];

function displayKind(clue: Clue): string {
  if (clue.artifact) return clue.artifact.kind;
  if (clue.voice) return "audio";
  return clue.kind;
}

function kindLabel(kind: string): string {
  switch (kind) {
    case "csv":
      return "CSV";
    case "document":
      return "DOC";
    case "photo":
      return "PHOTO";
    case "audio":
      return "AUDIO";
    case "object":
      return "OBJECT";
    case "testimony":
      return "TESTIMONY";
    default:
      return kind.toUpperCase();
  }
}

function kindIcon(kind: string): IconName {
  switch (kind) {
    case "csv":
      return "Table";
    case "document":
    case "testimony":
      return "FileText";
    case "photo":
      return "Photo";
    case "audio":
      return "Waveform";
    default:
      return "FolderOpen";
  }
}

function slotMinutes(slot: string): number {
  const match = slot.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const hour = Number(match[1]);
  const suffix = (match[3] ?? "").toUpperCase();
  let hours = hour;
  if (suffix === "AM") hours = hour === 12 ? 0 : hour;
  else if (suffix === "PM") hours = hour === 12 ? 12 : hour + 12;
  return hours * 60 + Number(match[2]);
}

function uniqueContradictions(
  claims: { id: string }[],
  map: Map<string, Contradiction[]>
): Contradiction[] {
  const found = new Map<string, Contradiction>();
  for (const claim of claims) {
    for (const contradiction of map.get(claim.id) ?? []) {
      found.set(contradiction.id, contradiction);
    }
  }
  return [...found.values()];
}

export function CaseBoard({
  caseFile,
  notebook,
  onOpenArtifact
}: CaseBoardProps) {
  const [tab, setTab] = useState<BoardTab>("clues");

  const unlockedClues = useMemo(
    () => caseFile.clues.filter((clue) => notebook.clues.includes(clue.id)),
    [caseFile.clues, notebook.clues]
  );

  const knownContradictions = useMemo(
    () =>
      notebook.contradictions
        .map((id) => getContradiction(caseFile, id))
        .filter((value): value is Contradiction => Boolean(value)),
    [caseFile, notebook.contradictions]
  );

  const contradictionMap = useMemo(() => {
    const map = new Map<string, Contradiction[]>();
    for (const contradiction of knownContradictions) {
      for (const claimId of [contradiction.claimA, contradiction.claimB]) {
        if (!claimId) continue;
        map.set(claimId, [...(map.get(claimId) ?? []), contradiction]);
      }
    }
    return map;
  }, [knownContradictions]);

  const slots = useMemo(() => {
    const found = new Map<string, number>();
    for (const suspect of caseFile.suspects) {
      for (const claim of suspect.claims) {
        const slot = String(claim.slot);
        if (!found.has(slot)) found.set(slot, slotMinutes(slot));
      }
    }
    return [...found.entries()]
      .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
      .map(([slot]) => slot);
  }, [caseFile.suspects]);

  return (
    <aside className="cb-board" aria-label="Case board">
      <div className="cb-tabs" role="tablist" aria-label="Case board sections">
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              id={`cb-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`cb-panel-${item.id}`}
              className={`cb-tab ${active ? "active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <GameIcon name={item.icon} size={16} light />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div
        className="cb-body"
        id={`cb-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`cb-tab-${tab}`}
        key={tab}
      >
        {tab === "clues" && (
          <CluesPanel clues={unlockedClues} onOpen={onOpenArtifact} />
        )}
        {tab === "timeline" && (
          <TimelinePanel
            caseFile={caseFile}
            notebook={notebook}
            slots={slots}
            contradictionMap={contradictionMap}
            knownContradictions={knownContradictions}
          />
        )}
        {tab === "people" && (
          <PeoplePanel
            caseFile={caseFile}
            notebook={notebook}
            contradictionMap={contradictionMap}
          />
        )}
      </div>
    </aside>
  );
}

function CluesPanel({
  clues,
  onOpen
}: {
  clues: Clue[];
  onOpen: (clue: Clue) => void;
}) {
  if (clues.length === 0) {
    return <p className="cb-empty">No exhibits recovered yet.</p>;
  }

  return (
    <div className="cb-clue-list">
      {clues.map((clue) => {
        const kind = displayKind(clue);
        return (
          <button
            type="button"
            className="cb-clue"
            key={clue.id}
            onClick={() => onOpen(clue)}
            aria-label={`Open ${clue.label}`}
          >
            <span className="cb-clue-top">
              <span className="cb-kind" data-kind={kind}>
                <Icon name={kindIcon(kind)} size={16} />
                {kindLabel(kind)}
              </span>
              <span className="cb-exhibit-code">{clue.exhibit}</span>
              <span className="cb-chevron" aria-hidden="true">
                <Icon name="ChevronRight" size={16} />
              </span>
            </span>
            <strong>{clue.label}</strong>
            <span className="cb-clue-source">{clue.source}</span>
          </button>
        );
      })}
    </div>
  );
}

function TimelinePanel({
  caseFile,
  notebook,
  slots,
  contradictionMap,
  knownContradictions
}: {
  caseFile: CaseFile;
  notebook: Notebook;
  slots: string[];
  contradictionMap: Map<string, Contradiction[]>;
  knownContradictions: Contradiction[];
}) {
  if (slots.length === 0) {
    return <p className="cb-empty">No statements logged yet.</p>;
  }

  return (
    <div className="cb-timeline">
      <div className="cb-timeline-scroll">
        <div
          className="cb-timeline-grid"
          style={{
            gridTemplateColumns: `84px repeat(${slots.length}, minmax(62px, 1fr))`,
            minWidth: `${84 + slots.length * 62}px`
          }}
        >
          <div className="cb-tl-corner">SUSPECT</div>
          {slots.map((slot) => (
            <div className="cb-tl-slot" key={slot}>
              {slot}
            </div>
          ))}

          {caseFile.suspects.map((suspect) => (
            <TimelineRow
              key={suspect.id}
              suspect={suspect}
              slots={slots}
              notebook={notebook}
              contradictionMap={contradictionMap}
            />
          ))}
        </div>
      </div>

      {knownContradictions.length > 0 && (
        <div className="cb-contradictions">
          {knownContradictions.map((contradiction) => (
            <article className="cb-contradiction" key={contradiction.id}>
              <strong>{contradiction.label}</strong>
              <p>{contradiction.detail}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function TimelineRow({
  suspect,
  slots,
  notebook,
  contradictionMap
}: {
  suspect: CaseFile["suspects"][number];
  slots: string[];
  notebook: Notebook;
  contradictionMap: Map<string, Contradiction[]>;
}) {
  return (
    <>
      <div className="cb-tl-name" title={suspect.name}>
        <i aria-hidden="true" />
        <span>{suspect.name.split(" ")[0]}</span>
      </div>
      {slots.map((slot) => {
        const claims = suspect.claims.filter(
          (claim) =>
            notebook.claims.includes(claim.id) && String(claim.slot) === slot
        );
        const contradictions = uniqueContradictions(claims, contradictionMap);
        return (
          <div
            key={slot}
            className={`cb-tl-cell ${
              claims.length > 0 ? "is-known" : "is-unknown"
            } ${contradictions.length > 0 ? "is-contradicted" : ""}`}
            title={
              claims.length > 0
                ? claims.map((claim) => `${claim.time}: ${claim.text}`).join("\n")
                : undefined
            }
          >
            {claims.length > 0 ? (
              claims.map((claim) => (
                <div className="cb-tl-claim" key={claim.id}>
                  <span className="cb-tl-claim-time">{claim.time}</span>
                  <p>{claim.text}</p>
                </div>
              ))
            ) : (
              <span className="cb-tl-dash">—</span>
            )}
            {contradictions.length > 0 && (
              <span
                className="cb-tl-mark"
                title={contradictions.map((item) => item.label).join(" · ")}
              >
                !
              </span>
            )}
          </div>
        );
      })}
    </>
  );
}

function PeoplePanel({
  caseFile,
  notebook,
  contradictionMap
}: {
  caseFile: CaseFile;
  notebook: Notebook;
  contradictionMap: Map<string, Contradiction[]>;
}) {
  return (
    <div className="cb-people">
      {caseFile.suspects.map((suspect) => {
        const claims = suspect.claims
          .filter((claim) => notebook.claims.includes(claim.id))
          .sort(
            (left, right) =>
              slotMinutes(String(left.slot)) - slotMinutes(String(right.slot))
          );

        return (
          <article
            className="cb-person"
            key={suspect.id}
          >
            <header className="cb-person-head">
              <Avatar
                src={`/art/avatars/notionists/${suspect.id}.svg`}
                initials={suspect.initials}
                size={64}
              />
              <div className="cb-person-name">
                <h3>{suspect.name}</h3>
                <p>{suspect.role}</p>
              </div>
            </header>

            <dl className="cb-fields">
              <div>
                <dt>RELATION</dt>
                <dd>
                  {suspect.relationship ? (
                    <span className="cb-relationship">
                      {suspect.relationship}
                    </span>
                  ) : (
                    <span className="cb-unfiled">Not on file</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>PUBLIC</dt>
                <dd>
                  {suspect.publicFacts.length > 0 ? (
                    <ul className="cb-person-facts">
                      {suspect.publicFacts.map((fact) => (
                        <li key={fact}>{fact}</li>
                      ))}
                    </ul>
                  ) : (
                    <span className="cb-unfiled">No public record</span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="cb-person-known">
              <span className="cb-mini-label">KNOWN CLAIMS</span>
              {claims.length === 0 ? (
                <p className="cb-none">No statements logged.</p>
              ) : (
                claims.map((claim) => {
                  const contradicted =
                    (contradictionMap.get(claim.id)?.length ?? 0) > 0;
                  return (
                    <div
                      className={`cb-claim ${contradicted ? "is-contradicted" : ""}`}
                      key={claim.id}
                    >
                      <span className="cb-claim-time">{claim.time}</span>
                      <p>{claim.text}</p>
                    </div>
                  );
                })
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
