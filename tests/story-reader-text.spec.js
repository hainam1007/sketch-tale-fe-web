import { expect, test } from "@playwright/test";
import { activeSubtitleIndices, storyPageNarration, subtitleAt } from "../src/features/content/utils/storySubtitles.js";
import { matchStoryVocabulary, vocabularyForStoryPage } from "../src/features/content/utils/storyReaderText.js";

test("subtitle narration follows composition order and half-open playback intervals", () => {
  const page = {
    rawText: "Bản chữ gốc.",
    compositionJson: JSON.stringify({
      subtitles: [
        { id: "first", text: "Cánh cửa mở ra.", startMs: 0, durationMs: 100 },
        { id: "second", text: "Gió ùa vào.", startMs: 100, durationMs: 250 },
      ],
    }),
  };

  expect(storyPageNarration(page).map((cue) => cue.text)).toEqual(["Cánh cửa mở ra.", "Gió ùa vào."]);
  expect(activeSubtitleIndices(page, 0)).toEqual([0]);
  expect(activeSubtitleIndices(page, 99)).toEqual([0]);
  expect(activeSubtitleIndices(page, 100)).toEqual([1]);
  expect(activeSubtitleIndices(page, 350)).toEqual([]);
  expect(subtitleAt(page, 100)).toBe("Gió ùa vào.");
  expect(subtitleAt(page, 350)).toBe("");
});

test("narration falls back to saved raw text when composition has no subtitles", () => {
  const page = { rawText: "  Lời kể đã lưu.  ", compositionJson: JSON.stringify({ subtitles: null }) };

  expect(storyPageNarration(page).map((cue) => cue.text)).toEqual(["Lời kể đã lưu."]);
  expect(subtitleAt(page, 0)).toBe("Lời kể đã lưu.");
});

test("vocabulary matching ignores case and punctuation and prefers the longest phrase", () => {
  const segments = matchStoryVocabulary("“MẶT, trời!” lại lên; mặt trời sáng.", [
    { id: "single", word: "mặt" },
    { id: "long", word: "mặt trời" },
    { id: "last", word: "trời" },
  ]);

  expect(segments.filter((segment) => segment.type === "vocabulary").map((segment) => [segment.text, segment.vocabulary.id]))
    .toEqual([["MẶT, trời", "long"], ["mặt trời", "long"]]);
  expect(segments.map((segment) => segment.text).join("")).toBe("“MẶT, trời!” lại lên; mặt trời sáng.");
});

test("vocabulary matching never highlights a partial word and only uses the current page", () => {
  const pageVocabulary = vocabularyForStoryPage([
    { id: "word", pageId: "page-1", word: "cá" },
    { id: "phrase", pageId: "page-1", word: "bạn nhỏ" },
    { id: "other-page", pageId: "page-2", word: "cánh én" },
  ], "PAGE-1");
  const segments = matchStoryVocabulary("Cánh én chào bạn, nhỏ cá.", pageVocabulary);

  expect(segments.filter((segment) => segment.type === "vocabulary").map((segment) => segment.text))
    .toEqual(["bạn, nhỏ", "cá"]);
});
