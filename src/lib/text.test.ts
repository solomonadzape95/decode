import { describe, expect, it } from "vitest";
import { splitReply } from "./text";

describe("splitReply", () => {
  it("keeps a short reply as one bubble", () => {
    expect(splitReply("I was in the gym. I already told you.")).toEqual([
      "I was in the gym. I already told you."
    ]);
  });

  it("splits two long sentences into two bubbles", () => {
    const text =
      "The elevator log puts your key card on the third floor at 3:01. Your gym alibi cannot survive the timestamp in the backup.";
    expect(splitReply(text)).toHaveLength(2);
  });

  it("caps a long reply at three bubbles", () => {
    const text = [
      "The elevator log has your key card on the third floor at 3:01.",
      "It recorded the return trip at 3:07, seven minutes later.",
      "The gym is on the ground floor and you never signed in there.",
      "Ray was alive when I left him in the evidence room that night.",
      "I want to see the union representative before I answer anything else."
    ].join(" ");
    expect(splitReply(text).length).toBeLessThanOrEqual(3);
  });

  it("strips authored bullet prefixes", () => {
    const result = splitReply(
      "- The logger was down because of the storm surge. - I never left the front desk that night."
    );
    expect(result.join(" ")).not.toContain("- ");
  });

  it("returns no bubbles for empty text", () => {
    expect(splitReply("   \n  ")).toEqual([]);
  });

  it("does not create empty bubbles around an internal quote period", () => {
    const result = splitReply(
      'He said "stop." Then he walked out. The desk log still shows the time.'
    );
    expect(result.every((bubble) => bubble.trim().length > 0)).toBe(true);
  });

  it("keeps the authored guard deflection as one bubble", () => {
    expect(
      splitReply("I don't know what you're talking about. I want to see the union rep.")
    ).toEqual(["I don't know what you're talking about. I want to see the union rep."]);
  });
});
