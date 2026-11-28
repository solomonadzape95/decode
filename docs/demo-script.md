# Three-minute demo script — DECODE

> **Superseded by [`demo-script-v2.md`](demo-script-v2.md)** for the
> six-character build (Priya/Rosa, the compulsory call-log gate, the four-voice
> roll-call, and Judge Mode). Use v2 for recording. This file is kept for the
> original four-suspect flow.

Record at 1920×1080. Use Chrome on the demo laptop. Before recording:

- Run the Nano probe and confirm the local model is `available`.
- Run the app online once, open Signal Lost, and wait for the voice notes to
  finish caching. Replay one note to confirm offline playback.
- Keep a second browser tab on the public repo and one on the hosted URL.
- Use a clean browser profile with no bookmarks or extensions visible.
- Have the Wi-Fi toggle within reach. The demo should use real network loss.
- Set the case to **Medium** and leave it there. Difficulty is chosen before the
  case and locked for the run.

The labels below match the DECODE shell. If a label changes during final QA,
match the screen, not this script.

## 0:00–0:14 — Cold open

**Screen:** the landing page. The wordmark and one-line premise sit over the
cabin photograph, behind a solid black overlay. Grid, stripe, square buttons.

**Voiceover:**

> This is DECODE. A hybrid-AI murder mystery. The interviews run on this
> machine. The voice notes and the verdict come from the cloud. That split is
> the whole game.

Press **ENTER THE CASE**.

## 0:14–0:34 — The case archive

**Screen:** the case library. Signal Lost is available; The Gallery Heist and
Final Exam are locked. Open Signal Lost.

Point at the banner, the cast, and the details. Choose **Medium**. Press
**START CASE**.

> A startup offsite. A storm. A dead CEO at the bottom of the deck stairs. Four
> people still inside, and no road out.

## 0:34–0:58 — The group chat, on-device

**Screen:** the work desk, `#offsite-weekend`. The four openers are visible; the
smart-lock export and Maya's voice note are pinned. Point at the mode lamp and
the first `ON-DEVICE` stamp.

Ask Maya:

> **What does the board memo do to Marcus?**

Maya answers. The cap-table exhibit lands. Point at the stamp.

> Her sheet never leaves this laptop. The local model is doing the performance.
> No request, no token bill, no signal.

## 0:58–1:18 — The two-minute trick

Ask Maya:

> **Show me the root audit. Who rewrote the lock event?**

The admin audit lands. Open it. Point at event 8841:

`11:40:58 → 11:42:03`, actor `marcus → unknown`, method `phone →
inside_release`.

> The front-end log says the back door opened from inside at 11:42. The root
> audit says Marcus's token rewrote the real 11:40:58 return. That is the lie the
> case turns on.

## 1:18–1:34 — The red herring

Ask Devon:

> **Where were you when Julian went outside?**

He says his room. Ask about the bar, the receipt, or The Hollow Pine. The
receipt lands.

> Devon lied. He was downhill with a recruiter. The receipt proves the lie and
> clears him for the murder window. A fair red herring.

## 1:34–1:50 — The photo

Ask Elena about the photo, the 11:40 timestamp, or the reflection. If she
deflects, present the admin audit. The 11:40:12 photo lands.

> Julian at the north rail. Marcus's reflection in the glass behind him. The
> photo predates the door event Marcus says proves he was inside.

## 1:50–2:04 — The case board

Open **CASE FILE**. Show the drawer: **Clues / Timeline / People**. The photo and
the audit sit side by side; the key contradiction is marked in oxblood.

> Two independent documents, one hole: Marcus was outside before the timestamp
> he defends. The client found that contradiction deterministically. No model
> decided it.

Close the drawer.

## 2:04–2:14 — Turn the Wi-Fi off

Turn Wi-Fi off. The banner changes. In `#offsite-weekend`, ask Marcus:

> **You said you were asleep. Explain the 11:40 photo.**

Marcus answers on-device. Point at the `ON-DEVICE` stamp.

> Still local. Still in character. The suspect is in the room; the cloud is not.

Turn Wi-Fi back on. The banner clears.

## 2:14–2:26 — The voice note

Open the evidence viewer and play Elena's whispered photo note, or Maya's 7:01
AM note. It plays offline because it was synthesized by Gemini TTS while the
uplink was up and cached in IndexedDB.

> The cloud wrote the voice note once. The device performs it forever. That's the
> hybrid contract in one object.

## 2:26–2:50 — The accusation and the verdict

Press **PRESENT CASE**. Select:

- **Marcus Vale**
- **Equity clawback / termination for cause**
- **Shoved at the top of the deck stairs**
- **Elena's 11:40 photo**, **lock bridge root audit**, **cap table** (or the
  deleted Slack message)
- **11:40 PM — Julian was on the deck before the 11:42 inside release**

Write a closing statement that connects the photo, the 11:40:58 → 11:42:03
rewrite, and the board memo. Press **SEAL & TRANSMIT**.

The verdict report lands with `CASE CLOSED`, what you got right, what you
missed, and the true timeline.

> The cloud wrote the voice notes and judged the case. The device did the
> hundreds of turns in between. That's DECODE.

## 2:50–3:00 — Close

Show the Signal Log for two seconds: every call stamped `ON-DEVICE` or `CLOUD`.

**Voiceover:**

> DECODE. A murder mystery that keeps talking when the network doesn't. Built
> with Firebase AI Logic, Gemini Nano 4, Gemini TTS, and a lot of index cards.
> The repo and the hosted demo are below.

End on the wordmark and the repo URL.

## If something goes wrong

- **No on-device stamp:** the local model is not ready. Stop, restart the case,
  wait for the local model, and retry. Do not record a cloud-only take as
  “on-device.”
- **Voice note missing:** stay online for one minute after starting the case and
  wait for the notes to cache. Replay one before recording the offline beat.
- **Verdict call fails:** check the App Check debug token and the AI Logic
  setup. Do not fake the verdict.
- **App Check 403:** the token is not registered for this browser profile, or the
  hosted domain is not registered. Fix it before recording.
- **A cloud 429:** wait, then retry. The app backs off TTS requests; do not cut
  the take mid-sentence if the retry succeeds.

## Shot list for the edit

1. Landing wordmark and CTA.
2. Case library: available + locked cards.
3. Case detail: cast, difficulty, START CASE.
4. Group openers; Maya's on-device reply.
5. Cap table and root audit; the rewritten event.
6. Devon's receipt contradiction.
7. Elena's photo; the reflection.
8. Case board: key contradiction.
9. Wi-Fi off; Marcus replies on-device.
10. Voice note playing.
11. Case file and `CASE CLOSED`.
12. Signal Log and end card.
