import { adminRuleQuery } from "../services/adminRuleQueries";
import { AdminSessionContext, useAdminOnline, useAdminSession } from "../useAdminSession";
import { wf05ApiEnabled } from "../../moderation/services/moderationRuleService";
import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { Prohibit, TextT, ClockCounterClockwise } from "@phosphor-icons/react";
import { useAuth } from "../../auth/useAuth";
import AdminRefreshButton from "../components/AdminRefreshButton";
import AdminModerationCatalogPage from "./AdminModerationCatalogPage";
import AdminRestrictionsPage from "./AdminRestrictionsPage";
import AdminModerationQueuePage from "./AdminModerationQueuePage";
import "../content-rules.css";

const sections = [
  { id: "themes", label: "Chủ đề cấm", icon: Prohibit },
  { id: "keywords", label: "Từ cấm", icon: TextT },
  { id: "proposals", label: "Đề xuất cấm", icon: ClockCounterClockwise },
];

export function LegacyContentRulesRedirect({ section }) {
  const [params] = useSearchParams();
  const next = new URLSearchParams(params);
  next.set("section", section);
  return <Navigate replace to={"/admin/moderation?" + next} />;
}

export default function AdminContentRulesPage() {
  const { user, sessionGeneration } = useAuth();
  return <ContentRules key={sessionGeneration + ":" + user.id} user={user} />;
}

function ContentRules({ user }) {
  const [params] = useSearchParams();
  const checkSession = useAdminSession();
  const online = useAdminOnline();
  const queryClient = useQueryClient();
  // Preserve the original moderation deep link as the proposal queue.
  const active = sections.find((item) => item.id === params.get("section")) || sections[2];
  const [visited, setVisited] = useState(() => [active.id]);
  if (!visited.includes(active.id)) setVisited([...visited, active.id]);

  const review = active.id === "proposals";
  const kinds = review ? ["restrictedKeywords", "prohibitedThemes"]
    : [active.id === "keywords" ? "restrictedKeywords" : "prohibitedThemes"];
  const lists = kinds.map(kind => adminRuleQuery(user.id, kind, review));
  const keys = lists.map(list => list.queryKey);
  const needsNetwork = lists.some(list => !list.mock);
  const visibleList = ({ queryKey }) => keys.some(key =>
    key.length === queryKey.length && key.every((part, i) => part === queryKey[i]));
  const isRefreshing = useIsFetching({ predicate: visibleList }) > 0;

  function refreshModerationData() {
    return queryClient.refetchQueries({ type: "active", predicate: visibleList }, { cancelRefetch: false });
  }

  return (
    <AdminSessionContext.Provider value={checkSession}>
      <div className="workspace-dashboard admin-content-rules">
        <header className="workspace-page-heading">
          <div>
            <h1>Nội dung cấm</h1>
          </div>
          <div className="admin-page-heading-actions">
            <AdminRefreshButton disabled={(review && !wf05ApiEnabled) || (!online && needsNetwork)} onClick={refreshModerationData} isRefreshing={isRefreshing} />
            <Prohibit size={42} className="admin-heading-icon" aria-hidden="true" />
          </div>
        </header>
        <nav className="admin-rules-navigation" aria-label="Quản lý nội dung cấm">
          <div className="admin-rules-navigation-track" data-active={active.id}>
            {sections.map(({ id, label, icon: Icon }) => {
              const next = new URLSearchParams(params);
              next.set("section", id);
              return <Link key={id} to={`?${next}`} aria-current={active.id === id ? "page" : undefined}>
                <Icon size={20} aria-hidden="true" /><span>{label}</span>
              </Link>;
            })}
          </div>
        </nav>
        <div className="admin-rules-section-heading">
          <h2>{active.label}</h2>
          {active.description && <p>{active.description}</p>}
        </div>
        {sections.map(({ id, label }) => (
          <section key={id} hidden={active.id !== id} aria-label={label} className="admin-rules-content">
            {visited.includes(id) && (id === "themes"
              ? <AdminModerationCatalogPage kind="prohibitedThemes" embedded />
              : id === "keywords" ? <AdminRestrictionsPage embedded /> : <AdminModerationQueuePage embedded />)}
          </section>
        ))}
      </div>
    </AdminSessionContext.Provider>
  );
}
