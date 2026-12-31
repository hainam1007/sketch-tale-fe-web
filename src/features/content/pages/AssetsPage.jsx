import { sortByName } from "../../../lib/sort";
import { Check, ImageSquare, Plus, Trash, UploadSimple, X } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { contentService } from "../services/contentService";
import { validateAssetFile } from "../services/assetService";
import { queryKeys } from "../../../lib/api/queryKeys";
import { ErrorState, LoadingState } from "../../../components/feedback/States";

import { filterAssetsByName } from "../services/assetSearch";
import { loadEditorQuery } from "../hooks/useStoryEditor";

const PAGE_SIZE = 30;

export default function AssetsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const inputRef = useRef(null);
  const previewDialogRef = useRef(null);
  const uploadControllerRef = useRef(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [previewAssetId, setPreviewAssetId] = useState("");
  const assetsQuery = useQuery({ queryKey: [...queryKeys.assets(user.id), "picker"], queryFn: ({ signal }) => loadEditorQuery(signal, signal => contentService.listAssets({ signal, lightweight: true })), staleTime: 60_000 });
  const searchRef = useRef(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const images = useMemo(() => sortByName((assetsQuery.data?.items || []).filter(asset => asset.kind === "image")), [assetsQuery.data]);
  const matches = useMemo(() => filterAssetsByName(images, search), [images, search]);
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visibleAssets = matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function changeSearch(value) {
    setSearch(value);
    setPage(1);
  }

  const previewAsset = images.find((asset) => asset.id === previewAssetId);
  const uploadMutation = useMutation({
    mutationFn: ({ file, signal }) => contentService.uploadAsset({ file, signal }),
    onSuccess: async (uploaded) => {
      setError("");
      const isLocalOnly = uploaded.local || uploaded.source === "mock";
      setSuccess(uploaded.uploadedToBackend
        ? "Đã tải ảnh lên. Ảnh sẽ xuất hiện trong thư viện sau khi tải lại trang."
        : isLocalOnly
          ? "Ảnh chỉ được lưu trên thiết bị này và chưa đồng bộ sang thiết bị khác."
          : "Ảnh đã được lưu trong thư viện.");
      uploadControllerRef.current = null;
      if (inputRef.current) inputRef.current.value = "";
      await queryClient.invalidateQueries({ queryKey: queryKeys.assets(user.id) });
    },
    onError: (mutationError) => {
      uploadControllerRef.current = null;
      if (mutationError?.name !== "AbortError") setError(mutationError.message);
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (asset) => contentService.deleteAsset(asset),
    onSuccess: async () => {
      setPreviewAssetId("");
      setSuccess("Ảnh đã bị xóa khỏi thư viện.");
      await queryClient.invalidateQueries({ queryKey: queryKeys.assets(user.id) });
      await queryClient.invalidateQueries({ queryKey: ["story-preview", user.id] });
    },
    onError: (mutationError) => setError(mutationError.message || "Không thể xóa ảnh."),
  });

  useEffect(() => () => uploadControllerRef.current?.abort(), []);
  useEffect(() => {
    const dialog = previewDialogRef.current;
    if (previewAssetId && previewAsset && dialog && !dialog.open) dialog.showModal();
    if (!previewAssetId && dialog?.open) dialog.close();
  }, [previewAsset, previewAssetId]);

  function selectFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setError("");
    setSuccess("");
    if (!file) return;
    const validation = validateAssetFile(file, "image");
    if (Object.keys(validation).length) {
      setError(Object.values(validation)[0]);
      return;
    }
    const controller = new AbortController();
    uploadControllerRef.current = controller;
    uploadMutation.mutate({ file, signal: controller.signal });
  }

  if (assetsQuery.isLoading) return <LoadingState label="Đang tải thư viện ảnh" />;
  if (assetsQuery.isError) return <ErrorState message={assetsQuery.error.message} onRetry={() => assetsQuery.refetch()} />;

  return <div className="workspace-dashboard assets-page">
    <header className="workspace-page-heading asset-library-page-heading">
      <div><h1>Kho tài sản</h1></div>
      <input ref={inputRef} id="asset-file" className="asset-file-input" aria-hidden="true" tabIndex={-1} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={selectFile} disabled={uploadMutation.isPending} />
      <button className="workspace-button asset-upload-trigger" type="button" onClick={() => inputRef.current?.click()} disabled={uploadMutation.isPending}><Plus size={18} aria-hidden="true" />{uploadMutation.isPending ? "Đang lưu ảnh…" : "Tải ảnh lên"}</button>
    </header>

    <main className="asset-library-shell">

      {error && <p className="asset-local-message is-error" role="alert">{error}</p>}
      {assetsQuery.data?.warnings?.map((warning) => <p className="asset-local-message is-error" role="alert" key={warning}>{warning} <button type="button" className="workspace-text-link" disabled={assetsQuery.isFetching} onClick={() => assetsQuery.refetch()}>Thử lại</button></p>)}
      {success && <p className="asset-local-message" role="status"><Check size={16} aria-hidden="true" />{success}</p>}
      <section className="asset-local-panel" aria-label="Thư viện ảnh">
        <div className="asset-local-panel-heading">
          <div><h2>Ảnh</h2><span role="status">{matches.length} / {images.length} ảnh</span></div>
          <div className="asset-library-search">
            <input ref={searchRef} type="search" aria-label="Tìm ảnh trong kho" placeholder="Tìm theo tên ảnh" value={search} onChange={event => changeSearch(event.target.value)} />
            {search && <button type="button" className="workspace-button workspace-button-quiet" aria-label="Xóa tìm kiếm" onClick={() => { changeSearch(""); searchRef.current.focus(); }}><X size={16} aria-hidden="true" /></button>}
          </div>
          {pages > 1 && <nav aria-label="Phân trang thư viện ảnh">
            <button className="workspace-button workspace-button-quiet" type="button" aria-label="Trang ảnh trước" disabled={current === 1} onClick={() => setPage(current - 1)}>Trước</button>
            <span aria-live="polite">Trang {current} / {pages}</span>
            <button className="workspace-button workspace-button-quiet" type="button" aria-label="Trang ảnh sau" disabled={current === pages} onClick={() => setPage(current + 1)}>Sau</button>
          </nav>}
        </div>
        {visibleAssets.length ? <div className="asset-local-grid">{visibleAssets.map((asset) => <article className="asset-local-card" key={asset.id}>
          <button type="button" className="asset-local-image" aria-label={`Mở ảnh xem trước · ${asset.name}`} onClick={event => { event.currentTarget.focus(); setPreviewAssetId(asset.id); }}><span className="sr-only">{asset.name}</span>{asset.url ? <img src={asset.url} alt="" loading="lazy" /> : <span><ImageSquare size={28} />Ảnh chưa khả dụng</span>}</button>
          {!asset.readOnly && <button type="button" className="asset-local-delete" aria-label={`Xóa ${asset.name}`} title="Xóa ảnh" onClick={() => { setPreviewAssetId(asset.id); setError(""); }}><Trash size={16} aria-hidden="true" /></button>}
        </article>)}</div> : images.length ? <div className="asset-local-empty"><strong>Không tìm thấy ảnh phù hợp.</strong><p>Thử tên khác hoặc xóa tìm kiếm.</p></div> : assetsQuery.data?.warnings?.length ? null : <div className="asset-local-empty"><ImageSquare size={30} aria-hidden="true" /><strong>Chưa có ảnh</strong><p>Tải ảnh lên để thêm ảnh vào thư viện.</p><button type="button" className="workspace-button" onClick={() => inputRef.current?.click()}><UploadSimple size={16} aria-hidden="true" />Tải ảnh lên</button></div>}
      </section>
    </main>

    <dialog ref={previewDialogRef} className="asset-preview-dialog" aria-labelledby="asset-preview-title" onClose={() => setPreviewAssetId("")} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      {previewAsset && <>
        <header className="asset-preview-heading"><h2 id="asset-preview-title">Xem ảnh</h2><button className="asset-preview-close" type="button" aria-label="Đóng xem trước" onClick={() => previewDialogRef.current?.close()}><X size={21} aria-hidden="true" /></button></header>
        <div className="asset-preview-stage">{previewAsset.url ? <img src={previewAsset.url} alt="" /> : <span>Ảnh trên thiết bị không còn khả dụng. Hãy tải ảnh lên lại.</span>}</div>
        {error && <p className="asset-local-message is-error" role="alert">{error}</p>}
        <footer className="asset-preview-footer">{!previewAsset.readOnly && <button className="workspace-button workspace-button-danger" type="button" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(previewAsset)}><Trash size={16} aria-hidden="true" />{deleteMutation.isPending ? "Đang xóa…" : "Xóa ảnh"}</button>}</footer>
      </>}
    </dialog>
  </div>;
}
