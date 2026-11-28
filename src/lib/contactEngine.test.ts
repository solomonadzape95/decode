import { describe, expect, it } from "vitest";
import type { Responder } from "../types";
import { signalLostContacts } from "../data/contacts";
import { signalLostContactClues } from "../data/contactClues";
import { signalLost } from "../data/signalLost";
import { signalLostExpanded } from "../data/signalLostExpanded";
import { signalLostIntents } from "../data/intents";
import { DELETED_MESSAGES } from "../data/roomLife";
import {
  canUnlockClue,
  createInitialNotebook,
  discover,
  getClaim,
  getContact,
  getPerson,
  guardReply
} from "./engine";
import { planTurn, resolveResponder } from "./director";

const notebook = createInitialNotebook(signalLostExpanded);
const priya = getContact(signalLostContacts, "priya");
const rosa = getContact(signalLostContacts, "rosa");

if (!priya || !rosa) throw new Error("contact fixtures missing");

const groupOptions = {
  channel: "group" as const,
  groupMemberIds: ["priya"],
  contactStates: { priya: "group" as const }
};

describe("Signal Lost contacts", () => {
  it("ships Priya and Rosa as valid responders, never as suspects", () => {
    expect(signalLostContacts.map((contact) => contact.id)).toEqual([
      "priya",
      "rosa"
    ]);
    expect(signalLostExpanded.suspects.map((suspect) => suspect.id)).not.toContain(
      "priya"
    );
    expect(signalLostExpanded.suspects.map((suspect) => suspect.id)).not.toContain(
      "rosa"
    );

    const responders: Responder[] = signalLostContacts;
    expect(responders).toHaveLength(2);
    for (const contact of signalLostContacts) {
      expect(contact.kind).toBe("contact");
      expect(contact.opener).toBeTruthy();
      expect(contact.groupAddPrompt).toBeTruthy();
      expect(contact.groupReactions.length).toBeGreaterThanOrEqual(3);
      expect(contact.groupReactions.length).toBeLessThanOrEqual(5);
      expect(contact.claims.length).toBeGreaterThan(0);
      expect(contact.clueIds.length).toBeGreaterThan(0);
      expect(contact.domains.length).toBeGreaterThan(0);
      expect(contact.publicFacts.length).toBeGreaterThan(0);
    }

    expect(resolveResponder(priya, signalLostExpanded).kind).toBe("contact");
    expect(getPerson(signalLostExpanded, signalLostContacts, "priya")?.name).toBe(
      "Priya Raman"
    );
    expect(getPerson(signalLostExpanded, signalLostContacts, "maya")?.name).toBe(
      "Maya Chen"
    );
  });

  it("builds the canonical 12-exhibit, 6-character case without touching the truth", () => {
    expect(signalLostExpanded.suspects).toHaveLength(4);
    expect(signalLostExpanded.contacts).toHaveLength(2);
    expect(signalLostExpanded.clues).toHaveLength(12);
    expect(signalLostExpanded.truth.killerId).toBe("marcus");
    expect(signalLostExpanded.truth).toEqual(signalLost.truth);
    expect(signalLostExpanded.requiredEvidence).toEqual(["investor-call-log"]);

    expect(signalLostContactClues.map((clue) => clue.exhibit)).toEqual([
      "EXHIBIT 9",
      "EXHIBIT 10",
      "EXHIBIT 11",
      "EXHIBIT 12"
    ]);

    const clueIds = signalLostExpanded.clues.map((clue) => clue.id);
    expect(new Set(clueIds).size).toBe(clueIds.length);

    const claimIds = new Set([
      ...signalLostExpanded.suspects.flatMap((suspect) =>
        suspect.claims.map((claim) => claim.id)
      ),
      ...signalLostContacts.flatMap((contact) =>
        contact.claims.map((claim) => claim.id)
      )
    ]);
    const clueIdSet = new Set(clueIds);
    for (const contradiction of signalLostExpanded.contradictions) {
      expect(claimIds.has(contradiction.claimA)).toBe(true);
      if (contradiction.claimB) {
        expect(claimIds.has(contradiction.claimB)).toBe(true);
      }
      if (contradiction.clueId) {
        expect(clueIdSet.has(contradiction.clueId)).toBe(true);
      }
    }

    const responderIds = new Set([
      ...signalLostExpanded.suspects.map((suspect) => suspect.id),
      ...signalLostContacts.map((contact) => contact.id)
    ]);

    for (const contact of signalLostContacts) {
      for (const clueId of contact.clueIds) {
        expect(clueIdSet.has(clueId)).toBe(true);
      }
    }

    for (const clue of signalLostExpanded.clues) {
      if (clue.presentTo) expect(responderIds.has(clue.presentTo)).toBe(true);
      if (clue.groupReaction) {
        expect(responderIds.has(clue.groupReaction.suspectId)).toBe(true);
      }
      if (clue.unlock.contactId) {
        expect(signalLostContacts.map((contact) => contact.id)).toContain(
          clue.unlock.contactId
        );
      }
    }
  });

  it("does not seed contact exhibits for free", () => {
    for (const clue of signalLostContactClues) {
      expect(notebook.clues).not.toContain(clue.id);
    }
  });

  it("guards a contact name as a killer claim", () => {
    expect(guardReply("Priya killed Julian.", signalLostExpanded).failed).toBe(
      true
    );
    expect(guardReply("I was on the call with her.", signalLostExpanded).failed).toBe(
      false
    );
  });

  it("routes the call-log intent to Priya as primary", () => {
    const plan = planTurn({
      caseFile: signalLostExpanded,
      participants: [...signalLostExpanded.suspects, priya],
      text: "call log",
      targetId: null,
      notebook,
      recentMessages: [],
      intents: signalLostIntents
    });

    expect(plan.intent?.id).toBe("ask-priya-call");
    expect(plan.primary.id).toBe("priya");
    expect(plan.primary.kind).toBe("contact");
    expect(plan.clueId).toBe("investor-call-log");
  });
});

