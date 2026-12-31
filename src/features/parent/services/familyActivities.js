// Carry forward only previously validated activities on pages that still
// belong to this draft. The page being edited always needs a fresh read.
export function reuseActivities(data, reuse) {
  const retained = new Set();
  if (!reuse) return retained;
  const known = new Set(reuse.base.page.map(page => page.id));
  for (const { id } of data.page) {
    if (id !== reuse.pageId && known.has(id)) retained.add(id);
  }
  for (const kind of ["slot", "quiz", "word"]) {
    data[kind] = reuse.base[kind].filter(item => retained.has(item.storyPageCustomId));
  }
  return retained;
}
