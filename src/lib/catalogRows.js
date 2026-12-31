// Only pass through locally authored review guidance after a successful detail read.
export class CatalogPendingError extends Error {}

// A partial list cannot confirm a write or establish that an ID is absent.
export function catalogRows(response, label = "danh mục") {
  const rows = Array.isArray(response) ? response : response?.items;
  const incomplete = !Array.isArray(response) && Array.isArray(rows) && (
    (response.total != null && response.total !== rows.length) ||
    response.totalPages > 1 || response.hasNextPage
  );
  if (!Array.isArray(rows) || incomplete ||
      rows.some(row => typeof row?.id !== "string" || !row.id.trim() || row.id.trim() !== row.id) ||
      new Set(rows.map(row => row.id.toLowerCase())).size !== rows.length) {
    const error = new Error(`Chưa thể tải ${label}. Vui lòng thử lại.`);
    error.code = "ADMIN_CATALOG_RESPONSE_INVALID";
    throw error;
  }
  return rows;
}
