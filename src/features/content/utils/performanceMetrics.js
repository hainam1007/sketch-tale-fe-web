export const performanceMetrics = [
  ["Lượt đọc", "totalReads", "phiên đọc"],
  ["Lượt hoàn thành", "completedReads", "phiên hoàn thành"],
  ["Tỷ lệ hoàn thành", "completionRate", "trên tổng phiên đọc"],
  ["Người đọc duy nhất", "uniqueReaders", "hồ sơ trẻ"],
  ["Truyện đã xuất bản", "publishedStories", "hiện tại · không theo kỳ"],
];

export function metric(value) {
  return typeof value === "number" && Number.isFinite(value) ? new Intl.NumberFormat("vi-VN").format(value) : "—";
}
