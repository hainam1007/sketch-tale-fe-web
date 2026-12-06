// Multipart form submission canonicalizes line endings to CRLF. Compare the
// text content without mistaking that transport conversion for lost edits.
export function samePageText(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const normalize = text => text.replace(/\r\n?/g, '\n');
  return normalize(left) === normalize(right);
}
