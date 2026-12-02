import { useMemo, useState } from "react";
import { ArrowClockwise, Check, Clock, MagnifyingGlass, Plus, Prohibit, WarningCircle, X } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { EmptyState, ErrorState, LoadingState } from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import { moderationRuleService, isModerationOwner, moderationRuleStatuses, moderationStatus, wf05ApiEnabled } from "../services/moderationRuleService";
import "../../admin/admin.css";

const kinds = {
  restrictedKeywords: { label: "Từ khóa hạn chế", valueLabel: "Từ khóa", placeholder: "Nhập từ hoặc cụm từ cần hạn chế" },
  prohibitedThemes: { label: "Chủ đề cấm", valueLabel: "Tên chủ đề", placeholder: "Nhập tên chủ đề cần đề xuất" },
};
const enumOptions = {
  matchType: { label: "Cách khớp", options: [[0, "Khớp chính xác"], [1, "Có chứa từ khóa"], [2, "Biểu thức chính quy"]] },
  severityLevel: { label: "Mức độ", options: [[0, "Thấp"], [1, "Trung bình"], [2, "Cao"], [3, "Chặn ngay"]] },
  action: { label: "Hành động xử lý", options: [[0, "Từ chối nội dung"], [1, "Chuyển kiểm duyệt"], [2, "Che nội dung"]] },
  status: { label: "Trạng thái", options: [[0, "Bản nháp"], [1, "Chờ duyệt"]] },
};
const blankForm = { value: "", description: "", matchType: "", severityLevel: "", action: "", status: "" };
const activeStatuses = new Set([0, 1, 2]);
const emptyItems = [];

function normalizeValue(value) {
  return String(value || "").normalize("NFC").trim().toLocaleLowerCase("vi");
}

function valueOf(kind, item) {
  return kind === "restrictedKeywords" ? item.keyword : item.name;
}

function createdAt(item) {
  const value = item.createdAt;
  if (!value || Number.isNaN(new Date(value).getTime())) return "Ngày tạo chưa được cung cấp";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(value));
}

function acceptedUnknown(error) {
  return Boolean(error?.mutationAccepted || error?.code === "NETWORK_ERROR" || Number(error?.status) >= 500);
}

function formFromItem(kind, item) {
  const status = moderationStatus(item);
  return {
    value: valueOf(kind, item) || "",
    description: item.description || "",
    matchType: item.matchType == null ? "" : String(item.matchType),
    severityLevel: item.severityLevel == null ? "" : String(item.severityLevel),
    action: item.action == null ? "" : String(item.action),
    status: status == null ? "" : String(status),
  };
}

function hasValidSelections(form) {
  return Object.entries(enumOptions).every(([field, definition]) =>
    form[field] !== "" && definition.options.some(([value]) => Number(form[field]) === value),
  );
}

function enumLabel(kind, field) {
  if (kind === "restrictedKeywords" && field === "action") return "Hành động";
  return enumOptions[field].label;
}

function enumOptionLabel(kind, field, value, label) {
  if (kind === "restrictedKeywords" && field === "matchType" && value === 1) return "Có chứa";
  if (kind === "restrictedKeywords" && field === "action" && value === 0) return "Từ chối";
  return label;
}

function ruleAttributes(kind, item) {
  return Object.entries(enumOptions)
    .filter(([field]) => field !== "status")
    .map(([field, definition]) => {
      const value = Number(item[field]);
      const option = definition.options.find(([optionValue]) => optionValue === value);
      return {
        field,
        label: enumLabel(kind, field),
        value: option ? enumOptionLabel(kind, field, value, option[1]) : "Chưa xác định",
        searchValue: option ? `${value} ${option[1]} ${enumOptionLabel(kind, field, value, option[1])}` : String(item[field] ?? ""),
      };
    });
}

function matchesSearch(kind, item, search) {
  const target = normalizeValue(search);
  if (!target) return true;
  const attributes = ruleAttributes(kind, item);
  const searchable = [valueOf(kind, item), item.description, ...attributes.flatMap(({ label, value, searchValue }) => [label, value, searchValue])];
  return normalizeValue(searchable.filter(Boolean).join(" ")).includes(target);
}

