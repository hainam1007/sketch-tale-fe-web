// Separate from the short write lock so multiple editors can save normally.
const name = (userId, storyId) => "family-unsaved:" + JSON.stringify([userId, storyId.toLowerCase()]);

export function markOpenDraft(userId, storyId) {
  if (!navigator.locks) return;
  let release;
  const lifetime = new Promise(resolve => { release = resolve; });
  void navigator.locks.request(name(userId, storyId), { mode: "shared" }, () => lifetime);
  return release;
}

export function withCleanDraft(userId, storyId, send) {
  if (!navigator.locks) return send();
  return navigator.locks.request(name(userId, storyId), { ifAvailable: true }, lock => {
    if (!lock) {
      throw new Error("Tab khác đang có thay đổi chưa lưu hoặc đang chờ xác nhận. Hãy kiểm tra tab đó trước khi tiếp tục.");
    }
    return send();
  });
}
