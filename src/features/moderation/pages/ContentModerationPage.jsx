import { useProposalSession } from "../useProposalSession";
import { useMemo, useState } from "react";
import { ArrowClockwise, Check, Clock, Hash, MagnifyingGlass, Plus, Prohibit, Stack, WarningCircle, X } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { EmptyState, ErrorState, LoadingState } from "../../../components/feedback/States";
import StatusBadge from "../../../components/ui/StatusBadge";
import { sameProposal, moderationRuleService, isModerationOwner, moderationRuleStatuses, moderationStatus, wf05ApiEnabled } from "../services/moderationRuleService";
import { findModerationDuplicate, normalizeModerationValue } from "../services/moderationDuplicates";
import "../../admin/admin.css";
import "../moderation.css";

const kinds = {
  restrictedKeywords: { label: "Từ khóa hạn chế", valueLabel: "Từ khóa", placeholder: "Nhập từ hoặc cụm từ cần hạn chế" },
  prohibitedThemes: { label: "Chủ đề cấm", valueLabel: "Tên chủ đề", placeholder: "Nhập tên chủ đề cần đề xuất" },
};
const actions = ["Từ chối nội dung", "Chuyển kiểm duyệt"];
const blankForm = { value: "", description: "", action: "0" };

const emptyItems = [];

function normalizeValue(value) {
  return normalizeModerationValue(value);
}

function valueOf(kind, item) {
  return kind === "restrictedKeywords" ? item.keyword : item.name;
}

function createdAt(item) {
  const value = item.createdAt;
  if (!value || Number.isNaN(new Date(value).getTime())) return "Ngày tạo chưa được cung cấp";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(new Date(value));
}

function formFromItem(kind, item) {
  return {
    value: valueOf(kind, item) || "",
    description: item.description || "",
    action: actions[item.action] ? String(item.action) : "",
  };
}

function matchesSearch(kind, item, search) {
  const target = normalizeValue(search);
  if (!target) return true;
  const searchable = [valueOf(kind, item), item.description, actions[item.action]];
  return normalizeValue(searchable.filter(Boolean).join(" ")).includes(target);
}

function payloadFor(kind, form, status) {
  return {
    ...(kind === "restrictedKeywords" ? { keyword: form.value.trim() } : { name: form.value.trim() }),
    description: form.description.trim() || null,
    action: Number(form.action),
    status,
  };
}

function matchesPayload(kind, item, payload) {
  return valueOf(kind, item) === payload[kind === "restrictedKeywords" ? "keyword" : "name"]
    && (item.description || null) === payload.description
    && item.action === payload.action
    && moderationStatus(item) === payload.status;
}

async function verifySaved({ kind, id, payload }, userId, check) {
  check();
  const saved = await moderationRuleService.get({ kind, id });
  check();
  if (saved?.id !== id || !isModerationOwner(saved, userId) || !matchesPayload(kind, saved, payload))
    throw new Error("Dữ liệu đọc lại chưa khớp với đề xuất của bạn. Không gửi lại thao tác.");
  return saved;
}

async function saveAndVerify({ kind, original, payload }, userId, check) {
  let id = original.id;
  check();
  const items = await moderationRuleService.list({ kind });
  check();
  const duplicate = findModerationDuplicate(items, kind, valueOf(kind, payload), id);
  if (duplicate) throw new Error("Nội dung đã tồn tại. Không thể gửi nội dung trùng.");
  if (id) {
    const latest = await moderationRuleService.get({ kind, id });
    check();
    if (!isModerationOwner(latest, userId) || !sameProposal(kind, latest, original, 0))
      throw new Error("Bản nháp đã thay đổi hoặc không còn thuộc tài khoản này. Hãy kiểm tra lại.");
  }
  let accepted = false;
  try {
    if (id) {
      await moderationRuleService.update({ kind, id, payload });
    } else {
      const created = await moderationRuleService.create({ kind, payload });
      id = created?.id;
    }
    accepted = true;
    if (!id) throw new Error("Máy chủ chưa trả về mã đề xuất.");
    return await verifySaved({ kind, id, payload }, userId, check);
  } catch (error) {
    if (accepted || error.code === "NETWORK_ERROR" || error.status >= 500)
      error.unverified = { id, kind, payload };
    throw error;
  }
}

