import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import StoryReaderTextPanel from "../../content/components/StoryReaderTextPanel";
import ReaderNavigation from "../../content/components/ReaderNavigation";
import { useReaderNavigation } from "../../content/hooks/useReaderNavigation";
import ParentReaderStage from "../components/ParentReaderStage";
import { ReaderQuizActivities } from "../components/ParentReaderActivities";
import { familyQuizzes, familyVocabulary, loadFamilyPage, loadFamilyPreview } from "../services/familyPreview";
import "../parent-library.css";
import "../parent-experience.css";
import "../parent-library-redesign.css";

function Failure({ query }) {
  return <ErrorState message={query.error.message} onRetry={() => query.refetch()} />;
}

export default function FamilyPreviewPage() {
  const { user } = useAuth();
  const { storyId } = useParams();
  const live = moduleApiModes.parentCatalog === "real";
  const scope = ["family-preview", user.id, storyId];
  const query = useQuery({
    queryKey: scope, enabled: live,
    queryFn: ({ signal }) => loadFamilyPreview(user.id, storyId, signal),
  });
  return <div className="parent-page parent-catalog family-catalog library-redesign parent-reader-page">
    <header className="family-library-heading">
      <div><p className="workspace-eyebrow">TRUYỆN GIA ĐÌNH / ĐỌC THỬ</p>
        <h1>{query.data?.title || "Đọc thử"}</h1></div>
      <Link className="workspace-button workspace-button-quiet" to="/parent/library?shelf=family">Về truyện gia đình</Link>
    </header>
    {!live ? <p>Thư viện gia đình chưa khả dụng.</p>
      : query.isPending ? <LoadingState label="Đang tải truyện…" />
      : query.isError ? <Failure query={query} />
      : !query.data.pages.length ? <p>Truyện chưa có trang để đọc thử.</p>
      : <Preview key={JSON.stringify(scope)} scope={scope} story={query.data} />}
  </div>;
}

function Preview({ scope, story }) {
  const navigation = useReaderNavigation(story.pages, story.roles, true);
  if (navigation.error) return <p role="alert">{navigation.error}</p>;
  return <main className="parent-reader-shell">
    <div className="parent-reader-meta"><span>Đọc thử · Không lưu tiến độ</span>
      <span>Trang {navigation.index + 1} / {story.pages.length}</span></div>
    <CurrentPage key={navigation.key} scope={[...scope, navigation.page.id]} story={story} navigation={navigation} />
    <ReaderNavigation key={"nav:" + navigation.key} navigation={navigation} />
  </main>;
}

function CurrentPage({ scope, story, navigation }) {
  const page = navigation.page;
  const model = useQuery({
    queryKey: [...scope, "stage"], queryFn: ({ signal }) => loadFamilyPage(story, page, signal),
  });
  const vocabulary = useQuery({
    queryKey: [...scope, "words"], queryFn: ({ signal }) => familyVocabulary(page.id, signal),
  });
  const quizzes = useQuery({
    queryKey: [...scope, "questions"], enabled: model.isSuccess,
    queryFn: ({ signal }) => familyQuizzes(model.data, signal),
  });
  if (model.isError) return <Failure query={model} />;
  if (model.isPending) return <LoadingState label="Đang tải trang…" />;
  const [current] = model.data.pages;
  return <>
    <ParentReaderStage story={model.data} page={current} onFinished={navigation.finish}
      renderNarration={({ isPlaying, playheadMs }) => <StoryReaderTextPanel page={current}
        vocabulary={vocabulary.data || []} vocabularyLoading={vocabulary.isPending}
        vocabularyError={vocabulary.error?.message || ""} onRetryVocabulary={() => vocabulary.refetch()}
        isPlaying={isPlaying} playheadMs={playheadMs} />} />
    {quizzes.isError ? <Failure query={quizzes} /> :
      <ReaderQuizActivities quizzes={quizzes.data || []} page={current} isPageComplete={navigation.complete} />}
  </>;
}
