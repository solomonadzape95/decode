# DECODE — three-minute demo path (v2, six-character case)

> Record at 1920×1080 in Chrome desktop. Prep the laptop before recording:
> run the Nano probe, open the case once, and let the local model finish.
> If the local model is not ready, skip the Wi-Fi-off beat and do not label
> a cloud fallback as local. The video can be longer than three minutes; edit
> it down afterward.

## The one-sentence pitch

> DECODE is a hybrid-AI murder mystery. The suspect interviews run on this
> machine; the voice notes and the verdict come from the cloud. Turn the
> Wi-Fi off and the interrogation keeps going.

## 0:00–0:12 — Cold open

**Screen:** landing page over the cabin photograph. `DECODE` wordmark, one-line
premise, `ENTER THE CASE`.

**Voiceover:**

> A startup offsite. A storm. A dead CEO at the bottom of the deck stairs.
> Four people still inside, and no road out. The interviews run on this
> machine. The cloud writes the voice notes and judges the case.

Press **ENTER THE CASE** → open **SIGNAL LOST** → choose **Medium** →
**START CASE**.

## 0:12–0:28 — The room is already alive

**Screen:** `#offsite-weekend`. Four openers, the lock log, and a **CONTACT
REQUEST — PRIYA RAMAN** card at the top.

Point at the request card. Read the note:

> She has the Satcom bridge record. She won't send it in a DM.

Click **ADD PRIYA TO THE GROUP**.

**Voiceover:**

> The room is a group chat, not a form. Priya is the lead investor. She was on
> the call with Maya when Julian died. She won't hand over the record in a
> private chat — you have to put her in the room, on the record.

## 0:28–0:48 — Priya joins; the record lands

**Screen:** `PRIYA RAMAN ADDED TO #OFFSITE-WEEKEND`, her intro, the join
reactions, then the `INVESTOR CALL LOG` exhibit card.

**Voiceover:**

> Adding her changes the room. Maya has to explain the call in front of
> everyone. Marcus has to explain the review. The log pins to the case board.
> The call ran from 11:30:04 to 11:51:12. Maya was on the line.

## 0:48–1:10 — Roll call, multiple voices

Ask the room:

> **Where were you all at 11:30?**

**Screen:** Devon, Maya, Marcus, and Elena answer in sequence, each with their
own typing delay and bubble shape. Point at the `TO: ROOM` chip.

**Voiceover:**

> One question, four people. Devon jokes. Maya gives exact times. Marcus
> explains the bridge. Elena describes the room instead of herself. The
> director decides who answers and who reacts — the model performs the voice.

## 1:10–1:30 — The board memo

Ask Maya:

> **What does the board memo do to Marcus?**

**Screen:** Maya's in-voice answer, the `SERIES A CAP TABLE` exhibit, Marcus's
reaction: "That annex was confidential."

**Voiceover:**

> The cap table is the motive. Annex B terminates Marcus for cause and claws
> back 220,000 unvested shares. Maya hands it over because she wants Marcus's
> lie on the record.

## 1:30–1:48 — The two-minute trick

Ask Maya:

> **Show me the root audit. Who rewrote the lock event?**

**Screen:** the `ADMIN TOKEN AUDIT`, event 8841, the `11:40:58 → 11:42:03`
rewrite, actor `marcus → unknown`, method `phone → inside_release`.

**Voiceover:**

> The front-end log says the back door opened from inside at 11:42. The root
> audit says Marcus's token rewrote the real 11:40:58 return. That is the lie
> the case turns on.

## 1:48–2:04 — Devon's red herring

Target Devon, then ask:

> **Devon, where were you when Julian went outside?**

**Screen:** Devon cracks, the `HOLLOW PINE TAB` lands, the receipt time
`11:26`, and Devon's deleted message: *"the Hollow Pine? never heard of it,
boss."*

**Voiceover:**

> Devon lied. He was downhill with a recruiter. The tab proves the lie and
> clears him for the murder window. A fair red herring.

## 2:04–2:18 — Elena's photo

Ask Elena:

> **Elena, the 11:40 photo.**

**Screen:** the deck photo. Julian at the north rail. Marcus's reflection in
the glass. Timestamp `11:40:12`.

**Voiceover:**

> The photo predates the 11:42 door event Marcus says proves he was inside.
> Photo plus audit. Two independent records, one hole.

## 2:18–2:30 — Wi-Fi off (only on a verified local model)

Turn Wi-Fi off. Ask Marcus:

> **You said you were asleep. Explain the 11:40 photo.**

**Screen:** the banner changes to `FIELD`. Marcus answers on-device. Point at
the route row: `ON-DEVICE · NANO · 1.x s`.

**Voiceover:**

> Still local. Still in character. The suspect is in the room; the cloud is
> not.

Turn Wi-Fi back on.

> **Contingency:** if the Prompt API/model is not available, skip this beat.
> Do not fake the `ON_DEVICE` stamp. Show the Judge Mode PROOF tab instead and
> explain the fallback honestly.

## 2:30–2:42 — The voice note

Open the evidence viewer and play Elena's whispered note or Maya's 7:01 note.

**Voiceover:**

> The cloud wrote the voice note once. The device performs it forever. That's
> the hybrid contract in one object.

## 2:42–3:05 — Accuse and verdict

Press **PRESENT CASE**. Select:

- **Marcus Vale**
- **Equity clawback / termination for cause**
- **Shoved at the top of the deck stairs**
- **Elena's 11:40 photo**, **lock bridge root audit**, **cap table**,
  **Priya's investor call log**
- **11:40 PM — Julian was on the deck before the 11:42 inside release**

Closing statement: connect the photo at 11:40:12, the 11:40:58 re-entry,
the 11:41:07 rewrite to 11:42:03, the 11:38:41 token auth, and Annex B.
Press **SEAL & TRANSMIT**.

**Screen:** `CASE CLOSED`, the logic score, what the player got right, the true
timeline.

## 3:05–3:15 — The receipts

Open the **Signal Log**. Point at the local/cloud split and the session totals.
If `?judge=1` is enabled, flash the **Judge Mode → PROOF** tab for two seconds.

**Voiceover:**

> Every turn is stamped with the route that actually ran, and the latency.
> The device did the interviews. The cloud wrote the audio and judged the case.
> That's DECODE.

## Shot list for the edit

1. Landing wordmark and premise.
2. Case detail: cast, difficulty, START CASE.
3. Group openers + Priya contact request.
4. ADD PRIYA → join reactions → call log pins.
5. "Where were you all at 11:30?" → four voices.
6. Cap table + Marcus reaction.
7. Root audit + the 11:40:58 → 11:42:03 rewrite.
8. Devon's bar tab + deleted message.
9. Elena's 11:40 photo.
10. Wi-Fi off + Marcus on-device (if verified).
11. Voice note.
12. Accusation + CASE CLOSED.
13. Signal Log / Judge Mode PROOF.

## What not to show

- Do not show the accusation form with a contact in the suspect list; contacts
  are witnesses, not suspects.
- Do not show a `CLOUD` reply while claiming it is on-device.
- Do not show the case board's spoiler tab before the accusation.
- Do not show a dead air gap longer than 1.5 seconds; cut it in the edit.
