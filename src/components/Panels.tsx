import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties
} from "react";
import type {
  CaseFile,
  Clue,
  Contact,
  Message,
  Suspect,
  Thread
} from "../types";
import {
  getClue,
  getContradiction,
  getSuspect
} from "../lib/engine";
import { CONTACT_REQUESTS } from "../data/contactFlow";
import {
  formatCaseClock,
  sourceClass,
  sourceLabel
} from "../lib/format";
import { playCue } from "../lib/sound";
import { Avatar } from "./Avatar";
import { ContactRequest } from "./ContactRequest";
import { GameIcon } from "./GameIcon";
import { Icon, type IconName } from "./Icon";
import "../target.css";

function avatarSrc(suspect: Suspect): string {
  return `/art/avatars/notionists/${suspect.id}.svg`;
}

function suspectColor(suspect: Suspect): string {
  return suspect.kind === "contact"
    ? suspect.color
    : `var(--suspect-${suspect.id})`;
}

function SuspectAvatar({
  suspect,
  size = 32,
  alt
}: {
  suspect: Suspect;
  size?: number;
  alt?: string;
}) {
  return (
    <Avatar
      src={suspect.kind === "contact" ? undefined : avatarSrc(suspect)}
      initials={suspect.initials}
      size={size}
      alt={alt}
    />
  );
}

function AvatarStack({
  suspects,
  size = 28
}: {
  suspects: Suspect[];
  size?: number;
}) {
  return (
    <span className="avatar-stack" aria-hidden="true">
      {suspects.map((suspect) => (
        <SuspectAvatar key={suspect.id} suspect={suspect} size={size} />
      ))}
    </span>
  );
}

function TargetAvatarStack({
  suspects,
  targetId,
  onTarget
}: {
  suspects: Suspect[];
  targetId: string | null;
  onTarget: (id: string | null) => void;
}) {
  return (
    <span
      className="target-stack"
      role="group"
      aria-label="Choose who answers"
    >
      <button
        type="button"
        className={`target-room ${targetId === null ? "is-targeted" : ""}`}
        onClick={() => onTarget(null)}
        aria-pressed={targetId === null}
        aria-label="Address the room"
        title="Address the room"
      >
        ROOM
      </button>
      {suspects.map((suspect) => {
        const targeted = targetId === suspect.id;
        return (
          <button
            key={suspect.id}
            type="button"
            className={`target-avatar ${targeted ? "is-targeted" : ""}`}
            onClick={() => onTarget(targeted ? null : suspect.id)}
            aria-pressed={targeted}
            aria-label={
              targeted
                ? `${suspect.name} targeted. Reset to the room.`
                : `Target ${suspect.name}`
            }
            title={targeted ? "Targeted — click to reset" : `Ask ${suspect.name}`}
          >
            <SuspectAvatar suspect={suspect} size={32} />
          </button>
        );
      })}
    </span>
  );
}

function formatThreadClock(
  caseFile: CaseFile,
  at: number,
  caseBaseAt: number
): string {
  return formatCaseClock(at, caseBaseAt, caseFile.clockStart);
}

function DeletedSlip({
  message,
  canRecover = false,
  onRecover
}: {
  message: Message;
  canRecover?: boolean;
  onRecover?: () => void;
}) {
  const prefersReduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );
  const [redacted, setRedacted] = useState(
    () =>
      !message.deletedAt ||
      prefersReduced ||
      Date.now() >= message.deletedAt
  );

  useEffect(() => {
    if (redacted || !message.deletedAt) return;
    const timer = window.setTimeout(
      () => setRedacted(true),
      Math.max(0, message.deletedAt - Date.now())
    );
    return () => window.clearTimeout(timer);
  }, [message.deletedAt, redacted]);

  return (
    <div className={`deleted-slip ${redacted ? "is-redacted" : "is-redacting"}`}>
      {redacted ? (
        <span className="deleted-label">[This message was deleted]</span>
      ) : (
        <>
          <p className="deleted-text">{message.text}</p>
          <span className="deleted-hint">DELETING…</span>
        </>
      )}
      {message.recovered ? (
        <span className="deleted-label"> · RECOVERED — PINNED TO THE CASE FILE</span>
      ) : null}
      {redacted && canRecover && !message.recovered && onRecover ? (
        <button type="button" className="msg-action" onClick={onRecover}>
          RECOVER
          <Icon name="ChevronRight" size={16} />
        </button>
      ) : null}
    </div>
  );
}

