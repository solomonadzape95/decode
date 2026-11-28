import { describe, expect, it } from "vitest";
import { CONTACT_ADD_REACTIONS, signalLostContacts } from "../data/contacts";
import {
  CONTACT_REQUESTS,
  CONTACT_TRIGGERS,
  JOIN_REACTIONS
} from "../data/contactFlow";
import { getContact } from "./engine";
import {
  contactToSuspect,
  getContactIntent,
  getContactReply
} from "./contactUi";

const priya = getContact(signalLostContacts, "priya");
const rosa = getContact(signalLostContacts, "rosa");

if (!priya || !rosa) throw new Error("contact fixtures missing");

const SUSPECT_IDS = ["maya", "marcus", "devon", "elena"];
const PRIYA_PRIVATE_LINES = priya.claims
  .filter((claim) => claim.privateOnly)
  .map((claim) => claim.text);

describe("contactToSuspect", () => {
  it("builds a valid Suspect shell without losing claims", () => {
    const suspect = contactToSuspect(priya);

    expect(suspect.id).toBe("priya");
    expect(suspect.name).toBe("Priya Raman");
    expect(suspect.role).toBe(priya.role);
    expect(suspect.age).toBe(priya.age);
    expect(suspect.initials).toBe("PR");
    expect(suspect.color).toBe(priya.color);
    expect(suspect.tagline).toBe(priya.tagline);
    expect(suspect.relationship).toBe(priya.role);
    expect(suspect.kind).toBe("contact");
    expect(suspect.publicFacts).toEqual(priya.publicFacts);
    expect(suspect.persona).toEqual(priya.persona);
    expect(suspect.claims.map((claim) => claim.id)).toEqual(
      priya.claims.map((claim) => claim.id)
    );
    expect(suspect.openingLine).toBe(priya.opener);
    expect(suspect.groupOpeningLine).toBe(priya.groupAddPrompt);

    expect(suspect.sheet.coverStory).toBe(priya.groupAddPrompt);
    expect(suspect.sheet.actualNight).toBe("");
    expect(suspect.sheet.hiding).toBe("");
    expect(suspect.sheet.knows).toEqual(priya.publicFacts);
    expect(suspect.sheet.deflects).toEqual(
      priya.claims.slice(0, 4).map((claim) => claim.text)
    );
    expect(suspect.sheet.pressureReaction).toBe(priya.persona.tell);
    expect(suspect.sheet.topics).toEqual(priya.domains);
    expect(suspect.sheet.crackClueId).toBe("investor-call-log");
    expect(suspect.sheet.crackReaction).toBe(priya.claims[0].text);
  });
});

describe("getContactReply", () => {
  it("returns Priya's call line for the 11:30 question", () => {
    const reply = getContactReply(
      priya,
      "what did you hear on the 11:30 call?",
      "group"
    );
    const callLine = priya.claims.find((claim) => claim.id === "priya-call");

    expect(callLine).toBeDefined();
    expect(reply).toBe(callLine?.text);
    expect(reply.toLowerCase()).toMatch(/call|bridge/);
    expect(reply).toMatch(/\d{1,2}:\d{2}/);
  });

  it("returns Rosa's tab line for the pour question", () => {
    const reply = getContactReply(rosa, "what did you pour Devon?", "group");
    const tabLine = rosa.claims.find((claim) => claim.id === "rosa-tab");

    expect(tabLine).toBeDefined();
    expect(reply).toBe(tabLine?.text);
    expect(reply.toLowerCase()).toMatch(/tab|11:18|11:26/);
  });

  it("returns Rosa's recruiter line for the recruiter question", () => {
    const reply = getContactReply(rosa, "who was the recruiter?", "group");
    const recruiterLine = rosa.claims.find(
      (claim) => claim.id === "rosa-recruiter"
    );

    expect(recruiterLine).toBeDefined();
    expect(reply).toBe(recruiterLine?.text);
  });

  it("keeps privateOnly claims out of group replies", () => {
    const reply = getContactReply(
      priya,
      "what did Julian say about Marcus?",
      "group"
    );

    expect(PRIYA_PRIVATE_LINES).not.toContain(reply);
    expect(reply).toBe(
      priya.claims.find((claim) => claim.id === "priya-memo")?.text
    );
  });

  it("surfaces a privateOnly claim in a DM", () => {
    const reply = getContactReply(
      priya,
      "what was the sound at 11:40?",
      "private"
    );

    expect(PRIYA_PRIVATE_LINES).toContain(reply);
    expect(reply).toBe(
      priya.claims.find((claim) => claim.id === "priya-sound")?.text
    );
  });

  it("uses Priya's DM refusal when asked to send the record", () => {
    const reply = getContactReply(priya, "send me the call log", "private");

    expect(reply).toBe(
      priya.claims.find((claim) => claim.id === "priya-refuse-dm")?.text
    );
  });

  it("falls back to the join line in the group and the opener in a DM", () => {
    expect(getContactReply(priya, "hello?", "group")).toBe(
      priya.groupAddPrompt
    );
    expect(getContactReply(priya, "hello?", "private")).toBe(priya.opener);
  });
});

describe("getContactIntent", () => {
  it("maps add and ask beats to their contact", () => {
    expect(getContactIntent("add-priya")).toBe("priya");
    expect(getContactIntent("ask-priya-call")).toBe("priya");
    expect(getContactIntent("priya-contact")).toBe("priya");
    expect(getContactIntent("vantage-file")).toBe("priya");
    expect(getContactIntent("add-rosa")).toBe("rosa");
    expect(getContactIntent("ask-rosa-tab")).toBe("rosa");
    expect(getContactIntent("rosa-contact")).toBe("rosa");
  });

  it("leaves suspect intents alone", () => {
    expect(getContactIntent("root-audit")).toBeUndefined();
    expect(getContactIntent("accusation")).toBeUndefined();
  });
});

describe("contact flow copy", () => {
  it("has at least two join reactions for each contact", () => {
    for (const contactId of ["priya", "rosa"]) {
      const reactions = JOIN_REACTIONS[contactId];

      expect(reactions).toBeDefined();
      expect(reactions.length).toBeGreaterThanOrEqual(2);
      for (const reaction of reactions) {
        expect(SUSPECT_IDS).toContain(reaction.suspectId);
        expect(reaction.text.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("adapts the authored join lines without forking them", () => {
    for (const [contactId, reactions] of Object.entries(
      CONTACT_ADD_REACTIONS
    )) {
      expect(JOIN_REACTIONS[contactId]).toEqual(
        reactions.map(({ suspectId, line }) => ({ suspectId, text: line }))
      );
    }
  });

  it("has request copy for both contacts", () => {
    for (const contactId of ["priya", "rosa"]) {
      const request = CONTACT_REQUESTS[contactId];

      expect(request.kicker).toContain("CONTACT REQUEST");
      expect(request.note.length).toBeGreaterThan(0);
      expect(request.addLabel).toContain("ADD");
      expect(request.dismissLabel).toBe("NOT NOW");
    }
  });

  it("gates Priya at boot and Rosa on the bar receipt", () => {
    expect(CONTACT_TRIGGERS.priya).toContain("boot");
    expect(CONTACT_TRIGGERS.rosa).toContain("bar-receipt");
  });
});
