import { adminRuleQuery } from "../services/adminRuleQueries";
import { useCatalogActions, useCatalogQuery, useCatalogRecovery } from "../useCatalogActions";
import AdminDialog from "../components/AdminDialog";
import { moderationStatus } from "../../moderation/services/moderationRuleService";
import { findModerationDuplicate } from "../../moderation/services/moderationDuplicates";
import AdminCatalogWarning from "../components/AdminCatalogWarning";
import AdminStatusButton from "../components/AdminStatusButton";
import { useState } from "react";
import {
  PencilSimple,
  Plus,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import { adminModerationCatalogService } from "../services/adminModerationCatalogService";
import AdminRefreshButton from "../components/AdminRefreshButton";
import "../admin.css";

const enumFields = ["category", "status", "matchType", "severityLevel", "action"];
const numericValues = {
  category: [0, 1, 2, 3, 4],
  status: [0, 1, 2, 3, 4],
  matchType: [0, 1, 2],
  severityLevel: [0, 1, 2, 3],
  action: [0, 1],
};
const titles = { charTypes: "Loại nhân vật", prohibitedThemes: "Chủ đề cấm" };
const fields = {
  charTypes: ["nameVi", "nameEn", "category", "canFly", "canSwim", "imageUrl", "status"],
  prohibitedThemes: ["name", "description", "action"],
};
const labels = {
  nameVi: "Tên tiếng Việt", nameEn: "Tên tiếng Anh", category: "Nhóm nhân vật", canFly: "Có thể bay", canSwim: "Có thể bơi", imageUrl: "URL hình ảnh",
  name: "Tên",
  description: "Mô tả",
  status: "Trạng thái",
  matchType: "Cách khớp",
  severityLevel: "Mức độ",
  action: "Hành động xử lý",
};
const enumLabels = {
  category: { 0: "Động vật", 1: "Phương tiện", 2: "Con người", 3: "Kỳ ảo", 4: "Thiên nhiên và đồ vật" },
  status: {
    0: "Bản nháp",
    1: "Chờ duyệt",
    2: "Đang áp dụng",
    3: "Ngưng áp dụng",
    4: "Lưu trữ",
  },
  matchType: {
    0: "Khớp chính xác",
    1: "Có chứa từ khóa",
    2: "Biểu thức chính quy",
  },
  severityLevel: {
    0: "Thấp",
    1: "Trung bình",
    2: "Cao",
    3: "Chặn ngay",
  },
  action: {
    0: "Từ chối nội dung",
    1: "Chuyển kiểm duyệt",

  },
};

function editLabel(item) {
  return item.nameVi ? "Sửa mục " + item.nameVi : "Sửa " + (item.name || "mục");
}

function emptyValues(kind) {
  return Object.fromEntries(fields[kind].map((field) => [field, ["canFly", "canSwim"].includes(field) ? "false" : field === "action" ? "0" : ""]));
}

function valuesFrom(kind, item) {
  const values = emptyValues(kind);
  for (const field of fields[kind])
    values[field] = item?.[field] == null ? "" : String(item[field]);
  return values;
}

export default function AdminModerationCatalogPage({ kind, embedded = false }) {
  const { user, sessionGeneration } = useAuth();
  return <ModerationCatalog key={sessionGeneration + ":" + user.id + ":" + kind} user={user} kind={kind} embedded={embedded} />;
}

function ModerationCatalog({ user, kind, embedded }) {
  const client = useQueryClient();
  const options = adminRuleQuery(user.id, kind);
  const catalog = useCatalogQuery(options);
  const { query, queryKey } = catalog;
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState(null);
  const [draftOverride, setDraftOverride] = useState(() => emptyValues(kind));
  const [hasDraftEdits, setHasDraftEdits] = useState(false);
  const [formError, setFormError] = useState("");
  const detail = useQuery({
    queryKey: ["admin-moderation-catalog-item", user.id, kind, editor?.id],
    queryFn: ({ signal }) => {
      catalog.checkSession();
      return adminModerationCatalogService.get({ kind, id: editor.id, signal });
    },
    enabled: Boolean(editor?.id),
    ...(options.mock && { networkMode: "always" }),
    staleTime: 0,
  });

  // A cached result may belong to a previous opening. Preserve only edits from this dialog.
  const waitingForDetail = Boolean(editor?.id && (!detail.isSuccess || detail.fetchStatus !== "idle"));
  const draft = editor?.id && !hasDraftEdits
    ? valuesFrom(kind, waitingForDetail ? null : detail.data)
    : draftOverride;
  function setDraft(update) {
    if (!hasDraftEdits && editor.id) setEditor({ ...editor, original: detail.data });
    setHasDraftEdits(true);
    setDraftOverride(typeof update === "function" ? update(draft) : update);
  }

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["admin-moderation-catalog-item", user.id, kind], refetchType: "none" }),
      client.invalidateQueries({ queryKey }),
      client.invalidateQueries({ queryKey: ["admin-audit", user.id] }),
      client.invalidateQueries({ queryKey: ["admin-overview", user.id] }),
    ]);
  }

  const {
    checkRecovery, saveOptions, refreshWrite, toggleConfirmed, acceptCurrent,
    reload, toggle: toggleMutation, warning, blocked, isActive, canToggle,
  } = useCatalogActions({
    ...catalog, kind, service: adminModerationCatalogService, refresh,
  });
  const save = useMutation({
    ...saveOptions,
    onSuccess: async (result) => {
      setEditor(null);
      await refreshWrite(result);
    },
  });
  const recovery = useCatalogRecovery(save, query, checkRecovery);
  const busy = blocked || save.isPending;
  const duplicate = Boolean(kind === "prohibitedThemes" && recovery.checkedCreation &&
    editor && !editor.id && findModerationDuplicate(query.data || [], kind, draft.name));

  function openEditor(item) {
    recovery.clear();
    toggleMutation.reset();
    setFormError("");
    setDraftOverride(valuesFrom(kind, null));
    setHasDraftEdits(false);
    setEditor({ id: item?.id ?? null });
    save.reset();
  }

  function submit(event) {
    event.preventDefault();
    if (busy || duplicate || recovery.uncertain || waitingForDetail) return;
    if ((kind === "charTypes" ? ["nameVi", "nameEn"] : ["name"]).some((field) => !draft[field]?.trim())) {
      setFormError("Nhập tên trước khi lưu.");
      return;
    }
    if (
      fields[kind].some(
        (field) => enumFields.includes(field) && draft[field] === "",
      )
    ) {
      setFormError("Chọn đầy đủ các mục bắt buộc.");
      return;
    }
    if (
      fields[kind].some(
        (field) =>
          enumFields.includes(field) &&
          draft[field] !== "" &&
          !numericValues[field].includes(Number(draft[field])),
      )
    ) {
      setFormError("Vui lòng chọn một giá trị hợp lệ.");
      return;
    }
    setFormError("");
    recovery.clear();
    const status = event.nativeEvent.submitter?.value === "draft" ? 0 : 2;
    save.mutate({
      id: editor.id,
      original: editor.original ?? detail.data,
      payload: { ...toPayload(draft), ...(kind === "prohibitedThemes" ? { status } : {}) },
    });
  }

  if (query.isLoading)
    return (
      <LoadingState
        label={`Đang tải ${titles[kind].toLocaleLowerCase("vi")}`}
      />
    );
  if (query.isError && !query.data)
    return (
      <ErrorState
        title={`Không thể tải ${titles[kind].toLocaleLowerCase("vi")}`}
        message={query.error.message}
        onRetry={() => query.refetch()}
      />
    );
  const items = (query.data || []).filter((item) =>
    `${item.nameVi || item.name || ""} ${item.nameEn || item.description || ""}`
      .toLocaleLowerCase("vi")
      .includes(search.trim().toLocaleLowerCase("vi")),
  );

  return (
    <div className="workspace-dashboard admin-restrictions-page">
      {!embedded && (
      <div className="workspace-page-heading">
        <div>
          <h1>{titles[kind]}</h1>
        </div>
        <div className="admin-page-heading-actions">
          <AdminRefreshButton onClick={reload} isRefreshing={query.isFetching} disabled={query.isPaused || save.isPending || toggleMutation.isPending} />
        </div>
      </div>
      )}

      {options.mock && (
        <p className="workspace-muted">Danh mục dùng dữ liệu mẫu. Thay đổi chỉ lưu trên trình duyệt này.</p>
      )}
      <AdminCatalogWarning warning={warning} retry={embedded ? reload : null} reading={query.fetchStatus !== "idle"} acceptCurrent={acceptCurrent} />
      <section className="admin-filter-panel">
        <div className="admin-filter-title">
          <label className="admin-search">
            <span className="sr-only">Tìm danh mục</span>
            <input
              placeholder="Tìm theo tên hoặc mô tả"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          {query.data && <strong>{items.length} mục</strong>}
          <button
            className="workspace-button"
            type="button"
            disabled={busy}
            onClick={() => openEditor(null)}
          >
            <Plus size={16} aria-hidden="true" /> Thêm mục
          </button>
        </div>
      </section>
      {query.isPaused && !query.data ? null : items.length ? (
        <div className="admin-users-table-wrap">
          <table className="admin-users-table">
            <caption className="sr-only">Danh sách {titles[kind]}</caption>
            <thead>
              <tr>
                <th>{kind === "prohibitedThemes" ? "Chủ đề" : "Tên mục"}</th>
                <th>Mô tả</th>
                <th>Trạng thái</th>
                <th className="admin-action-header">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="admin-keyword-cell">
                      <strong className="admin-catalog-primary">{item.nameVi || item.name || "Chưa đặt tên"}</strong>
                      {kind === "prohibitedThemes" && (
                        <small>{[0, 1].includes(item.action) ? enumLabels.action[item.action] : "Chưa xác định cách xử lý"}</small>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className="admin-table-desc" title={item.description}>
                      {item.nameEn || item.description || "Chưa có mô tả chi tiết."}
                    </span>
                  </td>
                  <td>
                    <StatusBadge
                      value={String(item.status ?? "unknown")}
                      label={
                        item.status === 2
                          ? "Đang áp dụng"
                          : item.status === 3
                            ? "Ngưng áp dụng"
                            : (enumLabels.status[item.status] || "Chưa xác định")
                      }
                      tone={item.status === 2 ? "success" : "neutral"}
                    />
                  </td>
                  <td className="admin-catalog-td-actions">
                    <div className="admin-action-icons">
                      <button
                        className="admin-icon-btn"
                        type="button"
                        title={editLabel(item)}
                        aria-label={editLabel(item)}
                        onClick={() => openEditor(item)}
                        disabled={busy || Number(item.status) === 1 ||
                          (kind === "prohibitedThemes" && (moderationStatus(item) === null || ![0, 1].includes(item.action)))}
                      >
                        <PencilSimple size={16} aria-hidden="true" />
                      </button>
                      <AdminStatusButton
                        active={isActive(item)}
                        name={item.nameVi || item.name || "mục"}
                        disabled={busy || !canToggle(item) ||
                          (kind === "prohibitedThemes" && (moderationStatus(item) === null || ![0, 1].includes(item.action)))}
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
          title={
            search
              ? "Không có kết quả phù hợp"
              : `Chưa có ${titles[kind].toLocaleLowerCase("vi")}`
          }
          message={
            search
              ? "Thử từ khóa khác hoặc xóa nội dung tìm kiếm."
              : "Danh sách hiện không có mục nào."
          }
        />
      )}
      {toggleMutation.isError && !warning && (
        <p className="admin-mutation-error" role="alert">
          <WarningCircle size={16} aria-hidden="true" />{" "}
          {toggleMutation.error.message}
        </p>
      )}
      {toggleConfirmed && !warning && !query.isFetching && (
        <p className="workspace-inline-success" role="status">
          Đã cập nhật trạng thái mục.
        </p>
      )}
      {editor && (
        <ModerationCatalogEditor
          kind={kind}
          editor={editor}
          detail={detail}
          detailUnavailable={waitingForDetail}
          draft={draft}
          setDraft={setDraft}
          save={save}
          recovery={recovery}
          duplicate={duplicate}
          busy={busy}
          formError={formError}
          onClose={() => setEditor(null)}
          onSubmit={submit}
        />
      )}

    </div>
  );
}

function ModerationCatalogEditor({
  kind,
  editor,
  detail,
  detailUnavailable,
  draft,
  setDraft,
  save,
  recovery,
  duplicate,
  busy,
  formError,
  onClose,
  onSubmit,
}) {
  return (
    <AdminDialog
      className="admin-editor-panel"
      labelledBy="moderation-editor-title"
      onClose={() => { if (!save.isPending && !recovery.reading) onClose(); }}
    >
      <div className="admin-dialog-heading">
        <div>
          <h2 id="moderation-editor-title">
            {editor.id ? "S\u1eeda m\u1ee5c" : "Th\u00eam m\u1ee5c"}
          </h2>
        </div>
        <button
          className="icon-button"
          type="button"
          aria-label="Đóng biểu mẫu"
          onClick={onClose}
          disabled={save.isPending || recovery.reading}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      {editor.id && detail.isPaused && (
        <p role="status">Đang chờ kết nối để tải bản ghi mới nhất…</p>
      )}
      {editor.id && detail.isFetching && (
        <p role="status">Đang tải bản ghi mới nhất…</p>
      )}
      {editor.id && detail.isError && (
        <p className="admin-mutation-error" role="alert">
          Không tải được bản ghi mới nhất: {detail.error.message}{" "}
          <button
            type="button"
            className="workspace-button workspace-button-quiet"
            onClick={() => detail.refetch()}
          >
            Thử lại
          </button>
        </p>
      )}
      <form onSubmit={onSubmit}>
        <fieldset
          className="admin-editor-fields"
          disabled={busy || recovery.uncertain || detailUnavailable}
        >
          <legend className="sr-only">{titles[kind]}</legend>
          {fields[kind].map((field) => (
            <label className="admin-catalog-field" key={field}>
              <span>
                {labels[field]}
                {(field === "name" || enumFields.includes(field)) && " *"}
              </span>
              {["canFly", "canSwim"].includes(field) ? (
                <select value={draft[field]} onChange={(event) => setDraft((current) => ({ ...current, [field]: event.target.value }))}>
                  {editor.id && draft[field] === "" && <option value="">Chưa xác định</option>}
                  <option value="false">Không</option><option value="true">Có</option>
                </select>
              ) : field === "description" ? (
                <textarea
                  value={draft[field]}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      [field]: event.target.value,
                    }))
                  }
                />
              ) : enumFields.includes(field) ? (
                <select
                  value={draft[field]}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      [field]: event.target.value,
                    }))
                  }
                >
                  <option value="">Chọn {labels[field].toLowerCase()}</option>
                  {numericValues[field].map((code) => (
                    <option value={code} key={code}>
                      {enumLabels[field]?.[code] || code}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  required={field === "name"}
                  value={draft[field]}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      [field]: event.target.value,
                    }))
                  }
                />
              )}
            </label>
          ))}
        </fieldset>
        {save.isError && <p className="admin-mutation-error" role="alert">{save.error.message}</p>}
        {duplicate ? (
          <p className="admin-field-error" role="alert">
            Chủ đề đã có trong danh sách. Hãy đóng biểu mẫu để kiểm tra mục đó hoặc nhập tên khác.
          </p>
        ) : recovery.message && <p role="status">{recovery.message}</p>}
        {recovery.uncertain && (
          <>
            <p>Kết quả chưa xác định. Hãy tải lại danh sách để tránh ghi trùng.</p>
            <button type="button" className="workspace-button workspace-button-quiet"
              disabled={recovery.reading} onClick={recovery.reconcile}>
              Tải danh sách để đối chiếu
            </button>
          </>
        )}
        {formError && (
          <p className="admin-field-error" role="alert">
            {formError}
          </p>
        )}
        <div className="admin-dialog-actions">
          {kind !== "prohibitedThemes" && <button
            className="workspace-button workspace-button-quiet"
            type="button"
            onClick={onClose}
            disabled={save.isPending || recovery.reading}
          >
            Hủy
          </button>}
          {kind === "prohibitedThemes" && <button className="workspace-button workspace-button-quiet" type="submit" value="draft" disabled={busy || duplicate || recovery.uncertain || detailUnavailable}>Lưu nháp</button>}
          <button
            className="workspace-button"
            type="submit"
            disabled={busy || duplicate || recovery.uncertain || detailUnavailable}
          >
            {save.isPending ? "Đang lưu…" : kind === "prohibitedThemes" ? "Áp dụng" : "Lưu"}
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

function toPayload(values) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      ["canFly", "canSwim"].includes(key) ? value === true || value === "true" : enumFields.includes(key) && value !== "" ? Number(value) : value,
    ]),
  );
}
