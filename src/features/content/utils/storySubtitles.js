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

function subtitleSource(page) {
  return page?.subtitles === undefined ? compositionFor(page)?.subtitles : page.subtitles;
}

function normalizeCues(source) {
  return Array.isArray(source) ? source.map(normalizeCue).filter(Boolean) : [];
}

export function storyPageSubtitles(page) {
  return normalizeCues(subtitleSource(page));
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
  const source = subtitleSource(page);
  if (Array.isArray(source) && !source.length) return "";
  const cues = normalizeCues(source);
  if (!cues.length) return rawPageText(page);
  const time = Number(timeMs);
  return cues.filter((cue) => time >= cue.startMs && time < cue.startMs + cue.durationMs)
    .map((cue) => cue.text).join("\n");
}


export function subtitlesOverlap(cues = []) {
  const sorted = [...cues].sort((a, b) => a.startMs - b.startMs);
  return sorted.some((cue, i) => i > 0 && cue.startMs < sorted[i - 1].startMs + sorted[i - 1].durationMs);
}

export function subtitleBounds(cues, id) {
  const sorted = [...cues].sort((a, b) => a.startMs - b.startMs);
  const index = sorted.findIndex((cue) => cue.id === id);
  return { minStart: index > 0 ? sorted[index - 1].startMs + sorted[index - 1].durationMs : 0,
    maxEnd: index >= 0 && index < sorted.length - 1 ? sorted[index + 1].startMs : Infinity };
}

export function updateSubtitleTiming(cues, id, patch) {
  const cue = cues.find((item) => item.id === id);
  if (!cue) return cues;
  const { minStart, maxEnd } = subtitleBounds(cues, id);
  let next = { ...cue, ...patch };
  if (patch.startMs !== undefined && patch.durationMs === undefined) {
    if (maxEnd - minStart < cue.durationMs) return cues;
    next.startMs = Math.max(minStart, Math.min(maxEnd - cue.durationMs, Number(patch.startMs) || 0));
  } else if (patch.startMs !== undefined || patch.durationMs !== undefined) {
    next.startMs = Math.max(minStart, Math.min(maxEnd - 100, Number(next.startMs) || 0));
    next.durationMs = Math.max(100, Math.min(maxEnd - next.startMs, Number(next.durationMs) || 100));
  }
  return cues.map((item) => item.id === id ? next : item);
}

export function nextSubtitleStart(cues, requestedStart, durationMs = 2000) {
  let start = Math.max(0, requestedStart);
  for (const cue of [...cues].sort((a, b) => a.startMs - b.startMs)) {
    if (start + durationMs <= cue.startMs) break;
    if (start < cue.startMs + cue.durationMs) start = cue.startMs + cue.durationMs;
  }
  return start;
}
