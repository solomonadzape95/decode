/**
 * Ambient room life and deleted-message beats for SIGNAL LOST.
 *
 * These lines are texture, not evidence. Nothing here introduces a fact the
 * case file does not already support, and nothing here advances the clue
 * graph. A deleted message is a visible hole, not a new document.
 */

export interface DeletedMessageSpec {
  id: string;
  /** Suspect or contact id. Contact deletions still use this field. */
  suspectId: string;
  text: string;
  /** Defaults to the group; Rosa's cash slip happens in her DM. */
  thread?: "group" | "private";
  trigger: { intentId?: string; clueId?: string; afterPlayerText?: string };
  delayMs: number;
  deleteAfterMs: number;
  recoverWithClueId?: string;
  recoveryText?: string;
  purpose: string;
}

/**
 * Both delays are offsets from the trigger: the message appears at `delayMs`
 * and flips to deleted at `deleteAfterMs`. Every beat keeps `deleteAfterMs`
 * greater than `delayMs`, so it also reads correctly if a consumer treats
 * `deleteAfterMs` as time-since-appearance.
 */
export const DELETED_MESSAGES: DeletedMessageSpec[] = [
  {
    id: "marcus-asleep-delete",
    suspectId: "marcus",
    text: "I was asleep the whole night.",
    trigger: { clueId: "deck-photo" },
    delayMs: 1000,
    deleteAfterMs: 4200,
    recoverWithClueId: "admin-token",
    recoveryText:
      "The root audit puts his token on the bridge at 11:38:41. He wasn't asleep.",
    purpose:
      "The clean denial he can't hold once the 11:40 photo is on the table. Deleting it is the first admission that the photo matters."
  },
  {
    id: "devon-hollow-pine-delete",
    suspectId: "devon",
    text: "the Hollow Pine? never heard of it, boss",
    trigger: { clueId: "bar-receipt" },
    delayMs: 700,
    deleteAfterMs: 2600,
    recoverWithClueId: "bar-receipt",
    recoveryText:
      "The receipt is in his jacket. Card ****4417, paid at 11:26.",
    purpose:
      "The lie he tries before the receipt is read. The delete is the sound of the bar stopping being a secret."
  },
  {
    id: "elena-saw-someone-delete",
    suspectId: "elena",
    text: "I saw someo—",
    trigger: { clueId: "deck-photo" },
    delayMs: 6000,
    deleteAfterMs: 8000,
    recoveryText: "Not recoverable. The hole is the clue.",
    purpose:
      "She almost says she saw someone. The missing word is the fear; the hole does more than the sentence would."
  },
  {
    id: "maya-annex-delete",
    suspectId: "maya",
    text: "I told Julian not to put that in writing.",
    trigger: { clueId: "cap-table" },
    delayMs: 1800,
    deleteAfterMs: 5000,
    recoverWithClueId: "cap-table",
    recoveryText:
      "Annex B is the thing she told him not to write down. It's in the board folder.",
    purpose:
      "She knew about Annex B before the murder. The delete is the first crack in 'Julian and I had an agreement.'"
  },
  {
    id: "priya-fire-monday-delete",
    suspectId: "priya",
    text: "Julian was going to fire him Monday.",
    thread: "group",
    trigger: { intentId: "add-priya" },
    delayMs: 500,
    deleteAfterMs: 8600,
    recoverWithClueId: "investor-call-log",
    recoveryText:
      "The bridge record has the same line at 11:37:31. She said it on the call, too.",
    purpose:
      "Control, not malice. She tries to own the reveal with a headline, then realizes the room will only believe the document. Deleting the conclusion is how she hands the room the record instead."
  },
  {
    id: "rosa-cash-delete",
    suspectId: "rosa",
    text: "okay so maybe I took a little cash to text her 😭",
    thread: "private",
    trigger: { afterPlayerText: "what aren't you telling me" },
    delayMs: 400,
    deleteAfterMs: 6400,
    recoverWithClueId: "recruiter-card",
    recoveryText:
      "Cassidy's card and the text thread show the $150 and the 11:18 tip.",
    purpose:
      "Shame and fear of losing the job. She over-shares, panics, and deletes the sentence that makes her look like a paid lookout."
  }
];

export const AMBIENT_LINES: Record<string, string[]> = {
  maya: [
    "The road is still under water. Sit down.",
    "There's coffee in the pantry. It's from last year. I checked.",
    "I need ten minutes of quiet. Please.",
    "Nobody goes outside alone. That's not a discussion."
  ],
  devon: [
    "okay who took the good mug. I'm not mad I just need a name",
    "there are nine kinds of tea in this cabinet and all of them are chamomile",
    "the storm sounds personally offended",
    "if anyone wants half a granola bar I have crumbs",
    "please somebody talk about literally anything else for five minutes"
  ],
  elena: [
    "the rain stopped for a second. it's already starting again.",
    "sorry. I moved the chair. the light was in my eyes.",
    "I can make tea. if anyone wants tea.",
    "does anyone else hear the fridge or is that just me",
    "I'm going to sit by the window. not— I'll be here."
  ],
  marcus: [
    "The satellite uplink is still up. The cell tower is not. That's the difference.",
    "Don't reset the router. It takes four minutes to reacquire the satellite.",
    "The thermostat is on a schedule. It will get warmer at eight.",
    "There are flashlights in the hall closet, second shelf.",
    "I'd prefer it if nobody touched the bridge console."
  ]
};
