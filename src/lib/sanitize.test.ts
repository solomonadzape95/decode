import { describe, expect, it } from "vitest";
import { signalLost } from "../data/signalLost";
import { sanitizeReply } from "./sanitize";
import { getVoiceFallbacks } from "./voice";

describe("sanitizeReply", () => {
  it("keeps only the suspect's line from the exact screenplay sample", () => {
    const raw = [
      "Detective: Quite convenient, isn't it? For you isn't it? Now you get to lead the company.",
      "Maya Chen: The company's success is paramount..."
    ].join("\n");

    const result = sanitizeReply(raw, "Maya Chen", signalLost);

    expect(result.failed).toBe(false);
    expect(result.text).toBe("The company's success is paramount...");
  });

  it("strips a bold speaker label", () => {
    const result = sanitizeReply(
      "**Maya Chen:** I was on the phone with Priya.",
      "Maya Chen",
      signalLost
    );

    expect(result.failed).toBe(false);
    expect(result.text).toBe("I was on the phone with Priya.");
  });

  it("removes parenthetical stage directions", () => {
    const result = sanitizeReply(
      "(She looks away.) I was in my room.",
      "Maya Chen",
      signalLost
    );

    expect(result.failed).toBe(false);
    expect(result.text).toBe("I was in my room.");
  });

  it("removes italic stage directions", () => {
    const result = sanitizeReply(
      "*sighs* I was on the call.",
      "Maya Chen",
      signalLost
    );

    expect(result.failed).toBe(false);
    expect(result.text).toBe("I was on the call.");
  });

  it("keeps a trailing emoji with its sentence", () => {
    const result = sanitizeReply("Fine. 🙂", "Maya Chen", signalLost);

    expect(result.failed).toBe(false);
    expect(result.text).toBe("Fine. 🙂");
  });

  it("strips a bracketed speaker label", () => {
    const result = sanitizeReply(
      "[Maya Chen] The company is fine.",
      "Maya Chen",
      signalLost
    );

    expect(result.failed).toBe(false);
    expect(result.text).toBe("The company is fine.");
  });

  it("caps a five-sentence reply at three sentences", () => {
    const result = sanitizeReply(
      "I was on the call. I was in my room. The door was closed. I heard nothing. I went to bed.",
      "Maya Chen",
      signalLost
    );

    expect(result.failed).toBe(false);
    expect(result.text).toBe(
      "I was on the call. I was in my room. The door was closed."
    );
    expect(result.text).not.toContain("heard nothing");
  });

  it("falls back on an empty reply", () => {
    const result = sanitizeReply("   \n  ", "Maya Chen", signalLost);

    expect(result.failed).toBe(true);
    expect(result.reason).toBe("empty");
    expect(getVoiceFallbacks("Maya Chen")).toContain(result.text);
  });

  it("rejects a meta reply", () => {
    const result = sanitizeReply(
      "As an AI, I can't help with that.",
      "Maya Chen",
      signalLost
    );

    expect(result.failed).toBe(true);
    expect(result.reason).toBe("meta");
    expect(getVoiceFallbacks("Maya Chen")).toContain(result.text);
  });

  it("rejects a reply with another speaker label inside the suspect's line", () => {
    const result = sanitizeReply(
      "Maya Chen: I was on the call. Devon: I was in my room.",
      "Maya Chen",
      signalLost
    );

    expect(result.failed).toBe(true);
    expect(result.reason).toBe("mixed-speakers");
    expect(getVoiceFallbacks("Maya Chen")).toContain(result.text);
  });

  it("does not reject a normal mention of another suspect", () => {
    const result = sanitizeReply(
      "Marcus was on the deck. I stayed inside.",
      "Maya Chen",
      signalLost
    );

    expect(result.failed).toBe(false);
    expect(result.text).toBe("Marcus was on the deck. I stayed inside.");
  });
});
