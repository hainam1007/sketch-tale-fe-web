import { apiRequest } from "../../../lib/api/httpClient";

const statuses = ["Draft", "Pending", "Active", "Inactive", "Archived"];
const ages = ["Ag6to7", "Age8to10", "Age11to12"];
const labels = ["6–7 tuổi", "8–10 tuổi", "11–12 tuổi"];

export function mapBooks(rows, userId, publishedOnly) {
  const invalid = new Error("Danh sách truyện gia đình không khớp với tài khoản đang xem.");
  if (!Array.isArray(rows)) throw invalid;
  const seen = new Set();
  const books = [];
  for (const row of rows) {
    const status = typeof row?.status === "number" ? statuses[row.status] : row?.status;
    if (!statuses.includes(status)) throw invalid;
    if (status === "Inactive" || (publishedOnly && status !== "Active")) continue;
    const id = typeof row.id === "string" ? row.id.trim().toLowerCase() : "";
    if (!id || id === "00000000-0000-0000-0000-000000000000" || seen.has(id) ||
        typeof row.createBy !== "string" || row.createBy.toLowerCase() !== userId.toLowerCase() ||
        typeof row.title !== "string" || !Number.isInteger(row.totalPageNumbers) || row.totalPageNumbers < 0) throw invalid;
    seen.add(id);
    const age = typeof row.ageGroup === "number" ? row.ageGroup : ages.indexOf(row.ageGroup);
    books.push({
      id, status, title: row.title.trim() || "Truyện chưa có tên",
      coverImageUrl: typeof row.coverImageUrl === "string" ? row.coverImageUrl : "",
      pages: row.totalPageNumbers, age: labels[age],
    });
  }
  return books;
}

export function familyStoriesQuery(userId, childId) {
  const path = childId
    ? "/story-custom/child-profiles/" + encodeURIComponent(childId) + "/stories"
    : "/story-custom/my-stories";
  return {
    queryKey: ["parent-family-stories", userId, childId || "mine"],
    queryFn: async ({ signal }) => mapBooks(await apiRequest({ path, signal, forceReal: true }), userId, Boolean(childId)),
  };
}
