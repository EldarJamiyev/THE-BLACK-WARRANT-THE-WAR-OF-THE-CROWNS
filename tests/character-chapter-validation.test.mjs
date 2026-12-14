import test from "node:test";
import assert from "node:assert/strict";
import { validateCharacterChapters } from "../scripts/validate-character-chapters.mjs";

test("completed character chapters are registered, single-viewpoint and at least 10,001 words", () => {
  const result = validateCharacterChapters();
  assert.equal(result.chapter_count, 1);
  assert.equal(result.minimum_words, 10001);
  assert.equal(result.all_chapters_meet_minimum, true);
  assert.equal(result.chapters[0].file, "01-aliya-the-rose-against-the-black-stone.md");
  assert.equal(result.chapters[0].viewpoint, "Aliya Jamiyeva");
  assert.equal(result.chapters[0].words, 10029);
});
