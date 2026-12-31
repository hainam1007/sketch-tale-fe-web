import ReaderNavigation from "../components/ReaderNavigation";
import { useReaderNavigation } from "../hooks/useReaderNavigation";
import {useSearchParams} from "react-router-dom";
import { useMemo } from "react";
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
  const assets = assetsQuery.data?.items || EMPTY_ASSETS;
  const pages = useMemo(() => (preview?.pages || []).map((page, index) => ({
    ...page,
    pageNumber: index + 1,
    assets,
    audioTracks: normalizeStoryAudioTracks(page.audioTracks || []),
  })), [preview?.pages, assets]);
  const [params]=useSearchParams();
  const navigation = useReaderNavigation(pages, preview?.roles, true, params.get("page"));
  const { page, index: currentIndex, finish: finishPage } = navigation;

  if (previewQuery.isLoading || assetsQuery.isLoading) return <LoadingState label="Đang tải truyện" />;

  return <EditorPanel eyebrow="XEM TRƯỚC" title={preview?.title || "Đọc truyện"}>
    {assetsQuery.isError && <div className="story-preview-error" role="alert">Không thể tải thư viện tư liệu: {assetsQuery.error?.message} <button className="workspace-text-link" type="button" onClick={() => assetsQuery.refetch()}>Thử lại</button></div>}
    {previewQuery.isError ? <div className="story-preview-error" role="alert">Không thể tải truyện: {previewQuery.error.message} <button className="workspace-text-link" type="button" onClick={() => previewQuery.refetch()}>Thử lại</button></div> : page ? <div className="library-redesign content-story-reader">
      <main className="parent-reader-shell" style={{overflow:"auto"}}>
        <div className="parent-reader-meta"><span>{preview.category || "Câu chuyện"}</span>
        <button className="workspace-text-link" onClick={navigation.restart}>Đọc từ đầu</button>
        {document.fullscreenEnabled&&<button className="workspace-text-link" onClick={e=>{const shell=e.currentTarget.closest("main");void (document.fullscreenElement?document.exitFullscreen():shell.requestFullscreen()).catch(()=>{})}}>Bật/tắt toàn màn hình</button>}<span>Trang {currentIndex + 1} / {pages.length}</span></div>
        <ParentReaderStage
          key={"stage:" + navigation.key}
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
        <ReaderQuizActivities key={"quiz:" + navigation.key} quizzes={preview.quizzes || []} page={page} isLastPage={navigation.legacy && navigation.ending} isPageComplete={navigation.complete} />
        <ReaderNavigation key={navigation.key} navigation={navigation} />
      </main>
    </div> : <div className="editor-empty"><p>{navigation.error || "Chưa có trang để xem trước."}</p></div>}
  </EditorPanel>;
}
