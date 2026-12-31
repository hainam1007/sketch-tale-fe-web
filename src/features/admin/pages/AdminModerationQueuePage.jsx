import { adminRuleQuery } from "../services/adminRuleQueries";
import { useConfirmToast } from "../../../components/feedback/useConfirmToast";
import { useAdminOnline, useAdminSession } from "../useAdminSession";
import { useProposalSession } from "../../moderation/useProposalSession";
import { useState } from "react";
import { ArrowClockwise, Check, Clock, Prohibit, WarningCircle } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { onlineManager, skipToken, useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import { sameProposal, moderationOwnerId, moderationRuleService, moderationRuleStatuses, moderationStatus, wf05ApiEnabled } from "../../moderation/services/moderationRuleService";
import "../admin.css";

function requireConnection() {
  if (!onlineManager.isOnline()) throw new Error("Chưa gửi quyết định vì mất kết nối. Hãy kiểm tra lại khi có mạng.");
}

const ruleKinds = [
  { kind: "restrictedKeywords", label: "Từ cấm", field: "keyword" },
  { kind: "prohibitedThemes", label: "Chủ đề cấm", field: "name" },
];

function createdAt(item) {
  if (!item.createdAt || Number.isNaN(new Date(item.createdAt).getTime())) return "Ngày tạo chưa được cung cấp";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(item.createdAt));
}

async function verifyDecision({ kind, item, targetStatus }, check) {
  check();
  const saved = await moderationRuleService.get({ kind, id: item.id });
  check();
  if (!sameProposal(kind, saved, item, targetStatus))
    throw new Error("Nội dung hoặc trạng thái đọc lại chưa khớp với quyết định.");
  return saved;
}

async function reviewProposal(variables, check, checkSession) {
  const { kind, item, targetStatus } = variables;
  check();
  requireConnection();
  let latest;
  try {
    latest = await moderationRuleService.get({ kind, id: item.id });
  } catch (error) {
    if (error.code === "SESSION_CHANGED") throw error;
    throw new Error("Chưa gửi quyết định vì không đọc được đề xuất. Hãy thử lại.");
  }
  check();
  if (!sameProposal(kind, latest, item, 1))
    throw new Error("Đề xuất đã thay đổi hoặc không còn chờ duyệt. Hãy kiểm tra lại nội dung.");
  requireConnection();
  let accepted = false;
  try {
    await moderationRuleService.update({ kind, id: item.id, payload: { ...latest, status: targetStatus } });
    accepted = true;
    // A submitted decision still needs verification if its page was closed.
    return await verifyDecision(variables, checkSession);
  } catch (error) {
    error.uncertain = accepted || error.code === "NETWORK_ERROR" || error.status >= 500;
    throw error;
  }
}

export default function AdminModerationQueuePage({ embedded = false }) {
  const { user, sessionGeneration } = useAuth();
  return <ProposalQueue key={sessionGeneration + ":" + user.id} user={user} embedded={embedded} />;
}