function payloadFor(kind, form, status = Number(form.status)) {
  return {
    ...(kind === "restrictedKeywords" ? { keyword: form.value.trim() } : { name: form.value.trim() }),
    description: form.description.trim() || null,
    matchType: Number(form.matchType),
    severityLevel: Number(form.severityLevel),
    action: Number(form.action),
    status,
  };
}

function matchesPayload(kind, item, payload) {
  return valueOf(kind, item) === payload[kind === "restrictedKeywords" ? "keyword" : "name"]
    && (item.description || null) === payload.description
    && Number(item.matchType) === payload.matchType
    && Number(item.severityLevel) === payload.severityLevel
    && Number(item.action) === payload.action
    && moderationStatus(item) === payload.status;
}

async function saveAndVerify({ kind, id, payload, userId }) {
  let accepted = false;
  try {
    if (id) {
      const latest = await moderationRuleService.get({ kind, id });
      if (!isModerationOwner(latest, userId)) throw new Error("Không xác minh được người tạo bản ghi. Thao tác đã bị khóa.");
      if (moderationStatus(latest) !== 0) throw new Error("Bản nháp đã thay đổi trạng thái. Tải lại danh sách trước khi thao tác.");
      await moderationRuleService.update({ kind, id, payload: { ...latest, ...payload } });
      accepted = true;
    } else {
      const created = await moderationRuleService.create({ kind, payload });
      accepted = true;
      if (!created?.id) {
        const error = new Error("Máy chủ đã nhận yêu cầu nhưng không trả về mã bản ghi. Hãy đối chiếu danh sách trước khi gửi lại.");
        error.mutationAccepted = true;
        throw error;
      }
      id = created.id;
    }

    const saved = await moderationRuleService.get({ kind, id });
    if (!isModerationOwner(saved, userId)) {
      const error = new Error("Yêu cầu đã được gửi nhưng máy chủ chưa xác nhận đúng người tạo. Không gửi lại; hãy đối chiếu với Admin.");
      error.mutationAccepted = true;
      throw error;
    }
    if (!matchesPayload(kind, saved, payload)) {
      const error = new Error("Máy chủ đã nhận thay đổi nhưng dữ liệu đọc lại chưa khớp. Không gửi lại; hãy làm mới để đối chiếu.");
      error.mutationAccepted = true;
      throw error;
    }
    return saved;
  } catch (error) {
    if (accepted) error.mutationAccepted = true;
    throw error;
  }
}

