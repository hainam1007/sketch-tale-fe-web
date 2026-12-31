import { apiRequest } from "../../../lib/api/httpClient";
import { ApiError } from "../../../lib/api/errors";

const validId = value => typeof value === "string" && value.length > 0 && value.trim() === value;
const key = value => value?.toLowerCase();

const emptyGuid = "00000000-0000-0000-0000-000000000000";

// Completed logs use storyTemplateId for both sources. Only a generated
// story can tell us which collection that id belongs to.
function storySource({ sourceType, storyTemplateId, storyCustomId }) {
  const template = storyTemplateId ?? null;
  const custom = storyCustomId ?? null;
  if ((template == null) === (custom == null)) return null;
  const id = template ?? custom;
  if (!validId(id) || id === emptyGuid) return null;
  const kind = template ? "Template" : "Custom";
  const expected = template ? 1 : 2;
  if (sourceType != null && sourceType !== expected && sourceType !== kind) return null;
  return { kind, id };
}

function rows(value, childId, validate) {
  const items = Array.isArray(value) ? value : value?.items;
  const seen = new Set();
  if (!Array.isArray(items) || items.some(item => {
    if (!validId(item?.id) || seen.has(key(item.id)) || !validId(item.childProfileId) ||
        key(item.childProfileId) !== key(childId) || !validate(item)) return true;
    seen.add(key(item.id));
    return false;
  })) {
    throw new ApiError({ status: 502, code: "CHILD_LIBRARY_RESPONSE_INVALID", message: "Dữ liệu không khớp với tủ truyện của bé. Vui lòng thử lại." });
  }
  return items;
}

export const childStoryLibraryService = {
  async generated({ childId, signal }) {
    const path = "/generated-stories/child-profiles/" + encodeURIComponent(childId);
    const response = await apiRequest({ path, signal, forceReal: true });
    return rows(response, childId, story =>
      [0, 1, 2, "InProgress", "Completed", "Hidden"].includes(story.status)
    ).filter(story => story.status !== 2 && story.status !== "Hidden");
  },
  async completed({ childId, signal }) {
    const path = "/reading-logs/child-profiles/" + encodeURIComponent(childId) + "/completed";
    const response = await apiRequest({ path, signal, forceReal: true });
    return rows(response, childId, log =>
      log.isCompleted === true && validId(log.generatedStoryId) &&
      (log.storyTitle == null || typeof log.storyTitle === "string") &&
      (log.coverImageUrl == null || typeof log.coverImageUrl === "string")
    );
  },
};

export function libraryCards(generated, completed, catalog, published = []) {
  const family = new Map(published.map(book => [book.id, book]));
  const templates = new Map(catalog.map(story => [key(story.id), story]));
  // The completed log endpoint returns the newest entries first.
  const latest = new Map();
  for (const log of completed) {
    const id = key(log.generatedStoryId);
    if (!latest.has(id)) latest.set(id, log);
  }
  return generated.map(story => {
    const source = storySource(story);
    const template = source?.kind === "Template" ? templates.get(key(source.id)) : null;
    const custom = source?.kind === "Custom" ? family.get(key(source.id)) : null;
    const log = latest.get(key(story.id));
    const reading = source && validId(log?.storyTemplateId) && key(log.storyTemplateId) === key(source.id) ? log : null;
    return {
      ...story,
      sourceKind: source?.kind,
      title: custom?.title || reading?.storyTitle || template?.title || (source?.kind === "Custom" ? "Truyện gia đình" : "Truyện bé đã tạo"),
      coverImageUrl: custom?.coverImageUrl || reading?.coverImageUrl || template?.imageUrl || "",
      templateAvailable: Boolean(template),
    };
  });
}
