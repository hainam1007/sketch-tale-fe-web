import { apiRequest } from "../../../lib/api/httpClient";
import { ApiError } from "../../../lib/api/errors";
import { parentCatalogService } from "./parentCatalogService";

function rows(value, label) {
  const result = Array.isArray(value) ? value : value?.items;
  if (!Array.isArray(result) || result.some((item) => !item || typeof item.id !== "string")) {
    throw new ApiError({ status: 502, code: "CHILD_LIBRARY_RESPONSE_INVALID", message: `Backend trả ${label} không đúng định dạng.` });
  }
  return result;
}

export const childStoryLibraryService = {
  async get({ childId, signal }) {
    const encodedId = encodeURIComponent(childId);
    const [generatedResult, completedResult, catalogResult] = await Promise.allSettled([
      apiRequest({ path: `/generated-stories/child-profiles/${encodedId}`, signal, forceReal: true }).then((value) => rows(value, "truyện của bé")),
      apiRequest({ path: `/reading-logs/child-profiles/${encodedId}/completed`, signal, forceReal: true }).then((value) => rows(value, "lịch sử đọc")),
      parentCatalogService.list({ signal }),
    ]);
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    if (generatedResult.status === "rejected" && completedResult.status === "rejected") throw generatedResult.reason;
    const warnings = [];
    if (generatedResult.status === "rejected") warnings.push(`Chưa tải được truyện bé đã tạo: ${generatedResult.reason.message}`);
    if (completedResult.status === "rejected") warnings.push(`Chưa tải được lịch sử đọc: ${completedResult.reason.message}`);
    if (catalogResult.status === "rejected") warnings.push("Chưa tải được tên và ảnh bìa từ thư viện truyện mẫu.");
    const catalog = catalogResult.status === "fulfilled" ? catalogResult.value.items : [];
    const catalogById = new Map(catalog.map((story) => [story.id, story]));
    const completed = completedResult.status === "fulfilled" ? completedResult.value : [];
    const completedByGeneratedId = new Map(completed.map((log) => [log.generatedStoryId, log]));
    const generated = (generatedResult.status === "fulfilled" ? generatedResult.value : []).map((item) => {
      const template = catalogById.get(item.storyTemplateId);
      const reading = completedByGeneratedId.get(item.id);
      return {
        ...item,
        title: reading?.storyTitle || template?.title || "Truyện bé đã tạo",
        coverImageUrl: reading?.coverImageUrl || template?.imageUrl || "",
        templateAvailable: Boolean(template),
      };
    });
    return { generated, completed, warnings };
  },
};
