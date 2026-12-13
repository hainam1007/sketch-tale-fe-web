import { sortByName } from "../../../lib/sort";
import AdminStatusButton from "../components/AdminStatusButton";
import { PencilSimple, Plus, Prohibit, WarningCircle, X } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { adminService } from "../services/adminService";
import AdminRefreshButton from "../components/AdminRefreshButton";
import { ErrorState, LoadingState, EmptyState } from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import "../admin.css";

const blankKeyword = { keyword: "", description: "" };

function mapKeyword(item) {
  const status = Number(item.status);
  const statusKey = ({ 0: "draft", 1: "pending", 2: "active", 3: "disabled", 4: "archived" })[status] || "unknown";
  return {
    ...item,
    type: "Từ khóa",
    scope: "Toàn nội dung",
    value: item.keyword || "",
    reason: item.description || "",
    updatedAt: item.updatedAt || item.createdAt,
    status: statusKey,
    backendStatus: status,
  };
}

export default function AdminRestrictionsPage({ embedded = false }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const [editor, setEditor] = useState(null);
  const [formValues, setFormValues] = useState(blankKeyword);
  const [formError, setFormError] = useState("");

  const keywordQuery = useQuery({
    queryKey: ["admin-restricted-keywords", user.id],
    queryFn: ({ signal }) => adminService.listRestrictedKeywords({ signal }),
  });

  const items = useMemo(() => sortByName((keywordQuery.data || []).map(mapKeyword), (item) => item.value), [keywordQuery.data]);
  const search = searchParams.get("search") || "";

  const filtered = useMemo(() => items.filter((item) =>
    (!search || `${item.value} ${item.reason}`.toLowerCase().includes(search.toLowerCase()))
  ), [items, search]);

  const toggleMutation = useMutation({
    mutationFn: ({ item, nextStatus }) =>
      adminService.updateRestrictedKeyword({
        keywordId: item.id,
        payload: {
          keyword: item.keyword,
          description: item.description,
          matchType: item.matchType,
          severityLevel: item.severityLevel,
          action: item.action,
          status: nextStatus === "active" ? 2 : 3,
        },
      }),
    onMutate: ({ item }) => setPendingIds((current) => new Set(current).add(item.id)),
    onSettled: (_data, _error, variables) => setPendingIds((current) => {
      const next = new Set(current);
      next.delete(variables.item.id);
      return next;
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-restricted-keywords", user.id] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit", user.id] });
      queryClient.invalidateQueries({ queryKey: ["wf05-moderation-rules", user.id] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (status) => {
      const payload = {
        keyword: formValues.keyword.trim(),
        description: formValues.description.trim(),
        status,
      };
      return editor?.id
        ? adminService.updateRestrictedKeyword({ keywordId: editor.id, payload })
        : adminService.createRestrictedKeyword({ payload });
    },
    onSuccess: async () => {
      setEditor(null);
      setFormValues(blankKeyword);
      await queryClient.invalidateQueries({ queryKey: ["admin-restricted-keywords", user.id] });
      queryClient.invalidateQueries({ queryKey: ["admin-audit", user.id] });
      queryClient.invalidateQueries({ queryKey: ["wf05-moderation-rules", user.id] });
    },
  });

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value && value !== "all") next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: key === "search" });
  }

  function openEditor(item) {
    setFormError("");
    setFormValues(item ? {
      keyword: item.keyword || "",
      description: item.description || "",
    } : blankKeyword);
    setEditor(item || { id: null });
  }

  function saveKeyword(event) {
    event.preventDefault();
    if (saveMutation.isPending) return;
    if (!formValues.keyword.trim()) {
      setFormError("Nh\u1eadp t\u1eeb kh\u00f3a tr\u01b0\u1edbc khi l\u01b0u.");
      return;
    }
    setFormError("");
    saveMutation.mutate(event.nativeEvent.submitter?.value === "draft" ? 0 : 2);
  }

  if (keywordQuery.isLoading) return <LoadingState label="Đang tải từ khóa hạn chế" />;
  if (keywordQuery.isError) return <ErrorState title="Không thể tải từ khóa hạn chế" message={keywordQuery.error.message} onRetry={() => keywordQuery.refetch()} />;

  return (
    <div className="workspace-dashboard admin-restrictions-page">
      {!embedded && (
      <div className="workspace-page-heading">
        <div>
          <h1>Từ khóa hạn chế</h1>
        </div>
        <div className="admin-page-heading-actions">
          <AdminRefreshButton onClick={() => keywordQuery.refetch()} isRefreshing={keywordQuery.isFetching} />
          <Prohibit size={43} className="admin-heading-icon" aria-hidden="true" />
        </div>
      </div>
      )}

      <section className="admin-filter-panel">
        <div className="admin-filter-title">
          <label className="admin-search">
            <span className="sr-only">Tìm từ khóa hoặc lý do</span>
            <input type="search" aria-label="Tìm từ khóa hoặc lý do" value={search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Tìm từ khóa hoặc lý do" />
          </label>
          <strong>{filtered.length} mục</strong>
          <button className="workspace-button" type="button" onClick={() => openEditor(null)}>
            <Plus size={16} aria-hidden="true" /> Thêm từ khóa
          </button>
        </div>
      </section>

      {filtered.length ? (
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
                      <small>{item.scope}</small>
                    </div>
                  </td>
                  <td>
                    <span className="admin-table-desc" title={item.reason}>
                      {item.reason || "Chưa có mô tả chi tiết."}
                    </span>
                  </td>
                  <td>
                    <StatusBadge
                      value={item.status}
                      label={{ draft: "Bản nháp", pending: "Chờ duyệt", active: "Đang áp dụng", disabled: "Ngưng áp dụng", archived: "Lưu trữ", unknown: "Chưa xác định" }[item.status]}
                      tone={item.status === "active" ? "success" : "neutral"}
                    />
                  </td>
                  <td className="admin-catalog-td-actions">
                    <div className="admin-action-icons">
                      <button
                        className="admin-icon-btn"
                        type="button"
                        aria-label={`Sửa từ khóa ${item.value}`}
                        onClick={() => openEditor(item)}
                        disabled={item.backendStatus === 1}
                        title={item.backendStatus === 1 ? "Đề xuất chờ duyệt; xử lý trong hàng chờ Admin" : "Sửa từ khóa"}
                      >
                        <PencilSimple size={16} aria-hidden="true" />
                      </button>
                      <AdminStatusButton
                        active={item.status === "active"}
                        name={`từ khóa ${item.value}`}
                        disabled={pendingIds.has(item.id) || ![2, 3].includes(item.backendStatus)}
                        onChange={() => toggleMutation.mutate({ item, nextStatus: item.status === "active" ? "disabled" : "active" })}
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

      {(toggleMutation.isError || saveMutation.isError) && (
        <p className="admin-mutation-error" role="alert">
          <WarningCircle size={16} aria-hidden="true" /> {(toggleMutation.error || saveMutation.error).message}
        </p>
      )}
      {toggleMutation.isSuccess && <p className="workspace-inline-success" role="status">Đã cập nhật trạng thái từ khóa.</p>}

      {editor && (
        <div className="admin-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saveMutation.isPending) setEditor(null); }}>
          <section className="admin-editor-panel" role="dialog" aria-modal="true" aria-labelledby="keyword-editor-title">
            <div className="admin-dialog-heading">
              <div>
                <h2 id="keyword-editor-title">{editor.id ? "Sửa từ khóa" : "Thêm từ khóa"}</h2>
              </div>
              <button className="icon-button" type="button" aria-label="Đóng biểu mẫu từ khóa" onClick={() => setEditor(null)} disabled={saveMutation.isPending}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={saveKeyword}>
              <div className="admin-editor-fields">
                <label className="admin-catalog-field">
                  <span>Từ khóa <b>*</b></span>
                  <input autoFocus value={formValues.keyword} onChange={(event) => setFormValues((current) => ({ ...current, keyword: event.target.value }))} />
                </label>
                <label className="admin-catalog-field">
                  <span>Mô tả</span>
                  <textarea value={formValues.description} onChange={(event) => setFormValues((current) => ({ ...current, description: event.target.value }))} />
                </label>
              </div>
              {formError && <p className="admin-field-error" role="alert">{formError}</p>}
              <div className="admin-dialog-actions">
                <button className="workspace-button workspace-button-quiet" type="submit" value="draft" disabled={saveMutation.isPending}>Lưu nháp</button>
                <button className="workspace-button" type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? "\u0110ang l\u01b0u\u2026" : "\u00c1p d\u1ee5ng"}</button>
              </div>
            </form>
          </section>
        </div>
      )}


    </div>
  );
}

function labelFor(options, value) { return options.find(([code]) => code === value)?.[1] || "Chưa xác định"; }
function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(date);
}

