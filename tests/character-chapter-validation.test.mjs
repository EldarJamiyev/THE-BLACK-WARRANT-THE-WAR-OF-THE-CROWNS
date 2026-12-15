import test from "node:test";
import assert from "node:assert/strict";
import { validateCharacterChapters } from "../scripts/validate-character-chapters.mjs";

test("completed character chapters are registered, single-viewpoint and at least 10,001 words", () => {
  const result = validateCharacterChapters();
  const chapters = new Map(result.chapters.map((chapter) => [chapter.file, chapter]));

  assert.equal(result.chapter_count, 19);
  assert.equal(result.minimum_words, 10001);
  assert.equal(result.all_chapters_meet_minimum, true);
  assert.deepEqual([...chapters.keys()].sort(), [
    "01-aliya-the-rose-against-the-black-stone.md",
    "02-serella-the-keeper-of-the-register.md",
    "03-eldar-the-weight-of-the-black-stone.md",
    "04-cassian-the-price-of-a-secret.md",
    "04-eldar-the-measure-of-what-remains.md",
    "05-cassian-the-silver-between-us.md",
    "06-isolde-the-lion-under-the-crown.md",
    "07-caelia-the-falcon-at-the-final-switchback.md",
    "08-severic-the-debt-of-silence.md",
    "09-odran-voss-the-cost-of-knowing.md",
    "10-aliya-the-authority-of-her-own-name.md",
    "11-lucien-veyne-the-human-measure.md",
    "12-darius-varkhan-the-iron-weight-of-order.md",
    "13-cedric-ravenshield-the-oath-that-must-think.md",
    "14-kael-draven-the-distance-between-charge-and-duty.md",
    "15-aldwin-crowe-the-memory-that-must-serve.md",
    "16-hadrik-stonehand-the-honest-weight-of-iron.md",
    "17-king-rovan-iii-the-crown-and-the-watch.md",
    "18-roderic-vael-the-measure-of-central-order.md"
  ]);

  const expected = [
    ["01-aliya-the-rose-against-the-black-stone.md", "Aliya Jamiyeva", 10029],
    ["02-serella-the-keeper-of-the-register.md", "Serella Garamov", 13235],
    ["03-eldar-the-weight-of-the-black-stone.md", "Eldar Garamov", 15591],
    ["04-cassian-the-price-of-a-secret.md", "Cassian Garamov", 15724],
    ["04-eldar-the-measure-of-what-remains.md", "Eldar Garamov", 11433],
    ["05-cassian-the-silver-between-us.md", "Cassian Garamov", 10081],
    ["06-isolde-the-lion-under-the-crown.md", "Isolde Valemont", 10092],
    ["07-caelia-the-falcon-at-the-final-switchback.md", "Caelia Varden", 10049],
    ["08-severic-the-debt-of-silence.md", "Severic Nhal", 10102],
    ["09-odran-voss-the-cost-of-knowing.md", "Odran Voss", 10500],
    ["10-aliya-the-authority-of-her-own-name.md", "Aliya Jamiyeva", 12371],
    ["11-lucien-veyne-the-human-measure.md", "Lucien Veyne", 10501],
    ["12-darius-varkhan-the-iron-weight-of-order.md", "Darius Varkhan", 21415],
    ["13-cedric-ravenshield-the-oath-that-must-think.md", "Cedric Ravenshield", 12057],
    ["14-kael-draven-the-distance-between-charge-and-duty.md", "Kael Draven", 10258],
    ["15-aldwin-crowe-the-memory-that-must-serve.md", "Aldwin Crowe", 11397],
    ["16-hadrik-stonehand-the-honest-weight-of-iron.md", "Hadrik Stonehand", 11452],
    ["17-king-rovan-iii-the-crown-and-the-watch.md", "King Rovan III", 11411],
    ["18-roderic-vael-the-measure-of-central-order.md", "Duke Roderic Vael", 17078]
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
