import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { ErrorState, LoadingState, EmptyState } from "../../../components/feedback/States";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { childrenService } from "../services/childrenService";
import { parentContentReportService } from "../services/parentContentReportService";
import "../parent-content-reports.css";

const statusDetails = {
  0: { label: "Chờ xử lý", style: "pending" },
  1: { label: "Đang xem xét", style: "processing" },
  2: { label: "Đã giải quyết", style: "resolved" },
  3: { label: "Bác bỏ / Không vi phạm", style: "dismissed" },
};
const targetTypeLabels = { 0: "NHÂN VẬT", 1: "TRUYỆN", 2: "TRANG TRUYỆN" };

function formatDate(value) {
  if (!value || Number.isNaN(Date.parse(value))) return "—";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(value));
}

function getStatus(report) {
  return statusDetails[report.status] || { label: "Chưa xác định", style: "unknown" };
}

function getReportTitle(report, storyTitles, storyCatalogQuery) {
  if (report.targetTitle) return report.targetTitle;
  if (Number(report.targetType) === 1) {
    const storyTitle = storyTitles.get(String(report.targetId || "").toLowerCase());
    if (storyTitle) return storyTitle;
    if (storyCatalogQuery.isPending || storyCatalogQuery.isFetching) return "Đang tìm tên truyện…";
    if (storyCatalogQuery.isError) return "Chưa tải được tên truyện";
    return "Không tìm thấy tên truyện trong thư viện";
  }
  if (Number(report.targetType) === 0) return "Nhân vật";
  if (Number(report.targetType) === 2) return "Trang truyện";
  return "Nội dung chưa có tiêu đề";
}

export default function ParentContentReportsPage() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["parent-content-reports", user?.id],
    queryFn: ({ signal }) => parentContentReportService.listMine({ userId: user?.id, signal }),
    enabled: moduleApiModes.parentContentReports === "real" && Boolean(user?.id),
  });
  const reports = query.data || [];
  const storyCatalogQuery = useQuery({
    queryKey: ["parent-stories", user?.id, moduleApiModes.parentCatalog],
    queryFn: ({ signal }) => childrenService.storyCatalog({ signal }),
    enabled: Boolean(user?.id) && reports.some((report) => Number(report.targetType) === 1),
    staleTime: 300_000,
  });
  const storyTitles = new Map((storyCatalogQuery.data?.items || []).map((story) => [String(story.id).toLowerCase(), story.title]));
  const summary = [
    { label: "Tổng báo cáo", value: reports.length, style: "total" },
    { label: "Chờ xử lý", value: reports.filter((report) => Number(report.status) === 0).length, style: "pending" },
    { label: "Đang xem xét", value: reports.filter((report) => Number(report.status) === 1).length, style: "processing" },
    { label: "Đã có kết quả", value: reports.filter((report) => [2, 3].includes(Number(report.status))).length, style: "resolved" },
  ];

  return (
    <div className="parent-page parent-content-reports-page">
      <header className="workspace-page-heading">
        <div>
          <p className="workspace-eyebrow">PHỤ HUYNH / AN TOÀN NỘI DUNG</p>
          <h1>Báo cáo truyện</h1>
        </div>
      </header>
      {moduleApiModes.parentContentReports !== "real" ? (
        <section className="parent-content-reports-state">
          <h2>Trang báo cáo chưa khả dụng</h2>
          <p>API báo cáo nội dung chưa được bật cho môi trường này.</p>
        </section>
      ) : query.isPending ? <LoadingState label="Đang tải báo cáo" /> : query.isError ? (
        <ErrorState title="Không thể tải báo cáo" message={query.error.message} onRetry={() => query.refetch()} />
      ) : (
        <section className="parent-report-dashboard-surface">
          <section className="parent-report-overview" aria-label="Tổng quan trạng thái báo cáo">
            {summary.map((item) => (
              <article className={`parent-report-overview-card is-${item.style}`} key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </article>
            ))}
          </section>
          {reports.length === 0 ? (
            <EmptyState title="Chưa có báo cáo nội dung" message="Bạn có thể gửi báo cáo trong lúc xem một câu chuyện." />
          ) : (
            <section className="parent-content-report-list" aria-label="Danh sách báo cáo nội dung">
              {[...reports].sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0)).map((report) => {
                const status = getStatus(report);
                return (
                  <article className="parent-content-report-row" key={report.id}>
                    <div className="parent-content-report-copy">
                      <p className="workspace-eyebrow">{targetTypeLabels[report.targetType] || "NỘI DUNG"} · GỬI LÚC {formatDate(report.createdAt)}</p>
                      <h2>{getReportTitle(report, storyTitles, storyCatalogQuery)}</h2>
                      {!report.targetTitle && Number(report.targetType) === 1 && !storyTitles.has(String(report.targetId || "").toLowerCase()) && report.targetId && (
                        <small className="parent-content-report-target-id">Mã truyện: {report.targetId}</small>
                      )}
                      <p>{report.reason}</p>
                    </div>
                    <span className={`parent-content-report-status is-${status.style}`}>{status.label}</span>
                  </article>
                );
              })}
            </section>
          )}
        </section>
      )}
    </div>
  );
}
