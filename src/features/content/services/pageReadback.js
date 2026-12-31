// The server may synthesize a new URL on a text change or backfill a missing
// recording. An empty result is tolerated only if there was no recording to lose.
export function matchesAudio({ before, after, oldText, text, file, explicitUrl }) {
  const previous = before ?? "";
  const current = after ?? "";
  if (typeof current !== "string") return false;
  if (file instanceof Blob) return Boolean(current.trim()) && current !== previous;
  if (explicitUrl) return current === explicitUrl;
  if (previous === current) return true;
  if (!current.trim() || !text?.trim()) return false;
  return !previous || !samePageText(oldText?.trim() ?? "", text.trim());
}

// Multipart form submission canonicalizes line endings to CRLF. Compare the
// text content without mistaking that transport conversion for lost edits.
export function samePageText(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const normalize = text => text.replace(/\r\n?/g, '\n');
  return normalize(left) === normalize(right);
}
