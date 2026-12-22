import test from "node:test";
import assert from "node:assert/strict";
import { validateCharacterChapters } from "../scripts/validate-character-chapters.mjs";

test("completed character chapters are registered, single-viewpoint and at least 10,001 words", () => {
  const result = validateCharacterChapters();
  const chapters = new Map(result.chapters.map((chapter) => [chapter.file, chapter]));

  assert.equal(result.chapter_count, 27);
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
    "15b-aldwin-crowe-the-hours-that-do-not-belong-to-the-banner.md",
    "16-hadrik-stonehand-the-honest-weight-of-iron.md",
    "17-king-rovan-iii-the-crown-and-the-watch.md",
    "18-roderic-vael-the-measure-of-central-order.md",
    "19-togrul-garamov-the-black-thorn.md",
    "20-veyra-sorn-the-ashen-voice.md",
    "21-maerwynn-solmere-the-silence-in-the-seal.md",
    "22-harlan-wycliffe-the-weight-behind-the-load.md",
    "23-ysabet-marlowe-the-silver-before-winter.md",
    "24-serella-the-hours-the-register-cannot-hold.md",
    "25-kael-draven-the-measure-before-the-charge.md"
  ]);

  const expected = [
    ["01-aliya-the-rose-against-the-black-stone.md", "Aliya Jamiyeva", 10029],
    ["02-serella-the-keeper-of-the-register.md", "Serella Garamov", 14231],
    ["03-eldar-the-weight-of-the-black-stone.md", "Eldar Garamov", 16468],
    ["04-cassian-the-price-of-a-secret.md", "Cassian Garamov", 15724],
    ["04-eldar-the-measure-of-what-remains.md", "Eldar Garamov", 11433],
    ["05-cassian-the-silver-between-us.md", "Cassian Garamov", 10874],
    ["06-isolde-the-lion-under-the-crown.md", "Queen Isolde Valemont", 10558],
    ["07-caelia-the-falcon-at-the-final-switchback.md", "Caelia Varden", 10526],
    ["08-severic-the-debt-of-silence.md", "Severic Nhal", 10513],
    ["09-odran-voss-the-cost-of-knowing.md", "Odran Voss", 10872],
    ["10-aliya-the-authority-of-her-own-name.md", "Aliya Jamiyeva", 12851],
    ["11-lucien-veyne-the-human-measure.md", "Lucien Veyne", 10888],
    ["12-darius-varkhan-the-iron-weight-of-order.md", "Emperor Darius Varkhan", 21916],
    ["13-cedric-ravenshield-the-oath-that-must-think.md", "Cedric Ravenshield", 12814],
    ["14-kael-draven-the-distance-between-charge-and-duty.md", "Kael Draven", 10703],
    ["15-aldwin-crowe-the-memory-that-must-serve.md", "Aldwin Crowe", 14279],
    ["15b-aldwin-crowe-the-hours-that-do-not-belong-to-the-banner.md", "Aldwin Crowe", 10312],
    ["16-hadrik-stonehand-the-honest-weight-of-iron.md", "Hadrik Stonehand", 16379],
    ["17-king-rovan-iii-the-crown-and-the-watch.md", "King Rovan III", 17313],
    ["18-roderic-vael-the-measure-of-central-order.md", "Duke Roderic Vael", 17579],
    ["19-togrul-garamov-the-black-thorn.md", "Toğrul Garamov", 11342],
    ["20-veyra-sorn-the-ashen-voice.md", "Veyra Sorn", 10578],
    ["21-maerwynn-solmere-the-silence-in-the-seal.md", "Maerwynn Solmere", 12223],
    ["22-harlan-wycliffe-the-weight-behind-the-load.md", "Harlan Wycliffe", 11141],
    ["23-ysabet-marlowe-the-silver-before-winter.md", "Ysabet Marlowe", 11654],
    ["24-serella-the-hours-the-register-cannot-hold.md", "Serella Garamov", 13465],
    ["25-kael-draven-the-measure-before-the-charge.md", "Kael Draven", 16999]
  ];

  for (const [file, viewpoint, words] of expected) {
    assert.equal(chapters.get(file).viewpoint, viewpoint);
    assert.equal(chapters.get(file).words, words);
  }

  assert.equal(result.chapters.reduce((sum, chapter) => sum + chapter.words, 0), 353664);
});
