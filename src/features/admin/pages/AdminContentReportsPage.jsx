import AdminUnpublishStoryButton from "../components/AdminUnpublishStoryButton";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Eye, Flag, MagnifyingGlass, WarningCircle, X } from "@phosphor-icons/react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { createSessionGuard } from "../../../lib/api/sessionGuard";
import { moduleApiModes, isModuleMockMode } from "../../../lib/api/featureApi";
import { adminService } from "../services/adminService";
import ReportedStoryReader from "../components/ReportedStoryReader";
import AdminRefreshButton from "../components/AdminRefreshButton";
import {
  LoadingState,
  ErrorState,
  EmptyState,
  SuccessState,
} from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import "../admin.css";
import "../admin-report-review.css";

const reportStatusLabels = {
  0: "Chờ xử lý",
  1: "Đang xem xét",
  2: "Đã giải quyết",
  3: "Bác bỏ / Không vi phạm",
};

const reportStatusTones = {
  0: "warning",
  1: "neutral",
  2: "success",
  3: "danger",
};

const emptyActorId = "00000000-0000-0000-0000-000000000000";

function displayActorId(value) {
  return value && value !== emptyActorId ? `ID: ${value.slice(0, 8)}…` : "";
}

const targetTypeLabels = {
  0: "Nhân vật",
  1: "Truyện",
  2: "Trang truyện",
};

function formatTargetType(value) {
  return targetTypeLabels[value] || `Đối tượng #${value}`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(date);
}

function formatEntityDateTime(value) {
  if (!value) return "Chưa cập nhật";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      }).format(date);
}

function formatDateTime(value) {
  if (!value) return "Chưa cập nhật";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date);
}

