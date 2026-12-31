import { adminRuleQuery } from "../services/adminRuleQueries";
import { useCatalogActions, useCatalogQuery, useCatalogRecovery } from "../useCatalogActions";
import { findModerationDuplicate } from "../../moderation/services/moderationDuplicates";
import { moderationStatus } from "../../moderation/services/moderationRuleService";
import { sortByName } from "../../../lib/sort";
import AdminDialog from "../components/AdminDialog";
import AdminCatalogWarning from "../components/AdminCatalogWarning";
import AdminStatusButton from "../components/AdminStatusButton";
import { PencilSimple, Plus, Prohibit, WarningCircle, X } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { adminService } from "../services/adminService";
import AdminRefreshButton from "../components/AdminRefreshButton";
import { ErrorState, LoadingState, EmptyState } from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import "../admin.css";

const blankKeyword = { action: "0", keyword: "", description: "" };

const statuses = {
  draft: "Bản nháp", pending: "Chờ duyệt", active: "Đang áp dụng",
  disabled: "Ngưng áp dụng", archived: "Lưu trữ", unknown: "Chưa xác định",
};
const statusKeys = ["draft", "pending", "active", "disabled", "archived"];
const actions = ["Từ chối nội dung", "Chuyển kiểm duyệt"];

const keywordService = {
  sameTarget: (row, latest) => row.keyword === latest.keyword && row.action === latest.action,
  get: async ({ id }) => {
    const item = await adminService.getRestrictedKeyword({ keywordId: id });
    if (!item || item.id !== id || ![0, 1].includes(item.action) ||
        typeof item.keyword !== "string" || !item.keyword.trim() ||
        (item.description != null && typeof item.description !== "string"))
      throw new Error("Không thể xác nhận dữ liệu từ khóa. Hãy làm mới danh sách.");
    return item;
  },
  create: ({ payload }) => adminService.createRestrictedKeyword({ payload }),
  update: ({ id, payload }) => {
    const { keyword, description, action, status } = payload;
    return adminService.updateRestrictedKeyword({
      keywordId: id, payload: { keyword, description, action, status },
    });
  },
};

function mapKeyword(item) {
  const status = moderationStatus(item);
  return {
    ...item,
    value: item.keyword,
    reason: item.description || "",
    statusKey: statusKeys[status] ?? "unknown",
  };
}

export default function AdminRestrictionsPage({ embedded = false }) {
  const { user, sessionGeneration } = useAuth();
  return <KeywordCatalog key={sessionGeneration + ":" + user.id} user={user} embedded={embedded} />;
}

