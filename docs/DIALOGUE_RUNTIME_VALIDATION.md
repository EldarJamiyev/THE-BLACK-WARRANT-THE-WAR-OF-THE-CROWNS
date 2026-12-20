# Dialogue runtime validation

## Spatial state

Dialogue spaces are saved under livingRealm.dialogueSpaces by settlement. Actors have rooms and postures. Routes connect the audience chamber, hall, study, courtyard and private chambers. A player can use Do to move, sit, stand, kneel, pick up or set down a listed portable object. An accepted invitation moves both participants. A separated NPC cannot continue an in-person conversation until the player returns. NPC posture and object proposals are checked against the same space. The Silver Envoy’s seal starts in her possession. Scene events are bounded and revisioned, and conflicting writes are rejected.

This is a discrete dialogue-space simulation. The room graph is an abstract staging convention, not a surveyed floor plan. It does not simulate continuous collision, animation, time-of-day travel or settlement-wide physics. Strategic travel remains in logistics.

## Memory

Memory retrieval combines lexical scoring with local distributional embeddings. A small authored domain corpus trains deterministic PPMI word vectors with random projection and subword features. Cosine similarity contributes to ranking. Per-character vector caches are versioned and bounded. Existing knowledge checks run before memories are embedded. Recent archive entries are searched in addition to indexed matches. This is a compact domain model and does not provide the generality of a pretrained neural embedding model.

## Mature dialogue

AI Settings includes an Allow mature adult consensual dialogue option, enabled by default. It controls prompt guidance. Age, known kinship, explicit coercion and recorded refusals retain conservative checks. Provider policies and availability still apply. Physical intimacy is never executed as a spatial action.

## Live comparison

Run node scripts/compare-dialogue-live.mjs --live --output <directory> to compare the two configured Groq models. The script sends synthetic prompts only, uses up to eight requests, and can incur provider charges. It writes review.json with randomized aliases and key.json with model identities and timing. Give reviewers only review.json until they have scored the replies. No fallback model is accepted as a successful run.

The December 2026 comparison completed both cases and all eight turns for both models. Both produced the correct Darian age. Both invented a prior discussion in the room-transition case. The runtime now handles a recall request with no prior topic deterministically. The sample is too small to establish an overall winner or elite conversational quality. Human blind review and longer sessions remain necessary.

An earlier OpenRouter attempt hit a daily free-model rate limit. Separate Gemini and Mistral attempts did not complete. The Groq comparison was run independently. Captured review files remain in the requested workspace output directory.

Use npm run dialogue:evaluate -- --input captured-runs.json for deterministic checks on captured runs. Supply model, caseId and turns with reply fields. Optional humanScore, latencyMs and cost are reported separately. The evaluator detects explicit age and room contradictions and repeated openings. It cannot replace human assessment.

## Regression checks

Run npm test, npm run lint, npm run verify:3d, npm run release:check and npm run build. Tests cover scene routes, possession, separation, save/load, embedding similarity, history, refusal persistence and preview isolation.

## Conversational style

All live provider paths share guidance for short spoken sentences, contractions, idioms and relationship-appropriate register. Formal profile examples are characterization guidance. Adult discussions of sex should not trigger automatic lectures or refusals. A limited cleanup removes a generic civility warning from neutral adult discussion while preserving explicit refusals. The offline engine has concise everyday replies and no longer quotes hidden thoughts in its generic personal-dialogue branch.

The live large-model sample produced two replies before a rate limit. Its second reply added an unnecessary civility warning, which motivated the targeted cleanup. The smaller Groq model was rate-limited and the Gemini attempt timed out. Offline play passed the casual greeting and neutral discussion checks. Live style quality still needs broader review after provider capacity returns.

For a short live sample run node scripts/play-dialogue-live.mjs --live --large --short --output <file>. Provider requests may incur charges.
## Agency and response quality

Adult eligibility checks use canonical age and kinship records. Eligibility and relationship scores never grant consent. Recorded refusals are scoped to the requested activity and campaign day. Expiration returns the decision to undecided. Existing saves without scope or day retain their conservative refusal until updated.

Live responses are checked for explicit provider refusals, empty output and substantial repeated openings. A character's brief refusal remains valid. Provider refusals are reported without automatically switching models. The player can change models in AI Settings. Regeneration previews do not commit additional turns.

Offline authored responses are exempt from repetition rejection because their deterministic variants may intentionally share wording. Live quality checks are conservative and cannot prove literary quality. Test with the opt-in live dialogue script and review the transcript manually.