function attachmentFormat(clue: Clue): {
  code: string;
  kind: string;
  icon: IconName;
} {
  const kind = clue.artifact?.kind ?? (clue.kind === "voice" ? "audio" : clue.kind);
  if (kind === "csv") return { code: "CSV", kind: "csv", icon: "Table" };
  if (kind === "document")
    return { code: "PDF", kind: "document", icon: "FileText" };
  if (kind === "photo") return { code: "IMG", kind: "photo", icon: "Photo" };
  if (kind === "audio") return { code: "WAV", kind: "audio", icon: "Waveform" };
  if (clue.kind === "testimony")
    return { code: "LOG", kind: "log", icon: "Fingerprint" };
  return { code: "EXH", kind: "object", icon: "FolderOpen" };
}

function AttachmentCard({
  clue,
  presented,
  onOpen
}: {
  clue: Clue;
  presented: boolean;
  onOpen: (clue: Clue) => void;
}) {
  const format = attachmentFormat(clue);
  return (
    <button
      type="button"
      className={`attach-card attach-${format.kind}`}
      onClick={() => onOpen(clue)}
      aria-label={`Open ${clue.label}`}
    >
      <span className="attach-icon" aria-hidden="true">
        <Icon name={format.icon} size={20} />
        <em>{format.code}</em>
      </span>
      <span className="attach-copy">
        <span className="attach-kicker">
          {presented ? "PRESENTED IN CHAT" : "LOGGED TO CASE BOARD"} ·{" "}
          {clue.exhibit}
        </span>
        <strong>{clue.label}</strong>
        <span className="attach-meta">
          {clue.source}
          {clue.voice ? ` · ${clue.voice.durationHint}` : ""}
        </span>
      </span>
      {format.kind === "audio" ? (
        <span className="attach-wave" aria-hidden="true">
          {[5, 11, 7, 15, 9, 17, 6, 13, 8, 16, 10, 6].map((height, index) => (
            <i key={index} style={{ height }} />
          ))}
        </span>
      ) : null}
      <span className="attach-open" aria-hidden="true">
        OPEN
        <Icon name="ChevronRight" size={16} />
      </span>
    </button>
  );
}

function previewFor(thread: Thread): string {
  const last = [...thread.messages]
    .reverse()
    .find((message) => message.role !== "system");
  if (!last) return "No messages yet";
  if (last.pending) return "typing…";
  if (last.deleted) return "deleted a message";
  const text = last.text.replace(/\s+/g, " ").trim();
  if (!text) return "No messages yet";
  return last.role === "player" ? `You: ${text}` : text;
}