function KeywordCatalog({ user, embedded }) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [editor, setEditor] = useState(null);
  const [formValues, setFormValues] = useState(blankKeyword);
  const [formError, setFormError] = useState("");

  const catalog = useCatalogQuery(adminRuleQuery(user.id, "restrictedKeywords"));
  const { query: keywordQuery } = catalog;
  const items = useMemo(() => sortByName((keywordQuery.data || []).map(mapKeyword), (item) => item.value), [keywordQuery.data]);
  const search = searchParams.get("search") || "";

  const rawStatus = searchParams.get("status");
  const selected = Object.hasOwn(statuses, rawStatus) ? rawStatus : "all";
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("vi");
    return items.filter(item => (selected === "all" || item.statusKey === selected) &&
      (!term || (item.value + " " + item.reason).toLocaleLowerCase("vi").includes(term)));
  }, [items, search, selected]);

  async function refresh() {
    await Promise.all([
      "admin-restricted-keywords", "admin-audit", "admin-overview",
    ].map(key => queryClient.invalidateQueries({ queryKey: [key, user.id] })));
  }
  const {
    checkRecovery, saveOptions, refreshWrite, toggleConfirmed, acceptCurrent,
    toggle: toggleMutation, warning, blocked, reload,
  } = useCatalogActions({
    ...catalog, kind: "restrictedKeywords", service: keywordService, refresh,
  });
  const saveMutation = useMutation({
    ...saveOptions,
    onSuccess: async (result) => {
      setEditor(null);
      setFormValues(blankKeyword);
      await refreshWrite(result);
    },
  });
  const recovery = useCatalogRecovery(saveMutation, keywordQuery, checkRecovery);
  const busy = blocked || saveMutation.isPending;
  const locked = busy || recovery.uncertain;

  const possibleDuplicate = recovery.checkedCreation && editor && !editor.id &&
    findModerationDuplicate(items, "restrictedKeywords", formValues.keyword);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value && (key !== "status" || value !== "all")) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: key === "search" });
  }

  function openEditor(item) {
    setFormError("");
    saveMutation.reset();
    toggleMutation.reset();
    recovery.clear();
    setFormValues(item ? {
      action: [0, 1].includes(item.action) ? String(item.action) : "",
      keyword: item.keyword || "",
      description: item.description || "",
    } : blankKeyword);
    setEditor(item || { id: null });
  }

  function saveKeyword(event) {
    event.preventDefault();
    if (locked || possibleDuplicate || !editor) return;
    if (!formValues.keyword.trim()) {
      setFormError("Nh\u1eadp t\u1eeb kh\u00f3a tr\u01b0\u1edbc khi l\u01b0u.");
      return;
    }
    setFormError("");
    recovery.clear();
    saveMutation.mutate({
      id: editor.id, original: editor,
      payload: {
        action: Number(formValues.action),
        keyword: formValues.keyword.trim(),
        description: formValues.description.trim(),
        status: event.nativeEvent.submitter?.value === "draft" ? 0 : 2,
      },
    });
  }

  if (keywordQuery.isLoading) return <LoadingState label="Đang tải từ khóa hạn chế" />;
  if (keywordQuery.isError && !keywordQuery.data) return <ErrorState title="Không thể tải từ khóa hạn chế" message={keywordQuery.error.message} onRetry={() => keywordQuery.refetch()} />;

  return (
    <div className="workspace-dashboard admin-restrictions-page">
      {!embedded && (
      <div className="workspace-page-heading">
        <div>
          <h1>Từ khóa hạn chế</h1>
        </div>
        <div className="admin-page-heading-actions">
          <AdminRefreshButton onClick={reload} isRefreshing={keywordQuery.isFetching} disabled={keywordQuery.isPaused} />
          <Prohibit size={43} className="admin-heading-icon" aria-hidden="true" />
        </div>
      </div>
      )}

      <AdminCatalogWarning warning={warning} retry={embedded ? reload : null} retryLabel="Tải lại từ khóa" reading={keywordQuery.fetchStatus !== "idle"} acceptCurrent={acceptCurrent} />
      <section className="admin-filter-panel">
        <div className="admin-filter-title">
          <label className="admin-search">
            <span className="sr-only">Tìm từ khóa hoặc lý do</span>
            <input type="search" aria-label="Tìm từ khóa hoặc lý do" value={search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Tìm từ khóa hoặc lý do" />
          </label>
          <select aria-label="Lọc trạng thái từ khóa" className="admin-keyword-filter"
            value={selected} onChange={event => updateFilter("status", event.target.value)}>
            <option value="all">Tất cả trạng thái</option>
            {Object.entries(statuses).map(([value, label]) =>
              <option key={value} value={value}>{label}</option>)}
          </select>
          {keywordQuery.data && <strong>{filtered.length} mục</strong>}
          {(search || searchParams.has("status")) && <button type="button" className="workspace-button workspace-button-quiet" onClick={() => {
            const next = new URLSearchParams(searchParams);
            for (const key of ["search", "status", "page"]) next.delete(key);
            setSearchParams(next);
          }}><X size={16} aria-hidden="true" /> Xóa lọc</button>}
          <button className="workspace-button" type="button" disabled={busy} onClick={() => openEditor(null)}>
            <Plus size={16} aria-hidden="true" /> Thêm từ khóa
          </button>
        </div>
      </section>

      {keywordQuery.isPaused && !keywordQuery.data ? null : filtered.length ? (
        <div className="admin-users-table-wrap">
          <table className="admin-users-table">
            <caption className="sr-only">Danh sách từ khóa hạn chế</caption>
            <thead>
              <tr>
                <th>Từ khóa</th>
                <th>Mô tả / Mục đích</th>
                <th>Trạng thái</th>
                <th className="admin-action-header">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="admin-keyword-cell">
                      <strong className="admin-catalog-primary">{item.value}</strong>
                      <small>{actions[item.action] ?? "Chưa xác định cách xử lý"}</small>
                    </div>
                  </td>
                  <td>
                    <span className="admin-table-desc" title={item.reason}>
                      {item.reason || "Chưa có mô tả chi tiết."}
                    </span>
                  </td>
                  <td>
                    <StatusBadge
                      value={item.statusKey}
                      label={statuses[item.statusKey]}
                      tone={item.statusKey === "active" ? "success" : "neutral"}
                    />
                  </td>
                  <td className="admin-catalog-td-actions">
                    <div className="admin-action-icons">
                      <button
                        className="admin-icon-btn"
                        type="button"
                        aria-label={`Sửa từ khóa ${item.value}`}
                        onClick={() => openEditor(item)}
                        disabled={busy || ["pending", "unknown"].includes(item.statusKey)}
                        title={item.statusKey === "pending" ? "Đề xuất chờ duyệt; xử lý trong hàng chờ Admin" : "Sửa từ khóa"}
                      >
                        <PencilSimple size={16} aria-hidden="true" />
                      </button>
                      <AdminStatusButton
                        active={item.statusKey === "active"}
                        name={`từ khóa ${item.value}`}
                        disabled={busy || !["active", "disabled"].includes(item.statusKey) || ![0, 1].includes(item.action)}
                        onChange={() => toggleMutation.mutate(item)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={Prohibit}
          title={items.length ? "Không có từ khóa phù hợp" : "Chưa có từ khóa hạn chế"}
          message={items.length ? "Thử đổi từ khóa hoặc bộ lọc." : "Chưa có từ khóa hạn chế nào."}
        />
      )}

      {toggleMutation.isError && !warning && (
        <p className="admin-mutation-error" role="alert">
          <WarningCircle size={16} aria-hidden="true" /> {toggleMutation.error.message}
        </p>
      )}
      {toggleConfirmed && !warning && !keywordQuery.isFetching && <p className="workspace-inline-success" role="status">Đã cập nhật trạng thái từ khóa.</p>}

      {editor && (
        <AdminDialog
          className="admin-editor-panel"
          labelledBy="keyword-editor-title"
          onClose={() => { if (!saveMutation.isPending && !recovery.reading) setEditor(null); }}
        >
          <div className="admin-dialog-heading">
            <div>
              <h2 id="keyword-editor-title">{editor.id ? "Sửa từ khóa" : "Thêm từ khóa"}</h2>
            </div>
            <button className="icon-button" type="button" aria-label="Đóng biểu mẫu từ khóa" onClick={() => setEditor(null)} disabled={saveMutation.isPending || recovery.reading}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={saveKeyword}>
            <fieldset className="admin-editor-fields" disabled={locked}>
              <label className="admin-catalog-field">
                <span>Từ khóa <b>*</b></span>
                <input autoFocus value={formValues.keyword} onChange={(event) => setFormValues((current) => ({ ...current, keyword: event.target.value }))} />
              </label>
              <label className="admin-catalog-field">
                <span>Mô tả</span>
                <textarea value={formValues.description} onChange={(event) => setFormValues((current) => ({ ...current, description: event.target.value }))} />
              </label>
            </fieldset>
            {formError && <p className="admin-field-error" role="alert">{formError}</p>}
            <label className="admin-catalog-field">Hành động
              <select disabled={locked} required value={formValues.action} onChange={event => setFormValues(current => ({ ...current, action: event.target.value }))}>
                <option value="" disabled>Chọn cách xử lý</option>
                <option value="0">Từ chối nội dung</option>
                <option value="1">Chuyển kiểm duyệt</option>
              </select>
            </label>
            {saveMutation.isError && <p className="admin-mutation-error" role="alert">{saveMutation.error.message}</p>}
            {possibleDuplicate ? (
              <p role="alert" className="admin-field-error">
                Từ khóa đã có trong danh sách. Hãy đóng biểu mẫu để kiểm tra mục đó hoặc nhập từ khóa khác.
              </p>
            ) : recovery.message && <p role="status">{recovery.message}</p>}
            {recovery.uncertain && (
              <>
                <p>Kết quả chưa xác định. Hãy tải lại danh sách để tránh ghi trùng.</p>
                <button className="workspace-button workspace-button-quiet" type="button"
                  disabled={recovery.reading} onClick={recovery.reconcile}>Tải danh sách để đối chiếu</button>
              </>
            )}
            <div className="admin-dialog-actions">
              <button className="workspace-button workspace-button-quiet" type="submit" value="draft" disabled={locked || Boolean(possibleDuplicate)}>Lưu nháp</button>
              <button className="workspace-button" type="submit" disabled={locked || Boolean(possibleDuplicate)}>{saveMutation.isPending ? "\u0110ang l\u01b0u\u2026" : "\u00c1p d\u1ee5ng"}</button>
            </div>
          </form>
        </AdminDialog>
      )}
    </div>
  );
}
