import type { CaseFile, Contact } from "../types";
import { signalLost } from "./signalLost";
import {
  signalLostContactClues,
  signalLostContactContradictions
} from "./contactClues";
import { signalLostContacts } from "./contacts";

/**
 * The canonical six-character, twelve-exhibit build.
 *
 * The truth object is the original: Marcus still killed Julian, the motive and
 * method are unchanged, and the original four exhibits remain the conviction.
 * The bridge record is a procedural requirement, not a replacement for the
 * photo or the admin audit.
 */
export const signalLostExpanded: CaseFile = {
  ...signalLost,
  contacts: signalLostContacts,
  clues: [...signalLost.clues, ...signalLostContactClues],
  contradictions: [
    ...signalLost.contradictions,
    ...signalLostContactContradictions
  ],
  requiredEvidence: ["investor-call-log"],
  verdictRubric:
    "Return CASE CLOSED only if the accused is Marcus Vale, the motive is the board memo / termination for cause / equity clawback (motive-equity), the method is a shove at the top of the deck stairs (method-stairs), the evidence includes deck-photo and admin-token, the evidence includes investor-call-log (Priya Raman's Satcom bridge record), the evidence includes at least one of cap-table or deleted-slack, the player selects timeline-correct (11:40 PM), and the closing statement connects the 11:40 photo, the rewritten 11:42 door event, the 11:40:31 impact on the bridge record, and the board memo. If investor-call-log is missing, return CHARGES DISMISSED with headline 'THE ALIBI WAS NEVER VERIFIED' even if the photo and audit are correct. If the player recovered investor-call-log but did not cite it, return CHARGES DISMISSED with headline 'THE RECORD WAS ON THE TABLE.' If the player cites investor-call-log but omits deck-photo or admin-token, return CHARGES DISMISSED; the bridge record proves Maya's alibi, not Marcus's guilt. If the player cites the call log but the closing statement never mentions the alibi or the 11:40:31 impact, return CASE CLOSED with a 5-point logic-score penalty and a missed note. Return WRONG SUSPECT for anyone other than Marcus. If the accused is Maya and the call log is in evidence, explicitly use it to clear her. Reward logic that explains why Devon's receipt/tab and Maya's cap-table anger are red herrings without treating them as exculpatory for Marcus. Penalize claims the truth sheet does not support. logicScore 0–100: 20 for the accused, 15 for motive, 15 for method, 20 for key evidence (photo + audit), 10 for the alibi record, 10 for timeline, 10 for closing-statement logic.",
  captainBriefing:
    "You're the remote Ops Lead for Halcyon. The cabin's smart lock is the only witness that can't lie. Unless someone with admin access made it. Four people are still inside, the road is gone, and the Series A close is Monday. Maya says she was on the phone with the lead investor. The investor has the bridge record and won't send it in a DM. Start with the lock log, then ask who had a reason to rewrite it. And who can prove where everyone else was.",
  linesOfInquiry: [
    ...signalLost.linesOfInquiry,
    "Maya says she was on the phone with Priya Raman from 11:30 to 11:51. Priya has the bridge record. She won't send it in a DM.",
    "Devon says he was in his room. Rosa Alvarez poured his drinks. She remembers the tab, the recruiter, and the time he left.",
    "The bridge record catches a sound at 11:40:31. Elena's photo is timestamped 11:40:12. The 11:42 door entry is ninety-two seconds late.",
    "Marcus's token rewrote the door event. The investor's record and the bartender's tab close the other alibis."
  ]
};

/** Contacts are external witnesses; they are never accusation targets. */
export function getContactsForCase(caseId: string): Contact[] {
  return caseId === signalLostExpanded.id || caseId === "signal-lost-expanded"
    ? signalLostContacts
    : [];
}

export { signalLostContacts };
