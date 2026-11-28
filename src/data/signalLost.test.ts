import { describe, expect, it } from "vitest";
import type { Accusation } from "../types";
import { deadAir } from "./caseDeadAir";
import { signalLost } from "./signalLost";
import {
  createInitialNotebook,
  createInitialThreads,
  discover,
  guardReply,
  routeGroupQuestion
} from "../lib/engine";
import { formatCaseClock } from "../lib/format";
import { mockVerdict } from "../lib/mock";

describe("Signal Lost case pack", () => {
  it("has the production shape the messenger and case board expect", () => {
    expect(signalLost.id).toBe("signal-lost");
    expect(signalLost.groupName).toBe("#offsite-weekend");
    expect(signalLost.clockStart).toBe("7:00 AM");
    expect(signalLost.initialThreadId).toBe("group");
    expect(signalLost.suspects).toHaveLength(4);
    expect(signalLost.clues.length).toBeGreaterThanOrEqual(6);
    expect(signalLost.clues.length).toBeLessThanOrEqual(8);
    expect(signalLost.truth.killerId).toBe("marcus");
  });

  it("resolves every suspect, clue, claim, and contradiction reference", () => {
    const suspectIds = new Set(signalLost.suspects.map((suspect) => suspect.id));
    const claimIds = new Set(
      signalLost.suspects.flatMap((suspect) =>
        suspect.claims.map((claim) => claim.id)
      )
    );
    const clueIds = new Set(signalLost.clues.map((clue) => clue.id));

    expect(suspectIds.has(signalLost.truth.killerId)).toBe(true);

    for (const suspect of signalLost.suspects) {
      expect(suspect.name).toBeTruthy();
      expect(suspect.role).toBeTruthy();
      expect(suspect.sheet.coverStory).toBeTruthy();
      expect(suspect.sheet.actualNight).toBeTruthy();
      expect(suspect.sheet.hiding).toBeTruthy();
      expect(suspect.sheet.pressureReaction).toBeTruthy();
      expect(suspect.openingLine).toBeTruthy();
      expect(suspect.groupOpeningLine).toBeTruthy();
      expect(suspect.claims.length).toBeGreaterThan(0);
      expect(clueIds.has(suspect.sheet.crackClueId)).toBe(true);
      for (const claim of suspect.claims) {
        expect(claim.text).toBeTruthy();
        expect(claim.topicKeywords.length).toBeGreaterThan(0);
      }
    }

    for (const clue of signalLost.clues) {
      expect(clue.label).toBeTruthy();
      if (clue.unlock.suspectId) {
        expect(suspectIds.has(clue.unlock.suspectId)).toBe(true);
      }
      if (clue.presentTo) {
        expect(suspectIds.has(clue.presentTo)).toBe(true);
      }
      if (clue.groupReaction) {
        expect(suspectIds.has(clue.groupReaction.suspectId)).toBe(true);
      }
      if (clue.artifact) {
        expect(clue.artifact.title).toBeTruthy();
        if (clue.artifact.kind === "csv") {
          expect(clue.artifact.rows?.length ?? 0).toBeGreaterThan(1);
        }
        if (clue.artifact.kind === "document") {
          expect(
            (clue.artifact.paragraphs?.length ?? 0) +
              (clue.artifact.rows?.length ?? 0)
          ).toBeGreaterThan(0);
        }
        if (clue.artifact.kind === "photo") {
          expect(clue.artifact.image).toBeTruthy();
        }
      }
    }

    for (const contradiction of signalLost.contradictions) {
      expect(claimIds.has(contradiction.claimA)).toBe(true);
      if (contradiction.claimB) {
        expect(claimIds.has(contradiction.claimB)).toBe(true);
      }
      if (contradiction.clueId) {
        expect(clueIds.has(contradiction.clueId)).toBe(true);
      }
    }

    for (const id of signalLost.truth.keyEvidence) {
      expect(clueIds.has(id)).toBe(true);
    }
  });

  it("ships the two voice notes plus Elena's whispered photo note", () => {
    const voices = signalLost.clues.filter((clue) => clue.voice);
    expect(voices.map((clue) => clue.id).sort()).toEqual([
      "deck-photo",
      "julian-voicemail",
      "maya-note"
    ]);
    for (const clue of voices) {
      expect(clue.voice?.script).toBeTruthy();
      expect(clue.voice?.speaker).toBeTruthy();
    }
  });

  it("has four timeline options with exactly one authored truth", () => {
    const options = signalLost.timelineOptions ?? [];
    expect(options).toHaveLength(4);
    expect(options.filter((option) => option.id === "timeline-correct")).toHaveLength(1);
    expect(options.find((option) => option.id === "timeline-correct")?.label).toContain(
      "11:40 PM"
    );
  });

  it("requires both the photo and the admin audit for the key contradiction", () => {
    const key = signalLost.contradictions.find(
      (contradiction) => contradiction.id === "contradiction-marcus-key"
    );
    expect(key?.clueId).toBe("deck-photo");

    const tokenClaim = signalLost.suspects
      .flatMap((suspect) => suspect.claims)
      .find((claim) => claim.id === key?.claimA);
    expect(tokenClaim).toBeTruthy();
    expect(
      tokenClaim?.topicKeywords.some(
        (keyword) => keyword.includes("token") || keyword.includes("audit")
      )
    ).toBe(true);

    // With the admin audit but no photo, the synthesis contradiction cannot
    // land. With the photo, it does. This is the "two documents" requirement.
    const notebook = createInitialNotebook(signalLost);
    const auditOnly = {
      ...notebook,
      clues: [...notebook.clues, "admin-token"],
      claims: ["marcus-token"]
    };
    const withoutPhoto = discover(
      signalLost,
      auditOnly,
      "marcus",
      "Admin token audit",
      "My token only synced the clock."
    );
    expect(withoutPhoto.contradictions).not.toContain("contradiction-marcus-key");

    const withPhoto = {
      ...auditOnly,
      clues: [...auditOnly.clues, "deck-photo"]
    };
    const withPhotoResult = discover(
      signalLost,
      withPhoto,
      "marcus",
      "Admin token audit",
      "My token only synced the clock."
    );
    expect(withPhotoResult.contradictions).toContain("contradiction-marcus-key");
  });

  it("supports the intended two-suspect, two-document solution path", () => {
    let notebook = createInitialNotebook(signalLost);
    const take = (
      suspectId: string,
      playerText: string,
      replyText: string
    ): void => {
      const discovery = discover(
        signalLost,
        notebook,
        suspectId,
        playerText,
        replyText
      );
      notebook = {
        ...notebook,
        clues: [...notebook.clues, ...discovery.clues],
        claims: [...notebook.claims, ...discovery.claims],
        contradictions: [...notebook.contradictions, ...discovery.contradictions]
      };
    };

    take(
      "maya",
      "What's in the cap table?",
      "Julian was diluting me. The cap table was not fine."
    );
    expect(notebook.clues).toContain("cap-table");
    expect(notebook.contradictions).toContain("contradiction-maya-dilution");

    take(
      "maya",
      "What did Marcus delete on Slack?",
      "I pulled the archive. Marcus deleted the message."
    );
    expect(notebook.clues).toContain("deleted-slack");

    take(
      "maya",
      "Pull the admin token root audit.",
      "The audit shows Marcus's token. He rewrote the event."
    );
    expect(notebook.clues).toContain("admin-token");

    take(
      "devon",
      "Where were you? Your room?",
      "I was in my room from 10:30. I never left the cabin."
    );
    take(
      "devon",
      "Were you at the bar?",
      "Okay. The bar receipt is mine. A recruiter from Vantage."
    );
    expect(notebook.clues).toContain("bar-receipt");
    expect(notebook.contradictions).toContain("contradiction-devon-alibi");

    take(
      "devon",
      "Did Julian leave a voicemail?",
      "He left a voicemail at 11:36. I missed the call."
    );
    expect(notebook.clues).toContain("julian-voicemail");

    take(
      "elena",
      "The photo at 11:40 — what's in the glass?",
      "I took a photo at 11:40. Marcus is in the reflection."
    );
    expect(notebook.clues).toContain("deck-photo");

    take(
      "marcus",
      "Admin token audit",
      "The 11:42 entry is real. My token only synced the clock."
    );
    expect(notebook.claims).toContain("marcus-token");
    expect(notebook.contradictions).toContain("contradiction-marcus-key");
    expect(notebook.clues).toContain("admin-token");
    expect(notebook.clues).toContain("deck-photo");
  });

  it("seeds all four group openers and the system events", () => {
    const threads = createInitialThreads(signalLost);
    const group = threads.find((thread) => thread.kind === "group");
    expect(group).toBeTruthy();

    const openerTexts = new Set(
      group?.messages
        .filter((message) => message.role === "suspect")
        .map((message) => message.text)
    );
    for (const suspect of signalLost.suspects) {
      expect(openerTexts.has(suspect.groupOpeningLine)).toBe(true);
    }
    expect(
      group?.messages.some((message) => message.text.includes("7:00 AM"))
    ).toBe(true);
    expect(
      group?.messages.some((message) => message.text.includes("#OFFSITE-WEEKEND"))
    ).toBe(true);
    expect(
      group?.messages.some((message) => message.text.includes("JULIAN ASHFORD"))
    ).toBe(true);
  });

  it("starts with the free lock log and Maya's note, and routes an unlabelled group question to the first suspect", () => {
    const notebook = createInitialNotebook(signalLost);
    expect(notebook.clues).toEqual(["smartlock-log", "maya-note"]);
    expect(routeGroupQuestion(signalLost, "hello?", null).id).toBe(
      signalLost.suspects[0].id
    );
  });

  it("formats the case clock from the authored start and stays backward compatible", () => {
    const base = 1_000_000;
    expect(formatCaseClock(base, base, "7:00 AM")).toBe("7:00 AM");
    expect(formatCaseClock(base + 60_000, base, "7:00 AM")).toBe("7:01 AM");
    expect(formatCaseClock(base, base)).toBe("3:24 AM");
    expect(formatCaseClock(base + 60_000, base, "11:30 PM")).toBe("11:31 PM");
    expect(formatCaseClock(base, base, "12:00 AM")).toBe("12:00 AM");
  });

  it("guards case-specific killer leaks without carrying Dead Air names", () => {
    expect(guardReply("Marcus killed Julian.", signalLost).failed).toBe(true);
    expect(guardReply("Marcus pushed Julian down the stairs.", signalLost).failed).toBe(
      true
    );
    expect(guardReply("Julian is dead because of me.", signalLost).failed).toBe(true);
    expect(guardReply("I was asleep.", signalLost).failed).toBe(false);
    // "Mara" is not part of Signal Lost's cast; the guard must not carry the
    // old Dead Air name list into a different case.
    expect(guardReply("Mara killed him.", signalLost).failed).toBe(false);
  });

  it("keeps the Dead Air fallback playable with the generic engine and mock", () => {
    const verdict = mockVerdict(
      deadAir,
      {
        suspectId: "mara",
        motiveId: "silence",
        methodId: "seal",
        evidenceIds: ["elevator-log", "ledger", "voice-memo"],
        closingStatement:
          "Mara was in the evidence room when Mercer died. The elevator log puts her on the third floor, and the ledger with her initials shows why she wanted him silent."
      },
      1
    );
    expect(verdict.outcome).toBe("CASE CLOSED");
    // The guard now derives names and victim titles from the case itself.
    expect(guardReply("Mara killed Mercer.", deadAir).failed).toBe(true);
    expect(guardReply("I was in the gym.", deadAir).failed).toBe(false);
    // The group fallback is the case's first suspect, not a hardcoded "eli".
    expect(routeGroupQuestion(deadAir, "hello", null).id).toBe("mara");
  });

  it("awards a closed case only for the full, cross-referenced solution", () => {
    const closing =
      "Marcus was already on the deck in Elena's 11:40 photo. The admin audit shows his token rewrote the real 11:40:58 door event to 11:42:03, so the anonymous inside release cannot be the killer leaving. The cap table annex and deleted Slack message show Julian was about to fire him and claw back his shares.";
    const correct: Accusation = {
      suspectId: "marcus",
      motiveId: "motive-equity",
      methodId: "method-stairs",
      evidenceIds: ["deck-photo", "admin-token", "cap-table"],
      timelineChoice: "timeline-correct",
      closingStatement: closing
    };

    const verdict = mockVerdict(signalLost, correct, 1);
    expect(verdict.outcome).toBe("CASE CLOSED");
    expect(verdict.logicScore).toBe(100);
    expect(verdict.trueTimeline.length).toBe(signalLost.truth.timeline.length);

    const thin = mockVerdict(
      signalLost,
      {
        ...correct,
        evidenceIds: ["cap-table"],
        closingStatement: ""
      },
      1
    );
    expect(thin.outcome).toBe("CHARGES DISMISSED");
    expect(thin.logicScore).toBeLessThan(100);

    const wrong = mockVerdict(
      signalLost,
      {
        ...correct,
        suspectId: "maya",
        motiveId: "motive-dilution"
      },
      1
    );
    expect(wrong.outcome).toBe("WRONG SUSPECT");
  });
});