export function CaseRail({
  caseFile,
  threads,
  activeThreadId,
  online,
  onSelectThread,
  onCollapse
}: {
  caseFile: CaseFile;
  threads: Thread[];
  activeThreadId: string;
  online: boolean;
  onSelectThread: (id: string) => void;
  onCollapse: () => void;
}) {
  const group = threads.find((thread) => thread.kind === "group");
  const pending = group?.messages.find(
    (message) => message.pending && message.suspectId
  );
  const pendingName = pending?.suspectId
    ? getSuspect(caseFile, pending.suspectId)?.name.split(" ")[0]
    : undefined;
  const groupName = caseFile.groupName ?? "#group-chat";
  const privateSuspects = caseFile.suspects.filter(
    (suspect) => suspect.kind !== "contact"
  );
  const memberLabel = `${caseFile.suspects.length} member${
    caseFile.suspects.length === 1 ? "" : "s"
  }`;
  const groupStatus = pendingName
    ? `${pendingName} is typing…`
    : memberLabel;

  return (
    <aside className="rail" id="channels-rail" aria-label="Channels">
      <header className="rail-head">
        <span className="decode-label decode-label--bright">CHANNELS</span>
        <div className="rail-head-tools">
          <span className="rail-head-mark">
            <GameIcon name="chat-bubble" size={16} light />
            <b>{threads.length}</b>
          </span>
          <button
            type="button"
            className="rail-collapse"
            onClick={onCollapse}
            aria-label="Collapse channels"
            aria-expanded={true}
            aria-controls="channels-rail"
          >
            <Icon name="ChevronRight" size={16} />
          </button>
        </div>
      </header>
      <div className="rail-scroll">
        <button
          type="button"
          className={`channel channel-group ${
            activeThreadId === "group" ? "active" : ""
          }`}
          onClick={() => onSelectThread("group")}
        >
          <span className="channel-avatar group-avatar">
            <AvatarStack suspects={caseFile.suspects} size={24} />
          </span>
          <span className="channel-copy">
            <strong className="channel-name">{groupName}</strong>
            <span className={`channel-preview ${pendingName ? "is-typing" : ""}`}>
              <i
                className={`live-dot ${
                  pendingName ? "is-amber" : online ? "is-live" : "is-off"
                }`}
                aria-hidden="true"
              />
              <span className="preview-text">{groupStatus}</span>
            </span>
          </span>
        </button>

        <div className="channel-list">
          {privateSuspects.map((suspect) => {
            const thread = threads.find(
              (item) => item.id === `private-${suspect.id}`
            );
            const isActive = activeThreadId === `private-${suspect.id}`;
            return (
              <button
                type="button"
                key={suspect.id}
                className={`channel channel-dm ${isActive ? "active" : ""}`}
                onClick={() => onSelectThread(`private-${suspect.id}`)}
                style={{ "--suspect": suspectColor(suspect) } as CSSProperties}
              >
                <SuspectAvatar suspect={suspect} size={32} />
                <span className="channel-copy">
                  <span className="channel-title">
                    <strong>{suspect.name}</strong>
                  </span>
                  <span className="channel-role">{suspect.role}</span>
                  <span className="channel-preview">
                    <span className="preview-text">
                      {thread ? previewFor(thread) : "No messages yet"}
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

export function Messenger({
  caseFile,
  thread,
  unlockedClues,
  groupTarget,
  caseBaseAt,
  onGroupTarget,
  onSend,
  onPresentClue,
  onOpenArtifact,
  onQuoteToGroup,
  contactRequests,
  onAddContact,
  onDismissContact,
  onRecoverDeleted,
  pending,
  localReady,
  online
}: {
  caseFile: CaseFile;
  thread: Thread;
  unlockedClues: Clue[];
  groupTarget: string | null;
  caseBaseAt: number;
  onGroupTarget: (id: string | null) => void;
  
  onSend: (text: string) => void;
  onPresentClue: (id: string) => void;
  onOpenArtifact: (clue: Clue) => void;
  onQuoteToGroup: (message: Message) => void;
  contactRequests?: Contact[];
  onAddContact?: (id: string) => void;
  onDismissContact?: (id: string) => void;
  onRecoverDeleted?: (message: Message) => void;
  pending: boolean;
  localReady: boolean | null;
  online: boolean;
}) {
  const [input, setInput] = useState("");
  const [showEvidence, setShowEvidence] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<HTMLDivElement>(null);
  const lastThread = useRef<string | null>(null);
  const lastCount = useRef(0);
  const lastPending = useRef<boolean | null>(null);

  const activeSuspect = thread.suspectId
    ? getSuspect(caseFile, thread.suspectId)
    : undefined;
  const canTalk = !pending && (online || localReady === true);
  const groupName = caseFile.groupName ?? "#group-chat";
  const pendingSuspectId = thread.messages.find(
    (message) => message.pending && message.suspectId
  )?.suspectId;
  const pendingName = pendingSuspectId
    ? getSuspect(caseFile, pendingSuspectId)?.name.split(" ")[0]
    : undefined;
  const lastMessage = thread.messages[thread.messages.length - 1];

  const title =
    thread.kind === "group" ? groupName : activeSuspect?.name ?? "Direct message";
  const memberLabel = `${caseFile.suspects.length} member${
    caseFile.suspects.length === 1 ? "" : "s"
  }`;
  useEffect(() => {
    const threadChanged = lastThread.current !== thread.id;
    const firstMount = lastThread.current === null;
    const newMessage = thread.messages.length !== lastCount.current;
    const replySettled =
      lastPending.current === true && lastMessage?.pending !== true;
    // The contact request card is the entry point and sits above the
    // transcript. On the first group mount, keep the card in view instead of
    // jumping to the scripted openers.
    if (
      firstMount &&
      thread.kind === "group" &&
      (contactRequests?.length ?? 0) > 0
    ) {
      streamRef.current?.scrollTo({ top: 0, behavior: "auto" });
    } else if (threadChanged || newMessage || replySettled) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      endRef.current?.scrollIntoView({
        block: "end",
        behavior: threadChanged || reduceMotion ? "auto" : "smooth"
      });
    }
    lastThread.current = thread.id;
    lastCount.current = thread.messages.length;
    lastPending.current = lastMessage?.pending ?? false;
  }, [
    thread.id,
    thread.messages.length,
    lastMessage?.pending,
    lastMessage?.text,
    lastMessage?.bubbles?.length,
    contactRequests?.length
  ]);

  const submit = () => {
    const text = input.trim();
    if (!text || !canTalk) return;
    onSend(text);
    setInput("");
    setShowEvidence(false);
  };

  return (
    <section className="messenger">
      <header className="chat-head">
        <div className="chat-id">
          {thread.kind === "group" ? (
            <TargetAvatarStack
              suspects={caseFile.suspects}
              targetId={groupTarget}
              onTarget={onGroupTarget}
            />
          ) : activeSuspect ? (
            <SuspectAvatar suspect={activeSuspect} size={40} />
          ) : null}
          <div className="chat-id-copy">
            <h2>{title}</h2>
            <p className="chat-sub">
              {thread.kind === "group" ? (
                <>
                  <span className="chat-members">{memberLabel}</span>
                  <span className="dot-sep">·</span>
                  <span className={`chat-target ${groupTarget ? "is-targeted" : ""}`}>
                    TO:{" "}
                    {groupTarget
                      ? getSuspect(caseFile, groupTarget)?.name.split(" ")[0] ?? "ROOM"
                      : "ROOM"}
                  </span>
                  {pendingName ? (
                    <>
                      <span className="dot-sep">·</span>
                      <span className="chat-live is-typing">
                        <i className="live-dot is-amber" aria-hidden="true" />
                        {pendingName} is typing…
                      </span>
                    </>
                  ) : null}
                </>
              ) : (
                <>
                  <span>{activeSuspect?.role ?? "Private message"}</span>
                  {pendingName ? (
                    <>
                      <span className="dot-sep">·</span>
                      <span className="chat-live is-typing">
                        <i className="live-dot is-amber" aria-hidden="true" />
                        typing…
                      </span>
                    </>
                  ) : null}
                </>
              )}
            </p>
          </div>
        </div>
        <div className="chat-head-side">
          <span className="chat-head-clock">
            {formatThreadClock(caseFile, Date.now(), caseBaseAt)}
          </span>
        </div>
      </header>

      <div className="chat-stream" aria-live="polite" ref={streamRef}>
        <div className="chat-stream-inner">
          {thread.kind === "group" &&
            contactRequests?.map((contact) => (
              <ContactRequest
                key={contact.id}
                contact={contact}
                copy={
                  CONTACT_REQUESTS[contact.id] ?? {
                    kicker: "CONTACT REQUEST",
                    note: contact.tagline,
                    addLabel: `ADD ${contact.name
                      .split(" ")[0]
                      .toUpperCase()} TO THE GROUP`,
                    dismissLabel: "NOT NOW"
                  }
                }
                onAdd={() => onAddContact?.(contact.id)}
                onDismiss={() => onDismissContact?.(contact.id)}
              />
            ))}
          {thread.messages.map((message, index) => {
            if (message.role === "system") {
              const clue = getClue(
                caseFile,
                message.clueId ?? message.exhibitId ?? ""
              );
              if (clue) {
                return (
                  <div className="sys-card-wrap" key={message.id}>
                    <AttachmentCard
                      clue={clue}
                      presented={Boolean(message.exhibitId)}
                      onOpen={onOpenArtifact}
                    />
                  </div>
                );
              }

              if (message.contradictionId) {
                const contradiction = getContradiction(
                  caseFile,
                  message.contradictionId
                );
                if (contradiction) {
                  return (
                    <div className="sys-card-wrap" key={message.id}>
                      <article className="contradiction-card">
                        <span className="contradiction-word">
                          CONTRADICTION FOUND
                        </span>
                        <strong>{contradiction.label}</strong>
                        <p>{contradiction.detail}</p>
                        <span className="contradiction-time">
                          {formatThreadClock(caseFile, message.at, caseBaseAt)}
                        </span>
                      </article>
                    </div>
                  );
                }
              }

              const isField =
                message.text.startsWith("FIELD MODE") ||
                message.text.includes("UPLINK LOST");
              const isHq =
                message.text.startsWith("HQ UPLINK") && !isField;
              return (
                <div
                  key={message.id}
                  className={`sys-row ${isField ? "sys-field" : ""} ${
                    isHq ? "sys-hq" : ""
                  }`}
                >
                  <span className="sys-rule" aria-hidden="true" />
                  <span className="sys-pill">{message.text}</span>
                  <span className="sys-rule" aria-hidden="true" />
                </div>
              );
            }

            if (message.role === "player") {
              return (
                <div key={message.id} className="msg msg-player">
                  <div className="msg-body">
                    <div className="msg-meta">
                      <span className="msg-name player-name">YOU</span>
                      <span className="msg-time">
                        {formatThreadClock(caseFile, message.at, caseBaseAt)}
                      </span>
                    </div>
                    <div className="bubble bubble-player">
                      <p>{message.text}</p>
                    </div>
                  </div>
                </div>
              );
            }

            const suspect = message.suspectId
              ? getSuspect(caseFile, message.suspectId)
              : undefined;
            const isPrivate = thread.kind === "private";
            const previous = thread.messages[index - 1];
            const grouped =
              !message.pending &&
              !message.deleted &&
              previous?.role === "suspect" &&
              previous.suspectId === message.suspectId &&
              !previous.pending &&
              !previous.deleted &&
              message.at - previous.at <= 90_000;
            const bubbles = message.bubbles?.length
              ? message.bubbles
              : message.text
                ? [message.text]
                : [];

            return (
              <div
                key={message.id}
                className={`msg msg-suspect ${grouped ? "is-grouped" : ""} ${
                  message.deleted ? "is-deleted" : ""
                }`}
                style={
                  {
                    "--suspect": suspect ? suspectColor(suspect) : "var(--decode-gray)"
                  } as CSSProperties
                }
              >
                {grouped ? (
                  <span className="avatar-spacer" aria-hidden="true" />
                ) : suspect ? (
                  <SuspectAvatar suspect={suspect} size={32} />
                ) : (
                  <span className="avatar-spacer" aria-hidden="true" />
                )}

                <div className="msg-body">
                  {!grouped && (
                    <div className="msg-meta">
                      <span className="msg-name">{suspect?.name ?? "Unknown"}</span>
                      <span className="msg-time">
                        {formatThreadClock(caseFile, message.at, caseBaseAt)}
                      </span>
                    </div>
                  )}

                  {message.pending ? (
                    <div className="typing-bubble">
                      <span className="typing-dots" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      <em>{pendingName ?? "Someone"} is typing…</em>
                    </div>
                  ) : message.deleted ? (
                    <DeletedSlip
                      message={message}
                      canRecover={
                        Boolean(message.recoverWithClueId) &&
                        unlockedClues.some(
                          (clue) => clue.id === message.recoverWithClueId
                        )
                      }
                      onRecover={() => onRecoverDeleted?.(message)}
                    />
                  ) : (
                    <div className="bubble-stack">
                      {bubbles.map((bubble, bubbleIndex) => (
                        <div
                          className={`bubble ${
                            bubbleIndex === bubbles.length - 1 ? "is-final" : ""
                          }`}
                          key={`${message.id}-bubble-${bubbleIndex}`}
                          style={{
                            animationDelay: `${bubbleIndex * 780}ms`
                          }}
                        >
                          <p>{bubble}</p>
                          {bubbleIndex === bubbles.length - 1 &&
                            message.source &&
                            message.source !== "SCRIPTED" && (
                              <span
                                className={`source-chip ${sourceClass(
                                  message.source
                                )}`}
                              >
                                <i />
                                {sourceLabel(message.source)}
                                {message.latencyMs != null && (
                                  <b>{(message.latencyMs / 1000).toFixed(1)}s</b>
                                )}
                              </span>
                            )}
                        </div>
                      ))}
                    </div>
                  )}

                  {isPrivate &&
                    !message.pending &&
                    !message.deleted &&
                    message.text && (
                      <button
                        type="button"
                        className="msg-action"
                        onClick={() => onQuoteToGroup(message)}
                        title={`Share ${suspect?.name ?? "this"}'s private message with ${groupName}`}
                      >
                        SHARE WITH {groupName.toUpperCase()}
                        <Icon name="ChevronRight" size={16} />
                      </button>
                    )}
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
      </div>

      <div className="composer">
        {thread.kind === "group" && (
          <div className="composer-target">
            <span>TO</span>
            <strong>
              {groupTarget
                ? getSuspect(caseFile, groupTarget)?.name ?? "ROOM"
                : "ROOM"}
            </strong>
            {groupTarget && (
              <button
                type="button"
                onClick={() => onGroupTarget(null)}
                aria-label="Reset to the room"
                title="Reset to the room"
              >
                ×
              </button>
            )}
          </div>
        )}
        <div className="composer-box">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            rows={1}
            placeholder={
              thread.kind === "group"
                ? groupTarget
                  ? `Ask ${getSuspect(caseFile, groupTarget)?.name.split(" ")[0]}…`
                  : `Message ${groupName}…`
                : `Message ${activeSuspect?.name.split(" ")[0] ?? "them"}…`
            }
            disabled={!canTalk}
            aria-label="Message"
          />
          <button
            type="button"
            className="send-button"
            onClick={submit}
            disabled={!canTalk || !input.trim()}
          >
            SEND
            <Icon name="Send" size={16} />
          </button>
        </div>

        <div className="composer-tools">
          <div className="evidence-wrap">
            <button
              type="button"
              className="tool-button"
              onClick={() => {
                playCue("click");
                setShowEvidence((value) => !value);
              }}
              disabled={!canTalk || unlockedClues.length === 0}
              aria-expanded={showEvidence}
            >
              <Icon name="Fingerprint" size={16} />
              PRESENT EVIDENCE
              <b>{unlockedClues.length}</b>
            </button>
            {showEvidence && (
              <div className="evidence-pop">
                <span className="pop-label">EXHIBITS RECOVERED</span>
                {unlockedClues.length === 0 && (
                  <p className="pop-empty">No exhibits yet.</p>
                )}
                {unlockedClues.map((clue) => {
                  const format = attachmentFormat(clue);
                  return (
                    <button
                      type="button"
                      key={clue.id}
                      onClick={() => {
                        onPresentClue(clue.id);
                        setShowEvidence(false);
                      }}
                    >
                      <span className="pop-icon" aria-hidden="true">
                        <Icon name={format.icon} size={16} />
                      </span>
                      <span>
                        <b>
                          {clue.exhibit} · {format.code}
                        </b>
                        <strong>{clue.label}</strong>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
