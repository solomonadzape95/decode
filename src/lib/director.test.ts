import { describe, expect, it } from "vitest";
import type { Contact, Intent, Message, Responder } from "../types";
import { signalLostIntents } from "../data/intents";
import { signalLost } from "../data/signalLost";
import { signalLostExpanded } from "../data/signalLostExpanded";
import { createInitialNotebook, createInitialThreads } from "./engine";
import {
  matchIntent,
  parseAddress,
  planRollCall,
  planTurn,
  scoreParticipant
} from "./director";

const participants: Responder[] = signalLost.suspects;
const notebook = createInitialNotebook(signalLost);
const groupMessages: Message[] =
  createInitialThreads(signalLost).find((thread) => thread.kind === "group")
    ?.messages ?? [];

function plan(
  text: string,
  overrides: Partial<Parameters<typeof planTurn>[0]> = {}
) {
  return planTurn({
    caseFile: signalLost,
    participants,
    text,
    targetId: null,
    notebook,
    recentMessages: groupMessages,
    intents: signalLostIntents,
    ...overrides
  });
}

function withRecentMayaMessages(count = 2): Message[] {
  const extra: Message[] = Array.from({ length: count }, (_, index) => ({
    id: `maya-recent-${index}`,
    threadId: "group",
    role: "suspect",
    suspectId: "maya",
    text: "I was on the phone with Priya until 11:51.",
    at: 10_000 + index
  }));
  return [...groupMessages, ...extra];
}

const priya: Contact = {
  id: "priya",
  name: "Priya Raman",
  role: "Lead Investor, Northline Ventures",
  age: 41,
  initials: "PR",
  color: "#7c8fb8",
  tagline: "She was on the other end of Maya's call.",
  publicFacts: ["Maya's alibi for 11:30 to 11:51."],
  persona: {
    voice: "Measured, precise, slightly impatient.",
    tell: "Pauses before she gives a number."
  },
  kind: "contact",
  domains: ["call", "investor", "cap table", "maya"],
  talkativeness: 0.4,
  reactivity: 0.2,
  opener: "I can confirm the call, if that helps.",
  groupAddPrompt: "Priya Raman joined the channel.",
  groupReactions: ["I heard the whole call. She never left the room."],
  claims: [],
  clueIds: ["cap-table"]
};

