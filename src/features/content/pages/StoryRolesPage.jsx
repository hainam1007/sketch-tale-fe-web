import { useRestrictedField } from "../hooks/useRestrictedField";
import { sortByName } from "../../../lib/sort";
import { CHARACTER_CATEGORIES, normalizeCharacterCategory, characterCategoryLabel } from "../utils/characterCategory";
import { useEffect, useState } from "react";
import { ArrowRight, FloppyDisk, PencilSimple, Plus, Trash, UserCircle, X } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useConfirmToast } from "../../../components/feedback/useConfirmToast";
import { EditorField, EditorMutationMessage, EditorPanel } from "../components/StoryEditorParts";
import AssetPicker from "../components/AssetPicker";
import { useContentAssets, useStoryEditorData, useStoryEditorMutation } from "../hooks/useStoryEditor";
import { useEditorSaveState } from "../hooks/useEditorSaveState";
import { contentService } from "../services/contentService";
import { validateAssetFile } from "../services/assetService";
import { featureApiModes } from "../../../lib/api/featureApi";

const emptyRole = { name: "", category: undefined, canFly: false, canSwim: false, custom: true, sensitive: false, defaultAssetId: "", defaultAssetUrl: "", defaultAssetFileName: "", storyRoleType: 0, status: undefined };
const emptySlot = { pageId: "", x: 50, y: 50, scale: 1, flip: false, layer: 1 };

function pageLabel(pages, pageId) {
  const index = pages.findIndex((page) => page.id === pageId);
  return index < 0 ? "Trang không còn tồn tại" : `Trang ${index + 1}`;
}

function validateRole(values) {
  if (normalizeCharacterCategory(values.category) == null) return "Chọn nhóm nhân vật.";
  if (!values.name.trim()) return "Nhập tên nhân vật.";
  if (values.name.trim().length > 60) return "Tên nhân vật tối đa 60 ký tự.";
  return "";
}

function validateSlot(values) {
  const x = Number(values.x); const y = Number(values.y); const scale = Number(values.scale); const layer = Number(values.layer);
  if (!values.pageId) return "Chọn trang để đặt nhân vật.";
  if (![x, y, scale, layer].every(Number.isFinite) || x < 0 || x > 100 || y < 0 || y > 100 || scale < 0.1 || scale > 5 || layer < 1 || !Number.isInteger(layer)) return "Vị trí ngang và dọc phải từ 0–100%, kích thước từ 0,1–5 và lớp phải là số nguyên từ 1.";
  return "";
}

function SlotForm({ roleId, values, pages, onChange, onSubmit, isSaving }) {
  return (
    <form className="slot-form" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <div className="slot-form-main">
        <EditorField label="Trang" name={`slot-page-${roleId}`} required value={values.pageId} onChange={(value) => onChange("pageId", value)}>
          <select id={`story-editor-slot-page-${roleId}`} required value={values.pageId} onChange={(event) => onChange("pageId", event.target.value)}>
            <option value="">Chọn trang để đặt nhân vật</option>
            {pages.map((page) => <option key={page.id} value={page.id}>Trang {page.order}</option>)}
          </select>
        </EditorField>
        <EditorField label="X (%)" name={`slot-x-${roleId}`} type="number" min="0" max="100" required value={values.x} onChange={(value) => onChange("x", value)} />
        <EditorField label="Y (%)" name={`slot-y-${roleId}`} type="number" min="0" max="100" required value={values.y} onChange={(value) => onChange("y", value)} />
        <EditorField label="Kích thước" name={`slot-scale-${roleId}`} type="number" min="0.1" max="5" step="0.1" required value={values.scale} onChange={(value) => onChange("scale", value)} />
        <EditorField label="Lớp hiển thị" name={`slot-layer-${roleId}`} type="number" min="1" required value={values.layer} onChange={(value) => onChange("layer", value)} />
      </div>
      <label className="editor-checkbox"><input type="checkbox" checked={values.flip} onChange={(event) => onChange("flip", event.target.checked)} /> Lật nhân vật theo chiều ngang</label>
      <button className="workspace-button workspace-button-quiet" type="submit" disabled={isSaving}><Plus size={16} aria-hidden="true" /> Đặt lên trang</button>
    </form>
  );
}

