import { describe, expect, it } from "vitest";
import { signalLost } from "../data/signalLost";
import type { Notebook, Thread } from "../types";
import { buildSuspectPrompt } from "./prompt";

const maya = signalLost.suspects.find((suspect) => suspect.id === "maya")!;

const thread: Thread = {
  id: "group",
  kind: "group",
  messages: [
    {
      id: "m1",
      threadId: "group",
      role: "player",
      text: "Where were you at 11:40?",
      at: 1
    },
    {
      id: "m2",
      threadId: "group",
      role: "suspect",
      suspectId: "maya",
      text: "I was on the phone with Priya.",
      at: 2
    }
  ]
};

const notebook: Notebook = {
  clues: [],
  claims: ["maya-call"],
  contradictions: []
};

const base = {
  caseFile: signalLost,
  suspect: maya,
  thread,
  playerText: "What does the cap table do to Marcus?",
  channel: "group" as const,
  notebook,
  difficulty: "medium" as const,
  currentClock: "7:12 AM"
};

const CONTRACT =
  "Write only Maya Chen's next chat message. No name prefix. No other speakers. No stage directions. 1–2 short bubbles, max 3 sentences. At most one emoji, only if it fits. Never use corporate or AI-sounding phrases.";

function lastLine(prompt: string): string {
  return prompt.trimEnd().split("\n").at(-1) ?? "";
}

describe("buildSuspectPrompt", () => {
  it("gives the local profile the full dossier", () => {
    const prompt = buildSuspectPrompt({ ...base, profile: "local" });

    expect(prompt).toContain("actualNight");
    expect(prompt).toContain("hiding");
    expect(prompt).toContain("knows");
    expect(prompt).toContain(maya.sheet.actualNight);
    expect(prompt).toContain(maya.sheet.hiding);
    // The cap table question should retrieve the Annex B fact.
    expect(prompt).toContain("Annex B");
    expect(prompt).toContain("Thirty point nine to nineteen point four");
  });

  it("keeps actualNight, hiding and knows out of the cloud profile", () => {
    const prompt = buildSuspectPrompt({ ...base, profile: "cloud" });

    expect(prompt).not.toContain("actualNight");
    expect(prompt).not.toContain("hiding");
    expect(prompt).not.toContain("knows");
    expect(prompt).not.toContain(maya.sheet.actualNight);
    expect(prompt).not.toContain(maya.sheet.hiding);
    for (const fact of maya.sheet.knows) {
      expect(prompt).not.toContain(fact);
    }
    expect(prompt).not.toContain("Thirty point nine to nineteen point four");
    expect(prompt).not.toContain("Then ask me if I touched the deck");
  });

  it("gives the cloud profile only public material", () => {
    const prompt = buildSuspectPrompt({ ...base, profile: "cloud" });

    expect(prompt).toContain(maya.sheet.coverStory);
    expect(prompt).toContain("Owns the cap table and the board folder.");
    expect(prompt).toContain("I pulled the lock log. Back door opened from the inside at 11:42.");
    expect(prompt).toContain(maya.claims[0].text);
  });

  it("keeps private voice exemplars out of a cloud profile", () => {
    const marcus = signalLost.suspects.find((suspect) => suspect.id === "marcus")!;
    const cloud = buildSuspectPrompt({
      ...base,
      suspect: marcus,
      playerText: "Where were you?",
      profile: "cloud"
    });
    const local = buildSuspectPrompt({
      ...base,
      suspect: marcus,
      playerText: "Where were you?",
      profile: "local"
    });

    expect(cloud).not.toContain("My token synced the clock");
    expect(cloud).not.toContain("That's a reflection");
    expect(local).toContain("My token synced the clock");
  });

  it("uses the current case clock in both profiles", () => {
    const local = buildSuspectPrompt({ ...base, profile: "local" });
    const cloud = buildSuspectPrompt({ ...base, profile: "cloud" });

    expect(local).toContain("Case clock: 7:12 AM.");
    expect(cloud).toContain("Case clock: 7:12 AM.");
    expect(local).not.toContain("Case clock: 7:00 AM.");
  });

  it("puts the output contract last in both profiles", () => {
    const local = buildSuspectPrompt({ ...base, profile: "local" });
    const cloud = buildSuspectPrompt({ ...base, profile: "cloud" });

    expect(lastLine(local)).toBe(CONTRACT);
    expect(lastLine(cloud)).toBe(CONTRACT);
  });

  it("does not reproduce the detective/suspect screenplay format", () => {
    const samplePlayer =
      "Detective: Quite convenient, isn't it? For you isn't it? Now you get to lead the company.";
    const sampleSuspect = "Maya Chen: The company's success is paramount...";
    const sampleThread: Thread = {
      id: "group",
      kind: "group",
      messages: [
        {
          id: "s1",
          threadId: "group",
          role: "suspect",
          suspectId: "maya",
          text: sampleSuspect,
          at: 1
        },
        {
          id: "s2",
          threadId: "group",
          role: "player",
          text: samplePlayer,
          at: 2
        }
      ]
    };

    const prompt = buildSuspectPrompt({
      ...base,
      thread: sampleThread,
      playerText: samplePlayer,
      profile: "local"
    });

    expect(prompt).not.toContain("Detective: Quite convenient");
    expect(prompt).not.toContain(`${samplePlayer}\n${sampleSuspect}`);
    expect(prompt).toContain("Investigator said: Quite convenient");
    expect(prompt).toContain("Maya Chen said: The company's success is paramount");
  });
});
