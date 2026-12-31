import { useRestrictedField } from "../hooks/useRestrictedField";
import LocalImagePreview from "./LocalImagePreview";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FloppyDisk, ImageSquare, TextT } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useConfirmToast } from "../../../components/feedback/useConfirmToast";
import { useAuth } from "../../auth/useAuth";
import { featureApiModes } from "../../../lib/api/featureApi";
import { queryKeys } from "../../../lib/api/queryKeys";
import AssetPicker from "./AssetPicker";
import { useEditorSaveState } from "../hooks/useEditorSaveState";
import { getAssetFileForStoryUpload, validateAssetFile, verifyCoverImage } from "../services/assetService";
import { contentService } from "../services/contentService";

const emptyStory = { title: "", description: "", category: "", coverAssetId: "" };
const ageGroups = [[0, "6–7 tuổi"], [1, "8–10 tuổi"], [2, "11–12 tuổi"]];

function validateStory(values, requireAgeGroup) {
  const errors = {};
  if (!values.title.trim()) errors.title = "Nhập tên truyện.";
  else if (values.title.trim().length > 80) errors.title = "Tên truyện tối đa 80 ký tự.";
  if (!values.category.trim()) errors.category = "Chọn một danh mục.";
  if (requireAgeGroup && (values.ageGroup === undefined || values.ageGroup === null || values.ageGroup === "")) errors.ageGroup = "Chọn nhóm tuổi phù hợp.";
  return errors;
}

function categoryOptions(categories) {
  return categories.map((category) => typeof category === "string" ? { id: category, label: category } : { id: category.id, label: category.label || category.name || category.id });
}