export default function ContentModerationPage() {
  const { user } = useAuth();
  return <ContentProposals key={user.id} user={user} />;
}

function ContentProposals({ user }) {
  const check = useProposalSession();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState("restrictedKeywords");
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [formError, setFormError] = useState("");
  const [unresolved, setUnresolved] = useState(null);
  const [notice, setNotice] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const queryKey = ["wf05-moderation-rules", user.id, kind];
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => moderationRuleService.list({ kind, signal }),
    enabled: wf05ApiEnabled,
  });
  async function confirmed(_saved, variables) {
    await queryClient.invalidateQueries({ queryKey });
    setEditor(null);
    setForm(blankForm);
    setUnresolved(null);
    setNotice(variables.payload.status === 1 ? "Đã gửi đề xuất vào hàng chờ Admin duyệt." : "Đã lưu bản nháp.");
  }
  const saveMutation = useMutation({
    mutationFn: variables => saveAndVerify(variables, user.id, check),
    onSuccess: confirmed,
    onError: error => {
      if (error.unverified) setUnresolved(error.unverified);
    },
  });
  const verification = useMutation({
    mutationFn: async variables => {
      let { id } = variables;
      if (!id) {
        check();
        const list = await moderationRuleService.list({ kind: variables.kind });
        const matches = list.filter(row => isModerationOwner(row, user.id) &&
          matchesPayload(variables.kind, row, variables.payload));
        if (matches.length !== 1) throw new Error("Chưa xác định được đề xuất vừa tạo.");
        id = matches[0].id;
      }
      return verifySaved({ ...variables, id }, user.id, check);
    },
    onSuccess: async (saved, variables) => {
      saveMutation.reset();
      await confirmed(saved, variables);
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
    return findModerationDuplicate(allItems, kind, form.value, editor?.id);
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
    if (!actions[form.action]) {
      setFormError("Chọn cách xử lý nội dung trước khi lưu.");
      return;
    }
    if (!form.value.trim()) {
      setFormError(`Nhập ${kinds[kind].valueLabel.toLocaleLowerCase("vi")} trước khi tiếp tục.`);
      return;
    }
    if (duplicate) {
      setFormError(`Nội dung này đã có trong danh sách với trạng thái “${moderationRuleStatuses[moderationStatus(duplicate)]}”.`);
      return;
    }
    setFormError("");
    setNotice("");
    verification.reset();
    saveMutation.mutate({ kind, original: editor, payload: payloadFor(kind, form, event.nativeEvent.submitter?.value === "draft" ? 0 : 1) });
  }

  function sendDraft(item) {
    const itemForm = formFromItem(kind, item);
    if (!itemForm.action) {
      openEditor(item);
      setFormError("Chọn hành động xử lý trước khi gửi duyệt.");
      return;
    }
    const duplicateItem = findModerationDuplicate(allItems, kind, itemForm.value, item.id);
    if (duplicateItem) {
      setNotice(`Chưa gửi: nội dung này đã tồn tại với trạng thái “${moderationRuleStatuses[moderationStatus(duplicateItem)]}”.`);
      return;
    }
    setNotice("");
    verification.reset();
    saveMutation.mutate({ kind, original: item, payload: payloadFor(kind, itemForm, 1) });
  }

  const recovery = unresolved && (
    <div className="wf05-reconcile" role="alert">
      <strong>Chưa xác nhận được kết quả gửi</strong>
      <p>{verification.error?.message ?? saveMutation.error?.message}</p>
      <button className="workspace-button workspace-button-quiet" type="button"
        disabled={verification.isPending} onClick={() => verification.mutate(unresolved)}>
        <ArrowClockwise size={16} aria-hidden="true" /> Kiểm tra lại danh sách
      </button>
    </div>
  );

  if (!wf05ApiEnabled) return <main className="workspace-dashboard wf05-page"><header className="workspace-page-heading"><div><h1>Nội dung cấm</h1></div><Prohibit size={42} className="admin-heading-icon" aria-hidden="true" /></header><section className="wf05-reconcile"><strong>Chưa thể dùng tính năng này</strong><p>Việc quản lý nội dung cấm đang tạm dừng. Vui lòng quay lại sau.</p></section></main>;
  return (
    <main className="workspace-dashboard wf05-page">
      <header className="workspace-page-heading">
        <div><p className="workspace-eyebrow">KIỂM DUYỆT NỘI DUNG</p><h1>Nội dung cấm</h1></div>
        <button type="button" className="workspace-button workspace-button-quiet"
          disabled={query.isFetching || saveMutation.isPending || verification.isPending}
          onClick={() => { setNotice(""); query.refetch(); }}>
          <ArrowClockwise size={16} aria-hidden="true" /> Làm mới đề xuất
        </button>
      </header>

      <nav className="wf05-tabs" aria-label="Loại đề xuất">
        {Object.entries(kinds).map(([key, value]) => <button key={key} type="button" aria-pressed={kind === key} disabled={Boolean(unresolved) || saveMutation.isPending} onClick={() => { setKind(key); setActiveSearch(""); setEditor(null); setNotice(""); saveMutation.reset(); }}>{key === "restrictedKeywords" ? <Hash size={19} aria-hidden="true" /> : <Stack size={19} aria-hidden="true" />}{value.label}</button>)}
      </nav>

      <section className="wf05-list-panel" aria-labelledby="wf05-list-title">
        <div className="wf05-section-heading"><div><p className="workspace-eyebrow">CÁ NHÂN</p><h2 id="wf05-list-title">Đề xuất của tôi</h2></div><button className="workspace-button" type="button" onClick={() => openEditor()} disabled={Boolean(unresolved) || saveMutation.isPending}><Plus size={17} aria-hidden="true" /> Tạo đề xuất</button></div>
        {query.isPending ? <p className="wf05-muted" role="status">Đang tải đề xuất của bạn…</p> : query.isError ? <p className="wf05-muted" role="status">Chưa tải được đề xuất. Hãy thử lại ở phần danh mục đang áp dụng bên dưới.</p> : ownItems.length ? <div className="wf05-rule-list">{ownItems.map((item) => {
          const status = moderationStatus(item);
          const editable = status === 0 && !unresolved;
          return <article className={`wf05-rule-row wf05-status-${status ?? "unknown"}`} key={item.id}>
            <div className="wf05-rule-copy"><div className="wf05-rule-meta"><StatusBadge value={String(status ?? "unknown")} label={status == null ? "Chưa xác định" : moderationRuleStatuses[status]} tone={status === 2 ? "success" : status === 1 ? "gold" : "neutral"} /><span>{createdAt(item)}</span></div><h3>{valueOf(kind, item) || "Chưa có nội dung"}</h3><p>{item.description || "Không có mô tả."}</p>{status === 3 && <small>Quy tắc đã ngưng áp dụng.</small>}</div>
            {(editable || status === 1) && <div className="wf05-rule-actions">{editable ? <><button className="workspace-button workspace-button-quiet" type="button" onClick={() => openEditor(item)} disabled={saveMutation.isPending}>Sửa nháp</button><button className="workspace-button" type="button" onClick={() => sendDraft(item)} disabled={saveMutation.isPending || Boolean(unresolved)}>Gửi duyệt</button></> : <span className="wf05-muted"><Clock size={15} aria-hidden="true" /> Đang chờ Admin</span>}</div>}
          </article>;
        })}</div> : <div className="wf05-empty"><Prohibit size={25} aria-hidden="true" /><h3>Chưa có đề xuất của bạn</h3></div>}
      </section>

      <section className="wf05-list-panel" aria-labelledby="wf05-active-title">
        <div className="wf05-section-heading">
          <div>
            <h2 id="wf05-active-title">Danh mục đang áp dụng <span className="wf05-active-count">{activeCount}</span></h2>
          </div>
        </div>
        <label className="wf05-active-search">
          <MagnifyingGlass size={18} aria-hidden="true" />
          <span className="sr-only">Tìm trong danh mục {kinds[kind].label.toLocaleLowerCase("vi")}</span>
          <input type="search" aria-label={`Tìm trong danh mục ${kinds[kind].label.toLocaleLowerCase("vi")}`} value={activeSearch} onChange={(event) => setActiveSearch(event.target.value)} placeholder={`Tìm ${kinds[kind].valueLabel.toLocaleLowerCase("vi")}, mô tả hoặc thuộc tính quy tắc`} />
        </label>
        {activeSearch && query.isSuccess && <p role="status">Hiển thị {filteredActiveItems.length} / {activeItems.length} quy tắc đang áp dụng.</p>}
        {query.isPending ? <LoadingState label="Đang tải danh mục đang áp dụng" /> : query.isError ? <ErrorState title="Không thể tải danh mục đang áp dụng" message={query.error.message} onRetry={() => query.refetch()} /> : activeItems.length === 0 ? <EmptyState icon={Prohibit} title="Chưa có quy tắc đang áp dụng" message={`Chưa có ${kinds[kind].valueLabel.toLocaleLowerCase("vi")} nào đang áp dụng.`} /> : filteredActiveItems.length === 0 ? <EmptyState icon={MagnifyingGlass} title="Không tìm thấy quy tắc phù hợp" message="Thử tìm bằng nội dung, mô tả hoặc thuộc tính quy tắc khác." /> : <div className="wf05-rule-list">{filteredActiveItems.map((item) => (
          <article className="wf05-rule-row wf05-active-rule" key={item.id}>
            <div className="wf05-rule-copy">
              <div className="wf05-rule-meta"><StatusBadge value="active" label="Đang áp dụng" tone="success" /></div>
              <h3>{valueOf(kind, item) || "Chưa có nội dung"}</h3>
              <p>{item.description || "Không có mô tả."}</p>
              <p><strong>Hành động</strong> · {actions[item.action] || "Chưa xác định"}</p>
            </div>
          </article>
        ))}</div>}
      </section>

      {notice && <p className="workspace-inline-success" role="status">{notice}</p>}
      {!editor && !unresolved && saveMutation.isError && <p className="admin-mutation-error" role="alert"><WarningCircle size={17} aria-hidden="true" /> {saveMutation.error.message}</p>}
      {!editor && recovery}

      {editor && (
        <div className="admin-overlay" role="presentation">
          <section className="admin-editor-panel" role="dialog" aria-modal="true" aria-labelledby="wf05-editor-title">
            <div className="admin-dialog-heading">
              <div>
                <p className="workspace-eyebrow">{kinds[kind].label.toLocaleUpperCase("vi")}</p>
                <h2 id="wf05-editor-title">{editor.id ? "Sửa bản nháp" : "Tạo đề xuất"}</h2>
              </div>
              <button className="icon-button" type="button" aria-label="Đóng biểu mẫu" onClick={() => setEditor(null)} disabled={saveMutation.isPending || verification.isPending}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={submit}>
              <div className="admin-editor-fields">
                <label className="admin-catalog-field">
                  <span>{kinds[kind].valueLabel} <b>*</b></span>
                  <input autoFocus required maxLength={200} value={form.value} onChange={(event) => updateForm("value", event.target.value)} placeholder={kinds[kind].placeholder} disabled={saveMutation.isPending || Boolean(unresolved)} />
                </label>
                <label className="admin-catalog-field">
                  <span>Hành động <b>*</b></span>
                  <select required value={form.action} onChange={event => updateForm("action", event.target.value)} disabled={saveMutation.isPending || Boolean(unresolved)}>
                    {actions.map((label, index) => <option key={label} value={index}>{label}</option>)}
                  </select>
                </label>
                <label className="admin-catalog-field">
                  <span>Mô tả</span>
                  <textarea maxLength={1000} value={form.description} onChange={(event) => updateForm("description", event.target.value)} disabled={saveMutation.isPending || Boolean(unresolved)} />
                </label>
              </div>
              {duplicate && <p className="admin-field-error" role="alert">Nội dung này đã tồn tại trong danh sách. Kiểm tra mục “{valueOf(kind, duplicate)}” trước khi tạo.</p>}
              {formError && <p className="admin-field-error" role="alert">{formError}</p>}
              {recovery}
              {!unresolved && saveMutation.isError && <p className="admin-mutation-error" role="alert">{saveMutation.error.message}</p>}
              <div className="admin-dialog-actions">
                <button className="workspace-button workspace-button-quiet" type="submit" name="intent" value="draft" disabled={saveMutation.isPending || unresolved || Boolean(duplicate)}>
                  {saveMutation.isPending && saveMutation.variables?.payload.status === 0 ? "Đang lưu…" : "Lưu nháp"}
                </button>
                <button className="workspace-button" type="submit" name="intent" value="propose" disabled={saveMutation.isPending || unresolved || Boolean(duplicate)}>
                  <Check size={16} aria-hidden="true" />
                  {saveMutation.isPending && saveMutation.variables?.payload.status === 1 ? "Đang gửi…" : "Đề xuất"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
