import test from "node:test";
import assert from "node:assert/strict";
import { validateCharacterChapters } from "../scripts/validate-character-chapters.mjs";

test("completed character chapters are registered, single-viewpoint and at least 10,001 words", () => {
  const result = validateCharacterChapters();
  const chapters = new Map(result.chapters.map((chapter) => [chapter.file, chapter]));

  assert.equal(result.chapter_count, 3);
  assert.equal(result.minimum_words, 10001);
  assert.equal(result.all_chapters_meet_minimum, true);
  assert.deepEqual([...chapters.keys()].sort(), [
    "01-aliya-the-rose-against-the-black-stone.md",
    "02-serella-the-keeper-of-the-register.md",
    "03-eldar-the-weight-of-the-black-stone.md"
  ]);

  assert.equal(chapters.get("01-aliya-the-rose-against-the-black-stone.md").viewpoint, "Aliya Jamiyeva");
  assert.equal(chapters.get("01-aliya-the-rose-against-the-black-stone.md").words, 10029);
  assert.equal(chapters.get("02-serella-the-keeper-of-the-register.md").viewpoint, "Serella Garamov");
  assert.equal(chapters.get("02-serella-the-keeper-of-the-register.md").words, 13235);
  assert.equal(chapters.get("03-eldar-the-weight-of-the-black-stone.md").viewpoint, "Eldar Garamov");
  assert.equal(chapters.get("03-eldar-the-weight-of-the-black-stone.md").words, 15591);
});
