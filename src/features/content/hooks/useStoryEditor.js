import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../auth/useAuth";
import { useOutletContext, useParams } from "react-router-dom";
import { contentService } from "../services/contentService";
import { queryKeys } from "../../../lib/api/queryKeys";
import { featureApiModes } from "../../../lib/api/featureApi";

// Let synchronous unmounts cancel a query before starting its parallel GETs.
export async function loadEditorQuery(signal, load) {
  await Promise.resolve();
  signal.throwIfAborted();
  return load(signal);
}

export function useStoryEditorData() {
  const context = useOutletContext();
  const { story, queryKey, setEditorDirty } = context || {};
  const { storyId } = useParams();
  return { ...context, story, storyId, queryKey, setEditorDirty };
}

export function useStoryEditorMutation(mutationFn) {
  const { user } = useAuth();
  const { storyId, queryKey } = useStoryEditorData();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (variables) => {
      await queryClient.cancelQueries({ queryKey, exact: true });
      const currentStory = queryClient.getQueryData(queryKey);
      return mutationFn({ currentStory, ...variables, revision: variables.revision ?? currentStory?.revision });
    },
    scope: { id: `content-story-${storyId}` },
    retry: false,
    onSuccess: (nextStory) => {
      queryClient.setQueryData(queryKey, nextStory);
      queryClient.invalidateQueries({ queryKey: ["stories", user.id] });
      queryClient.invalidateQueries({ queryKey: queryKeys.storyPreview(user.id, storyId) });
    },
  });
}

export function useContentAssets({ enabled = true } = {}) {
  const { story } = useStoryEditorData();
  const { user } = useAuth();
  const assetsQuery = useQuery({
    queryKey: [...queryKeys.assets(user.id), "picker"],
    queryFn: ({ signal }) => loadEditorQuery(signal, signal => contentService.listAssets({ signal, lightweight: true })),
    staleTime: 60_000,
    enabled,
  });
  const realAssets = useMemo(() => {
    const items = [];
    if (story?.coverImageUrl) items.push({ id: story.coverAssetId || `story-cover:${story.id}`, name: `${story.title || "Truyện"} · Ảnh bìa`, kind: "image", mimeType: "image/*", size: 0, url: story.coverImageUrl, readOnly: true });
    for (const page of story?.pages || []) {
      if (page.backgroundUrl) items.push({ id: page.backgroundAssetId || `page-background:${page.id}`, name: `${story.title || "Truyện"} · Trang ${page.order} · Ảnh nền`, kind: "image", mimeType: "image/*", size: 0, url: page.backgroundUrl, readOnly: true });
      if (page.audioNarrationUrl) items.push({ id: `page-audio:${page.id}`, name: `${story.title || "Truyện"} · Trang ${page.order} · Lời kể`, kind: "audio", mimeType: "audio/*", size: 0, url: page.audioNarrationUrl, readOnly: true });
      for (const asset of page.compositionData?.assets || []) {
        if (asset?.id && asset?.url && !items.some((item) => item.id === asset.id)) items.push({ ...asset, source: "backend", readOnly: true });
      }
    }
    const libraryAssets = (assetsQuery.data?.items || []).filter((asset) => asset.source === "mock" || (asset.source === "cloudinary" && asset.uploadedToBackend));
    for (const role of story?.roles || []) {
      if (!role.defaultAssetUrl) continue;
      items.push({
        id: role.defaultAssetId || `role-default:${role.id}`,
        name: `${story.title || "Truyện"} · ${role.name || "Nhân vật"}`,
        kind: "image",
        mimeType: "image/*",
        size: 0,
        url: role.defaultAssetUrl,
        readOnly: true,
      });
    }
    items.push(...libraryAssets);
    return [...new Map(items.map((asset) => [asset.id, asset])).values()];
  }, [assetsQuery.data?.items, story]);
  if (featureApiModes.content !== "real") return assetsQuery;
  return {
    ...assetsQuery,
    data: { items: realAssets, total: realAssets.length, page: 1, pageSize: realAssets.length || 1, totalPages: 1 },
    isLoading: assetsQuery.isLoading,
    isError: assetsQuery.isError,
    error: assetsQuery.error,
  };
}