export default function ContentModerationPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState("restrictedKeywords");
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [formError, setFormError] = useState("");
  const [unresolved, setUnresolved] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const queryKey = ["wf05-moderation-rules", user.id, kind];
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => moderationRuleService.list({ kind, signal }),
    enabled: wf05ApiEnabled,
  });
  const saveMutation = useMutation({
    mutationFn: ({ id, payload }) => saveAndVerify({ kind, id, payload, userId: user.id }),
    onSuccess: async (_saved, variables) => {
      await queryClient.invalidateQueries({ queryKey });
      setEditor(null);
      setForm(blankForm);
      setUnresolved(false);
      setNotice(variables.payload.status === 1 ? "Đã gửi đề xuất vào hàng chờ Admin duyệt." : "Đã lưu bản nháp.");
    },
    onError: (error) => {
      if (acceptedUnknown(error)) setUnresolved(true);
    },
  });

  const allItems = query.data || emptyItems;
  const ownItems = useMemo(() => allItems.filter((item) => isModerationOwner(item, user.id)), [allItems, user.id]);
  const activeItems = useMemo(() => allItems.filter((item) => moderationStatus(item) === 2), [allItems]);
  const filteredActiveItems = useMemo(
    () => activeItems.filter((item) => matchesSearch(kind, item, activeSearch)),
    [activeItems, activeSearch, kind],
  );
  const activeCount = query.isError ? "—" : query.data ? activeItems.length : "…";
  const duplicate = useMemo(() => {
    const target = normalizeValue(form.value);
    if (!target) return null;
    return allItems.find((item) => item.id !== editor?.id && activeStatuses.has(moderationStatus(item)) && normalizeValue(valueOf(kind, item)) === target) || null;
  }, [allItems, editor?.id, form.value, kind]);

  function openEditor(item = null) {
    setNotice("");
    setFormError("");
    setForm(item ? formFromItem(kind, item) : blankForm);
    setEditor(item || { id: null });
    saveMutation.reset();
  }

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    if (formError) setFormError("");
  }

  function submit(event) {
    event.preventDefault();
    if (!editor || saveMutation.isPending || unresolved) return;
    if (!form.value.trim()) {
      setFormError(`Nhập ${kinds[kind].valueLabel.toLocaleLowerCase("vi")} trước khi tiếp tục.`);
      return;
    }
    if (!hasValidSelections(form)) {
      setFormError("Chọn đầy đủ cách khớp, mức độ, hành động và trạng thái.");
      return;
    }
    if (duplicate) {
      setFormError(`Nội dung này đã có trong danh sách với trạng thái “${moderationRuleStatuses[moderationStatus(duplicate)]}”.`);
      return;
    }
    setFormError("");
    setNotice("");
    saveMutation.mutate({ id: editor.id || null, payload: payloadFor(kind, form) });
  }

  function sendDraft(item) {
    const itemForm = formFromItem(kind, item);
    if (!hasValidSelections(itemForm)) {
      setNotice("Chưa gửi: bản nháp còn thiếu thông tin quy tắc. Hãy sửa bản nháp và chọn đầy đủ các trường trước.");
      return;
    }
    const duplicateItem = allItems.find((candidate) => candidate.id !== item.id
      && activeStatuses.has(moderationStatus(candidate))
      && normalizeValue(valueOf(kind, candidate)) === normalizeValue(itemForm.value));
    if (duplicateItem) {
      setNotice(`Chưa gửi: nội dung này đã tồn tại với trạng thái “${moderationRuleStatuses[moderationStatus(duplicateItem)]}”.`);
      return;
    }
    setNotice("");
    saveMutation.mutate({ id: item.id, payload: payloadFor(kind, itemForm, 1) });
  }

  async function reconcile() {
    const result = await query.refetch();
    if (result.isSuccess) {
      setUnresolved(false);
      setNotice("Đã tải lại danh sách từ máy chủ. Kiểm tra mục vừa gửi trước khi tạo đề xuất khác.");
    }
  }

  if (!wf05ApiEnabled) return <main className="workspace-dashboard wf05-page"><header className="workspace-page-heading"><div><p className="workspace-eyebrow">CONTENT MANAGER / NỘI DUNG CẤM</p><h1>Nội dung cấm</h1></div><Prohibit size={42} className="admin-heading-icon" aria-hidden="true" /></header><section className="wf05-reconcile"><strong>WF-05 đang khóa</strong><p>Backend hiện chưa xác nhận owner scope và áp dụng keyword theo trạng thái Active. Bật API chỉ sau khi các điều kiện này được kiểm tra trên môi trường thử nghiệm.</p></section></main>;
  return (
    <main className="workspace-dashboard wf05-page">
      <header className="workspace-page-heading">
        <div><p className="workspace-eyebrow">CONTENT MANAGER / NỘI DUNG CẤM</p><h1>Nội dung cấm</h1></div>
        <Prohibit size={42} className="admin-heading-icon" aria-hidden="true" />
      </header>

      <nav className="wf05-tabs" aria-label="Loại đề xuất">
        {Object.entries(kinds).map(([key, value]) => <button key={key} type="button" aria-pressed={kind === key} disabled={unresolved || saveMutation.isPending} onClick={() => { setKind(key); setActiveSearch(""); setEditor(null); setNotice(""); saveMutation.reset(); }}>{value.label}</button>)}
      </nav>

      <section className="wf05-list-panel" aria-labelledby="wf05-list-title">
        <div className="wf05-section-heading"><div><p className="workspace-eyebrow">CÁ NHÂN</p><h2 id="wf05-list-title">Đề xuất của tôi</h2></div><button className="workspace-button" type="button" onClick={() => openEditor()} disabled={unresolved || saveMutation.isPending}><Plus size={17} aria-hidden="true" /> Tạo đề xuất</button></div>
        {query.isPending ? <p className="wf05-muted" role="status">Đang tải đề xuất của bạn…</p> : query.isError ? <p className="wf05-muted" role="status">Chưa tải được đề xuất. Hãy thử lại ở phần danh mục đang áp dụng bên dưới.</p> : ownItems.length ? <div className="wf05-rule-list">{ownItems.map((item) => {
          const status = moderationStatus(item);
          const editable = status === 0 && !unresolved;
          return <article className="wf05-rule-row" key={item.id}>
            <div className="wf05-rule-copy"><div className="wf05-rule-meta"><StatusBadge value={String(status ?? "unknown")} label={status == null ? "Chưa xác định" : moderationRuleStatuses[status]} tone={status === 2 ? "success" : status === 1 ? "gold" : "neutral"} /><span>{createdAt(item)}</span></div><h3>{valueOf(kind, item) || "Chưa có nội dung"}</h3><p>{item.description || "Không có mô tả."}</p>{status === 3 && <small>Quy tắc đã ngưng áp dụng.</small>}</div>
            <div className="wf05-rule-actions">{editable ? <><button className="workspace-button workspace-button-quiet" type="button" onClick={() => openEditor(item)} disabled={saveMutation.isPending}>Sửa nháp</button><button className="workspace-button" type="button" onClick={() => sendDraft(item)} disabled={saveMutation.isPending || unresolved}>Gửi duyệt</button></> : status === 1 ? <span className="wf05-muted"><Clock size={15} aria-hidden="true" /> Đang chờ Admin</span> : null}</div>
          </article>;
        })}</div> : <div className="wf05-empty"><Prohibit size={25} aria-hidden="true" /><h3>Chưa có đề xuất của bạn</h3><p>Tạo bản nháp hoặc gửi quy tắc mới vào hàng chờ Admin.</p></div>}
      </section>

      <section className="wf05-list-panel" aria-labelledby="wf05-active-title">
        <div className="wf05-section-heading">
          <div>
            <p className="workspace-eyebrow">DÙNG CHUNG</p>
            <h2 id="wf05-active-title">Danh mục đang áp dụng <span className="wf05-active-count">{activeCount}</span></h2>
          </div>
        </div>
        <label className="wf05-active-search">
          <MagnifyingGlass size={18} aria-hidden="true" />
          <span className="sr-only">Tìm trong danh mục {kinds[kind].label.toLocaleLowerCase("vi")}</span>
          <input type="search" aria-label={`Tìm trong danh mục ${kinds[kind].label.toLocaleLowerCase("vi")}`} value={activeSearch} onChange={(event) => setActiveSearch(event.target.value)} placeholder={`Tìm ${kinds[kind].valueLabel.toLocaleLowerCase("vi")}, mô tả hoặc thuộc tính quy tắc`} />
        </label>
        {!query.isPending && !query.isError && <p className="wf05-active-results" aria-live="polite">Hiển thị {filteredActiveItems.length} / {activeItems.length} quy tắc đang áp dụng.</p>}
        {query.isFetching && !query.isPending && <p className="wf05-muted" role="status">Đang đồng bộ với máy chủ…</p>}
        {query.isPending ? <LoadingState label="Đang tải danh mục đang áp dụng" /> : query.isError ? <ErrorState title="Không thể tải danh mục đang áp dụng" message={query.error.message} onRetry={() => query.refetch()} /> : activeItems.length === 0 ? <EmptyState icon={Prohibit} title="Chưa có quy tắc đang áp dụng" message={`Chưa có ${kinds[kind].valueLabel.toLocaleLowerCase("vi")} nào ở trạng thái Active.`} /> : filteredActiveItems.length === 0 ? <EmptyState icon={MagnifyingGlass} title="Không tìm thấy quy tắc phù hợp" message="Thử tìm bằng nội dung, mô tả hoặc thuộc tính quy tắc khác." /> : <div className="wf05-rule-list">{filteredActiveItems.map((item) => (
          <article className="wf05-rule-row wf05-active-rule" key={item.id}>
            <div className="wf05-rule-copy">
              <div className="wf05-rule-meta"><StatusBadge value="active" label="Đang áp dụng" tone="success" /></div>
              <h3>{valueOf(kind, item) || "Chưa có nội dung"}</h3>
              <p>{item.description || "Không có mô tả."}</p>
              <dl className="wf05-rule-attributes">{ruleAttributes(kind, item).map((attribute) => <div key={attribute.field}><dt>{attribute.label}</dt><dd>{attribute.value}</dd></div>)}</dl>
            </div>
          </article>
        ))}</div>}
      </section>

      {notice && <p className="workspace-inline-success" role="status">{notice}</p>}
      {saveMutation.isError && <p className="admin-mutation-error" role="alert"><WarningCircle size={17} aria-hidden="true" /> {saveMutation.error.message}</p>}
      {unresolved && <div className="wf05-reconcile" role="alert"><strong>Chưa xác định được kết quả gửi</strong><p>Không gửi lại thao tác này. Tải lại danh sách để đối chiếu với dữ liệu máy chủ trước khi tiếp tục.</p><button className="workspace-button workspace-button-quiet" type="button" onClick={reconcile} disabled={query.isFetching}><ArrowClockwise size={16} aria-hidden="true" /> Đối chiếu bằng GET</button></div>}

      {editor && (
        <div className="admin-overlay" role="presentation">
          <section className="admin-editor-panel" role="dialog" aria-modal="true" aria-labelledby="wf05-editor-title">
            <div className="admin-dialog-heading">
              <div>
                <p className="workspace-eyebrow">{kinds[kind].label.toLocaleUpperCase("vi")}</p>
                <h2 id="wf05-editor-title">{editor.id ? "Sửa bản nháp" : "Tạo đề xuất"}</h2>
              </div>
              <button className="icon-button" type="button" aria-label="Đóng biểu mẫu" onClick={() => setEditor(null)} disabled={saveMutation.isPending || unresolved}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <p className="wf05-muted">Chỉ bản nháp do bạn tạo mới được chỉnh sửa. Gửi duyệt sẽ khóa nội dung cho tới khi Admin xử lý.</p>
            <form onSubmit={submit}>
              <div className="admin-editor-fields">
                <label className="admin-catalog-field">
                  <span>{kinds[kind].valueLabel} <b>*</b></span>
                  <input autoFocus required maxLength={200} value={form.value} onChange={(event) => updateForm("value", event.target.value)} placeholder={kinds[kind].placeholder} disabled={saveMutation.isPending || unresolved} />
                </label>
                <label className="admin-catalog-field">
                  <span>Mô tả</span>
                  <textarea maxLength={1000} value={form.description} onChange={(event) => updateForm("description", event.target.value)} disabled={saveMutation.isPending || unresolved} />
                </label>
                {Object.entries(enumOptions).map(([field, definition]) => (
                  <label className="admin-catalog-field" key={field}>
                    <span>{enumLabel(kind, field)} <b>*</b></span>
                    <select required value={form[field]} onChange={(event) => updateForm(field, event.target.value)} disabled={saveMutation.isPending || unresolved}>
                      <option value="">Chọn giá trị</option>
                      {definition.options.map(([value, label]) => <option value={value} key={value}>{enumOptionLabel(kind, field, value, label)}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              {duplicate && <p className="admin-field-error" role="alert">Nội dung này đã tồn tại trong danh sách. Kiểm tra mục “{valueOf(kind, duplicate)}” trước khi tạo.</p>}
              {formError && <p className="admin-field-error" role="alert">{formError}</p>}
              {saveMutation.isError && <p className="admin-mutation-error" role="alert">{saveMutation.error.message}</p>}
              <div className="admin-dialog-actions">
                <button className="workspace-button workspace-button-quiet" type="button" onClick={() => setEditor(null)} disabled={saveMutation.isPending || unresolved}>Đóng</button>
                <button className="workspace-button" type="submit" disabled={saveMutation.isPending || unresolved || Boolean(duplicate)}>
                  {form.status === "1" && <Check size={16} aria-hidden="true" />}
                  {saveMutation.isPending ? "Đang lưu…" : form.status === "0" ? "Lưu nháp" : form.status === "1" ? "Gửi duyệt" : "Lưu đề xuất"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
