export function recoveryBaseline(story) {
  return JSON.stringify({
    pages: story.pages.map(({ id, text, status, compositionJson, backgroundUrl, audioNarrationUrl }) => ({ id, text, status, compositionJson, backgroundUrl, audioNarrationUrl })),
    roles: story.roles.map(({ id, slots }) => ({ id, slots })),
  });
}

function validRows(rows, ids) {
  if (!rows || typeof rows !== "object" || Array.isArray(rows)) return false;
  return Object.entries(rows).every(([id, row]) => ids.has(id) && row && typeof row === "object" && !Array.isArray(row));
}

function parseSnapshot(raw, story, baseline) {
  let saved;
  try { saved = JSON.parse(raw); } catch { return null; }
  if (saved?.version !== 2 || saved.baseline !== baseline) return null;
  if (!validRows(saved.pageDrafts, new Set(story.pages.map(page => page.id)))) return null;
  if (!validRows(saved.slotDrafts, new Set(story.roles.flatMap(role => (role.slots || []).map(slot => slot.id))))) return null;
  for (const page of Object.values(saved.pageDrafts)) {
    for (const key of ["subtitles", "animationClips", "imageObjects", "audioTracks"]) {
      if (page[key] != null && (!Array.isArray(page[key]) || page[key].some(item => !item || typeof item !== "object" || Array.isArray(item)))) return null;
    }
  }
  return saved;
}

export function readEditorRecovery(key, story) {
  let raw;
  try { raw = localStorage.getItem(key); } catch { return { conflict: true }; }
  if (raw === null) return null;
  const saved = parseSnapshot(raw, story, recoveryBaseline(story));
  return saved ? { ...saved, raw, conflict: false } : { raw, conflict: true };
}

export function writeEditorRecovery(key, story, drafts, expectedRaw) {
  const previous = localStorage.getItem(key);
  if (expectedRaw !== undefined && previous !== expectedRaw) {
    return { conflict: true };
  }
  const empty = !Object.keys(drafts.pageDrafts).length && !Object.keys(drafts.slotDrafts).length;
  if (empty && previous === null) return { raw: null };
  const baseline = recoveryBaseline(story);
  const next = empty ? null : JSON.stringify({ version: 2, baseline, ...drafts });
  // A repeated flush on pagehide must not replace the last distinct backup.
  if (previous === next) return { raw: previous };
  if (previous !== null) {
    if (!parseSnapshot(previous, story, baseline)) {
      localStorage.setItem(`${key}:conflict:${Date.now()}`, previous);
    }
    localStorage.setItem(`${key}:backup`, previous);
  }
  if (empty) localStorage.removeItem(key);
  else localStorage.setItem(key, next);
  return { raw: next };
}

export function activeDraftUsesAsset(userId, assetId) {
  const prefix = "sketchtale.story-draft.v2:" + userId + ":";
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key?.startsWith(prefix) || key.slice(prefix.length).includes(":")) continue;
    const raw = localStorage.getItem(key);
    if (!raw?.includes(assetId)) continue;
    let saved;
    try { saved = JSON.parse(raw); } catch { return true; }
    const pages = Object.values(saved?.pageDrafts ?? {});
    const slots = Object.values(saved?.slotDrafts ?? {});
    if (slots.some(slot => !slot?.__deleted && slot?.assetId === assetId)) return true;
    if (pages.some(page => page?.backgroundAssetId === assetId ||
      [page?.imageObjects, page?.audioTracks].some(rows => Array.isArray(rows) && rows.some(row => row?.assetId === assetId)) ||
      Object.values(page?.slotExtensions ?? {}).some(slot => slot?.assetId === assetId))) return true;
  }
  return false;
}
