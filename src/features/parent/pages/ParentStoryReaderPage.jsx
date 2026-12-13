import ParentReaderStage from "../components/ParentReaderStage";
import ParentReaderActivities, { ReaderQuizActivities } from "../components/ParentReaderActivities";
import StoryReaderTextPanel from "../../content/components/StoryReaderTextPanel";
import { getReaderVocabulary } from "../services/parentReaderActivities";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CaretDown, PaperPlaneTilt } from "@phosphor-icons/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "react-router-dom";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { queryKeys } from "../../../lib/api/queryKeys";
import { useAuth } from "../../auth/useAuth";
import { ROLES } from "../../../lib/permissions/roles";
import { contentService } from "../../content/services/contentService";
import { childrenService } from "../services/childrenService";
import ParentContentReportAction from "../components/ParentContentReportAction";
import { parentProfileService } from "../services/parentProfileService";
import { previewProfiles, showFamilyProfilePreview } from "../services/familyProfilePreview";
import { useParentDemo } from "../services/parentDemoState";
import { childPreferencesService } from "../services/childPreferencesService";
import "../parent-library.css";
import "../parent-experience.css";
import "../parent-library-redesign.css";

export default function ParentStoryReaderPage() {
  const { storyId } = useParams();
  const { user } = useAuth();
  return <Reader key={`${user?.id}:${storyId}`} />;
}