describe("planTurn routing", () => {
  it("routes a named question to the named suspect", () => {
    const result = plan("Devon, where were you?");
    expect(result.primary.id).toBe("devon");
    expect(result.reason).toContain("named address: devon");
  });

  it("routes clue-bearing intents to the clue owner, not the topic owner", () => {
    const rootAudit = plan(
      "Show me the root audit. Who rewrote the lock event?"
    );
    expect(rootAudit.primary.id).toBe("maya");
    expect(rootAudit.intent?.id).toBe("root-audit");
    expect(rootAudit.clueId).toBe("admin-token");
    expect(rootAudit.reason).toContain("clue admin-token -> maya");

    const receipt = plan("bar receipt");
    expect(receipt.primary.id).toBe("devon");
    expect(receipt.clueId).toBe("bar-receipt");

    const photo = plan("11:40 photo");
    expect(photo.primary.id).toBe("elena");
    expect(photo.clueId).toBe("deck-photo");

    const entry = plan("11:42 entry");
    expect(entry.primary.id).toBe("marcus");
    expect(entry.clueId).toBe("admin-token");
  });

  it("does not default to the first suspect on a no-match line", () => {
    const result = plan("hello?");
    expect(result.primary.id).not.toBe("maya");
    expect(result.primary.id).toBe("devon");
    expect(result.reason).toMatch(/^rotation: /);
  });

  it("uses the airtime penalty to break a topical tie away from Maya", () => {
    // "storm" is on both Maya's and Elena's topic sheets. Without history
    // Maya wins on recency; after two recent Maya messages Elena leads.
    const result = plan("storm", {
      recentMessages: withRecentMayaMessages(2)
    });
    expect(result.primary.id).toBe("elena");
    expect(result.scores.maya).toBeLessThan(result.scores.elena);
  });

  it("lets a named address beat a sticky target", () => {
    const result = plan("Devon, did the storm wake you?", {
      targetId: "maya"
    });
    expect(result.primary.id).toBe("devon");
    expect(result.reason).toContain("named address: devon");
  });

  it("uses an explicit target when no one is named and no clue intent matches", () => {
    const result = plan("Did you sleep?", { targetId: "devon" });
    expect(result.primary.id).toBe("devon");
    expect(result.reason).toBe("target: devon");
    // Marcus owns "sleep" topically, but an explicit target still wins.
    expect(result.scores.marcus).toBeGreaterThan(result.scores.devon);
  });

  it("matches whole words, so clock and bargain do not open the lock/bar intents", () => {
    expect(
      matchIntent("clock", signalLostIntents, notebook, participants)
    ).toBeNull();
    expect(
      matchIntent("bargain", signalLostIntents, notebook, participants)
    ).toBeNull();

    const result = plan("What time is it on the clock?");
    expect(result.primary.id).not.toBe("marcus");
    expect(result.reason).toMatch(/^rotation: /);
    expect(result.scores.marcus).toBeLessThan(2);
  });

  it("detects evidence, empathy, pressure, and neutral tones", () => {
    expect(plan("Show me the audit.").tone).toBe("evidence");
    expect(
      plan("I understand. That must have been hard.").tone
    ).toBe("empathize");
    expect(plan("You're lying. Explain the 11:42 entry.").tone).toBe(
      "press"
    );
    expect(plan("hello?").tone).toBe("neutral");
  });

  it("opens a roll-call scene for the alibi intent", () => {
    const result = plan("Where were you at 11:30?");
    expect(result.intent?.id).toBe("alibi-roll-call");
    expect(result.mode).toBe("roll-call");
    expect(result.primary.id).toBe("devon");
    expect(result.rollCall?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(result.rollCall?.[0].id).toBe("devon");
    expect(
      new Set(result.rollCall?.map((responder) => responder.id)).size
    ).toBe(result.rollCall?.length);
  });

  it("strips the vocative before scoring and matching", () => {
    const addressed = parseAddress(
      "Ask Devon about the root audit",
      participants
    );
    expect(addressed?.responder.id).toBe("devon");
    expect(addressed?.text).toBe("about the root audit");
    expect(
      matchIntent(
        "Ask Devon about the root audit",
        signalLostIntents,
        notebook,
        participants
      )?.id
    ).toBe("root-audit");
  });

  it("accepts a contact as a responder and as a named addressee", () => {
    const result = plan("Priya, what did you hear?", {
      participants: [...participants, priya]
    });
    expect(result.primary.id).toBe("priya");
    expect(result.primary.kind).toBe("contact");
    expect(result.reason).toContain("named address: priya");
  });

  it("records a score for every participant", () => {
    const result = plan("Show me the root audit.");
    expect(Object.keys(result.scores).sort()).toEqual(
      participants.map((participant) => participant.id).sort()
    );
  });
});

describe("planRollCall", () => {
  it("orders the alibi room with the owner first and no duplicates", () => {
    const alibi = signalLostIntents.find(
      (intent) => intent.id === "alibi-roll-call"
    );
    expect(alibi).toBeTruthy();

    const order = planRollCall(alibi as Intent, participants);
    expect(order.length).toBeGreaterThanOrEqual(2);
    expect(order.length).toBeLessThanOrEqual(4);
    expect(order[0].id).toBe("devon");
    expect(new Set(order.map((responder) => responder.id)).size).toBe(
      order.length
    );
  });
});

describe("intent data integrity", () => {
  it("keeps every owner, clue, and next hop resolvable", () => {
    const responderIds = new Set([
      ...signalLostExpanded.suspects.map((suspect) => suspect.id),
      ...(signalLostExpanded.contacts ?? []).map((contact) => contact.id)
    ]);
    const clueIds = new Set(
      signalLostExpanded.clues.map((clue) => clue.id)
    );
    const intentIds = new Set(
      signalLostIntents.map((intent) => intent.id)
    );

    for (const intent of signalLostIntents) {
      expect(intent.aliases.length).toBeGreaterThan(0);
      expect(new Set(intent.aliases).size).toBe(intent.aliases.length);

      if (intent.ownerId) {
        expect(responderIds.has(intent.ownerId)).toBe(true);
      }
      if (intent.clueId) {
        expect(clueIds.has(intent.clueId)).toBe(true);
        expect(intent.ownerId).toBeTruthy();
      }
      for (const next of intent.next) {
        expect(intentIds.has(next) || clueIds.has(next)).toBe(true);
      }
    }

    const alibi = signalLostIntents.find(
      (intent) => intent.id === "alibi-roll-call"
    );
    expect(alibi?.rollCall).toBe(true);
    expect(alibi?.ownerId).toBe("devon");

    const accusation = signalLostIntents.find(
      (intent) => intent.id === "accusation"
    );
    expect(accusation?.ownerId).toBeNull();
  });

  it("gates an intent on a required group member when one is supplied", () => {
    const contactIntent: Intent = {
      id: "priya-call",
      label: "Ask Priya about the call",
      aliases: ["investor call"],
      ownerId: "priya",
      requiresGroupMember: "priya",
      next: []
    };

    expect(
      matchIntent("investor call", [contactIntent], notebook, participants)
    ).toBeNull();
    expect(
      matchIntent("investor call", [contactIntent], notebook, [
        ...participants,
        priya
      ])
    ).toBe(contactIntent);
  });
});

describe("scoreParticipant", () => {
  it("rewards topical ownership over an unrelated participant", () => {
    const maya = participants.find((participant) => participant.id === "maya");
    const devon = participants.find(
      (participant) => participant.id === "devon"
    );
    expect(maya).toBeTruthy();
    expect(devon).toBeTruthy();

    const base = {
      caseFile: signalLost,
      text: "cap table and dilution",
      recentMessages: groupMessages,
      participants
    };

    const mayaScore = scoreParticipant({
      ...base,
      participant: maya as Responder
    });
    const devonScore = scoreParticipant({
      ...base,
      participant: devon as Responder
    });

    expect(mayaScore).toBeGreaterThan(devonScore);
  });

  it("supports the positional form used by quick judge traces", () => {
    const maya = participants.find((participant) => participant.id === "maya");
    expect(maya).toBeTruthy();

    const score = scoreParticipant(
      maya as Responder,
      signalLost,
      "cap table",
      groupMessages,
      participants
    );
    expect(score).toBeGreaterThan(0);
  });
});
