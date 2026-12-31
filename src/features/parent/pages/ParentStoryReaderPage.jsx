import CloneFamilyBook from "../components/CloneFamilyBook";
import { useReaderFocus } from "../useReaderFocus";
import ParentReaderStage from "../components/ParentReaderStage";
import ParentReaderActivities, { ReaderQuizActivities } from "../components/ParentReaderActivities";
import StoryReaderTextPanel from "../../content/components/StoryReaderTextPanel";
import { getReaderVocabulary } from "../services/parentReaderActivities";
import ReaderNavigation from "../../content/components/ReaderNavigation";
import { useReaderNavigation } from "../../content/hooks/useReaderNavigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { ArrowLeft, BookOpen, CaretDown, PaperPlaneTilt } from "@phosphor-icons/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import ReaderPositionLost from "../components/ReaderPositionLost";
import UnavailableStory from "../components/UnavailableStory";
import { readingSaveWarning, useLibraryEntry, useReadingPosition } from "../useLibraryEntry";
import { Link, Navigate, useLocation, useNavigationType, useParams } from "react-router-dom";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { queryKeys } from "../../../lib/api/queryKeys";
import { useAuth } from "../../auth/useAuth";
import { ROLES } from "../../../lib/permissions/roles";
import { contentService } from "../../content/services/contentService";
import { useCatalogThemes } from "../useCatalogThemes";
import { childrenService } from "../services/childrenService";
import ParentContentReportAction from "../components/ParentContentReportAction";
import { parentProfileService } from "../services/parentProfileService";
import { previewProfiles, showFamilyProfilePreview } from "../services/familyProfilePreview";
import { useParentDemo } from "../services/parentDemoState";
import { createParentSessionGuard } from "../services/parentSession";
import { childPreferencesService } from "../services/childPreferencesService";
import "../parent-library.css";
import "../parent-experience.css";
import "../parent-library-redesign.css";

export default function ParentStoryReaderPage() {
  const { storyId } = useParams();
  const { user } = useAuth();
  const { stale, owner } = useLibraryEntry(user?.id, user?.role !== ROLES.ADMIN);
  if (stale) return <Navigate replace to="/parent/library" />;
  return <Reader owner={owner} key={`${user?.id}:${storyId}`} />;
}