function Reader() {
  const { storyId } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const [pageIndex, setPageIndex] = useState(0);
  const [completedPageId, setCompletedPageId] = useState(null);
  const [recommendationOpen, setRecommendationOpen] = useState(false);
  const isAdmin = user?.role === ROLES.ADMIN;
  const useAdminPreview = isAdmin && moduleApiModes.parentCatalog !== "real";
  const returnTo = location.state?.returnTo || (isAdmin ? "/content/stories" : "/parent/library");
  const isLive = isAdmin || moduleApiModes.parentCatalog === "real";
  const isFamilyLive = moduleApiModes.parentProfile === "real";
  const [recommendations, updateRecommendations] = useParentDemo(user?.id || "guest", "recommendations");
  const savedChildIds = (recommendations.items || [])
    .filter((item) => item.storyId === storyId)
    .map((item) => item.childId);
  const [selectedChildIds, setSelectedChildIds] = useState(isFamilyLive ? null : savedChildIds);
  const [recommendationSaved, setRecommendationSaved] = useState(false);
  const [recommendationToast, setRecommendationToast] = useState(false);
  useEffect(() => {
    if (!recommendationToast) return;
    const timer = setTimeout(() => setRecommendationToast(false), 3000);
    return () => clearTimeout(timer);
  }, [recommendationToast]);
  const storyQuery = useQuery({
    queryKey: isAdmin ? ["admin-reader-story", user?.id, storyId] : queryKeys.parentCatalogStory(user?.id, storyId, moduleApiModes.parentCatalog),
    queryFn: async ({ signal }) => {
      if (!useAdminPreview) return childrenService.catalogStory({ storyId, signal });
      const [saved, assets] = await Promise.all([
        contentService.previewStory({ storyId, signal }),
        contentService.listAssets({ signal }),
      ]);
      return { ...saved, pages: (saved.pages || []).map((page, index) => ({ ...page, pageNumber: index + 1, assets: assets.items || [] })) };
    },
    enabled: isLive && Boolean(storyId),
    staleTime: 60_000,
  });
  const familyQuery = useQuery({
    queryKey: ["parent-live-profiles-v2", user?.id],
    queryFn: ({ signal }) => parentProfileService.list({ user, signal }),
    enabled: !isAdmin && isFamilyLive && Boolean(user?.id),
    staleTime: 60_000,
  });
  const children = isFamilyLive
    ? familyQuery.data || []
    : showFamilyProfilePreview
      ? previewProfiles
      : [];
  const recommendationsQuery = useQuery({
    queryKey: ["parent-story-recommendations", user?.id, storyId, children.map((child) => child.id).join("|")],
    queryFn: async ({ signal }) => Promise.all(children.map(async (child) => ({ childId: child.id, stories: await childPreferencesService.getRecommendedStories({ childId: child.id, signal }) }))),
    enabled: !isAdmin && isFamilyLive && recommendationOpen && familyQuery.isSuccess && children.length > 0,
    refetchOnWindowFocus: false,
  });
  const currentSelectedChildIds = selectedChildIds ?? (recommendationsQuery.data || [])
    .filter((row) => row.stories.some((item) => item.id === storyId))
    .map((row) => row.childId);
  const recommendMutation = useMutation({
    retry: false,
    mutationFn: async (selectedIds) => {
      for (const row of recommendationsQuery.data || []) {
        const current = row.stories.map((item) => item.id);
        const next = selectedIds.includes(row.childId)
          ? [...new Set([...current, storyId])]
          : current.filter((id) => id !== storyId);
        if (next.length !== current.length || next.some((id) => !current.includes(id))) {
          await childPreferencesService.saveRecommendedStories({ childId: row.childId, selectedIds: next });
        }
      }
    },
    onSuccess: async () => {
      await recommendationsQuery.refetch();
      setSelectedChildIds(null);
      setRecommendationSaved(true);
      setRecommendationToast(true);
    },
    onError: async () => {
      await recommendationsQuery.refetch();
      setSelectedChildIds(null);
    },
  });
  const story = storyQuery.data || location.state?.story;
  const pages = story?.pages || [];
  const safePageIndex = Math.min(pageIndex, Math.max(pages.length - 1, 0));
  const page = pages[safePageIndex];
  const vocabularyQuery = useQuery({
    queryKey: ["reader-vocabulary", user?.id, story?.id, page?.id],
    queryFn: ({ signal }) => getReaderVocabulary({ pageId: page.id, signal }),
    enabled: !useAdminPreview && Boolean(page?.id),
  });
  const finishPagePlayback = useCallback(() => setCompletedPageId(page?.id), [page?.id]);
  function toggleChild(childId) {
    setSelectedChildIds((current) => {
      const values = current ?? currentSelectedChildIds;
      return values.includes(childId) ? values.filter((id) => id !== childId) : [...values, childId];
    });
    setRecommendationSaved(false);
  }
  function saveRecommendations(event) {
    event.preventDefault();
    if (isFamilyLive) {
      if (!recommendationsQuery.isSuccess || recommendMutation.isPending) return;
      setRecommendationSaved(false);
      recommendMutation.mutate(currentSelectedChildIds);
      return;
    }
    const childIds = children.map((child) => child.id ?? child.Id);
    const selected = new Set(currentSelectedChildIds);
    const nextItems = (recommendations.items || []).filter(
      (item) => item.storyId !== storyId || !childIds.includes(item.childId),
    );
    nextItems.push(
      ...children
        .filter((child) => selected.has(child.id ?? child.Id))
        .map((child) => ({
          childId: child.id ?? child.Id,
          storyId,
          title: story?.title || "Câu chuyện",
        })),
    );
    updateRecommendations({ items: nextItems });
    setRecommendationSaved(true);
    setRecommendationToast(true);
  }

  return (
    <div className="parent-page parent-catalog family-catalog library-redesign parent-reader-page">
      {recommendationToast && <div className="parent-recommendation-toast" role="status">Đã đề xuất thành công</div>}
      <header className="family-library-heading">
        <div>
          {!isAdmin && <p className="workspace-eyebrow">PHỤ HUYNH / ĐỌC TRUYỆN</p>}
          <h1>{story?.title || "Đọc truyện"}</h1>
          <p>{story?.description || "Cùng bé khám phá từng trang sách."}</p>
        </div>
        <div className="library-heading-note" aria-hidden="true">
          <BookOpen size={24} weight="duotone" />
          <span>Mỗi ngày,<br /><strong>một câu chuyện</strong></span>
        </div>
      </header>

      <div className="parent-reader-toolbar">
        <Link className="parent-text-link parent-reader-back library-back-button" to={returnTo}>
          <ArrowLeft size={18} aria-hidden="true" /> Về thư viện truyện
        </Link>
        {!isAdmin && story && <ParentContentReportAction story={story} />}
        {!isAdmin && <div className="parent-reader-recommend">
          <button
            className="workspace-button workspace-button-quiet parent-reader-recommend-trigger"
            type="button"
            aria-expanded={recommendationOpen}
            onClick={() => setRecommendationOpen((open) => !open)}
          >
            <PaperPlaneTilt size={18} aria-hidden="true" /> Đề xuất truyện <CaretDown size={16} aria-hidden="true" />
          </button>
          {recommendationOpen && (
            <form className="parent-reader-recommend-menu" onSubmit={saveRecommendations}>
              <strong>Chọn bé nhận đề xuất</strong>
              {isFamilyLive && familyQuery.isPending ? (
                <LoadingState label="Đang tải hồ sơ bé" />
              ) : isFamilyLive && familyQuery.isError ? (
                <ErrorState message={familyQuery.error.message} onRetry={() => familyQuery.refetch()} />
              ) : isFamilyLive && recommendationsQuery.isPending && children.length ? (
                <LoadingState label="Đang tải đề xuất của bé" />
              ) : isFamilyLive && recommendationsQuery.isError ? (
                <ErrorState message={recommendationsQuery.error.message} onRetry={() => recommendationsQuery.refetch()} />
              ) : children.length ? (
                <>
                  <div className="parent-reader-recommend-options">
                    {children.map((child) => {
                      const id = child.id ?? child.Id;
                      const name = child.nickName || child.NickName || child.displayName || child.name || "Bé";
                      return (
                        <label key={id}>
                          <input type="checkbox" checked={currentSelectedChildIds.includes(id)} disabled={recommendMutation.isPending} onChange={() => toggleChild(id)} />
                          <span>{name}</span>
                        </label>
                      );
                    })}
                  </div>
                  <button className="workspace-button" type="submit" disabled={recommendMutation.isPending}>
                    {recommendMutation.isPending ? "Đang đề xuất…" : recommendationSaved ? "Đã đề xuất" : "Đề xuất"}
                  </button>
                  {recommendMutation.isError && <p role="alert" className="parent-form-alert">{recommendMutation.error.message} Danh sách có thể đã lưu một phần; hãy tải lại trước khi thử tiếp.</p>}
                </>
              ) : (
                <p>Chưa có hồ sơ bé để chọn.</p>
              )}
            </form>
          )}
        </div>}
      </div>

      {!isLive && !location.state?.story ? (
        <section className="family-panel parent-reader-message" role="status">
          <BookOpen size={32} aria-hidden="true" />
          <h2>Chưa bật API thư viện truyện</h2>
          <p>Hiện chưa thể mở truyện này. Vui lòng thử lại sau.</p>
          <Link className="workspace-button" to={returnTo}>Quay lại thư viện</Link>
        </section>
      ) : isLive && storyQuery.isPending ? (
        <LoadingState label="Đang tải truyện" />
      ) : isLive && storyQuery.isError ? (
        <ErrorState message={storyQuery.error.message} onRetry={() => storyQuery.refetch()} />
      ) : !pages.length ? (
        <section className="family-panel parent-reader-message">
          <BookOpen size={32} aria-hidden="true" />
          <h2>{isAdmin ? "Truyện chưa có trang để đọc" : "Truyện chưa có trang được phát hành"}</h2>
          <p>{isAdmin ? "Truyện chưa có nội dung trang đã lưu." : "Hiện chưa có trang Active để hiển thị."}</p>
          <Link className="workspace-button" to={returnTo}>Về thư viện truyện</Link>
        </section>
      ) : (
        <main className="parent-reader-shell">
          <div className="parent-reader-meta">
            <span>{story.category || "Câu chuyện"}</span>
            <span>Trang {safePageIndex + 1} / {pages.length}</span>
          </div>
          <ParentReaderStage
            key={page.id}
            story={story}
            page={page}
            onFinished={finishPagePlayback}
            renderNarration={({ isPlaying, playheadMs }) => <StoryReaderTextPanel
              key={`${story.id}:${page.id}`}
              page={page}
              vocabulary={useAdminPreview ? story.vocabulary || [] : vocabularyQuery.data || []}
              vocabularyLoading={!useAdminPreview && vocabularyQuery.isPending}
              vocabularyError={vocabularyQuery.isError ? vocabularyQuery.error.message : ""}
              onRetryVocabulary={() => vocabularyQuery.refetch()}
              isPlaying={isPlaying}
              playheadMs={playheadMs}
            />}
          />
          {useAdminPreview ? <ReaderQuizActivities key={`${story.id}:${page.id}`} quizzes={story.quizzes || []} page={page} isLastPage={safePageIndex === pages.length - 1} isPageComplete={completedPageId === page.id} /> : <ParentReaderActivities key={`${story.id}:${page.id}`} story={story} page={page} isLastPage={safePageIndex === pages.length - 1} isPageComplete={completedPageId === page.id} />}
          <nav className="catalog-pagination parent-reader-pagination" aria-label="Điều hướng trang truyện">
            <button
              className="workspace-button workspace-button-quiet"
              disabled={safePageIndex === 0}
              onClick={() => setPageIndex((index) => Math.max(0, index - 1))}
            >
              <ArrowLeft size={18} aria-hidden="true" /> Trang trước
            </button>
            <span aria-live="polite">{safePageIndex + 1} / {pages.length}</span>
            <button
              className="workspace-button"
              disabled={safePageIndex >= pages.length - 1}
              onClick={() => setPageIndex((index) => Math.min(pages.length - 1, index + 1))}
            >
              Trang tiếp theo <ArrowRight size={18} aria-hidden="true" />
            </button>
          </nav>
        </main>
      )}
    </div>
  );
}