export default function AdminContentReportsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useQuery({
    queryKey: ["backend-content-reports", user.id],
    queryFn: ({ signal }) => adminService.listContentReports({ signal }),
  });
  const search = searchParams.get("search") || "";
  const requestedStatus = searchParams.get("status");
  const status = ["active", "0", "1", "2", "3", "all"].includes(requestedStatus) ? requestedStatus : "active";
  const requestedTargetType = searchParams.get("targetType");
  const targetType = ["0", "1", "2"].includes(requestedTargetType) ? requestedTargetType : "all";
  const rows = useMemo(
    () =>
      (query.data || []).filter(
        (item) =>
          `${item.id || ""} ${item.targetId || ""} ${item.reason || ""} ${item.createBy || ""} ${item.reporterName || ""} ${item.reporterEmail || ""}`
            .toLocaleLowerCase("vi")
            .includes(search.toLocaleLowerCase("vi")) &&
          (targetType === "all" || String(item.targetType) === targetType) &&
          (status === "active"
            ? [0, 1].includes(Number(item.status))
            : status === "all" || String(item.status) === status),
      ),
    [query.data, search, status, targetType],
  );
  const totalPages = Math.max(1, Math.ceil(rows.length / 10));
  const rawPage = Number(searchParams.get("page"));
  const currentPage = Math.min(
    totalPages,
    Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1,
  );

  function setFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value && (key === "status" || value !== "all")) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setSearchParams(next, { replace: key === "search" });
  }

  if (query.isLoading)
    return <LoadingState label="Đang tải báo cáo nội dung" />;
  if (query.isError && !query.data)
    return (
      <ErrorState
        title="Không thể tải báo cáo nội dung"
        message={query.error.message}
        onRetry={() => query.refetch()}
      />
    );

  return (
    <div className="workspace-dashboard admin-reports-page">
      <div className="workspace-page-heading">
        <div>
          <h1>Báo cáo vi phạm nội dung</h1>
        </div>
        <div className="admin-page-heading-actions">
          <AdminRefreshButton onClick={() => query.refetch()} isRefreshing={query.isFetching} />
          <WarningCircle size={42} className="admin-heading-icon" aria-hidden="true" />
        </div>
      </div>

      <section className="admin-filter-panel admin-content-reports-filter" aria-label="Lọc báo cáo vi phạm">
        <div className="admin-content-reports-search">
          <label className="admin-search">
            <span className="sr-only">Tìm báo cáo</span>
            <MagnifyingGlass size={18} aria-hidden="true" />
            <input
              aria-label="Tìm báo cáo nội dung"
              value={search}
              onChange={(event) => setFilter("search", event.target.value)}
              placeholder="Tìm kiếm theo tên, email, lý do hoặc loại nội dung"
            />
          </label>
        </div>
        {(search || requestedStatus || targetType !== "all") && (
          <button type="button" className="workspace-button workspace-button-quiet"
            onClick={() => setSearchParams({ status: "all" })}>Xóa bộ lọc</button>
        )}
        <div className="admin-content-reports-filter-row">
          <label>
            <span className="sr-only">Loại nội dung được báo cáo</span>
            <select
              aria-label="Loại nội dung được báo cáo"
              value={targetType}
              onChange={(event) => setFilter("targetType", event.target.value)}
            >
              <option value="all">Tất cả loại nội dung</option>
              <option value="0">Nhân vật</option>
              <option value="2">Trang truyện</option>
              <option value="1">Truyện</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Trạng thái xử lý báo cáo</span>
            <select
              aria-label="Trạng thái xử lý báo cáo"
              value={status}
              onChange={(event) => setFilter("status", event.target.value)}
            >
              <option value="active">Đang xử lý</option>
              <option value="all">Mọi trạng thái</option>
              {[0, 1, 2, 3].map((val) => (
                <option key={val} value={val}>
                  {reportStatusLabels[val]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {query.isError && (
        <p className="admin-refresh-note" role="status">
          Không thể làm mới; đang hiển thị dữ liệu đã tải trước đó.
        </p>
      )}

      {rows.length ? (
        <div className="admin-users-table-wrap">
          <table className="admin-users-table">
            <caption className="sr-only">Danh sách báo cáo vi phạm nội dung</caption>
            <thead>
              <tr>
                <th>Người gửi</th>
                <th>Email</th>
                <th>Loại nội dung</th>
                <th>Nội dung khiếu nại</th>
                <th>Thời gian gửi</th>
                <th>Thời gian cập nhật</th>
                <th>Trạng thái</th>
                <th className="admin-action-header">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice((currentPage - 1) * 10, currentPage * 10).map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="admin-user-cell">
                      {item.reporterName && (
                        <span className="admin-user-initial" aria-hidden="true">
                          {item.reporterName.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span>
                        <strong>{item.reporterName}</strong>
                        <small>{displayActorId(item.createBy)}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="admin-user-email">{item.reporterEmail}</span>
                  </td>
                  <td>
                    <span className="admin-report-type-badge">
                      {formatTargetType(item.targetType)}
                    </span>
                  </td>
                  <td>
                    <div className="admin-report-reason-col">
                      <strong title={item.reason}>
                        {item.reason || `Báo cáo vi phạm ${formatTargetType(item.targetType).toLowerCase()}`}
                      </strong>
                      {item.targetId && (
                        <small>Mã đối tượng: {item.targetId.slice(0, 8)}…</small>
                      )}
                    </div>
                  </td>
                  <td>
                    <span>{formatDate(item.createdAt)}</span>
                  </td>
                  <td>
                    <span>{formatEntityDateTime(item.updatedAt)}</span>
                  </td>
                  <td>
                    <StatusBadge
                      value={String(item.status ?? "unknown")}
                      label={reportStatusLabels[item.status] || `Mã ${item.status}`}
                      tone={reportStatusTones[item.status] || "neutral"}
                    />
                  </td>
                  <td>
                    <div className="admin-action-icons">
                      <Link
                        className="admin-icon-btn"
                        to={`/admin/reports/${item.id}`}
                        title="Xem chi tiết & xử lý"
                        aria-label={`Xem chi tiết báo cáo ${item.id}`}
                      >
                        <Eye size={18} aria-hidden="true" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="admin-table-footer">
            <nav
              className="admin-pagination admin-report-pagination"
              aria-label="Phân trang báo cáo"
            >
              <button
                type="button"
                className="workspace-button workspace-button-quiet"
                disabled={currentPage <= 1}
                onClick={() => setFilter("page", String(currentPage - 1))}
              >
                Trước
              </button>
              <span aria-live="polite">
                Trang {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                className="workspace-button workspace-button-quiet"
                disabled={currentPage >= totalPages}
                onClick={() => setFilter("page", String(currentPage + 1))}
              >
                Sau
              </button>
            </nav>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={WarningCircle}
          title={
            search ? "Không có báo cáo phù hợp" : "Chưa có báo cáo nội dung"
          }
          message={
            search
              ? "Thử tìm bằng tên, email, lý do hoặc loại nội dung."
              : status === "active"
                ? "Không còn báo cáo chờ xử lý. Chọn “Mọi trạng thái” để xem lịch sử."
                : "Danh sách hiện không có báo cáo nào."
          }
        />
      )}
    </div>
  );
}

const reviewFields = ["targetType", "targetId", "createBy", "targetOwnerId"];
const sameComplaint = (a, b) => ["id", "reason", "createdAt", ...reviewFields]
  .every(field => a[field] === b[field]);

export function AdminContentReportDetailPage() {
  const { user } = useAuth();
  const { reportId } = useParams();
  return <ReportReview key={`${user.id}:${reportId}`} user={user} reportId={reportId} />;
}

function ReportReview({ user, reportId }) {
  const [checkSession] = useState(() => isModuleMockMode("adminReports") ? () => {} : createSessionGuard());
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [storyResult, setStoryResult] = useState("");
  const unpublishing = useIsMutating({ mutationKey: ["admin-unpublish", user.id] }) > 0;
  const [accepted, setAccepted] = useState(null);
  const queryClient = useQueryClient();

  const [feedback, setFeedback] = useState("");
  const [errorFeedback, setErrorFeedback] = useState("");

  const query = useQuery({
    queryKey: ["backend-content-report", user.id, reportId],
    queryFn: ({ signal }) => {
      checkSession();
      return adminService.getContentReportRecord({ reportId, signal });
    },
  });
  const enrichmentQuery = useQuery({
    queryKey: ["backend-content-report-enrichment", user.id, reportId, ...reviewFields.map(field => query.data?.[field])],
    queryFn: ({ signal }) => {
      checkSession();
      return adminService.getContentReportEnrichment({ item: query.data, signal });
    },
    enabled: Boolean(query.data),
    staleTime: 30_000,
  });

  function verifyDecision(result, decision) {
    if (result.isError || !result.data) return;
    if (!sameComplaint(result.data, decision.reviewed)) {
      setErrorFeedback("Nội dung báo cáo đọc lại không khớp với bản đã xem. Hãy kiểm tra lại đối tượng và lý do.");
      return;
    }
    if (result.data.status !== decision.nextStatus) {
      setErrorFeedback("Trạng thái hiện tại khác với yêu cầu. Hãy kiểm tra lại báo cáo.");
      return;
    }
    setAccepted(null);
    setErrorFeedback("");
    setFeedback({ 1: "Đã nhận báo cáo để xem xét.", 2: "Đã giải quyết báo cáo.", 3: "Đã bác bỏ báo cáo." }[decision.nextStatus]);
  }

  const updateMutation = useMutation({
    retry: false,
    mutationFn: async ({ nextStatus, reviewed }) => {
      checkSession();
      // PATCH includes reason and target. Never copy an obsolete review over a newer one.
      const latest = await query.refetch();
      if (!active.current || latest.isError || !latest.data) return "unavailable";
      checkSession();
      if (!sameComplaint(latest.data, reviewed) || latest.data.status !== reviewed.status ||
          latest.data.updatedAt !== reviewed.updatedAt) return "changed";
      await adminService.updateContentReportStatus({
        reportId, targetType: reviewed.targetType, targetId: reviewed.targetId,
        reason: reviewed.reason, status: nextStatus,
      });
      return "accepted";
    },
    onMutate: () => { setFeedback(""); setErrorFeedback(""); },
    onSuccess: async (outcome, decision) => {
      if (outcome === "unavailable") {
        setErrorFeedback("Chưa kiểm tra được bản mới nhất. Chưa gửi quyết định.");
        return;
      }
      void queryClient.invalidateQueries({ queryKey: ["backend-content-reports", user.id] });
      if (outcome === "changed") {
        setErrorFeedback("Báo cáo đã thay đổi. Hãy xem lại bản mới trước khi quyết định.");
        return;
      }
      for (const key of ["admin-overview", "admin-audit"]) {
        void queryClient.invalidateQueries({ queryKey: [key, user.id] });
      }
      if (!active.current) {
        void queryClient.invalidateQueries({ queryKey: ["backend-content-report", user.id, reportId] });
        return;
      }
      setAccepted(decision);
      verifyDecision(await query.refetch(), decision);
    },
    onError: (err) => {
      setErrorFeedback(err.message || "Không thể cập nhật trạng thái báo cáo.");
      setFeedback("");
      if (err.code === "SESSION_CHANGED") return;
      try { checkSession(); } catch { return; }
      if (err.status === 409 || !err.status || err.status >= 500) {
        void queryClient.invalidateQueries({ queryKey: ["backend-content-report", user.id, reportId] });
        void queryClient.invalidateQueries({ queryKey: ["backend-content-reports", user.id] });
      }
    },
  });

  async function readAgain(refreshPreview = false) {
    const result = await query.refetch();
    if (!active.current) return;
    // A changed target starts its own query. Never refresh evidence for the previous target.
    if (refreshPreview && result.isSuccess && reviewFields.every(field => query.data[field] === result.data[field])) {
      await enrichmentQuery.refetch();
    }
    if (accepted) verifyDecision(result, accepted);
    else if (result.isSuccess) {
      updateMutation.reset();
      setErrorFeedback("");
      setFeedback("");
    }
  }

  if (query.isLoading)
    return <LoadingState label="Đang tải chi tiết báo cáo" />;
  if (query.isError && !query.data)
    return (
      <ErrorState
        title="Không thể mở báo cáo"
        message={query.error.message}
        onRetry={() => query.refetch()}
      />
    );

  const item = query.data ? { ...query.data, ...(enrichmentQuery.data || {}) } : query.data;
  const reviewContextPending = [1, 2].includes(item?.targetType) && (enrichmentQuery.isFetching || enrichmentQuery.isError || item?.previewMismatch);
  const sessionChanged = updateMutation.error?.code === "SESSION_CHANGED" || query.error?.code === "SESSION_CHANGED";
  const unknownOutcome = updateMutation.isError && (!updateMutation.error.status || updateMutation.error.status >= 500);
  const blocked = Boolean(accepted || sessionChanged || unknownOutcome || query.isError || query.isFetching ||
    updateMutation.isPending || ![0, 1, 2].includes(item?.targetType) || typeof item?.targetId !== "string" || !item.targetId.trim() || typeof item?.reason !== "string");
  if (!item || typeof item !== "object" || Array.isArray(item) || typeof item.id !== "string")
    return (
      <ErrorState
        title="Dữ liệu báo cáo không hợp lệ"
        message="Không thể đọc thông tin báo cáo. Vui lòng thử lại."
        onRetry={() => query.refetch()}
      />
    );

  return (
    <div className="workspace-dashboard admin-report-detail-page">
      <div className="admin-detail-back">
        <Link className="workspace-button workspace-button-quiet admin-report-back-button" to="/admin/reports">
          <ArrowLeft size={17} aria-hidden="true" />
          Quay lại hàng chờ xử lý
        </Link>
      </div>

      <div className="workspace-page-heading admin-report-detail-heading">
        <div>
          <h1>Báo cáo vi phạm: {item.reason || formatTargetType(item.targetType)}</h1>
          <p className="admin-report-heading-meta">{formatTargetType(item.targetType)} · Gửi lúc {formatDateTime(item.createdAt)}</p>
        </div>
        <div className="admin-page-heading-actions">
          <AdminRefreshButton
            disabled={unpublishing || updateMutation.isPending || sessionChanged}
            onClick={() => readAgain(true)}
            isRefreshing={query.isFetching || enrichmentQuery.isFetching}
          />
          <div className="admin-report-status-block">
            <span>Trạng thái hiện tại</span>
            <StatusBadge
              value={String(item.status ?? "unknown")}
              label={reportStatusLabels[item.status] || "Chưa xác định"}
              tone={reportStatusTones[item.status] || "neutral"}
            />
          </div>
        </div>
      </div>

      <section className="admin-report-detail-card">
        <div className="admin-report-summary-heading">
          <span className="admin-report-summary-icon"><Flag size={19} weight="fill" aria-hidden="true" /></span>
          <div>
            <h2>Thông tin báo cáo</h2>
          </div>
        </div>
        <dl className="admin-user-meta admin-report-meta">
          <div>
            <dt>Loại nội dung bị báo cáo</dt>
            <dd><strong>{formatTargetType(item.targetType)}</strong>{item.targetTitle && <span> · {item.targetTitle}</span>}{Number(item.targetType) === 2 && item.targetStoryTitle && <span> · Truyện {item.targetStoryTitle}</span>}</dd>
          </div>
          <div className="admin-report-reason-field">
            <dt>Lý do khiếu nại</dt>
            <dd>{item.reason || "Chưa có mô tả chi tiết."}</dd>
          </div>
          <div>
            <dt>Người gửi báo cáo</dt>
            <dd>
              <strong>{item.reporterName || (enrichmentQuery.isFetching ? "Đang tải thông tin người gửi…" : "Chưa xác định")}</strong>
              {item.reporterEmail && (
                <span className="admin-report-reporter-email">
                  {item.reporterEmail}
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt>Thời gian gửi</dt>
            <dd>{formatEntityDateTime(item.createdAt)}</dd>
          </div>
          <div>
            <dt>Thời gian cập nhật</dt>
            <dd>{formatEntityDateTime(item.updatedAt)}</dd>
          </div>
        </dl>

        {item.targetPreviewError && <p className="admin-mutation-error" role="alert">{item.targetPreviewError}</p>}
        {Number(item.targetType) === 0 && !item.targetTitle && <p className="admin-refresh-note">Chưa có bản xem trước nhân vật. Mã nhân vật <code>{item.targetId}</code></p>}
        {item.targetTitle && Number(item.targetType) === 0 && (
          <section className={`admin-report-target-preview admin-report-image-preview admin-report-image-preview-${Number(item.targetType)}`} aria-label="Xem trước nội dung bị báo cáo">
            {item.targetCoverImageUrl && <img src={item.targetCoverImageUrl} alt={`Hình minh họa ${item.targetTitle}`} />}
            <div><h2>{item.targetTitle}</h2>{item.targetStoryTitle && <p>Truyện: {item.targetStoryTitle}</p>}{item.targetDescription && <p>{item.targetDescription}</p>}</div>
          </section>
        )}

        {[1, 2].includes(Number(item.targetType)) && (
          <section className="admin-report-story-pages" aria-label="Các trang truyện bị báo cáo">
            {!item.targetReader && <h2>Nội dung truyện</h2>}
            {enrichmentQuery.isFetching && <p className="admin-refresh-note" role="status">Đang tải nội dung truyện để xem xét…</p>}
            {item.targetPagesError && <p className="admin-refresh-note" role="status">Chưa tải được phần nội dung truyện: {item.targetPagesError}</p>}
            {!enrichmentQuery.isFetching && !item.targetPagesError && !item.previewMismatch && item.targetPages?.length === 0 && <p>Truyện không có trang nào để xem xét.</p>}
            {item.targetReader && <ReportedStoryReader key={item.targetId} story={item.targetReader} singlePage={Number(item.targetType) === 2} />}
          </section>
        )}


        {query.isError && <p role="alert">Chưa đọc lại được báo cáo. Dữ liệu hiển thị có thể cũ. <button type="button" disabled={query.isFetching || sessionChanged} onClick={() => readAgain()}>Đọc lại trạng thái</button></p>}
        {feedback && <SuccessState>{feedback}</SuccessState>}
        {errorFeedback && <p className="admin-mutation-error" role="alert">{errorFeedback}</p>}
        {(unknownOutcome || (accepted && !query.isError && !updateMutation.isPending)) && (
          <p role="alert">Chưa xác nhận được kết quả. Chỉ đọc lại trạng thái, không gửi lại quyết định.{" "}
            <button type="button" disabled={query.isFetching} onClick={() => readAgain()}>Đối chiếu trạng thái</button>
          </p>
        )}
        {updateMutation.isPending && updateMutation.variables?.nextStatus === 1 && <p className="admin-refresh-note" role="status">Đang chuyển báo cáo sang giai đoạn xem xét…</p>}

        {storyResult && <p role="status">{storyResult}</p>}
        {moduleApiModes.adminReports === "real" && [1, 2].includes(item.targetType) && item.reviewedTemplate && !item.previewMismatch && (
          <section className="admin-report-unpublish" aria-label="Quản lý phát hành">
            <strong>Truyện · {item.reviewedTemplate.title}</strong>
            <AdminUnpublishStoryButton story={item.reviewedTemplate} report={query.data}
              disabled={blocked || reviewContextPending || !!item.targetPreviewError} onResult={setStoryResult} />
          </section>
        )}
        <div className="admin-report-actions-box">
          <div className="admin-report-actions-info">
            <h3>Xử lý khiếu nại nội dung</h3>
            {Number(item.status) === 1 && <p>Quyết định chỉ cập nhật trạng thái báo cáo. Nội dung và tài khoản vẫn giữ nguyên.</p>}
            {Number(item.status) === 0 && <p>Nhận xử lý để bắt đầu xem xét báo cáo.</p>}
          </div>
          <div className="admin-report-actions-buttons">
            {item.status === 0 && <button className="workspace-button" type="button" disabled={unpublishing || blocked || reviewContextPending} onClick={() => updateMutation.mutate({ reviewed: query.data, nextStatus: 1 })}><Eye size={16} aria-hidden="true" /> Nhận xử lý</button>}
            {item.status === 1 && <>
              <button className="workspace-button" type="button" disabled={unpublishing || blocked || reviewContextPending} onClick={() => updateMutation.mutate({ reviewed: query.data, nextStatus: 2 })}><Check size={16} aria-hidden="true" /> {updateMutation.isPending ? "Đang xử lý…" : "Xác nhận xử lý"}</button>
              <button className="workspace-button workspace-button-danger" type="button" disabled={unpublishing || blocked || reviewContextPending} onClick={() => updateMutation.mutate({ reviewed: query.data, nextStatus: 3 })}><X size={16} aria-hidden="true" /> Từ chối</button>
            </>}
            {[2, 3].includes(Number(item.status)) && <p className="admin-report-closed-note">Báo cáo đã kết thúc. Hồ sơ được giữ trong lịch sử kiểm duyệt và không còn nằm trong hàng chờ xử lý.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}

