import { sortByName } from "../../../lib/sort";
import { adminCatalogApiMode, adminCatalogApiRequest } from "../../../lib/api/featureApi";

const writable = {
  plans: ["name", "price", "childProfileLimit", "monthlyCreditLimit", "durationDays", "freeTrialDays", "accessFullStories", "canExportStory", "haveParentProfileSub", "isActive"],
  credits: ["featureKey", "featureNameVi", "featureNameEn", "cost", "isActive"],
  themes: ["nameVi", "nameEn", "description", "status"],
};
function payloadFor(kind, payload) {
  return Object.fromEntries(Object.entries(payload).filter(([key, value]) => writable[kind]?.includes(key) && value !== undefined));
}
const definitions = {
  plans: { path: "/subscription-plans", singular: "gói sử dụng" },
  credits: { path: "/credit-costs", singular: "chi phí credit" },
  themes: { path: "/education-themes", singular: "chủ đề giáo dục" },
};

function request(kind, options = {}) {
  const definition = definitions[kind];
  if (!definition) throw new Error("Danh mục Admin không hợp lệ.");
  return adminCatalogApiRequest({ ...options, path: options.id ? `${definition.path}/${encodeURIComponent(options.id)}` : definition.path });
}

function rows(response, label) {
  const items = Array.isArray(response) ? response : response?.items;
  if (!Array.isArray(items)) {
    const error = new Error(`Chưa thể tải ${label}. Vui lòng thử lại.`);
    error.code = "ADMIN_CATALOG_RESPONSE_INVALID";
    throw error;
  }
  return items;
}

export const adminCatalogService = {
  mode: adminCatalogApiMode,
  list: async ({ kind, signal }) => sortByName(rows(await request(kind, { signal }), definitions[kind]?.singular || "danh mục"), (item) => kind === "credits" ? item.featureNameVi || item.featureNameEn : kind === "themes" ? item.nameVi || item.nameEn : item.name),
  get: ({ kind, id, signal }) => request(kind, { id, signal }),
  create: ({ kind, payload, signal }) => request(kind, { method: "POST", body: payloadFor(kind, payload), signal }),
  update: ({ kind, id, payload, signal }) => request(kind, { id, method: "PATCH", body: payloadFor(kind, payload), signal }),
  remove: ({ kind, id, signal }) => request(kind, { id, method: "DELETE", signal }),
};
