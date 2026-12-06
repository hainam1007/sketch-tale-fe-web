import { moduleApiRequest } from "../../../lib/api/featureApi";

export const parentContentReportService = {
  getById: async ({ reportId, signal }) => {
    const report = await moduleApiRequest("parentContentReports", {
      path: `/content-reports/${encodeURIComponent(reportId)}`,
      signal,
    });
    if (!report || typeof report !== "object" || report.id !== reportId) throw new Error("Chi tiết báo cáo không hợp lệ.");
    return report;
  },

  listMine: async ({ userId, signal }) => {
    if (!userId) throw new Error("Không xác định được tài khoản phụ huynh.");
    const reports = await moduleApiRequest("parentContentReports", {
      path: `/content-reports/users/${encodeURIComponent(userId)}`,
      signal,
    });
    if (!Array.isArray(reports)) throw new Error("Chưa thể tải danh sách báo cáo. Vui lòng thử lại.");
    return reports;
  },

  create: async ({ targetType, targetId, reason, signal }) => {
    const report = await moduleApiRequest("parentContentReports", {
      path: "/content-reports",
      method: "POST",
      body: { targetType, targetId, reason: reason.trim() },
      signal,
    });
    if (!report || typeof report !== "object" || typeof report.id !== "string") {
      throw new Error("Không xác định được kết quả gửi báo cáo; hãy đối chiếu danh sách của bạn trước khi gửi lại.");
    }
    return report;
  },
};