function ProposalQueue({ user, embedded }) {
  const online = useAdminOnline();
  const checkSession = useAdminSession();
  const checkPage = useProposalSession();
  function check() {
    checkSession();
    checkPage();
  }
  const confirm = useConfirmToast();
  const client = useQueryClient();
  const mutationKey = ["admin-review-decisions", user.id];
  const processing = useIsMutating({ mutationKey, exact: true }) > 0;
  const { data: unverified = [] } = useQuery({ queryKey: mutationKey, queryFn: skipToken });
  const [notice, setNotice] = useState(null);
  function options(kind) {
    const { queryKey, queryFn } = adminRuleQuery(user.id, kind, true);
    return {
      queryKey,
      enabled: wf05ApiEnabled,
      queryFn: context => {
        checkSession();
        return queryFn(context);
      },
    };
  }
  const keywordQuery = useQuery(options("restrictedKeywords"));
  const themeQuery = useQuery(options("prohibitedThemes"));
  const queryFor = kind => adminRuleQuery(user.id, kind, true).queryKey;
  const queries = [keywordQuery, themeQuery];
  const noticeQuery = notice?.kind === "restrictedKeywords" ? keywordQuery : themeQuery;
  const showNotice = notice && noticeQuery.isSuccess && noticeQuery.fetchStatus === "idle" &&
    noticeQuery.dataUpdatedAt === notice.updatedAt &&
    noticeQuery.data.find(row => row.id === notice.row.id) === notice.row;
  function rememberDecision(variables, message) {
    client.setQueryData(mutationKey, (current = []) => [
      ...current.filter(entry => entry.kind !== variables.kind || entry.item.id !== variables.item.id),
      { ...variables, message },
    ]);
  }

  async function confirmed(saved, variables) {
    checkSession();
    const key = queryFor(variables.kind);
    await Promise.all([
      client.invalidateQueries({ queryKey: key }),
      client.invalidateQueries({ queryKey: ["admin-overview", user.id] }),
      client.invalidateQueries({ queryKey: ["admin-audit", user.id] }),
    ]);
    checkSession();
    const list = client.getQueryState(key);
    const row = list?.data?.find(item => item.id === variables.item.id);
    if (list?.status !== "success" || !sameProposal(variables.kind, row, saved, variables.targetStatus)) {
      rememberDecision(variables, "Chi tiết đã cập nhật nhưng danh sách chưa xác nhận quyết định.");
      return;
    }
    client.setQueryData(mutationKey, current => current?.filter(entry =>
      entry.kind !== variables.kind || entry.item.id !== variables.item.id));
    setNotice({
      kind: variables.kind,
      row,
      updatedAt: list.dataUpdatedAt,
      message: "Đã cập nhật đề xuất thành “" + moderationRuleStatuses[moderationStatus(saved)] + "”.",
    });
  }
  const decision = useMutation({
    mutationKey,
    networkMode: "always",
    mutationFn: variables => reviewProposal(variables, check, checkSession),
    onSuccess: confirmed,
    onError: async (error, variables) => {
      if (error.code === "SESSION_CHANGED") return;
      try { checkSession(); } catch { return; }
      if (error.uncertain) rememberDecision(variables, error.message);
      else if (onlineManager.isOnline()) await client.invalidateQueries({ queryKey: queryFor(variables.kind) });
    },
  });
  const verification = useMutation({
    mutationKey,
    mutationFn: variables => verifyDecision(variables, checkSession),
    onSuccess: async (saved, variables) => {
      decision.reset();
      await confirmed(saved, variables);
    },
  });
  const busy = !online || processing || decision.isPending || verification.isPending;
  function isLocked(kind, item) {
    return busy || unverified.some(entry => entry.kind === kind && entry.item.id === item.id);
  }
  async function decide(kind, item, targetStatus) {
    if (isLocked(kind, item)) return;
    if (targetStatus === 0 && !await confirm({
      title: "Trả đề xuất về nháp?",
      message: "Người tạo có thể sửa và gửi lại “" + (item.keyword ?? item.name) + "”.",
      confirmLabel: "Xác nhận trả về nháp",
    })) return;
    setNotice(null);
    verification.reset();
    decision.mutate({ kind, item, targetStatus });
  }

  const isLoading = queries.every((query) => query.isLoading);
  const failed = queries.filter(query => query.isError);
  const errors = [...new Set(failed.map(query => query.error.message))];
  const retryFailed = () => Promise.all(failed.filter(query => !query.isFetching).map(query => query.refetch()));
  if (!wf05ApiEnabled) return <section className="workspace-dashboard wf05-page">{!embedded && (<header className="workspace-page-heading"><div><h1>Đề xuất cấm</h1></div><Prohibit size={42} className="admin-heading-icon" aria-hidden="true" /></header>)}<section className="wf05-reconcile"><strong>Chưa thể dùng tính năng này</strong><p>Việc gửi và xử lý đề xuất đang tạm dừng. Bạn vẫn có thể xem các danh mục hiện có.</p><div className="wf05-rule-actions"><Link className="workspace-button workspace-button-quiet" to="/admin/moderation?section=keywords">Danh mục từ khóa</Link><Link className="workspace-button workspace-button-quiet" to="/admin/moderation?section=themes">Danh mục chủ đề cấm</Link></div></section></section>;
  const unavailable = failed.length === queries.length;
  return (
    <section className="workspace-dashboard wf05-page">
      {!embedded && (<header className="workspace-page-heading"><div><h1>Đề xuất cấm</h1></div><Prohibit size={42} className="admin-heading-icon" aria-hidden="true" /></header>)}
      {!online && <p className="wf05-reconcile" role="status">Tạm dừng xử lý đề xuất cho đến khi có kết nối.</p>}
      {isLoading && <LoadingState label="Đang tải đề xuất cấm" />}
      {unavailable && (
        <ErrorState title="Không thể tải đề xuất cấm" message={errors.join(" · ")} onRetry={retryFailed} />
      )}
      {!unavailable && failed.length > 0 && (
        <div className="wf05-reconcile" role="alert">
          <strong>Một số danh mục chưa tải được</strong>
          <p>{errors.join(" · ")}</p>
          <button className="workspace-button workspace-button-quiet" type="button"
            disabled={!online || failed.every(query => query.isFetching)} onClick={retryFailed}>Thử tải lại</button>
        </div>
      )}
      {!isLoading && !unavailable && ruleKinds.map(({ kind, label, field }, index) => {
        const kindQuery = queries[index];
        const pending = (kindQuery.data || []).filter((item) => moderationStatus(item) === 1);
        const hasUnknownOwner = pending.some((item) => !moderationOwnerId(item));
        return (
          <section className="wf05-list-panel" aria-label={`Đề xuất ${label.toLocaleLowerCase("vi")} chờ duyệt`} key={kind}>
            <div className="wf05-section-heading">
              <div>
                <h2>{kindQuery.isPaused || kindQuery.isError || kindQuery.isLoading
                  ? label
                  : pending.length + " đề xuất chờ xử lý"}</h2>
              </div>
              <button className="workspace-button workspace-button-quiet" type="button" onClick={() => kindQuery.refetch()} disabled={!online || kindQuery.fetchStatus !== "idle"}>
                <ArrowClockwise size={16} aria-hidden="true" /> Làm mới
              </button>
            </div>
            {hasUnknownOwner && <p className="wf05-owner-note">Một số bản ghi không có mã người tạo hợp lệ. Có thể xử lý nội dung, nhưng máy chủ cần được xác minh để đảm bảo đúng quyền và lưu lịch sử người duyệt.</p>}
            {kindQuery.isPaused ? (
              <p role="status">Đang chờ kết nối để tải đề xuất {label.toLocaleLowerCase("vi")}…</p>
            ) : kindQuery.isLoading ? (
              <p role="status">Đang tải đề xuất {label.toLocaleLowerCase("vi")}…</p>
            ) : kindQuery.isError ? (
              <p className="admin-mutation-error" role="alert">Không thể tải đề xuất {label.toLocaleLowerCase("vi")}.</p>
            ) : pending.length ? (
              <div className="wf05-rule-list">{pending.map((item) => <article className="wf05-rule-row" key={`${kind}:${item.id}`}>
                <div className="wf05-rule-copy">
                  <div className="wf05-rule-meta"><StatusBadge value="pending" label="Chờ duyệt" tone="gold" /><span>{createdAt(item)}</span></div>
                  <small>{["Từ chối nội dung", "Chuyển kiểm duyệt"][item.action] ?? "Chưa xác định hành động"}</small>
                  <h3>{item[field] || "Chưa có nội dung"}</h3>
                  <p>{item.description || "Không có mô tả."}</p>
                </div>
                <div className="wf05-rule-actions">
                  <button className="workspace-button workspace-button-quiet" type="button" disabled={isLocked(kind, item) || kindQuery.isFetching} onClick={() => decide(kind, item, 0)}>Trả về nháp</button>
                  <button className="workspace-button" type="button" disabled={isLocked(kind, item) || kindQuery.isFetching} onClick={() => decide(kind, item, 2)}><Check size={16} aria-hidden="true" /> Duyệt</button>
                </div>
              </article>)}</div>
            ) : (
              <div className="wf05-empty"><Clock size={25} aria-hidden="true" /><h3>Chưa có đề xuất</h3></div>
            )}
          </section>
        );
      })}
      {showNotice && <p className="workspace-inline-success" role="status">{notice.message}</p>}
      {decision.isError && !decision.error.uncertain && <p className="admin-mutation-error" role="alert"><WarningCircle size={17} aria-hidden="true" /> {decision.error.message}</p>}
      {unverified.map(entry => (
        <div key={entry.kind + ":" + entry.item.id} className="wf05-reconcile" role="alert">
          <strong>Chưa xác nhận quyết định cho “{entry.item.keyword ?? entry.item.name}”</strong>
          <p>{verification.variables === entry && verification.error ? verification.error.message : entry.message} Không gửi lại quyết định.</p>
          <button className="workspace-button workspace-button-quiet" type="button"
            disabled={busy} onClick={() => { setNotice(null); verification.mutate(entry); }}>
            <ArrowClockwise size={16} aria-hidden="true" /> Đối chiếu bằng GET
          </button>
        </div>
      ))}
    </section>
  );
}
