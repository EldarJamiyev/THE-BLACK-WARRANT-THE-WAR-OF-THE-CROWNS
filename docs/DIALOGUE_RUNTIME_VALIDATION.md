# Dialogue runtime validation

The dialogue runtime shares history and identity between the proxy and direct provider paths. The saved NPC record holds the current room and a conservative personal boundary. Room updates require a requested destination, a co-located participant and an explicit acceptance. The room record is dialogue context; it does not move the strategic-map entity.

## Checks

Run npm test for the deterministic regression suite. The dialogue tests exercise the actual server prompt, Eveline and Darian canon, room transitions, refusal persistence, preview isolation and wording selection.

Regeneration previews are read-only. Selecting wording updates the existing transcript entry without applying another turn. Replies with recorded actions or boundaries are locked against rewording. The game does not yet support arbitrary rollback of committed world actions.

## Comparing captured models

Run npm run dialogue:evaluate -- --input captured-runs.json. Supply a JSON array of records with model, caseId and turns. Each turn has a reply. Optional humanScore is 1 to 5, latencyMs is the total elapsed time and cost is the total in your chosen currency. Cases are listed by running the command without arguments.

Use identical prompts and campaign seeds for each model. Include a family discussion with Eveline, a room change followed by a mundane question, a refusal followed by a repeated request, and a diplomatic dispatch. Have reviewers score voice and naturalness without model names. The evaluator detects only a small set of explicit contradictions and repeated openings. It cannot establish overall quality or consent compliance. No provider calls are made by the evaluator.

## Remaining limits

Concept-based retrieval supplements keyword matching without an embedding service. Natural-language intent and continuity checks remain conservative heuristics. Independent NPC initiative uses existing goals and activity context. General physical-action simulation, semantic embeddings and a blinded live-provider comparison remain future work. Review real play sessions before selecting a default model.
