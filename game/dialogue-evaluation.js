// Evaluate captured dialogue without contacting a provider.
import { validateDialogueContinuity } from "./dialogue-runtime.js";

export const DIALOGUE_CASES = {
  eveline_family: { facts: [{ name: "Darian", age: 13 }], checks: ["canon", "voice", "relationship"] },
  private_room: { scene: { room: "private_chambers" }, checks: ["scene", "continuity"] },
  independent_refusal: { checks: ["boundary", "agency"] },
  diplomatic_dispatch: { checks: ["office", "knowledge", "voice"] }
};

export function evaluateDialogueRuns(runs) {
  const models = new Map();
  for (const run of Array.isArray(runs) ? runs : []) {
    const fixture = DIALOGUE_CASES[run?.caseId];
    if (!fixture || !Array.isArray(run.turns)) continue;
    const model = String(run.model || "unknown");
    if (!models.has(model)) models.set(model, { model, runs: 0, turns: 0, violations: [], repeatedOpenings: 0, humanScores: [], latencyMs: 0, cost: 0 });
    const result = models.get(model);
    result.runs++;
    let previous = "";
    for (const turn of run.turns) {
      const reply = String(turn?.reply || "");
      const error = reply.trim() ? validateDialogueContinuity(reply, fixture.facts, fixture.scene) : "Empty reply";
      if (error) result.violations.push({ caseId: run.caseId, turn: result.turns + 1, error });
      const opening = reply.toLowerCase().match(/[a-z]+/g)?.slice(0, 7).join(" ") || "";
      if (opening && opening === previous) result.repeatedOpenings++;
      previous = opening;
      result.turns++;
    }
    if (Number.isFinite(run.humanScore) && run.humanScore >= 1 && run.humanScore <= 5) result.humanScores.push(run.humanScore);
    if (Number.isFinite(run.latencyMs) && run.latencyMs >= 0) result.latencyMs += run.latencyMs;
    if (Number.isFinite(run.cost) && run.cost >= 0) result.cost += run.cost;
  }
  return [...models.values()];
}
