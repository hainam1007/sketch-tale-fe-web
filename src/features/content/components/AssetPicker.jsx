import { filterAssetsByName } from "../services/assetSearch";
import { Check, MagnifyingGlass, SpeakerHigh, UploadSimple, X } from "@phosphor-icons/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { queryKeys } from "../../../lib/api/queryKeys";
import { contentService } from "../services/contentService";
import { assetCategory, ASSET_CATEGORIES, validateAssetFile } from "../services/assetService";
import { useContentAssets } from "../hooks/useStoryEditor";

const PAGE_SIZE = 24;

/** Shared asset picker with dialog and inline gallery presentations. */
export default function AssetPicker({ assets: providedAssets, value = "", onChange, label = "Tư liệu", id = "asset-picker", kind = "image", allowEmpty = true, disabled = false, showUploadHint = true, allowUpload = true, allowLocalAssets = true, emptyLabel = "Chưa chọn tư liệu.", presentation = "dialog", category = "background", uploadFile, loadAssetsOnOpen = false, hideLabel = false, dragToStage = false, triggerLabel }) {
  const { user } = useAuth();
  const { storyId } = useParams();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const assetsQuery = useContentAssets({ enabled: !providedAssets && (!loadAssetsOnOpen || dialogOpen) });
  const [draftValue, setDraftValue] = useState(value);
  const [uploadError, setUploadError] = useState("");
  const [uploadedAssets, setUploadedAssets] = useState([]);
  const [failedPreview, setFailedPreview] = useState(null);
  const [failedAssetIds, setFailedAssetIds] = useState(() => new Set());
  const assets = useMemo(() => [...new Map([...(providedAssets || assetsQuery.data?.items || []), ...uploadedAssets].map((asset) => [asset.id, asset])).values()], [providedAssets, assetsQuery.data?.items, uploadedAssets]);
  const matches = useMemo(() => filterAssetsByName(assets.filter((asset) => (kind === "all" || asset.kind === kind) && (kind !== "image" || !category || assetCategory(asset) === category || assetCategory(asset) === ASSET_CATEGORIES.UNSORTED)), search), [assets, kind, category, search]);
  const [page, setPage] = useState(1);
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const pages = Math.ceil(matches.length / PAGE_SIZE);
  const current = Math.max(1, Math.min(page, pages));
  const offset = (current - 1) * PAGE_SIZE;
  const visibleAssets = matches.slice(offset, offset + PAGE_SIZE);
  const pagination = pages > 1 && <nav className="asset-picker-pages" aria-label="Phân trang tư liệu">
    <button type="button" aria-label="Trang tư liệu trước" disabled={current === 1} onClick={() => setPage(current - 1)}>Trước</button>
    <span aria-live="polite">Trang {current} / {pages}</span>
    <button type="button" aria-label="Trang tư liệu sau" disabled={current === pages} onClick={() => setPage(current + 1)}>Sau</button>
  </nav>;

  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (!dialogOpen) {
      if (restoreFocus.current) triggerRef.current?.focus();
      restoreFocus.current = false;
      return;
    }
    const dialog = dialogRef.current;
    restoreFocus.current = true;
    dialog.showModal();
    dialog.querySelector("input").focus();
    return () => dialog.close();
  }, [dialogOpen]);

  function changeSearch(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  function handleDialogKey(event) {
    event.stopPropagation();
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeDialog();
      return;
    }
    // A picker can be mounted inside a story form with a global save shortcut.
    if ((event.key === "Enter" && event.target.type === "search") ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s")) {
      event.preventDefault();
      return;
    }
    if (event.key !== "Tab") return;
    const controls = event.currentTarget.querySelectorAll("button:enabled, input:enabled");
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey ? event.target === first : event.target === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  const selectedAsset = assets.find((asset) => asset.id === value);
  const previewKey = JSON.stringify([selectedAsset?.id, selectedAsset?.url]);
  if (failedPreview && failedPreview !== previewKey) setFailedPreview(null);
  const previewUrl = failedPreview === previewKey ? "" : selectedAsset?.url;
  const canSelect = (asset) => Boolean(asset?.url) && !failedAssetIds.has(asset.id) && (allowLocalAssets || asset?.source !== "mock") && (kind === "all" || asset.kind === kind) && asset.processingStatus !== "failed" && asset.processingStatus !== "processing";
  const uploadMutation = useMutation({
    mutationKey: ["content-upload", storyId],
    mutationFn: ({ file, upload }) => upload ? upload(file) : contentService.uploadAsset({ file, category }),
    retry: false,
    onSuccess: async (asset, variables) => {
      setUploadError("");
      setUploadedAssets((previous) => [...previous, asset]);
      queryClient.setQueryData(queryKeys.assets(user.id), (previous) => ({ ...previous, items: [...(previous?.items || []).filter((item) => item.id !== asset.id), asset] }));
      variables.select(asset.id, asset);
      setDialogOpen(false);
      await queryClient.invalidateQueries({ queryKey: queryKeys.assets(user.id) });
    },
  });
  const uploadMutationError = uploadMutation.error?.status === 403
    ? "Máy chủ từ chối quyền tải tệp (403). Hãy kiểm tra quyền truy cập của tài khoản."
    : uploadMutation.error?.message;

  function openDialog() {
    setDraftValue(value);
    setPage(1);
    setSearch("");
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setSearch("");
  }

  function confirmSelection() {
    if (draftValue && !canSelect(assets.find((asset) => asset.id === draftValue))) return;
    onChange(draftValue, assets.find((asset) => asset.id === draftValue) || null);
    closeDialog();
  }

  function uploadSelectedFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || disabled || uploadMutation.isPending) return;
    const errors = validateAssetFile(file, kind === "audio" ? "audio" : "image");
    if (Object.keys(errors).length) {
      setUploadError(Object.values(errors)[0]);
      return;
    }
    setUploadError("");
    uploadMutation.mutate({ file, upload: uploadFile, select: onChange });
  }

  if (presentation === "gallery" && kind === "image") {
    return <div className="asset-picker asset-picker-gallery">
      <span className="asset-picker-label" id={`${id}-label`}>{label}</span>
      {allowUpload && <div className="asset-picker-gallery-actions">
        <input ref={fileInputRef} aria-label={`Tải ảnh lên ${label.toLowerCase()}`} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif" onChange={uploadSelectedFile} disabled={disabled || uploadMutation.isPending} />
        <button className="asset-picker-gallery-upload" type="button" onClick={() => fileInputRef.current?.click()} disabled={disabled || uploadMutation.isPending}><UploadSimple size={17} aria-hidden="true" />{uploadMutation.isPending ? "Đang tải ảnh lên…" : "Tải ảnh lên"}</button>
        {allowEmpty && value && <button className="workspace-button workspace-button-quiet asset-picker-gallery-clear" type="button" onClick={() => onChange("")} disabled={disabled}><X size={15} aria-hidden="true" />Gỡ ảnh</button>}
      </div>}
      {showUploadHint && allowUpload && <small className="asset-picker-gallery-hint">PNG, JPG, WEBP hoặc GIF · tối đa 5 MB</small>}
      {(uploadError || uploadMutation.isError) && <p className="editor-field-error" role="alert">{uploadError || uploadMutationError}</p>}
      <label className="asset-picker-gallery-search" htmlFor={`${id}-search`}><MagnifyingGlass size={16} aria-hidden="true" /><input id={`${id}-search`} type="search" aria-label="Tìm ảnh trong kho" onKeyDown={event => { if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault(); }} value={search} onChange={changeSearch} placeholder="Tìm ảnh trong kho" /></label>
      {assetsQuery.isError && !providedAssets && <p className="editor-field-error" role="alert">Không thể tải thư viện ảnh: {assetsQuery.error.message}</p>}
      {pagination}
      {visibleAssets.length ? <div className="asset-picker-gallery-grid" aria-label="Thư viện ảnh">
        {visibleAssets.map((asset, index) => {
          const selectable = canSelect(asset);
          return <button className={`asset-picker-gallery-item${asset.id === value ? " selected" : ""}`} type="button" key={asset.id} draggable={dragToStage && selectable && !disabled} title={dragToStage ? "Bấm để đặt nền, kéo vào trang để thêm ảnh phụ" : undefined} onDragStart={event=>{
            if(!dragToStage || !selectable || disabled){event.preventDefault();return}
            event.dataTransfer.effectAllowed="copy";
            event.dataTransfer.setData("application/x-sketchtale-image",asset.id);
          }} onClick={() => onChange(asset.id, asset)} disabled={disabled || !selectable} aria-pressed={asset.id === value} aria-label={`Ảnh ${offset + index + 1}: ${asset.name}`}>
            <span className="asset-picker-gallery-thumb">{asset.url ? <img src={asset.url} draggable={false} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; setFailedAssetIds((current) => new Set(current).add(asset.id)); }} /> : <span aria-hidden="true">Ảnh</span>}{!selectable && <span className="asset-picker-gallery-status">{failedAssetIds.has(asset.id) ? "Không tải được ảnh" : asset.source === "mock" && !allowLocalAssets ? "Chỉ lưu trên thiết bị" : asset.processingStatus === "processing" ? "Đang xử lý" : "Không khả dụng"}</span>}{asset.id === value && <Check className="asset-picker-gallery-selected" size={17} aria-hidden="true" />}</span>
          </button>;
        })}
      </div> : <p className="asset-picker-gallery-empty">{assetsQuery.isLoading ? "Đang tải thư viện ảnh…" : search ? "Không tìm thấy ảnh phù hợp." : emptyLabel}</p>}
      {!visibleAssets.length && !search && !assetsQuery.isLoading && <p className="asset-picker-gallery-empty-hint">Tải ảnh lên để thêm vào kho và dùng làm nền trang.</p>}
    </div>;
  }

  return <div className="asset-picker">
    <span className={hideLabel ? "sr-only" : "asset-picker-label"} id={`${id}-label`}>{label}</span>
    {allowUpload && <div className="asset-picker-upload-row"><input ref={fileInputRef} aria-label={`Tải lên ${label.toLowerCase()}`} type="file" hidden accept={kind === "audio" ? "audio/*" : "image/png,image/jpeg,image/webp,image/gif"} onChange={uploadSelectedFile} disabled={disabled || uploadMutation.isPending} /><button className="workspace-button workspace-button-quiet" type="button" onClick={() => fileInputRef.current?.click()} disabled={disabled || uploadMutation.isPending}><UploadSimple size={16} aria-hidden="true" />{uploadMutation.isPending ? "Đang tải lên…" : "Tải tệp lên"}</button>{showUploadHint && <small>{kind === "audio" ? "Âm thanh tối đa 25 MB" : "PNG, JPG, WEBP, GIF · tối đa 5 MB"}</small>}</div>}
    {allowUpload && (uploadError || uploadMutation.isError) && <p className="editor-field-error" role="alert">{uploadError || uploadMutationError}</p>}
    <div className="asset-picker-entry">
      <button ref={triggerRef} aria-haspopup="dialog" className="asset-picker-open" type="button" onClick={openDialog} disabled={disabled || (!loadAssetsOnOpen && assetsQuery.isLoading)} aria-labelledby={`${id}-label`}><MagnifyingGlass size={16} aria-hidden="true" /> {triggerLabel || (selectedAsset ? "Đổi tư liệu" : "Chọn từ kho tư liệu")}</button>
      {allowEmpty && value && <button className="icon-button" type="button" onClick={() => onChange("")} disabled={disabled} aria-label={`Gỡ ${label.toLowerCase()} đã chọn`}><X size={16} aria-hidden="true" /></button>}
    </div>
    {assetsQuery.isError && !providedAssets && <small className="editor-field-error">Không thể tải thư viện: {assetsQuery.error.message}</small>}
    {selectedAsset ? <div className="asset-picker-selected">
      {selectedAsset.kind === "audio" ? selectedAsset.url ? <audio controls preload="none" src={selectedAsset.url} aria-label={`Nghe ${selectedAsset.name}`} /> : <div className="asset-picker-missing" role="alert">Tệp âm thanh này không còn khả dụng.</div> : previewUrl ? <img className="asset-picker-preview" src={previewUrl} alt={`Xem trước ${selectedAsset.name}`} onError={() => setFailedPreview(previewKey)} /> : <div className="asset-picker-missing" role="alert">Tệp này không còn khả dụng. Hãy chọn tư liệu khác hoặc tải tệp lên lại.</div>}
      <div className="asset-picker-meta"><strong>{selectedAsset.name}</strong><small>{selectedAsset.mimeType || selectedAsset.kind} · {formatAssetSize(selectedAsset.size)}</small></div>
    </div> : emptyLabel ? <p className="asset-picker-empty">{emptyLabel}</p> : null}
    {dialogOpen && <dialog ref={dialogRef} className="asset-picker-modal" aria-labelledby={`${id}-dialog-title`}
      onCancel={event => { event.preventDefault(); closeDialog(); }}
      onKeyDown={handleDialogKey} onMouseDown={event => { if (event.target === event.currentTarget) closeDialog(); }}>
      <section className="asset-picker-dialog">
        <div className="asset-picker-dialog-heading"><div><p className="workspace-eyebrow">KHO TƯ LIỆU</p><h2 id={`${id}-dialog-title`}>Chọn {label.toLowerCase()}</h2></div><button className="icon-button" type="button" onClick={closeDialog} aria-label="Đóng hộp chọn tư liệu"><X size={18} aria-hidden="true" /></button></div>
        <label className="asset-picker-dialog-search"><MagnifyingGlass size={17} aria-hidden="true" /><span className="sr-only">Tìm ảnh trong kho</span><input type="search" value={search} onChange={changeSearch} placeholder="Tìm ảnh" /></label>
        {allowUpload && <div className="asset-picker-upload-row"><button className="workspace-button workspace-button-quiet" type="button" onClick={() => fileInputRef.current?.click()} disabled={disabled || uploadMutation.isPending}><UploadSimple size={16} aria-hidden="true" /> {uploadMutation.isPending ? "Đang tải lên…" : "Tải tệp lên"}</button>{showUploadHint && <span>Ảnh tối đa 5 MB · âm thanh tối đa 25 MB</span>}</div>}
        {allowUpload && (uploadError || uploadMutation.isError) && <p className="asset-message asset-message-error" role="alert">{uploadError || uploadMutationError}</p>}
        {pagination}
        {visibleAssets.length ? <div key={current} className="asset-picker-dialog-grid">{visibleAssets.map((asset) => <button className={`asset-picker-dialog-option${asset.id === draftValue ? " selected" : ""}`} type="button" key={asset.id} aria-pressed={asset.id === draftValue} onClick={() => setDraftValue(asset.id)} disabled={!canSelect(asset)}>
          <span className="asset-picker-dialog-thumb">{asset.kind === "audio" ? <SpeakerHigh size={24} aria-hidden="true" /> : asset.url ? <img src={asset.url} loading="lazy" alt="" /> : <span aria-hidden="true">!</span>}</span>
          <span><strong>{asset.name}</strong><small>{asset.mimeType || asset.kind}{!canSelect(asset) ? asset.source === "mock" && !allowLocalAssets ? " · chỉ lưu trên thiết bị" : " · chưa sẵn sàng" : ""}</small></span>{asset.id === draftValue && <Check size={17} aria-label="Đang chọn" />}
        </button>)}</div> : <p className="asset-picker-dialog-empty">{assetsQuery.isLoading ? "Đang tải kho tư liệu…" : assetsQuery.isError ? `Không thể tải kho tư liệu: ${assetsQuery.error.message}` : "Không tìm thấy tư liệu phù hợp."}</p>}
        <div className="asset-picker-dialog-actions"><button className="workspace-button workspace-button-quiet" type="button" onClick={closeDialog}>Hủy</button><button className="workspace-button" type="button" onClick={confirmSelection} disabled={!draftValue && !allowEmpty}>Chọn tư liệu</button></div>
      </section>
    </dialog>}
  </div>;
}

function formatAssetSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
