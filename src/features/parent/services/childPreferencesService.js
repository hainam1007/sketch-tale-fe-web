import { apiRequest } from "../../../lib/api/httpClient";
import { ApiError } from "../../../lib/api/errors";
import { parentCatalogService } from "./parentCatalogService";

function rows(value) {
  const result = Array.isArray(value) ? value : value?.items;
  if (!Array.isArray(result) || result.some((item) => !item || typeof item.id !== "string" || !item.id.trim())) {
    throw new ApiError({ status: 502, code: "CHILD_PREFERENCES_RESPONSE_INVALID", message: "Chưa thể tải cài đặt của bé. Vui lòng thử lại." });
  }
  return result;
}

function ids(items) {
  return [...new Set(items.map((item) => item.id))].sort();
}

function sameIds(left, right) {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

const childPath = (childId) => `/child-profiles/${encodeURIComponent(childId)}`;

async function getSelected(childId, section, signal) {
  return rows(await apiRequest({ path: `${childPath(childId)}/${section}`, signal, forceReal: true }));
}

async function saveAndVerify(childId, section, field, selectedIds, baseline) {
  // PUT replaces the collection. Preserve additions and removals outside this edit.
  if (!Array.isArray(baseline) || !Array.isArray(selectedIds)) throw new Error("Thiếu danh sách ban đầu. Hãy tải lại trước khi lưu.");
  const latest = ids(await getSelected(childId, section));
  const original = new Set(baseline);
  const selected = new Set(selectedIds);
  const merged = new Set(latest);
  for (const id of original) if (!selected.has(id)) merged.delete(id);
  for (const id of selected) if (!original.has(id)) merged.add(id);
  const expected = [...merged].sort();
  if (sameIds(latest, expected)) return latest;
  await apiRequest({ path: `${childPath(childId)}/${section}`, method: "PUT", body: { [field]: expected }, forceReal: true });
  let actual;
  try {
    actual = ids(await getSelected(childId, section));
  } catch {
    throw new ApiError({ status: 502, code: "CHILD_PREFERENCES_READBACK_FAILED", message: "Đã gửi thay đổi nhưng chưa đọc lại được từ máy chủ. Hãy tải lại danh sách trước khi lưu tiếp." });
  }
  if (!sameIds(expected, actual)) {
    throw new ApiError({ status: 409, code: "CHILD_PREFERENCES_READBACK_MISMATCH", message: "Máy chủ chưa lưu đúng lựa chọn. Hãy tải lại danh sách để kiểm tra." });
  }
  return actual;
}

export const childPreferencesService = {
  getRecommendedStories: ({ childId, signal }) => getSelected(childId, "story-recommends", signal),
  async get({ childId, signal }) {
    const [themes, catalog, allowed, recommended] = await Promise.all([
      apiRequest({ path: "/education-themes", signal, forceReal: true }).then(rows),
      parentCatalogService.list({ signal }),
      getSelected(childId, "allowed-themes", signal),
      getSelected(childId, "story-recommends", signal),
    ]);
    return {
      themes: themes.filter((item) => item.status === 2 || item.status === "Active"),
      stories: catalog.items,
      allowedThemeIds: ids(allowed),
      recommendedStoryIds: ids(recommended),
    };
  },
  saveAllowedThemes: ({ childId, selectedIds, baseline }) => saveAndVerify(childId, "allowed-themes", "themeIds", selectedIds, baseline),
  saveRecommendedStories: ({ childId, selectedIds, baseline }) => saveAndVerify(childId, "story-recommends", "storyTemplateIds", selectedIds, baseline),
};
