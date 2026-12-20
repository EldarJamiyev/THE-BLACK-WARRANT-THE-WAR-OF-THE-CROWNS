import fs from "node:fs";
import { evaluateDialogueRuns, DIALOGUE_CASES } from "../game/dialogue-evaluation.js";
const args = process.argv.slice(2);
if (args.length !== 2 || args[0] !== "--input") {
  process.stderr.write("Usage: npm run dialogue:evaluate -- --input captured-runs.json\nCases: " + Object.keys(DIALOGUE_CASES).join(", ") + "\n");
  process.exitCode = 1;
} else {
  const runs = JSON.parse(fs.readFileSync(args[1], "utf8"));
  process.stdout.write(JSON.stringify(evaluateDialogueRuns(runs), null, 2) + "\n");
}
