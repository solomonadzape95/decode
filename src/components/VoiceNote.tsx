import { useMemo, useState } from "react";
import type { Clue } from "../types";
import { Icon } from "./Icon";

function stripTags(text: string): string {
  return text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

const BARS = [4, 9, 14, 7, 17, 11, 6, 13, 18, 8, 12, 5, 15, 10, 7, 16, 9, 13, 6, 11, 8, 14, 5, 10];

export function VoiceNote({
  clue,
  playing,
  loading,
  error,
  onPlay
}: {
  clue: Clue;
  playing: boolean;
  loading: boolean;
  error?: string;
  onPlay: () => void;
}) {
  const [showTranscript, setShowTranscript] = useState(false);
  const note = clue.voice;
  const bars = useMemo(() => BARS.slice(0, 18 + (clue.id.length % 7)), [clue.id]);

  if (!note) return null;

  return (
    <div className={`voice-note ${playing ? "is-playing" : ""}`}>
      <div className="voice-top">
        <button
          className="voice-play"
          onClick={onPlay}
          disabled={loading}
          aria-label={playing ? "Stop voice note" : "Play voice note"}
        >
          {loading ? (
            <span className="voice-loading" aria-hidden="true">
              ···
            </span>
          ) : (
            <Icon name={playing ? "Pause" : "Play"} size={16} />
          )}
        </button>
        <div className="voice-meta">
          <span className="voice-speaker">{note.speaker}</span>
          <span className="voice-duration">
            {loading ? "SYNTHESIZING AT CENTRAL" : note.durationHint}
          </span>
        </div>
        <div className="voice-wave" aria-hidden="true">
          {bars.map((height, index) => (
            <span
              key={index}
              style={{
                height: `${playing ? Math.max(3, (height * (index % 3 + 1)) / 2) : height}px`,
                animationDelay: `${index * 45}ms`
              }}
            />
          ))}
        </div>
      </div>
      {error && <p className="voice-error">{error}</p>}
      <button
        className="voice-transcript-toggle"
        onClick={() => setShowTranscript((value) => !value)}
        aria-expanded={showTranscript}
      >
        <Icon name={showTranscript ? "ChevronDown" : "ChevronRight"} size={16} />
        {showTranscript ? "HIDE TRANSCRIPT" : "SHOW TRANSCRIPT"}
      </button>
      {showTranscript && (
        <p className="voice-transcript">{stripTags(note.script)}</p>
      )}
    </div>
  );
}
