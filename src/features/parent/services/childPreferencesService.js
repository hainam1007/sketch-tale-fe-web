import { apiRequest } from "../../../lib/api/httpClient";
import { ApiError } from "../../../lib/api/errors";
import { parentCatalogService } from "./parentCatalogService";

function rows(value, label) {
  const result = Array.isArray(value) ? value : value?.items;
  if (!Array.isArray(result) || result.some((item) => !item || typeof item.id !== "string")) {
    throw new ApiError({ status: 502, code: "CHILD_PREFERENCES_RESPONSE_INVALID", message: `Backend trả danh sách ${label} không đúng định dạng.` });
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
  return rows(await apiRequest({ path: `${childPath(childId)}/${section}`, signal, forceReal: true }), section);
}

async function saveAndVerify(childId, section, field, selectedIds) {
  const expected = [...new Set(selectedIds)].sort();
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
      apiRequest({ path: "/education-themes", signal, forceReal: true }).then((value) => rows(value, "chủ đề")),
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
  saveAllowedThemes: ({ childId, selectedIds }) => saveAndVerify(childId, "allowed-themes", "themeIds", selectedIds),
  saveRecommendedStories: ({ childId, selectedIds }) => saveAndVerify(childId, "story-recommends", "storyTemplateIds", selectedIds),
};
