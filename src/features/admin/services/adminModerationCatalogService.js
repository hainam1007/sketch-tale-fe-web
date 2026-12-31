import { CatalogPendingError, catalogRows } from "../../../lib/catalogRows";
import { moderationStatus } from "../../moderation/services/moderationRuleService";
import { sortByName } from "../../../lib/sort";
import { moduleApiRequest } from "../../../lib/api/featureApi";

const definitions = {
  charTypes: { path: "/char-types", fields: ["nameEn", "nameVi", "category", "canFly", "canSwim", "imageUrl", "status"] },
  prohibitedThemes: { path: "/prohibited-themes", fields: ["name", "description", "action", "status"] },
};

function definition(kind) {
  const value = definitions[kind];
  if (!value) throw new Error("Danh mục kiểm duyệt không hợp lệ.");
  return value;
}

function payloadFor(kind, payload) {
  const allowed = new Set(definition(kind).fields);
  return Object.fromEntries(Object.entries(payload).filter(([key, value]) => allowed.has(key) && value !== undefined && !(enumFields.has(key) && value === "")));
}

const enumFields = new Set(["status", "action"]);

function request(path, options = {}) {
  return moduleApiRequest("adminModerationCatalog", { ...options, path });
}

// The status PATCH sends a complete UpdateCharTypeDto. Never fill missing fields with defaults.
function validateCharacter(item) {
  if (![item.nameVi, item.nameEn].every(name => typeof name === "string" && name.trim()) ||
      ![0, 1, 2, 3, 4].includes(item.category) || ![0, 1, 2, 3, 4].includes(item.status) ||
      typeof item.canFly !== "boolean" || typeof item.canSwim !== "boolean" ||
      (item.imageUrl != null && typeof item.imageUrl !== "string"))
    throw new Error("Dữ liệu loại nhân vật chưa đầy đủ hoặc không hợp lệ. Hãy làm mới danh sách.");
}

function validateTheme(item) {
  if (typeof item.name !== "string" || !item.name.trim() ||
      (item.description != null && typeof item.description !== "string"))
    throw new Error("Chủ đề thiếu tên hoặc mô tả không hợp lệ. Hãy làm mới danh sách.");
  return item;
}

function rows(kind, response) {
  const items = catalogRows(response, "danh mục kiểm duyệt");
  return kind === "prohibitedThemes" ? items.map(validateTheme) : items;
}

export const adminModerationCatalogService = {
  sameTarget: (row, latest, kind) => kind === "charTypes"
    ? definitions.charTypes.fields.every(field => (row[field] ?? null) === (latest[field] ?? null))
    : row.name === latest.name && row.action === latest.action,
  list: async ({ kind, signal }) => sortByName(rows(kind, await request(definition(kind).path, { signal })), (item) => item.nameVi || item.name || item.nameEn),
  get: async ({ kind, id, signal }) => {
    const item = await request(`${definition(kind).path}/${encodeURIComponent(id)}`, { signal });
    if (!id || item?.id !== id) throw new Error("Mã bản ghi không khớp với mục đã chọn.");
    if (kind === "charTypes") {
      validateCharacter(item);
      if (item.status === 1)
        throw new CatalogPendingError("Loại nhân vật đang chờ duyệt. Hãy làm mới danh sách.");
    }
    if (kind === "prohibitedThemes") {
      validateTheme(item);
      if (moderationStatus(item) === 1)
        throw new CatalogPendingError("Chủ đề đang chờ duyệt. Hãy xử lý trong danh sách đề xuất.");
      if (moderationStatus(item) === null || ![0, 1].includes(item.action))
        throw new Error("Chưa xác định được trạng thái hoặc hành động của chủ đề.");
    }
    return item;
  },
  create: ({ kind, payload }) => request(definition(kind).path, { method: "POST", body: payloadFor(kind, payload) }),
  update: ({ kind, id, payload }) => request(`${definition(kind).path}/${encodeURIComponent(id)}`, { method: "PATCH", body: payloadFor(kind, payload) }),
  remove: ({ kind, id }) => request(`${definition(kind).path}/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