function Reader({ owner }) {
  const { storyId } = useParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const fromDetail = navigationType === "PUSH" && location.state?.fromStoryDetail === true;
  const { user } = useAuth();
  const themes = useCatalogThemes(user?.id);
  const [recommendationOpen, setRecommendationOpen] = useState(false);
  const isAdmin = user?.role === ROLES.ADMIN;
  const useEmbeddedActivities = moduleApiModes.parentCatalog === "mock";
  const useAdminPreview = isAdmin && moduleApiModes.parentCatalog !== "real";
  const returnTo = location.state?.returnTo || (isAdmin ? "/content/stories" : "/parent/library");
  const returnState = location.state?.libraryOrigin
    ? { libraryOrigin: location.state.libraryOrigin }
    : undefined;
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
    // Reuse a fresh preview only on the direct transition. History visits recheck skills.
    refetchOnMount: isAdmin || fromDetail ? true : "always",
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
    : !isLive && showFamilyProfilePreview
      ? previewProfiles
      : [];
  const [checkSession] = useState(createParentSessionGuard);
  const recommendationsQuery = useQuery({
    queryKey: ["parent-story-recommendations", user?.id, storyId, children.map((child) => child.id).join("|")],
    queryFn: async ({ signal }) => {
      checkSession();
      return Promise.all(children.map(async child => ({
        childId: child.id,
        stories: await childPreferencesService.getRecommendedStories({ childId: child.id, signal }),
      })));
    },
    enabled: !isAdmin && isFamilyLive && recommendationOpen && familyQuery.isSuccess && children.length > 0,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const [edits, setEdits] = useState(new Map());
  const rows = recommendationsQuery.data || [];
  const hasStory = row => row.stories.some(item => item.id === storyId);
  const currentSelectedChildIds = isFamilyLive
    ? rows.filter(row => edits.get(row.childId) ?? hasStory(row)).map(row => row.childId)
    : selectedChildIds;
  const pendingRows = rows.filter(row => edits.has(row.childId) && edits.get(row.childId) !== hasStory(row));
  const recommendMutation = useMutation({
    retry: false,
    mutationFn: async changes => {
      for (const row of changes) {
        checkSession();
        const baseline = row.stories.map(item => item.id);
        const selectedIds = hasStory(row) ? baseline.filter(id => id !== storyId) : [...baseline, storyId];
        await childPreferencesService.saveRecommendedStories({ childId: row.childId, baseline, selectedIds });
        // A later change to this child belongs to the other session, even if a sibling fails.
        setEdits(current => {
          const next = new Map(current);
          next.delete(row.childId);
          return next;
        });
      }
      checkSession();
      const result = await recommendationsQuery.refetch();
      if (!result.isSuccess) throw new Error("Chưa tải lại được danh sách đề xuất.");
      for (const changed of changes) {
        const confirmed = result.data.find(item => item.childId === changed.childId);
        if (!confirmed || hasStory(confirmed) === hasStory(changed)) {
          throw new Error("Đề xuất trên máy chủ đã thay đổi. Hãy kiểm tra lại.");
        }
      }
    },
    onSuccess: () => {
      setEdits(new Map());
      setRecommendationSaved(true);
      setRecommendationToast(true);
    },
    onError: async () => {
      try { checkSession(); } catch { return; }
      // Preserve unsaved choices but don't replay children already confirmed by GET.
      await recommendationsQuery.refetch();
    },
  });
  let sessionWarning = "";
  if (isFamilyLive && recommendationOpen) {
    try { checkSession(); } catch (error) { sessionWarning = error.message; }
  }
  // Do not display a cached story while its availability is being checked.
  const waitingForStory = storyQuery.isPending || (!isAdmin && (storyQuery.isFetching || storyQuery.isPaused)) ||
    (!isAdmin && !storyQuery.isFetchedAfterMount && (!fromDetail || storyQuery.fetchStatus !== "idle"));
  const currentStory = waitingForStory || storyQuery.isError ? undefined : storyQuery.data;
  const story = isLive ? currentStory : location.state?.story;
  const pages = story?.pages || [];
  const { turn, onStageReady, readerRef } = useReaderFocus();
  const { initialPath, savePath, saveFailed } = useReadingPosition(storyId, isAdmin ? null : owner);
  const navigation = useReaderNavigation(pages, story?.roles, useAdminPreview, "", initialPath);
  useLayoutEffect(() => {
    if (navigation.page && !navigation.error) savePath(navigation.path);
  }, [navigation.page, navigation.error, navigation.path, savePath]);
  const { page, index: safePageIndex, finish: finishPagePlayback } = navigation;
  const vocabularyQuery = useQuery({
    queryKey: ["reader-vocabulary", user?.id, story?.id, page?.id],
    queryFn: ({ signal }) => getReaderVocabulary({ pageId: page.id, signal }),
    enabled: !useEmbeddedActivities && Boolean(page?.id),
  });
  function toggleChild(childId) {
    if (isFamilyLive) {
      const row = rows.find(item => item.childId === childId);
      if (!row) return;
      const checked = !currentSelectedChildIds.includes(childId);
      setEdits(current => {
        const next = new Map(current);
        if (checked === hasStory(row)) next.delete(childId);
        else next.set(childId, checked);
        return next;
      });
    } else {
      setSelectedChildIds(current => current.includes(childId) ? current.filter(id => id !== childId) : [...current, childId]);
    }
    recommendMutation.reset();
    setRecommendationSaved(false);
    setRecommendationToast(false);
  }
  function saveRecommendations(event) {
    event.preventDefault();
    if (isFamilyLive) {
      if (sessionWarning || !story || !pendingRows.length || !recommendationsQuery.isSuccess || recommendationsQuery.isFetching || recommendMutation.isPending) return;
      setRecommendationSaved(false);
      recommendMutation.mutate(pendingRows);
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
        <Link className="parent-text-link parent-reader-back library-back-button" to={returnTo} state={returnState}>
          <ArrowLeft size={18} aria-hidden="true" /> Về thư viện truyện
        </Link>
        {!isAdmin && isLive && storyQuery.isSuccess && pages.length > 0 && !navigation.error &&
          <CloneFamilyBook key={user.id + ":" + story.id} story={story} userId={user.id} />}
        {!isAdmin && story && <ParentContentReportAction story={story} />}
        {!isAdmin && story && <div className="parent-reader-recommend">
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
                          <input type="checkbox" checked={currentSelectedChildIds.includes(id)} disabled={recommendMutation.isPending || Boolean(sessionWarning)} onChange={() => toggleChild(id)} />
                          <span>{name}</span>
                        </label>
                      );
                    })}
                  </div>
                  <button className="workspace-button" type="submit" disabled={recommendMutation.isPending || Boolean(sessionWarning) || (isFamilyLive && (!story || !pendingRows.length || recommendationsQuery.isFetching))}>
                    {recommendMutation.isPending ? "Đang đề xuất…" : recommendationSaved ? "Đã đề xuất" : "Đề xuất"}
                  </button>
                  {sessionWarning ? <p role="alert" className="parent-form-alert">{sessionWarning}</p> : recommendMutation.isError && <p role="alert" className="parent-form-alert">{recommendMutation.error.message} Một số hồ sơ có thể đã lưu. Kiểm tra lựa chọn trước khi thử lại.</p>}
                </>
              ) : (
                <p>{isLive && !isFamilyLive ? "Chưa thể tải danh sách hồ sơ bé để chọn người nhận." : "Chưa có hồ sơ bé để chọn."}</p>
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
          <Link className="workspace-button" to={returnTo} state={returnState}>Quay lại thư viện</Link>
        </section>
      ) : isLive && !isAdmin && storyQuery.isPaused ? (
        <p role="alert">Mất kết nối mạng. Truyện sẽ tự tải lại khi có mạng.</p>
      ) : isLive && waitingForStory ? (
        <LoadingState label="Đang tải truyện" />
      ) : isLive && !isAdmin && storyQuery.error?.code === "PARENT_STORY_NOT_PUBLISHED" ? (
        <UnavailableStory userId={user.id} storyId={storyId} />
      ) : isLive && storyQuery.isError ? (
        <ErrorState message={storyQuery.error.message} onRetry={() => storyQuery.refetch()} />
      ) : navigation.positionLost ? (
        <ReaderPositionLost onRestart={turn(navigation.restart)} />
      ) : navigation.error ? (
        <ErrorState message={navigation.error} onRetry={navigation.restart} />
      ) : !pages.length ? (
        <section className="family-panel parent-reader-message">
          <BookOpen size={32} aria-hidden="true" />
          <h2>{isAdmin ? "Truyện chưa có trang để đọc" : "Truyện chưa có trang được phát hành"}</h2>
          <p>{isAdmin ? "Truyện chưa có nội dung trang đã lưu." : "Hiện chưa có trang Active để hiển thị."}</p>

        </section>
      ) : (
        <main ref={readerRef} className="parent-reader-shell">
          <div className="parent-reader-meta">
            <span>{themes.data?.get(story.categoryId) || story.category || "Câu chuyện"}</span>
            <span>Trang {safePageIndex + 1} / {pages.length}</span>
          </div>
          {saveFailed && <p role="status">{readingSaveWarning}</p>}
          <ParentReaderStage
            key={"stage:" + navigation.key}
            onStageReady={onStageReady}
            story={story}
            page={page}
            onFinished={finishPagePlayback}
            renderNarration={({ isPlaying, playheadMs }) => <StoryReaderTextPanel
              key={`${story.id}:${page.id}`}
              page={page}
              vocabulary={useEmbeddedActivities ? story.vocabulary || [] : vocabularyQuery.data || []}
              vocabularyPaused={!useEmbeddedActivities && vocabularyQuery.isPaused}
              vocabularyLoading={!useEmbeddedActivities && (vocabularyQuery.isPending || (vocabularyQuery.isError && vocabularyQuery.isFetching))}
              vocabularyError={!useEmbeddedActivities && vocabularyQuery.isError ? "Không tải được từ vựng của trang." : ""}
              onRetryVocabulary={() => vocabularyQuery.refetch({ cancelRefetch: false })}
              isPlaying={isPlaying}
              playheadMs={playheadMs}
            />}
          />
          {useEmbeddedActivities
            ? <ReaderQuizActivities key={"quiz:" + navigation.key} quizzes={story.quizzes || []} page={page} isLastPage={navigation.legacy && navigation.ending} isPageComplete={navigation.complete} />
            : <ParentReaderActivities key={"quiz:" + navigation.key} story={story} page={page} isLastPage={navigation.legacy && navigation.ending} isPageComplete={navigation.complete} />}
          <ReaderNavigation turn={turn} key={navigation.key} navigation={navigation} />
        </main>
      )}
    </div>
  );
}
