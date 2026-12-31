export function sentenceTiming(text, durationMs = 0) {
  const lines =
    text
      .trim()
      .match(/[^.!?…\n]+[.!?…]*[”"’]?|[.!?…]+/gu)
      ?.map((s) => s.trim())
      .filter(Boolean) || [];
  const weight = lines.reduce((n, s) => n + s.length, 0);
  const duration = Math.max(
    100 * lines.length,
    Math.round(durationMs || Math.max(lines.length * 1800, weight * 68)),
  );
  const spare = duration - 100 * lines.length;
  let start = 0,
    used = 0;
  return lines.map((text, i) => {
    used += text.length;
    const end = 100 * (i + 1) + Math.round((spare * used) / weight);
    const result = { text, startMs: start, durationMs: end - start };
    start = end;
    return result;
  });
}
