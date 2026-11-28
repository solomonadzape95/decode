import { CONTACT_ADD_REACTIONS } from "./contacts";

/**
 * Presentation copy for the inbound contact card. Join lines and the initial
 * request list live in `contacts.ts`; this module only adapts them to the
 * shapes the UI consumes.
 */
export const CONTACT_REQUESTS: Record<
  string,
  {
    kicker: string;
    note: string;
    addLabel: string;
    dismissLabel: string;
  }
> = {
  priya: {
    kicker: "CONTACT REQUEST / 7:02 AM",
    note: "She has the Satcom bridge record. She won't send it in a DM.",
    addLabel: "ADD PRIYA TO THE GROUP",
    dismissLabel: "NOT NOW"
  },
  rosa: {
    kicker: "CONTACT REQUEST / 7:06 AM",
    note: "She has the tab and remembers the recruiter.",
    addLabel: "ADD ROSA TO THE GROUP",
    dismissLabel: "NOT NOW"
  }
};

/**
 * UI-shaped view of the authored join reactions. The copy stays in
 * `contacts.ts`; this only renames `line` to the `text` field the contact
 * flow components consume.
 */
export const JOIN_REACTIONS: Record<
  string,
  { suspectId: string; text: string }[]
> = Object.fromEntries(
  Object.entries(CONTACT_ADD_REACTIONS).map(([contactId, reactions]) => [
    contactId,
    reactions.map(({ suspectId, line }) => ({ suspectId, text: line }))
  ])
);

/** Discovery gates for the request cards. `boot` means visible at boot. */
export const CONTACT_TRIGGERS: Record<string, string[]> = {
  priya: ["boot"],
  rosa: ["bar-receipt"]
};
