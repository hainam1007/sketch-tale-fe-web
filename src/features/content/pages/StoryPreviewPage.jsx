import { useCallback, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { queryKeys } from "../../../lib/api/queryKeys";
import { LoadingState } from "../../../components/feedback/States";
import { contentService } from "../services/contentService";
import { EditorPanel } from "../components/StoryEditorParts";
import StoryReaderTextPanel from "../components/StoryReaderTextPanel";
import { useContentAssets, useStoryEditorData } from "../hooks/useStoryEditor";
import { normalizeStoryAudioTracks } from "../utils/storyAudio";
import ParentReaderStage from "../../parent/components/ParentReaderStage";
import { ReaderQuizActivities } from "../../parent/components/ParentReaderActivities";
import "../../parent/parent-library.css";
import "../../parent/parent-experience.css";
import "../../parent/parent-library-redesign.css";

const EMPTY_ASSETS = [];

export default function StoryPreviewPage() {
  const { storyId } = useStoryEditorData();
  return <SavedStoryReader key={storyId} storyId={storyId} />;
}

function SavedStoryReader({ storyId }) {
  const { user } = useAuth();
  const assetsQuery = useContentAssets();
  const previewQuery = useQuery({ queryKey: queryKeys.storyPreview(user.id, storyId), queryFn: ({ signal }) => contentService.previewStory({ storyId, signal }) });
  const preview = previewQuery.data;
  const [pageIndex, setPageIndex] = useState(0);
  const [completedPageId, setCompletedPageId] = useState(null);
  const assets = assetsQuery.data?.items || EMPTY_ASSETS;
  const pages = useMemo(() => (preview?.pages || []).map((page, index) => ({
    ...page,
    pageNumber: index + 1,
    assets,
    audioTracks: normalizeStoryAudioTracks(page.audioTracks || []),
  })), [preview?.pages, assets]);
  const currentIndex = Math.min(pageIndex, Math.max(0, pages.length - 1));
  const page = pages[currentIndex];
  const finishPage = useCallback(() => setCompletedPageId(page?.id), [page?.id]);

  function movePage(direction) {
    setCompletedPageId(null);
    setPageIndex(index => Math.max(0, Math.min(pages.length - 1, index + direction)));
  }

  if (previewQuery.isLoading || assetsQuery.isLoading) return <LoadingState label="Đang tải truyện" />;

  return <EditorPanel eyebrow="XEM TRƯỚC" title={preview?.title || "Đọc truyện"}>
    {assetsQuery.isError && <div className="story-preview-error" role="alert">Không thể tải thư viện tư liệu: {assetsQuery.error?.message} <button className="workspace-text-link" type="button" onClick={() => assetsQuery.refetch()}>Thử lại</button></div>}
    {previewQuery.isError ? <div className="story-preview-error" role="alert">Không thể tải truyện: {previewQuery.error.message} <button className="workspace-text-link" type="button" onClick={() => previewQuery.refetch()}>Thử lại</button></div> : page ? <div className="library-redesign content-story-reader">
      <main className="parent-reader-shell">
        <div className="parent-reader-meta"><span>{preview.category || "Câu chuyện"}</span><span>Trang {currentIndex + 1} / {pages.length}</span></div>
        <ParentReaderStage
          key={`stage:${page.id}`}
          story={preview}
          page={page}
          onFinished={finishPage}
          renderNarration={({ isPlaying, playheadMs }) => <StoryReaderTextPanel
            key={page.id}
            page={page}
            vocabulary={preview.vocabulary || []}
            isPlaying={isPlaying}
            playheadMs={playheadMs}
          />}
        />
        <ReaderQuizActivities key={`quiz:${page.id}`} quizzes={preview.quizzes || []} page={page} isLastPage={currentIndex === pages.length - 1} isPageComplete={completedPageId === page.id} />
        <nav className="catalog-pagination parent-reader-pagination" aria-label="Điều hướng trang truyện">
          <button className="workspace-button workspace-button-quiet" type="button" disabled={currentIndex === 0} onClick={() => movePage(-1)}><ArrowLeft size={18} aria-hidden="true" /> Trang trước</button>
          <span aria-live="polite">{currentIndex + 1} / {pages.length}</span>
          <button className="workspace-button" type="button" disabled={currentIndex === pages.length - 1} onClick={() => movePage(1)}>Trang tiếp theo <ArrowRight size={18} aria-hidden="true" /></button>
        </nav>
      </main>
    </div> : <div className="editor-empty"><p>Chưa có trang để xem trước.</p></div>}
  </EditorPanel>;
}
