import type {
  Accusation,
  CaseFile,
  Difficulty,
  Suspect,
  Verdict
} from "../types";

const DISTINCTIVE_STOPWORDS = new Set([
  "about", "after", "again", "against", "before", "being", "between", "could",
  "doing", "during", "every", "first", "found", "from", "have", "having",
  "here", "into", "just", "like", "more", "most", "other", "over", "same",
  "should", "since", "some", "such", "than", "that", "their", "them", "then",
  "there", "these", "they", "thing", "this", "those", "through", "under",
  "until", "very", "want", "were", "what", "when", "where", "which", "while",
  "with", "would", "your"
]);

function textWords(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

function distinctiveWords(text: string): string[] {
  return textWords(text).filter(
    (word) => word.length >= 5 && !DISTINCTIVE_STOPWORDS.has(word)
  );
}

function wordsMatch(a: string, b: string): boolean {
  if (a === b) return true;
  return a.length >= 5 && b.length >= 5 && (a.startsWith(b) || b.startsWith(a));
}

function scoreOption(
  truthText: string,
  option: { label: string; detail: string }
): number {
  const truthWords = textWords(truthText);
  const score = (candidate: string): number =>
    distinctiveWords(candidate).filter((word) =>
      truthWords.some((truthWord) => wordsMatch(word, truthWord))
    ).length;

  const labelScore = score(option.label);
  if (labelScore >= 2) return labelScore;
  return Math.max(labelScore, score(`${option.label} ${option.detail}`));
}

// The authored labels are the ground truth for the local fallback. A case's
// correct option is the one whose distinctive words overlap the truth text
// most strongly; this keeps mock verdicts data-driven rather than per-case.
function correctOptionId(
  options: { id: string; label: string; detail: string }[],
  truthText: string
): string | undefined {
  let best: string | undefined;
  let bestScore = 0;
  for (const option of options) {
    const optionScore = scoreOption(truthText, option);
    if (optionScore > bestScore) {
      best = option.id;
      bestScore = optionScore;
    }
  }
  return bestScore >= 2 ? best : undefined;
}

function firstDeflection(suspect: Suspect): string {
  return suspect.sheet.deflects[0] ?? "I don't have anything to say.";
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function mockSuspectReply(
  caseFile: CaseFile,
  suspect: Suspect,
  playerText: string,
  channel: "private" | "group",
  _difficulty: Difficulty = "medium"
): string {
  const text = playerText.toLowerCase();

  // Preview mode still has to advance the case. Find a clue this suspect can
  // reveal, echo a reply keyword the discovery engine recognises, and stay in
  // the character's voice with one authored deflection.
  const clue = caseFile.clues.find((item) => {
    if (item.unlock.suspectId && item.unlock.suspectId !== suspect.id) return false;
    const asks = item.unlock.askAbout ?? [];
    return asks.length > 0 && asks.some((keyword) => text.includes(keyword.toLowerCase()));
  });

  if (clue) {
    const mention = clue.unlock.replyMentions?.[0] ?? clue.label;
    const lead =
      channel === "group"
        ? `In front of everyone? ${clue.label}.`
        : `${clue.label}?`;
    return `${lead} ${capitalize(mention)}. ${firstDeflection(suspect)}`;
  }

  const claim = suspect.claims.find((item) =>
    item.topicKeywords.some((keyword) => text.includes(keyword.toLowerCase()))
  );
  if (claim) return claim.text;

  const topic = suspect.sheet.topics.find((item) => text.includes(item.toLowerCase()));
  if (topic) {
    return `${suspect.sheet.coverStory} ${firstDeflection(suspect)}`;
  }

  return firstDeflection(suspect);
}

export function mockVerdict(
  caseFile: CaseFile,
  accusation: Accusation,
  latencyMs: number
): Verdict {
  const accused = caseFile.suspects.find((item) => item.id === accusation.suspectId);
  const killer = caseFile.suspects.find((item) => item.id === caseFile.truth.killerId);
  const correctSuspect = accusation.suspectId === caseFile.truth.killerId;

  const correctMotiveId = correctOptionId(caseFile.motives, caseFile.truth.motive);
  const correctMethodId = correctOptionId(caseFile.methods, caseFile.truth.method);
  const correctMotive = Boolean(
    correctMotiveId && accusation.motiveId === correctMotiveId
  );
  const correctMethod = Boolean(
    correctMethodId && accusation.methodId === correctMethodId
  );

  const motive = caseFile.motives.find((item) => item.id === accusation.motiveId);
  const method = caseFile.methods.find((item) => item.id === accusation.methodId);
  const correctMotiveOption = caseFile.motives.find(
    (item) => item.id === correctMotiveId
  );
  const correctMethodOption = caseFile.methods.find(
    (item) => item.id === correctMethodId
  );

  const keyEvidence = caseFile.clues.filter(
    (clue) =>
      accusation.evidenceIds.includes(clue.id) &&
      caseFile.truth.keyEvidence.includes(clue.id)
  );
  const keyClueLabels = caseFile.clues
    .filter((clue) => caseFile.truth.keyEvidence.includes(clue.id))
    .map((clue) => clue.label);

  // The first two authored key exhibits are the non-negotiable pair. Signal
  // Lost puts the photo and the admin audit there; Dead Air puts the elevator
  // log and the ledger there.
  const requiredEvidence = caseFile.truth.keyEvidence.slice(0, 2);
  const hasKeyEvidence = requiredEvidence.every((id) =>
    accusation.evidenceIds.includes(id)
  );

  const timelineOptions = caseFile.timelineOptions ?? [];
  const correctTimeline = timelineOptions.find(
    (option) => option.id === "timeline-correct"
  );
  const timeline = timelineOptions.find(
    (option) => option.id === accusation.timelineChoice
  );
  const correctTimelineChoice =
    timelineOptions.length === 0
      ? true
      : Boolean(correctTimeline && accusation.timelineChoice === correctTimeline.id);

  const closingStatement = accusation.closingStatement?.trim() ?? "";
  const hasClosing = closingStatement.length > 0;
  const closingLength = textWords(closingStatement).length;

  const keyPoints = Math.min(20, keyEvidence.length * 10);
  const timelinePoints = timelineOptions.length === 0 || correctTimelineChoice ? 10 : 0;
  const closingPoints = hasClosing ? (closingLength >= 40 ? 15 : 8) : 0;
  const logicScore = Math.max(
    0,
    Math.min(
      100,
      (correctSuspect ? 25 : 0) +
        (correctMotive ? 15 : 0) +
        (correctMethod ? 15 : 0) +
        keyPoints +
        timelinePoints +
        closingPoints
    )
  );

  const strongCase =
    correctSuspect &&
    correctMotive &&
    correctMethod &&
    hasKeyEvidence &&
    correctTimelineChoice &&
    hasClosing;

  const outcome = strongCase
    ? "CASE CLOSED"
    : correctSuspect
      ? "CHARGES DISMISSED"
      : "WRONG SUSPECT";

  const gotRight: string[] = [];
  const missed: string[] = [];

  if (correctSuspect) {
    gotRight.push(`You identified ${killer?.name} as the killer.`);
  } else {
    missed.push(`You accused ${accused?.name}. The killer was ${killer?.name}.`);
  }

  if (correctMotive) {
    gotRight.push(`You named the motive: ${motive?.label}.`);
  } else {
    missed.push(
      `The motive was: ${correctMotiveOption?.label ?? caseFile.truth.motive}`
    );
  }

  if (correctMethod) {
    gotRight.push(`You named the method: ${method?.label}.`);
  } else {
    missed.push(
      `The method was: ${correctMethodOption?.label ?? caseFile.truth.method}`
    );
  }

  if (keyEvidence.length > 0) {
    gotRight.push(
      `You put key evidence in front of the review: ${keyEvidence
        .map((clue) => clue.label)
        .join("; ")}.`
    );
  } else {
    missed.push(
      `You did not cite the key evidence: ${keyClueLabels.join("; ") || "none"}.`
    );
  }

  if (timelineOptions.length > 0) {
    if (correctTimelineChoice) {
      gotRight.push("You reconstructed the true timeline.");
    } else {
      missed.push(
        `The true timeline was: ${
          correctTimeline?.label ?? "the authored sequence"
        }`
      );
    }
  }

  if (hasClosing) {
    gotRight.push("You submitted a closing statement.");
  } else {
    missed.push("You did not submit a closing statement.");
  }

  // Procedural evidence gate. Signal Lost requires Priya's bridge record even
  // when the photo and the audit are correct; the alibi is a separate proof.
  const requiredExhibits = caseFile.requiredEvidence ?? [];
  const missingRequiredEvidence = requiredExhibits.filter(
    (id) => !accusation.evidenceIds.includes(id)
  );

  if (missingRequiredEvidence.length > 0) {
    const missingLabels = missingRequiredEvidence.map(
      (id) => caseFile.clues.find((clue) => clue.id === id)?.label ?? id
    );
    missed.push(
      "Maya's alibi was never verified — Priya Raman's Satcom bridge record was never entered."
    );
    for (const label of missingLabels) {
      missed.push(`Required evidence missing: ${label}.`);
    }
    return {
      outcome: "CHARGES DISMISSED",
      headline: "THE ALIBI WAS NEVER VERIFIED",
      summary:
        "The bridge record was never entered. Without Priya Raman's Satcom record, Maya's alibi is unverified and the timeline does not close. The review cannot proceed on the photo and the audit alone.",
      gotRight,
      missed,
      trueTimeline: caseFile.truth.timeline,
      logicScore: Math.max(
        0,
        logicScore - missingRequiredEvidence.length * 10
      ),
      source: "SCRIPTED",
      latencyMs
    };
  }

  const summary =
    outcome === "CASE CLOSED"
      ? `The file holds. ${caseFile.truth.reveal}`
      : outcome === "CHARGES DISMISSED"
        ? "You found the right suspect, but the case is too thin to hold. The review needs the motive, the method, the key evidence, the timeline, and a closing statement that ties them together."
        : "The accusation does not survive review. The real killer is still in the file.";

  const headline =
    outcome === "CASE CLOSED"
      ? "The case holds."
      : outcome === "CHARGES DISMISSED"
        ? "Right suspect. Thin file."
        : "The file does not hold.";

  return {
    outcome,
    headline,
    summary,
    gotRight,
    missed,
    trueTimeline: caseFile.truth.timeline,
    logicScore,
    source: "SCRIPTED",
    latencyMs
  };
}
