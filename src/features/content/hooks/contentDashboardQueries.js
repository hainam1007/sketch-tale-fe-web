import { adminDashboardService } from "../../admin/services/adminDashboardService";

// Both pages share the same real HTTP boundary and cache, isolated by identity.
export function readingOptions(userId, dates) {
  return { queryKey: ["content-dashboard", userId, "reading", dates], queryFn: ({ signal }) => adminDashboardService.get("reading", { ...dates, groupBy: "day", signal }), staleTime: 60_000, retry: false };
}
export function dashboardStoriesOptions(userId) {
  return { queryKey: ["content-dashboard", userId, "stories", 10], queryFn: ({ signal }) => adminDashboardService.get("stories", { signal }), staleTime: 60_000, retry: false };
}
export function readingDates(range, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type) => parts.find(p => p.type === type).value;
  const toDate = `${part("year")}-${part("month")}-${part("day")}`;
  const start = new Date(`${toDate}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - (range === "30d" ? 29 : 6));
  return { fromDate: start.toISOString().slice(0, 10), toDate };
}
export function completion(completed, total) {
  return Number.isFinite(completed) && Number.isFinite(total) && total > 0 ? `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(completed / total * 100)}%` : "—";
}
export function serverRange(data) {
  const format = value => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }).format(date) : "—";
  };
  return `${format(data?.fromDate)} – ${format(data?.toDate)}`;
}
export function dayLabel(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  return match ? `${match[3]}/${match[2]}` : value || "—";
}
