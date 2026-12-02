import { apiRequest } from "../../../lib/api/httpClient";

const paths = {
  overview: "overview",
  revenue: "revenue",
  subscriptions: "subscriptions",
  users: "users",
  stories: "stories",
  reading: "reading",
  aiCredits: "ai-credits",
  moderation: "moderation",
};
const timed = new Set([
  "overview",
  "revenue",
  "subscriptions",
  "users",
  "reading",
  "aiCredits",
]);
const grouped = new Set(["revenue", "users", "reading", "aiCredits"]);

export const adminDashboardService = {
  async get(section, { signal, fromDate, toDate, groupBy } = {}) {
    if (!paths[section]) throw new Error("Nhóm dashboard không hợp lệ.");
    const query = new URLSearchParams();
    if (timed.has(section)) {
      if (fromDate) query.set("fromDate", fromDate);
      if (toDate) query.set("toDate", toDate);
    }
    if (grouped.has(section) && groupBy) query.set("groupBy", groupBy);
    if (section === "stories") query.set("topLimit", "10");
    const value = await apiRequest({
      path: `/admin/dashboard/${paths[section]}${query.size ? `?${query}` : ""}`,
      signal,
      forceReal: true,
    });
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error("Dữ liệu dashboard không đúng định dạng.");
    return value;
  },
  async getReports({ signal } = {}) {
    const value = await apiRequest({
      path: "/content-reports",
      signal,
      forceReal: true,
    });
    if (!Array.isArray(value))
      throw new Error("Danh sách báo cáo không đúng định dạng.");
    return value;
  },
};
