import { contentService } from "../services/contentService";
import { featureApiModes } from "../../../lib/api/featureApi";
import { queryKeys } from "../../../lib/api/queryKeys";

// The real endpoint returns the entire catalogue, regardless of UI filters.
// Keep the server snapshot under the existing mutation invalidation prefix.
function catalogOptions(userId) {
  return {
    queryKey: ["stories", userId, "catalog", "real"],
    queryFn: ({ signal }) => contentService.listStoryCatalog({ signal }),
    staleTime: 30_000,
    // Local draft overlays can change while the server rows stay identical.
    // Re-run selectors after invalidation rather than preserving the old rows.
    structuralSharing: false,
  };
}

export function contentStoriesOptions(userId, filters, ownOnly = false) {
  return featureApiModes.content === "real"
    ? { ...catalogOptions(userId), select: (rows) => contentService.selectStories(ownOnly ? rows.filter(row => typeof row?.createBy === "string" && row.createBy && row.createBy.toLowerCase() === userId?.toLowerCase()) : rows, filters) }
    : { queryKey: queryKeys.stories(userId, filters), queryFn: ({ signal }) => contentService.listStories({ ...filters, signal }) };
}

export function contentStatisticsOptions(userId) {
  return featureApiModes.content === "real"
    ? { ...catalogOptions(userId), select: (rows) => contentService.selectStatistics(rows, userId) }
    : { queryKey: queryKeys.contentStatistics(userId, "catalog-current"), queryFn: ({ signal }) => contentService.getStatistics({ signal }) };
}
