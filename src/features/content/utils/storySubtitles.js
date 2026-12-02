function isRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function compositionFor(page) {
  if (isRecord(page?.compositionData)) return page.compositionData;
  if (isRecord(page?.composition)) return page.composition;
  const raw = page?.compositionJson ?? page?.CompositionJson;
  if (isRecord(raw)) return raw;
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function normalizeCue(cue, index) {
  if (!isRecord(cue)) return null;
  const text = cue.text ?? cue.Text;
  const startMs = cue.startMs ?? cue.StartMs;
  const durationMs = cue.durationMs ?? cue.DurationMs;
  if (typeof text !== "string" || !text.trim() || !Number.isFinite(startMs) || startMs < 0
    || !Number.isFinite(durationMs) || durationMs <= 0) return null;
  return {
    id: cue.id ?? cue.Id ?? `${index}:${startMs}:${text}`,
    text,
    startMs,
    durationMs,
  };
}

/** Composition subtitles are the narration source; rawText is the legacy fallback. */
export function storyPageSubtitles(page) {
  const composition = compositionFor(page);
  const candidates = [page?.subtitles, composition?.subtitles];
  for (const candidate of candidates) {
    if (!Array.isArray(candidate) || !candidate.length) continue;
    const cues = candidate.map(normalizeCue).filter(Boolean);
    if (cues.length) return cues;
  }
  return [];
}

function rawPageText(page) {
  const value = page?.rawText ?? page?.RawText ?? page?.text ?? page?.Text ?? "";
  if (typeof value !== "string") return "";
  const text = value.trim();
  return ["string", "null"].includes(text.toLowerCase()) ? "" : text;
}

export function storyPageNarration(page) {
  const subtitles = storyPageSubtitles(page);
  if (subtitles.length) return subtitles;
  const rawText = rawPageText(page);
  return rawText ? [{ id: "raw-text", text: rawText, startMs: 0, durationMs: 0 }] : [];
}

export function activeSubtitleIndices(page, timeMs = 0) {
  const time = Number(timeMs);
  if (!Number.isFinite(time)) return [];
  return storyPageSubtitles(page).flatMap((cue, index) => (
    time >= cue.startMs && time < cue.startMs + cue.durationMs ? [index] : []
  ));
}

// Half-open intervals prevent adjacent captions appearing together at a boundary.
export function subtitleAt(page, timeMs = 0) {
  const subtitles = storyPageSubtitles(page);
  if (!subtitles.length) return rawPageText(page);
  return activeSubtitleIndices(page, timeMs).map((index) => subtitles[index].text).join("\n");
}
