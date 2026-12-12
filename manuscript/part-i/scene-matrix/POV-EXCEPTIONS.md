# POV Exception Register — Third-Person-Limited Review

**Purpose:** record actual or possible access shifts in SRC-067–096, and distinguish them from dialogue, reported instructions and observed decisions. A keyword match is a review signal only; it is not a POV verdict.

## Confirmed / high-confidence access leaks

| Source / scene | Declared working focalizer | Competing access | Finding | Recommended correction direction |
|---|---|---|---|---|
| SRC-075, Scene IX — “A child's arithmetic” | Mira | “Evin thought about that.” | **Confirmed likely breach.** The surrounding passage remains with Mira: she carries bowls, watches Evin work, answers Evin's questions and experiences her own response. The sentence explicitly reports Evin's unspoken mental activity. | Replace the interior statement with an observable pause or action by Evin, or let Evin verbalise the thought. Keep Mira's perception as the scene's access boundary. |
| SRC-095, Scene XXXVII — “The old winter returns” | Edda | “Talla thought about that while she carried the lantern back.” | **Minor but direct access leak.** Edda's memory, present observations and dialogue govern the scene; the final sentence briefly states Talla's private thought without making it observable to Edda. | Render Talla's response externally (silence, pause, changed grip on the lantern, a question, or another visible action) without claiming what she thinks. |

Neither source has been rewritten in this audit branch. These are recorded as surgical correction targets; preserve all events, consequences and character relationships when the source is corrected.

## Reviewed markers that are not, by themselves, POV breaches

| Source / scene | Marker | Why the scene can remain in its working focalizer |
|---|---|---|
| SRC-069, XXI | Edras “wanted” to reopen the gate | Lysa observes Edras lifting the bar and contradicts the reopening; his stated/observable intention is available to her. No unreported Edras thought is established. |
| SRC-070, VI / VIII / XXIII / XXXVIII | Heddel or Orm “wanted” a signature, meeting or fee | Keld hears their messages, proposals and arguments directly. Their demands are spoken, recorded or visibly acted upon; the text does not require entry into their private minds. |
| SRC-072, XL | Whether Orm “knew” the man had left | Deren explicitly says he has no evidence that Orm knew. This is Deren's stated evidentiary limit, not narrator access to Orm. |
| SRC-073, VII / X / XV / XXI | Harl's requested total/rota and Rell's labour request | The intentions are conveyed through a clerk's statement, a work request or direct office discussion available to Aven. A request being attributed to a character is not the same as an unspoken thought. |
| SRC-077, XVIII | Evin “wanted to know” whether she could remain at school | Evin asks the question directly to Ressa. Her desire is conveyed in speech; Ressa remains the focalizer. |
| SRC-082, XXXII | Nessa asks whether Aven “thought” she made the right choice | The line is Nessa's spoken question. It does not state what Aven privately thinks; Aven answers that she cannot judge the harvest. Nessa remains the focalizer. |
| SRC-086, V / XXXIX / XLIX | Edran “wanted” readiness or “decided” on a reserve | Sivren is present in the command-room discussions and reads the draft; the instruction/decision is communicated through the meeting. The scenes do not require unobservable private access to Edran. |
| SRC-086, XXXVII | Hesta “wanted” to use the damp beans quickly | The kitchen has reported the spoiled sack and Hesta's concern is observable; the sentence's exact source of knowledge should still be checked before final sign-off. **Context-attribution review remains open**, not a confirmed breach. |
| SRC-087, XXV | Calven “wanted” the cart's exact load and dimensions | Calven gives the road/inspection requirement to Edran during a direct exchange. This is reportable instruction, not private access. |
| SRC-089, XXI / XXIII | Mara “wanted” a recommendation; Ordan “wanted” route/bridge information | Mara's request is made to Calven; Ordan's questions are carried in his messenger's request. Both are mediated by speech or a document. |
| SRC-089, XXV | Halen “believed” the amount would be lower | Halen is making a wage complaint to Calven and supplies his hours; the wording appears to summarise his claim. **Check attribution in final read**, but current evidence does not establish an unmediated POV switch. |
| SRC-090, IV / XXXVII | Tavin “remembered” the receipt terms; Dena “remembered” the day | Both memories are recounted as testimony to Ordan during the petition review. Ordan records what they say; the scenes need not enter their private minds. |
| SRC-095, VII / XLIII | Teren's request; Talla's question about extension payment | Teren's request is delivered in a written note by Jalen; Talla's desire is expressed as a direct question to Edda. Both remain accessible to Edda. |
| SRC-096, XX / XXIV / XLII | Harl “wanted” agenda priority, a signature format or a grain estimate | These are requests in office meetings and planning documents. Aven hears or reads them and responds within her remit; no private Harl viewpoint is established. |

## Review methodology and limits

- The first-pass scan searched scene bodies for named-character cognition verbs and compared them with the authored title focalizer.
- The scan deliberately over-flags reported intention, speech and documentary evidence. The examples above demonstrate why a word match is not proof.
- A scene is in breach only where narration supplies a thought, memory, perception or private knowledge that the established focalizer could not observe, hear or reasonably infer.
- Absence of a keyword match is not proof of consistent POV. Pronoun-level access, free indirect discourse, unattributed emotional claims and knowledge unavailable to the focalizer still require a full read.
- This register is a targeted exception review, not certification of every scene in SRC-067–096. The remaining scenes must still pass the same scene-level test.
- SRC-001–066 remain provisionally mapped and require scene-by-scene focalizer adjudication; their matrix rows are not final POV rulings.

## Required correction order

1. Correct SRC-075 Scene IX and SRC-095 Scene XXXVII without changing event outcomes or chronology.
2. Confirm the context attribution in SRC-086 Scene XXXVII and SRC-089 Scene XXV.
3. Perform a full narrative-access pass on every other SRC-067–096 scene, including scenes with no lexical markers.
4. Apply the same standard to every scene candidate in SRC-001–066.
5. Only then lock the chapter-level focalizer groups.
