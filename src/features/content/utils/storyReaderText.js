const WORD_PATTERN = /[\p{L}\p{M}\p{N}]+(?:[’'][\p{L}\p{M}\p{N}]+)*/gu;

function wordTokens(text) {
  return [...text.matchAll(WORD_PATTERN)].map((match) => ({
    text: match[0],
    normalized: match[0].normalize("NFC").toLowerCase(),
    start: match.index,
    end: match.index + match[0].length,
  }));
}

/**
 * Split narration into exact source slices and page vocabulary matches.
 * Matching works on complete Unicode words, ignores surrounding punctuation,
 * and chooses the longest phrase when entries start at the same word.
 */
export function matchStoryVocabulary(text, vocabulary = []) {
  if (typeof text !== "string" || !text) return [];
  const tokens = wordTokens(text);
  const entries = (Array.isArray(vocabulary) ? vocabulary : [])
    .filter((item) => typeof item?.word === "string" && item.word.trim())
    .map((item, index) => ({
      item,
      index,
      words: wordTokens(item.word).map((token) => token.normalized),
      wordLength: item.word.length,
    }))
    .filter((entry) => entry.words.length)
    .sort((left, right) => right.words.length - left.words.length
      || right.wordLength - left.wordLength
      || left.index - right.index);

  const segments = [];
  let tokenIndex = 0;
  let sourceCursor = 0;
  while (tokenIndex < tokens.length) {
    const match = entries.find((entry) => entry.words.length <= tokens.length - tokenIndex
      && entry.words.every((word, offset) => tokens[tokenIndex + offset].normalized === word));

    if (!match) {
      tokenIndex += 1;
      continue;
    }

    const first = tokens[tokenIndex];
    const last = tokens[tokenIndex + match.words.length - 1];
    if (first.start > sourceCursor) segments.push({ type: "text", text: text.slice(sourceCursor, first.start) });
    segments.push({
      type: "vocabulary",
      text: text.slice(first.start, last.end),
      vocabulary: match.item,
    });
    sourceCursor = last.end;
    tokenIndex += match.words.length;
  }

  if (sourceCursor < text.length) segments.push({ type: "text", text: text.slice(sourceCursor) });
  if (!segments.length) return [{ type: "text", text }];
  return segments;
}

export function sameStoryPageId(left, right) {
  return typeof left === "string" && typeof right === "string"
    && left.toLowerCase() === right.toLowerCase();
}

export function vocabularyForStoryPage(vocabulary, pageId) {
  if (!Array.isArray(vocabulary)) return [];
  return vocabulary.filter((item) => sameStoryPageId(item?.pageId, pageId));
}
