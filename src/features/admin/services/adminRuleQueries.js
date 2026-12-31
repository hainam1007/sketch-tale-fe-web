import { isModuleMockMode } from "../../../lib/api/featureApi";
import { moderationRuleService } from "../../moderation/services/moderationRuleService";
import { adminModerationCatalogService } from "./adminModerationCatalogService";
import { adminService } from "./adminService";

export function adminRuleQuery(userId, kind, review = false) {
  if (kind === "restrictedKeywords") {
    return {
      queryKey: ["admin-restricted-keywords", userId],
      queryFn: ({ signal }) => adminService.listRestrictedKeywords({ signal }),
    };
  }
  const mock = isModuleMockMode("adminModerationCatalog");
  // A real WF-05 queue must never share the mock catalog.
  if (review && mock) {
    return {
      queryKey: ["admin-review-themes", userId],
      queryFn: ({ signal }) => moderationRuleService.list({ kind, signal }),
    };
  }
  return {
    queryKey: ["admin-moderation-catalog", userId, kind],
    queryFn: ({ signal }) => adminModerationCatalogService.list({ kind, signal }),
    mock,
  };
}
