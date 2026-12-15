import test from "node:test";
import assert from "node:assert/strict";
import { validateCharacterChapters } from "../scripts/validate-character-chapters.mjs";

test("completed character chapters are registered, single-viewpoint and at least 10,001 words", () => {
  const result = validateCharacterChapters();
  const chapters = new Map(result.chapters.map((chapter) => [chapter.file, chapter]));

  assert.equal(result.chapter_count, 8);
  assert.equal(result.minimum_words, 10001);
  assert.equal(result.all_chapters_meet_minimum, true);
  assert.deepEqual([...chapters.keys()].sort(), [
    "01-aliya-the-rose-against-the-black-stone.md",
    "02-serella-the-keeper-of-the-register.md",
    "03-eldar-the-weight-of-the-black-stone.md",
    "04-eldar-the-measure-of-what-remains.md",
    "05-cassian-the-silver-between-us.md",
    "06-isolde-the-lion-under-the-crown.md",
    "07-caelia-the-falcon-at-the-final-switchback.md",
    "08-severic-the-debt-of-silence.md"
  ]);

  const expected = [
    ["01-aliya-the-rose-against-the-black-stone.md", "Aliya Jamiyeva", 10029],
    ["02-serella-the-keeper-of-the-register.md", "Serella Garamov", 13235],
    ["03-eldar-the-weight-of-the-black-stone.md", "Eldar Garamov", 15591],
    ["04-eldar-the-measure-of-what-remains.md", "Eldar Garamov", 11433],
    ["05-cassian-the-silver-between-us.md", "Cassian Garamov", 10081],
    ["06-isolde-the-lion-under-the-crown.md", "Isolde Valemont", 10092],
    ["07-caelia-the-falcon-at-the-final-switchback.md", "Caelia Varden", 10049],
    ["08-severic-the-debt-of-silence.md", "Severic Nhal", 10102]
  ];

  for (const [file, viewpoint, words] of expected) {
    assert.equal(chapters.get(file).viewpoint, viewpoint);
    assert.equal(chapters.get(file).words, words);
  }

  assert.equal(
    result.chapters.filter((chapter) => [
      "04-eldar-the-measure-of-what-remains.md",
      "05-cassian-the-silver-between-us.md",
      "06-isolde-the-lion-under-the-crown.md",
      "07-caelia-the-falcon-at-the-final-switchback.md",
      "08-severic-the-debt-of-silence.md"
    ].includes(chapter.file)).reduce((sum, chapter) => sum + chapter.words, 0),
    51757
  );
});
