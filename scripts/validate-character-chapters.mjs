import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const chapterDirectory = path.join(projectRoot, "manuscript/character-development/chapters");
const registerPath = path.join(chapterDirectory, "README.md");
const MINIMUM_WORDS = 10001;

export function validateCharacterChapters() {
  assert.ok(fs.existsSync(registerPath), "Missing character chapter register");
  const register = fs.readFileSync(registerPath, "utf8");
  const rowPattern = /^\|\s*\[([^\]]+)\]\(([^)]+\.md)\)\s*\|\s*([^|]+?)\s*\|\s*([\d,]+)\s*\|\s*complete\s*\|$/gm;
  const rows = [...register.matchAll(rowPattern)];

  assert.ok(rows.length > 0, "Character chapter register contains no completed chapters");

  const registeredFiles = new Set();
  const chapters = [];

  for (const row of rows) {
    const [, displayName, href, viewpoint, expectedWordsText] = row;
    const filename = path.basename(href);
    assert.equal(href, `./${filename}`, `Chapter link must be local to the chapter directory: ${href}`);
    assert.ok(!registeredFiles.has(filename), `Duplicate chapter registration: ${filename}`);
    registeredFiles.add(filename);

    const chapterPath = path.join(chapterDirectory, filename);
    assert.ok(fs.existsSync(chapterPath), `Missing registered chapter: ${filename}`);
    const content = fs.readFileSync(chapterPath, "utf8");
    const words = content.trim().split(/\s+/).filter(Boolean).length;
    const expectedWords = Number(expectedWordsText.replaceAll(",", ""));

    assert.ok(words >= MINIMUM_WORDS, `${filename}: ${words} words; minimum is ${MINIMUM_WORDS}`);
    assert.equal(words, expectedWords, `${filename}: register says ${expectedWords} words, file contains ${words}`);
    assert.match(content, /^### Third-person limited viewpoint:\s*[^,\n]+\s*$/m, `${filename}: missing single-viewpoint metadata`);
    assert.match(content, /^### Chronology:\s*.+$/m, `${filename}: missing chronology metadata`);
    assert.match(content, /^### Continuity:\s*.+$/m, `${filename}: missing continuity metadata`);
    assert.match(content, /^\*\*Manuscript status:\*\*\s*.+$/m, `${filename}: missing manuscript status`);

    chapters.push({
      file: filename,
      title: displayName,
      viewpoint: viewpoint.trim(),
      words,
      minimum_words: MINIMUM_WORDS,
      meets_minimum: words >= MINIMUM_WORDS
    });
  }

  const markdownFiles = fs.readdirSync(chapterDirectory)
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .sort();
  assert.deepEqual(
    [...registeredFiles].sort(),
    markdownFiles,
    "Every character chapter file must be registered exactly once, and every registered chapter must exist"
  );

  return {
    chapter_count: chapters.length,
    minimum_words: MINIMUM_WORDS,
    all_chapters_meet_minimum: chapters.every((chapter) => chapter.meets_minimum),
    chapters
  };
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(validateCharacterChapters(), null, 2));
}
