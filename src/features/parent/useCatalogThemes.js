import { useQuery } from "@tanstack/react-query";
import { moduleApiModes } from "../../lib/api/featureApi";
import { parentCatalogService } from "./services/parentCatalogService";

// A slow theme service must not hold up the shelf, preview or reader.
export function useCatalogThemes(userId, enabled = true) {
  return useQuery({
    queryKey: ["parent-catalog-themes", userId],
    enabled: enabled && moduleApiModes.parentCatalog === "real" && Boolean(userId),
    queryFn: ({ signal }) => parentCatalogService.listThemeNames({ signal }),
    staleTime: 60_000,
  });
}