export default function StoryForm({ assets, assetsLoading, assetsError, categories = [], categoriesLoading = false, categoriesError, onRetryCategories, initialValues, isSaving, serverError, onSubmit, onCancel, onDirtyChange, navigationGuarded = false }) {
  const formRef = useRef(null);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const confirmToast = useConfirmToast();
  const isRealApi = featureApiModes.content === "real";
  const initialKey = JSON.stringify(initialValues || emptyStory);
  const [values, setValues] = useState(initialValues || emptyStory);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreviewFile, setCoverPreviewFile] = useState(null);
  const [failedCoverUrl, setFailedCoverUrl] = useState(null);
  const [uploadedCoverAsset, setUploadedCoverAsset] = useState(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const coverRequest = useRef(null);
  const [isPreparingCover, setIsPreparingCover] = useState(false);
  const [retryCover, setRetryCover] = useState(null);
  const [coverFileError, setCoverFileError] = useState("");
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  useRestrictedField(serverError);
  const serverFields = serverError?.fieldErrors || {};
  const currentCoverUrl = initialValues?.coverImageUrl || "";
  const showCurrentCover = isRealApi && currentCoverUrl && !coverPreviewFile && (!values.coverAssetId || values.coverAssetId === initialValues?.coverAssetId);
  const mutationOutcomeBlocked = Boolean(serverError?.mutationAccepted || serverError?.mutationOutcomeUnknown);
  const backendEnumBlocked = isRealApi && Boolean(initialValues) && initialValues.status == null;
  const dirty = JSON.stringify(values) !== initialKey || Boolean(coverFile) || isUploadingCover || isPreparingCover;
  const coverAssets = uploadedCoverAsset ? [...(assets || []), uploadedCoverAsset] : assets;
  const options = useMemo(() => categoryOptions(categories), [categories]);
  useEditorSaveState({ onSave: () => submit({ preventDefault() {} }), dirty, isSaving, error: serverError, onDirtyChange });
  const saveDisabled = isSaving || isUploadingCover || isPreparingCover || mutationOutcomeBlocked || backendEnumBlocked || categoriesLoading || Boolean(categoriesError) || (Boolean(initialValues) && !dirty);

  useEffect(() => {
    function saveWithKeyboard(event) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      if (!saveDisabled) formRef.current?.requestSubmit();
    }
    window.addEventListener("keydown", saveWithKeyboard);
    return () => window.removeEventListener("keydown", saveWithKeyboard);
  }, [saveDisabled]);

  if (failedCoverUrl && failedCoverUrl !== currentCoverUrl) setFailedCoverUrl(null);


  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setTouched((current) => ({ ...current, [name]: true }));
    setErrors((current) => {
      if (!submitAttempted && !current[name]) return current;
      const next = { ...current };
      const fieldError = validateStory({ ...values, [name]: value }, isRealApi)[name];
      if (fieldError) next[name] = fieldError;
      else delete next[name];
      return next;
    });
  }

  useEffect(() => () => {
    coverRequest.current?.abort();
    coverRequest.current = null;
  }, []);

  function cancelCover() {
    coverRequest.current?.abort();
    coverRequest.current = null;
    setIsPreparingCover(false);
  }

  async function prepareCover({ asset, localFile }) {
    coverRequest.current?.abort();
    const request = new AbortController();
    coverRequest.current = request;
    setRetryCover(null);
    setCoverFileError("");
    setIsPreparingCover(true);
    const timer = window.setTimeout(() => {
      if (coverRequest.current !== request) return;
      cancelCover();
      setCoverFileError("Tải ảnh bìa quá lâu. Hãy thử lại hoặc chọn ảnh khác.");
      setRetryCover(asset || null);
    }, 20000);
    try {
      const file = localFile || await getAssetFileForStoryUpload(asset, { signal: request.signal });
      await verifyCoverImage(file, request.signal);
      if (coverRequest.current !== request) return;
      update("coverAssetId", asset?.id || "");
      setCoverFile(file);
      setCoverPreviewFile(file);
      setUploadedCoverAsset(null);
    } catch (error) {
      if (coverRequest.current !== request) return;
      setRetryCover(asset || null);
      setCoverFileError(error instanceof TypeError ? "Không thể tải ảnh bìa. Hãy kiểm tra kết nối hoặc chọn tệp từ máy." : error.message || "Không thể dùng ảnh này làm ảnh bìa.");
    } finally {
      window.clearTimeout(timer);
      if (coverRequest.current === request) {
        coverRequest.current = null;
        setIsPreparingCover(false);
      }
    }
  }

  function selectCover(value, asset) {
    if (isRealApi && value) return prepareCover({ asset });
    cancelCover();
    setRetryCover(null);
    setCoverFileError("");
    update("coverAssetId", value);
    setCoverFile(null);
    setCoverPreviewFile(null);
    setUploadedCoverAsset(null);
  }

  function submit(event) {
    event.preventDefault();
    if (saveDisabled) return;
    setSubmitAttempted(true);
    const nextErrors = validateStory(values, isRealApi);
    setErrors(nextErrors);
    setTouched({ title: true, description: true, category: true, coverAssetId: true, ageGroup: true });
    if (Object.keys(nextErrors).length) {
      const fieldName = Object.keys(nextErrors)[0];
      const fieldId = fieldName === "ageGroup" ? "story-age-group" : `story-${fieldName}`;
      window.requestAnimationFrame(() => document.getElementById(fieldId)?.focus());
      return;
    }
    if (isUploadingCover) {
      return;
    }
    return Promise.resolve(onSubmit({ ...values, ...(isRealApi && coverFile ? { coverAssetId: "" } : {}), ...(coverFile ? { coverFile } : {}), title: values.title.trim(), description: values.description.trim() })).catch(() => false);
  }

  return <form ref={formRef} className="content-form content-story-form" onSubmit={submit} noValidate>
    <fieldset disabled={isSaving} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
    <div className="content-form-alerts">{backendEnumBlocked && <div className="parent-form-alert" role="status"><strong>Chưa thể lưu thay đổi của truyện này lúc này.</strong></div>}{serverError && <div className="parent-form-alert" role="alert"><strong>{mutationOutcomeBlocked ? "Hãy kiểm tra trạng thái trước khi gửi lại" : "Chưa thể lưu truyện"}</strong><p>{serverError.message}</p>{mutationOutcomeBlocked && <div className="content-form-reconcile-actions"><button className="workspace-text-link" type="button" onClick={() => window.location.reload()}>Tải lại trang</button><Link className="workspace-text-link" to={serverError.storyId || serverError.createdStoryId ? `/content/stories/${serverError.storyId || serverError.createdStoryId}` : "/content/stories"} target="_blank" rel="noreferrer">{serverError.storyId || serverError.createdStoryId ? "Mở truyện để kiểm tra" : "Mở kho truyện để kiểm tra"}</Link></div>}</div>}</div>
    <div className="content-form-grid"><div>
      <div className="content-form-section"><span className="content-form-icon"><TextT size={20} aria-hidden="true" /></span><div><h2>Nội dung giới thiệu</h2></div></div>
      <div className="parent-field"><label htmlFor="story-title">Tên truyện <span className="editor-required-mark" aria-hidden="true">*</span></label><input id="story-title" required maxLength="80" value={values.title} onChange={(event) => update("title", event.target.value)} onBlur={() => setTouched((current) => ({ ...current, title: true }))} placeholder="Ví dụ: Hạt mầm đầu tiên" aria-invalid={Boolean(touched.title && (errors.title || serverFields.title))} aria-describedby={touched.title && (errors.title || serverFields.title) ? "story-title-error" : undefined} />{touched.title && (errors.title || serverFields.title) && <p id="story-title-error" className="parent-field-error">{errors.title || serverFields.title}</p>}<small className="content-field-hint">{values.title.length}/80 ký tự</small></div>
      <div className="parent-field"><label htmlFor="story-description">Mô tả ngắn</label><textarea id="story-description" maxLength="240" rows="4" value={values.description} onChange={(event) => update("description", event.target.value)} /><small className="content-field-hint">{values.description.length}/240 ký tự</small></div>
      {categoriesLoading && <p className="editor-help" role="status">Đang tải danh mục. Bạn có thể nhập các thông tin khác trước.</p>}
      {categoriesError && <p className="editor-field-error" role="alert">Không tải được danh mục. Nội dung đang nhập vẫn được giữ. <button type="button" className="workspace-text-link" onClick={onRetryCategories}>Thử lại</button></p>}
      <div className="story-form-meta-grid">
        <div className="parent-field"><label htmlFor="story-category">Danh mục <span className="editor-required-mark" aria-hidden="true">*</span></label><select id="story-category" required disabled={categoriesLoading || Boolean(categoriesError)} aria-busy={categoriesLoading} value={values.category} onChange={(event) => update("category", event.target.value)} aria-invalid={Boolean(touched.category && (errors.category || serverFields.category))} aria-describedby={touched.category && (errors.category || serverFields.category) ? "story-category-error" : undefined}><option value="">{options.length ? "Chọn danh mục" : "Chưa có danh mục"}</option>{values.category && !options.some((option) => option.id === values.category) && <option value={values.category}>{values.category}</option>}{options.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}</select>{touched.category && (errors.category || serverFields.category) && <p id="story-category-error" className="parent-field-error">{errors.category || serverFields.category}</p>}{!options.length && !categoriesLoading && !categoriesError && <small className="content-field-hint">Chưa tải được danh mục; hãy thử tải lại trước khi lưu.</small>}</div>
        {isRealApi && <div className="parent-field"><label htmlFor="story-age-group">Nhóm tuổi <span className="editor-required-mark" aria-hidden="true">*</span></label><select id="story-age-group" required value={values.ageGroup ?? ""} onChange={(event) => update("ageGroup", event.target.value)} aria-invalid={Boolean(touched.ageGroup && errors.ageGroup)}><option value="">Chọn nhóm tuổi</option>{ageGroups.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>{touched.ageGroup && errors.ageGroup && <p className="parent-field-error">{errors.ageGroup}</p>}</div>}
      </div>
    </div><aside className="content-cover-picker">
      <div className="content-form-section"><span className="content-form-icon"><ImageSquare size={20} aria-hidden="true" /></span><div><h2>Ảnh bìa</h2></div></div>
      <div className="parent-field">
        <AssetPicker assets={coverAssets} loadAssetsOnOpen id="story-cover-library" label="Ảnh bìa" hideLabel value={coverPreviewFile || showCurrentCover ? "" : values.coverAssetId} allowUpload={false} showUploadHint={false} disabled={isSaving || isUploadingCover || assetsLoading || Boolean(assetsError)} emptyLabel={coverPreviewFile ? "Ảnh đã chọn từ máy tính được xem trước bên dưới." : showCurrentCover ? "" : undefined} onChange={selectCover} />

        {assetsError && coverAssets?.length ? <p className="parent-field-error" role="alert">Không thể làm mới kho tư liệu: {assetsError} Bạn vẫn có thể tải ảnh mới từ máy.</p> : assetsLoading ? <p className="content-muted-note">Đang tải kho tư liệu…</p> : null}
      </div>
      <div className="parent-field">
        <label htmlFor="story-cover-file">{initialValues?.coverImageUrl ? "Tệp ảnh bìa từ máy tính" : "Tải tệp ảnh bìa từ máy tính"}</label>
        <div className="story-cover-file-box">
          <input id="story-cover-file" className="story-cover-file-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={isSaving || isUploadingCover} onChange={async (event) => {
          const file = event.target.files?.[0] || null;
          event.target.value = "";
          if (!file) return;
          cancelCover();
          setRetryCover(null);
          const fileErrors = validateAssetFile(file, "image");
          if (Object.keys(fileErrors).length) {
            setCoverFileError(Object.values(fileErrors)[0]);
            return;
          }
          setCoverFileError("");
          if (isRealApi) return prepareCover({ localFile: file });
          setIsUploadingCover(true);
          try {
            const asset = await contentService.uploadAsset({ file });
            setCoverPreviewFile(file);
            setUploadedCoverAsset(asset);
            setValues((current) => ({ ...current, coverAssetId: asset.id }));
            setCoverFile(null);
            queryClient.setQueryData(queryKeys.assets(user.id), (previous) => ({ ...previous, items: [...(previous?.items || []).filter((item) => item.id !== asset.id), asset] }));
            void queryClient.invalidateQueries({ queryKey: queryKeys.assets(user.id) });
          } catch (error) {
            setCoverFileError(error.message || "Không thể tải ảnh lên.");
          } finally {
            setIsUploadingCover(false);
          }
        }} />
          <div className="story-cover-file-row">
            <label className="story-cover-file-button" htmlFor="story-cover-file">Chọn tệp</label>
            <span title={coverPreviewFile?.name} className={coverPreviewFile ? "story-cover-file-name" : "story-cover-file-name is-empty"}>{coverPreviewFile ? `${coverPreviewFile.name} · ${Math.ceil(coverPreviewFile.size / 1024)} KB` : "Chưa có tệp nào được chọn"}</span>
          </div>
          {coverPreviewFile && <LocalImagePreview className="story-cover-file-preview" file={coverPreviewFile} alt={`Xem trước ảnh bìa ${coverPreviewFile?.name || "đã chọn"}`} />}
          {showCurrentCover && <div className="story-cover-current">{failedCoverUrl === currentCoverUrl ? <small role="status">Ảnh bìa hiện tại đã lưu nhưng không tải được bản xem trước.</small> : <><small>Ảnh bìa hiện tại</small><img className="story-cover-file-preview" src={currentCoverUrl} alt={`Ảnh bìa hiện tại của ${initialValues?.title || "truyện"}`} onError={() => setFailedCoverUrl(currentCoverUrl)} /></>}</div>}
        </div>
        {(isUploadingCover || isPreparingCover) && <div className="story-cover-feedback">
          <small role="status">{isPreparingCover ? "Đang chuẩn bị ảnh bìa…" : "Đang tải ảnh lên kho tư liệu…"}</small>
          {isPreparingCover && <button type="button" className="workspace-text-link" onClick={cancelCover}>Hủy tải ảnh bìa</button>}
        </div>}
        {coverFileError && <div className="story-cover-feedback">
          <p className="parent-field-error" role="alert">{coverFileError}{coverPreviewFile || showCurrentCover ? " Vẫn giữ ảnh bìa trước đó." : ""}</p>
          {retryCover && <button type="button" className="workspace-text-link" onClick={() => prepareCover({ asset: retryCover })}>Thử lại ảnh bìa</button>}
        </div>}

      </div>
    </aside></div><div className="parent-form-actions story-form-savebar"><button className="workspace-button workspace-button-quiet" type="button" onClick={async () => { if (navigationGuarded || !dirty || await confirmToast({ title: "Rời trang này?", message: "Bạn có thay đổi chưa lưu. Nếu rời trang, các thay đổi này sẽ bị bỏ.", confirmLabel: "Rời trang", tone: "danger" })) onCancel(); }}>{navigationGuarded ? "Sang dựng truyện" : "Hủy"}</button><button className="workspace-button" type="submit" disabled={saveDisabled}><FloppyDisk size={17} aria-hidden="true" /> {isSaving ? "Đang lưu..." : initialValues ? "Lưu thông tin truyện" : "Tạo truyện"}</button></div>
    </fieldset>
  </form>;
}