export default function StoryRolesPage() {
  const { story, storyId, setEditorDirty } = useStoryEditorData();
  const confirmToast = useConfirmToast();
  const assetsQuery = useContentAssets();
  const [roleDraft, setRoleDraft] = useState(emptyRole);
  const [roleInitial, setRoleInitial] = useState(emptyRole);
  const [roleFile, setRoleFile] = useState(null);
  const [editingRoleId, setEditingRoleId] = useState(null);
  const [slotDrafts, setSlotDrafts] = useState({});
  const [localError, setLocalError] = useState("");
  const mutation = useStoryEditorMutation(({ currentStory, action, roleId, slotId, payload, revision }) => {
    if (action === "add-role") return contentService.addRole({ currentStory, storyId, revision, ...payload });
    if (action === "update-role") return contentService.updateRole({ currentStory, storyId, roleId, revision, ...payload });
    if (action === "delete-role") return contentService.deleteRole({ currentStory, storyId, roleId, revision });
    if (action === "add-slot") return contentService.addSlot({ currentStory, storyId, roleId, revision, ...payload });
    if (action === "delete-slot") return contentService.deleteSlot({ currentStory, storyId, roleId, slotId, revision });
    throw new Error("Thao tác nhân vật không được hỗ trợ.");
  });
  const assets = assetsQuery.data?.items || [];
  const mutationOutcomeBlocked = Boolean(mutation.error?.mutationAccepted || mutation.error?.mutationOutcomeUnknown);
  const roleEnumBlocked = featureApiModes.content === "real" && Boolean(editingRoleId && roleDraft.status == null);
  function slotBaseline() {
    return { ...emptySlot, pageId: story.pages[0]?.id || "" };
  }

  function availablePages() {
    return story.pages;
  }

  useEffect(() => {
    if (editingRoleId) document.getElementById("story-editor-role-name")?.focus();
  }, [editingRoleId]);

  const dirty = JSON.stringify(roleDraft) !== JSON.stringify(roleInitial) || Object.entries(slotDrafts).some(([, draft]) => JSON.stringify(draft) !== JSON.stringify(slotBaseline()));
  useRestrictedField(mutation.error);
  useEditorSaveState({ onSave: async () => {
    if (JSON.stringify(roleDraft) !== JSON.stringify(roleInitial)) await saveRole();
    for (const [roleId, draft] of Object.entries(slotDrafts)) if (JSON.stringify(draft) !== JSON.stringify(slotBaseline())) await addSlot(roleId);
  }, dirty, isSaving: mutation.isPending, error: mutation.error, onDirtyChange: setEditorDirty });

  function updateRole(name, value) {
    setLocalError("");
    if (name === "defaultAssetId" && value !== roleDraft.defaultAssetId) {
      setRoleFile(null);
      setRoleDraft((current) => ({ ...current, defaultAssetFileName: "", defaultAssetUrl: "", [name]: value }));
      return;
    }
    setRoleDraft((current) => ({ ...current, [name]: value }));
  }

  function slotFor(roleId) {
    return slotDrafts[roleId] || slotBaseline();
  }

  function updateSlot(roleId, name, value) {
    setLocalError("");
    setSlotDrafts((current) => ({ ...current, [roleId]: { ...slotFor(roleId), [name]: value } }));
  }

  function saveRole() {
    if (roleEnumBlocked) return setLocalError(roleDraft.storyRoleType == null ? "Chọn loại nhân vật trước khi lưu." : "Không thể lưu thay đổi nhân vật lúc này.");
    const error = validateRole(roleDraft);
    if (error) return setLocalError(error);
    setLocalError("");
    const action = editingRoleId ? "update-role" : "add-role";
    const selectedAsset = assets.find((asset) => asset.id === roleDraft.defaultAssetId);
    return mutation.mutateAsync({ action, roleId: editingRoleId, payload: { ...roleDraft, name: roleDraft.name.trim(), defaultAssetUrl: selectedAsset?.url || roleDraft.defaultAssetUrl || "", defaultAssetFile: roleFile } }, { onSuccess: () => { setRoleDraft(emptyRole); setRoleInitial(emptyRole); setRoleFile(null); setEditingRoleId(null); } }).catch(() => false);
  }

  async function beginRoleEdit(role) {
    if (editingRoleId === role.id) return;
    if (dirty && editingRoleId !== role.id && !await confirmToast({ title: "Mở nhân vật khác?", message: "Các thay đổi chưa lưu trong biểu mẫu hiện tại sẽ bị bỏ.", confirmLabel: "Mở nhân vật", tone: "danger" })) return;
    setEditingRoleId(role.id);
    const next = { category: normalizeCharacterCategory(role.category), canFly: Boolean(role.canFly), canSwim: Boolean(role.canSwim), description: role.description, name: role.name, custom: role.custom !== false, sensitive: false, defaultAssetId: role.defaultAssetId || "", defaultAssetUrl: role.defaultAssetUrl || "", defaultAssetFileName: "", storyRoleType: role.storyRoleType, status: role.status };
    setRoleFile(null);
    setRoleDraft(next);
    setRoleInitial(next);
    setLocalError("");
  }

  function addSlot(roleId) {
    const payload = slotFor(roleId);
    const error = validateSlot(payload);
    if (error) return setLocalError(error);
    setLocalError("");
    return mutation.mutateAsync({ action: "add-slot", roleId, payload: { ...payload, x: Number(payload.x), y: Number(payload.y), scale: Number(payload.scale), layer: Number(payload.layer) } }, { onSuccess: () => setSlotDrafts((current) => { const next = { ...current }; delete next[roleId]; return next; }) }).catch(() => false);
  }

  async function deleteSlot(role, slot) {
    const pageName = pageLabel(story.pages, slot.pageId);
    const dirtyWarning = dirty ? " Có thay đổi chưa lưu trong biểu mẫu; thao tác xóa sẽ không lưu chúng." : "";
    if (!await confirmToast({ title: "Xóa vị trí nhân vật?", message: `Xóa vị trí của ${role.name} khỏi ${pageName}?${dirtyWarning}`, confirmLabel: "Xóa vị trí", tone: "danger" })) return;
    setLocalError("");
    mutation.mutate({ action: "delete-slot", roleId: role.id, slotId: slot.id });
  }

  async function deleteRole(role) {
    if (role.slots?.length) return setLocalError("Gỡ các vị trí của nhân vật khỏi từng trang trước khi xóa nhân vật.");
    const editingThisRole = editingRoleId === role.id;
    const dirtyWarning = editingThisRole && dirty ? " Các thay đổi chưa lưu trong biểu mẫu nhân vật này sẽ bị bỏ." : "";
    if (!await confirmToast({ title: "Xóa nhân vật?", message: `Xóa “${role.name}” khỏi truyện? Thao tác này không xóa các tệp ảnh trong thư viện.${dirtyWarning}`, confirmLabel: "Xóa nhân vật", tone: "danger" })) return;
    setLocalError("");
    mutation.mutate({ action: "delete-role", roleId: role.id }, { onSuccess: () => {
      if (!editingThisRole) return;
      setRoleDraft(emptyRole);
      setRoleInitial(emptyRole);
      setRoleFile(null);
      setEditingRoleId(null);
    } });
  }

  return (
    <EditorPanel className="story-collection-editor" isSaving={mutation.isPending} eyebrow="NHÂN VẬT / VỊ TRÍ" title="Nhân vật trong truyện" action={<span className="story-editor-count"><UserCircle size={17} aria-hidden="true" /> {story.roles.length} nhân vật</span>}>
      <div className="editor-form-card">
        <h3>{editingRoleId ? "Sửa nhân vật" : "Thêm nhân vật"}</h3>
        <div className="editor-form-grid">
          <EditorField label="Tên nhân vật" name="role-name" required value={roleDraft.name} onChange={(value) => updateRole("name", value)} placeholder="Ví dụ: Bobby" />
          <label className="editor-field"><span>Nhóm nhân vật <b className="editor-required-mark">*</b></span><select required value={roleDraft.category ?? ""} onChange={(event) => updateRole("category", normalizeCharacterCategory(event.target.value))}><option value="">Chọn nhóm nhân vật</option>{CHARACTER_CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <div className="editor-field"><AssetPicker assets={assets} id="story-editor-role-asset" label="Tư thế mặc định" category="character" value={roleDraft.defaultAssetId} allowLocalAssets={featureApiModes.content !== "real"} allowUpload={featureApiModes.content !== "real"} onChange={(value) => updateRole("defaultAssetId", value)} /></div>
          {featureApiModes.content === "real" && <label className="editor-field"><span>Tải ảnh nhân vật lên</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => { const file = event.target.files?.[0] || null; const errors = file ? validateAssetFile(file, "image") : {}; if (Object.keys(errors).length) { setLocalError(Object.values(errors)[0]); event.target.value = ""; return; } setRoleFile(file); updateRole("defaultAssetFileName", file?.name || ""); }} /></label>}
        </div>
        <div className="editor-checkboxes"><label className="editor-checkbox"><input type="checkbox" checked={roleDraft.custom} onChange={(event) => updateRole("custom", event.target.checked)} /> Cho phép trẻ thay bằng nhân vật của mình</label></div>
        <div className="editor-checkboxes">
          <label className="editor-checkbox"><input type="checkbox" checked={roleDraft.canFly} onChange={(event) => updateRole("canFly", event.target.checked)} /> Có thể bay</label>
          <label className="editor-checkbox"><input type="checkbox" checked={roleDraft.canSwim} onChange={(event) => updateRole("canSwim", event.target.checked)} /> Có thể bơi</label>
        </div>
        {roleEnumBlocked && <p className="editor-help" role="status">{editingRoleId && roleDraft.status == null ? "Không thể lưu thay đổi nhân vật lúc này." : "Chọn loại nhân vật trước khi lưu."}</p>}
        <div className="editor-form-actions"><button className="workspace-button" type="button" onClick={saveRole} disabled={mutation.isPending || mutationOutcomeBlocked || roleEnumBlocked}><FloppyDisk size={16} aria-hidden="true" /> {editingRoleId ? "Lưu nhân vật" : "Thêm nhân vật"}</button>
        {editingRoleId && <button className="workspace-button workspace-button-quiet" type="button" onClick={async () => { if (JSON.stringify(roleDraft) !== JSON.stringify(roleInitial) && !await confirmToast({ title: "Hủy sửa nhân vật?", message: "Các thay đổi chưa lưu của nhân vật sẽ bị bỏ.", confirmLabel: "Hủy sửa", tone: "danger" })) return; setEditingRoleId(null); setRoleDraft(emptyRole); setRoleInitial(emptyRole); setRoleFile(null); }}><X size={16} aria-hidden="true" /> Hủy sửa</button>}</div>
      </div>
      <EditorMutationMessage mutation={mutation} showSuccess={false} />
      {localError && <div className="editor-mutation-message editor-mutation-error" role="alert"><span>{localError}</span></div>}
      {story.roles.length ? <div className="role-list">{sortByName(story.roles).map((role) => (
        <article className="role-card" key={role.id}>
          <div className="role-card-heading"><div><span className="editor-item-index">NHÂN VẬT</span><h3>{role.name}</h3><p>{characterCategoryLabel(role.category)} · {role.custom ? "Cho phép thay thế" : "Nhân vật cố định"}{role.canFly ? " · có thể bay" : " · không bay"}{role.canSwim ? " · có thể bơi" : " · không bơi"}{role.sensitive ? " · cần phụ huynh duyệt" : ""}</p></div><div className="editor-item-actions"><button className="icon-button" type="button" aria-label={`Sửa nhân vật ${role.name}`} onClick={() => beginRoleEdit(role)} disabled={mutation.isPending || mutationOutcomeBlocked}><PencilSimple size={17} aria-hidden="true" /></button><button className="icon-button icon-button-danger" type="button" aria-label={`Xóa nhân vật ${role.name}`} title={role.slots?.length ? "Gỡ các vị trí khỏi trang trước khi xóa" : "Xóa nhân vật"} onClick={() => deleteRole(role)} disabled={mutation.isPending || mutationOutcomeBlocked || Boolean(role.slots?.length)}><Trash size={17} aria-hidden="true" /></button></div></div>
          <div className="slot-list">{role.slots?.length ? role.slots.map((slot) => <div className="slot-row" key={slot.id}><span><strong>{pageLabel(story.pages, slot.pageId)}</strong><small>Ngang {slot.x}% · dọc {slot.y}% · kích thước {slot.scale} · lớp {slot.layer}{slot.flip ? " · lật ngang" : ""}</small></span><div className="slot-row-actions"><Link className="workspace-text-link" to={`/content/stories/${storyId}/pages?pageId=${encodeURIComponent(slot.pageId)}&slotId=${encodeURIComponent(slot.id)}`}><ArrowRight size={14} aria-hidden="true" /> Mở vị trí trên trang</Link><button className="icon-button icon-button-danger" type="button" aria-label={`Xóa vị trí ${role.name} khỏi ${pageLabel(story.pages, slot.pageId)}`} disabled={mutation.isPending || mutationOutcomeBlocked} onClick={() => deleteSlot(role, slot)}><Trash size={16} aria-hidden="true" /></button></div></div>) : <p className="editor-help">Nhân vật này chưa được đặt lên trang nào.</p>}</div>
          {availablePages().length ? <SlotForm roleId={role.id} values={slotFor(role.id)} pages={availablePages()} onChange={(name, value) => updateSlot(role.id, name, value)} onSubmit={() => addSlot(role.id)} isSaving={mutation.isPending || mutationOutcomeBlocked} /> : null}
        </article>
      ))}</div> : <div className="editor-empty"><p>Truyện chưa có nhân vật.</p></div>}
    </EditorPanel>
  );
}
