import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "manuscript/character-development/expanded-journeys/companion-scenes");
const indexPath = path.join(dir, "README.md");

const scenes = [
  ["cedric-ravenshield-the-name-behind-the-roll.md", "THE NAME BEHIND THE ROLL", "Cedric Ravenshield"],
  ["edric-aldricson-the-clause-and-the-crown.md", "THE CLAUSE AND THE CROWN", "Prince Edric Aldricson"],
  ["roderic-vael-and-darius-varkhan-the-map-within-the-order.md", "THE MAP WITHIN THE ORDER", "Duke Roderic Vael"],
  ["caelia-varden-and-davin-cragborn-the-road-has-two-owners.md", "THE ROAD HAS TWO OWNERS", "Dame Caelia Varden"],
  ["talia-ordel-and-hesper-vane-the-water-cannot-be-promised-twice.md", "THE WATER CANNOT BE PROMISED TWICE", "Hesper Vane"]
];

test("campaign companion scenes are substantial, viewpoint-bounded and continuity-qualified", () => {
  for (const [file,title,viewpoint] of scenes) {
    const filePath = path.join(dir,file);
    assert.ok(fs.existsSync(filePath), "Missing companion scene: " + file);
    const content = fs.readFileSync(filePath,"utf8");
    const words = content.trim().split(/\s+/u).filter(Boolean).length;
    assert.match(content, new RegExp("^# " + title + "$","m"));
    assert.match(content, new RegExp("^### Third-person limited viewpoint: " + viewpoint + "$","m"));
    assert.match(content, /^### Chronology: .+$/m);
    assert.match(content, /^### Continuity: .+$/m);
    assert.ok(content.includes("**Viewpoint boundary:**"));
    assert.match(content, /^## Continuity note$/m);
    assert.ok(words >= 700, file + " is only " + words + " words");
    assert.match(
      content.slice(content.indexOf("## Continuity note")),
      /does not|doesn't|adds no|invent(?:s|ed)? no|no .{0,40}(?:fixed|established|created)|remains (?:open|unresolved)/i,
      file + " must state its continuity limits"
    );
  }
});

test("companion scene register links every new scene", () => {
  assert.ok(fs.existsSync(indexPath), "Missing companion-scene register");
  const index = fs.readFileSync(indexPath,"utf8");
  for (const [file] of scenes) assert.ok(index.includes("./" + file), "Scene is not indexed: " + file);
});

test("companion scenes preserve campaign canon and distinct institutional roles", () => {
  const read = (name) => fs.readFileSync(path.join(dir,name),"utf8");
  const cedric = read(scenes[0][0]);
  const edric = read(scenes[1][0]);
  const roderic = read(scenes[2][0]);
  const caelia = read(scenes[3][0]);
  const talia = read(scenes[4][0]);

  assert.match(cedric, /sworn membership|sworn strength/i);
  assert.match(cedric, /medical|recovery/i);
  assert.match(edric, /four of seven|Four recognitions/i);
  assert.match(edric, /Testament/);
  assert.match(roderic, /Aurevannis/);
  assert.match(roderic, /Continental Compact/);
  assert.match(caelia, /toll/i);
  assert.match(caelia, /Renna Vale/);
  assert.match(talia, /gauge/i);
  assert.match(talia, /downstream/i);
});


test("supplementary family-history volume contains seven substantial, bounded pre-campaign scenes", () => {
  const familyPath = path.join(root, "manuscript/character-development/expanded-journeys/21-family-histories-and-the-heirs.md");
  const content = fs.readFileSync(familyPath, "utf8");
  const sectionHeaders = [...content.matchAll(/^## ([1-7])\. .+$/gm)];
  assert.equal(sectionHeaders.length, 7, "Expected exactly seven family-history scenes");
  const expected = [
    ["1", "Prince Nadir Varkhan"], ["2", "Saran Temur"], ["3", "Prince Corin Avarenne"],
    ["4", "High Steward Cassander Ordel"], ["5", "Eira Hald"], ["6", "Prince Orren Thornhart"],
    ["7", "Queen Isolde Valemont"]
  ];
  for (let i = 0; i < sectionHeaders.length; i++) {
    const start = sectionHeaders[i].index;
    const end = sectionHeaders[i + 1]?.index ?? content.length;
    const section = content.slice(start, end);
    const [number, viewpoint] = expected[i];
    assert.equal(sectionHeaders[i][1], number);
    assert.match(section, new RegExp("^### Third-person limited viewpoint: " + viewpoint + "$", "m"));
    assert.match(section, /^### Chronology: Pre-campaign; .+$/m);
    assert.match(section, /^### Continuity: Newly authored .+$/m);
    assert.ok(section.includes("**Viewpoint boundary:**"), "Missing viewpoint boundary: " + viewpoint);
    assert.match(section, /^## Continuity note$/m);
    const words = section.trim().split(/\s+/u).filter(Boolean).length;
    assert.ok(words >= 650, viewpoint + " scene is only " + words + " words");
  }
  assert.match(content, /The exact year, age and interval between scenes are intentionally unassigned/);
  assert.match(content, /No new battle, death, casualty total, treaty, marriage, affair, succession ruling or campaign outcome is established/);
  assert.match(content, /Eldar Garamov does not appear in these scenes/);
  assert.match(content, /four recognitions out of seven/i);
});

test("supplementary family histories are discoverable from their existing manuscript indexes", () => {
  const links = [
    "manuscript/character-development/expanded-journeys/README.md",
    "manuscript/character-development/README.md", "manuscript/README.md",
    "manuscript/character-development/expanded-journeys/03-sovereigns-and-imperial-houses.md",
    "manuscript/character-development/expanded-journeys/07-relationship-and-memory-arcs.md",
    "docs/CHARACTER_ARC_BIBLE.md", "docs/CHARACTER_RELATIONSHIP_MATRIX.md", "docs/CHARACTER_LITERARY_AUDIT.md"
  ];
  for (const file of links) assert.ok(fs.readFileSync(path.join(root, file), "utf8").includes("21-family-histories-and-the-heirs.md"), "Missing Volume XXI link in " + file);
});