describe("contact discovery gate", () => {
  it("exposes the same gate as a predicate for the UI force path", () => {
    const callLog = signalLostExpanded.clues.find(
      (clue) => clue.id === "investor-call-log"
    );
    expect(callLog).toBeTruthy();
    if (!callLog) return;

    expect(
      canUnlockClue(
        callLog,
        "priya",
        "call log",
        "I was on the bridge.",
        signalLostContacts,
        groupOptions
      )
    ).toBe(true);
    expect(
      canUnlockClue(
        callLog,
        "priya",
        "call log",
        "I was on the bridge.",
        signalLostContacts,
        {
          channel: "private",
          contactStates: { priya: "group" }
        }
      )
    ).toBe(false);
    expect(
      canUnlockClue(
        callLog,
        "maya",
        "call log",
        "I was on the bridge.",
        signalLostContacts,
        groupOptions
      )
    ).toBe(false);
  });

  it("unlocks the bridge record only when Priya is in the group", () => {
    const inGroup = discover(
      signalLostExpanded,
      notebook,
      "priya",
      "What did you hear on the call?",
      "I was on the Satcom bridge with Maya from 11:30 to 11:51. The record has a sound at 11:40:31.",
      signalLostContacts,
      groupOptions
    );
    expect(inGroup.clues).toContain("investor-call-log");
    expect(inGroup.claims).toContain("priya-call");

    const derivedMembership = discover(
      signalLostExpanded,
      notebook,
      "priya",
      "What did you hear on the call?",
      "I was on the Satcom bridge with Maya from 11:30 to 11:51.",
      signalLostContacts,
      { channel: "group", contactStates: { priya: "group" } }
    );
    expect(derivedMembership.clues).toContain("investor-call-log");

    const noMembership = discover(
      signalLostExpanded,
      notebook,
      "priya",
      "What did you hear on the call?",
      "I was on the Satcom bridge with Maya from 11:30 to 11:51.",
      signalLostContacts,
      {
        channel: "group",
        groupMemberIds: [],
        contactStates: { priya: "dm" }
      }
    );
    expect(noMembership.clues).not.toContain("investor-call-log");

    const dm = discover(
      signalLostExpanded,
      notebook,
      "priya",
      "Send me the call log.",
      "I don't send bridge records into a private chat.",
      signalLostContacts,
      {
        channel: "private",
        groupMemberIds: ["priya"],
        contactStates: { priya: "group" }
      }
    );
    expect(dm.clues).not.toContain("investor-call-log");

    const noContacts = discover(
      signalLostExpanded,
      notebook,
      "priya",
      "What did you hear on the call?",
      "I was on the Satcom bridge with Maya from 11:30 to 11:51.",
      [],
      groupOptions
    );
    expect(noContacts.clues).not.toContain("investor-call-log");
  });

  it("never lets a contact unlock a suspect clue or a suspect unlock a contact clue", () => {
    const priyaOnAudit = discover(
      signalLostExpanded,
      notebook,
      "priya",
      "Show me the root audit and the admin token.",
      "The admin token audit shows the token rewrote the event.",
      signalLostContacts,
      groupOptions
    );
    expect(priyaOnAudit.clues).not.toContain("admin-token");

    const mayaOnCallLog = discover(
      signalLostExpanded,
      notebook,
      "maya",
      "What does the call log say?",
      "The bridge record says 11:30 to 11:51.",
      signalLostContacts,
      groupOptions
    );
    expect(mayaOnCallLog.clues).not.toContain("investor-call-log");
  });

  it("lets Rosa send the tab and the recruiter card in a DM once accepted", () => {
    const accepted = {
      channel: "private" as const,
      contactStates: { rosa: "dm" as const }
    };

    const tab = discover(
      signalLostExpanded,
      notebook,
      "rosa",
      "Can you send me the tab?",
      "yeah hon, he paid at 11:26. I have the tab.",
      signalLostContacts,
      accepted
    );
    expect(tab.clues).toContain("hollow-pine-tab");
    expect(tab.claims).toContain("rosa-tab");

    const card = discover(
      signalLostExpanded,
      notebook,
      "rosa",
      "Who was the recruiter?",
      "Cassidy Wren. Vantage Talent. Green folder.",
      signalLostContacts,
      accepted
    );
    expect(card.clues).toContain("recruiter-card");

    const pending = discover(
      signalLostExpanded,
      notebook,
      "rosa",
      "Can you send me the tab?",
      "yeah hon, he paid at 11:26. I have the tab.",
      signalLostContacts,
      {
        channel: "private",
        contactStates: { rosa: "request" }
      }
    );
    expect(pending.clues).not.toContain("hollow-pine-tab");
  });

  it("keeps private contact claims off the group board", () => {
    const result = discover(
      signalLostExpanded,
      notebook,
      "priya",
      "What did you hear on the call?",
      "At 11:40:31 there is a sound. I told Maya it was wind.",
      signalLostContacts,
      groupOptions
    );
    expect(result.clues).toContain("investor-call-log");
    expect(result.claims).not.toContain("priya-sound");
  });

  it("turns the recovered call log into Maya's contradiction", () => {
    const seeded = {
      ...notebook,
      clues: [...notebook.clues, "investor-call-log"],
      claims: ["maya-call"]
    };
    const result = discover(
      signalLostExpanded,
      seeded,
      "maya",
      "The call was clean, right?",
      "I was on the phone. I didn't hear anything.",
      signalLostContacts,
      groupOptions
    );
    expect(result.contradictions).toContain("contradiction-maya-sound");
  });

  it("resolves a contact's claim by id", () => {
    const found = getClaim(signalLostExpanded, "priya-call", signalLostContacts);
    expect(found).not.toBeNull();
    expect(found && "contact" in found ? found.contact.id : null).toBe("priya");
  });
});

describe("contact deleted-message beats", () => {
  it("keeps Priya's and Rosa's slips recoverable and ordered", () => {
    const priyaDelete = DELETED_MESSAGES.find(
      (beat) => beat.id === "priya-fire-monday-delete"
    );
    expect(priyaDelete?.suspectId).toBe("priya");
    expect(priyaDelete?.thread ?? "group").toBe("group");
    expect(priyaDelete?.recoverWithClueId).toBe("investor-call-log");
    expect(priyaDelete?.deleteAfterMs ?? 0).toBeGreaterThan(
      priyaDelete?.delayMs ?? 0
    );

    const rosaDelete = DELETED_MESSAGES.find(
      (beat) => beat.id === "rosa-cash-delete"
    );
    expect(rosaDelete?.suspectId).toBe("rosa");
    expect(rosaDelete?.thread).toBe("private");
    expect(rosaDelete?.recoverWithClueId).toBe("recruiter-card");
    expect(rosaDelete?.deleteAfterMs ?? 0).toBeGreaterThan(
      rosaDelete?.delayMs ?? 0
    );
  });
});
