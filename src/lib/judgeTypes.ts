import type { InferenceSource, TurnPlan } from "../types";

/**
 * One routed turn, recorded by the host for Judge Mode. This is deliberately
 * session-only: it holds the director's reasoning and the actual inference
 * route, neither of which belongs in a player-facing save.
 */
export interface TurnTrace {
  id: string;
  at: number;
  threadId: string;
  playerText: string;
  plan?: TurnPlan;
  promptProfile?: "local" | "cloud" | "scripted";
  source: InferenceSource;
  latencyMs: number;
  sanitizer?: { failed: boolean; reason?: string };
  fallbackReason?: string;
}

/** Storage and offline-shell snapshot supplied by the host at render time. */
export interface JudgeStorage {
  casePackStatus: string;
  audioKeys: string[];
  serviceWorker: "active" | "installing" | "unsupported";
  persisted: boolean;
  usageBytes?: number;
  quotaBytes?: number;
}
