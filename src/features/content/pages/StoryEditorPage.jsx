import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { contentService } from "../services/contentService";
import { queryKeys } from "../../../lib/api/queryKeys";
import { ApiError } from "../../../lib/api/errors";
import { ErrorState, LoadingState } from "../../../components/feedback/States";
import StoryForm from "../components/StoryForm";

const firstPagePayload = {
  text: "",
  backgroundAssetId: "",
  backgroundUrl: "",
  backgroundMode: "none",
  backgroundOffsetX: 0,
  backgroundOffsetY: 0,
  backgroundScale: 1,
  narration: "",
  subtitles: null,
  imageObjects: [],
  audioTracks: [],
  sequence: [],
  animationClips: [],
  compositionJson: "",
};

async function createStoryWithFirstPage(payload) {
  const story = await contentService.createStory(payload);
  if (story.pages?.length) return story;

  try {
    return await contentService.addPage({ storyId: story.id, revision: story.revision, currentStory: story, ...firstPagePayload });
  } catch (error) {
    if (error?.mutationAccepted || error?.mutationOutcomeUnknown) {
      error.storyId ||= story.id;
      error.createdStoryId ||= story.id;
      throw error;
    }

    const accepted = new ApiError({
      status: 503,
      code: "CONTENT_INITIAL_PAGE_CREATE_FAILED",
      message: "Truyện đã được tạo nhưng chưa tạo được trang đầu tiên. Hãy mở truyện để kiểm tra trước khi thử lại.",
    });
    accepted.mutationAccepted = true;
    accepted.storyId = story.id;
    accepted.createdStoryId = story.id;
    throw accepted;
  }
}

export default function StoryEditorPage({ mode = "edit" }) {
  const { user } = useAuth();
  const { storyId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isNew = mode === "new";
  const storyQuery = useQuery({ queryKey: queryKeys.story(user.id, storyId || "new"), queryFn: ({ signal }) => contentService.getStory({ storyId, signal }), enabled: !isNew });
  const categoriesQuery = useQuery({ queryKey: queryKeys.contentCategories(user.id), queryFn: ({ signal }) => contentService.listCategories({ signal }), staleTime: 300_000 });
  const mutation = useMutation({
    mutationFn: (payload) => isNew ? createStoryWithFirstPage(payload) : contentService.updateStory({ storyId, ...payload }),
    onSuccess: (story) => {
      queryClient.setQueryData(queryKeys.story(user.id, story.id), story);
      navigate(`/content/stories/${story.id}/pages`);
      void queryClient.invalidateQueries({ queryKey: ["stories", user.id] });
    },
  });
  if (storyQuery.isLoading || categoriesQuery.isLoading) return <LoadingState label="Đang mở story editor" />;
  if (storyQuery.isError) return <ErrorState title="Không thể mở story" message={storyQuery.error.message} onRetry={() => storyQuery.refetch()} />;
  if (categoriesQuery.isError) return <ErrorState title="Không thể tải category" message={categoriesQuery.error.message} onRetry={() => categoriesQuery.refetch()} />;
  const story = storyQuery.data;
  const initialValues = story ? { title: story.title, description: story.description, category: story.categoryId || story.category, coverAssetId: story.coverAssetId || "", coverImageUrl: story.coverImageUrl || "", ageGroup: story.ageGroup, status: story.backendStatus } : undefined;
  return <div className="workspace-dashboard content-editor-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">NỘI DUNG / {isNew ? "TRUYỆN MỚI" : "CHỈNH SỬA TRUYỆN"}</p><h1>{isNew ? "Tạo truyện mới" : story.title}</h1></div></div><StoryForm categories={categoriesQuery.data.items} initialValues={initialValues} isSaving={mutation.isPending} serverError={mutation.error} onSubmit={mutation.mutate} onCancel={() => navigate("/content/stories")} /></div>;
}

