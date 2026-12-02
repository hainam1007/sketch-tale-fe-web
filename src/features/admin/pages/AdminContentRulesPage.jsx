import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Prohibit, TextT, ClockCounterClockwise } from "@phosphor-icons/react";
import AdminModerationCatalogPage from "./AdminModerationCatalogPage";
import AdminRestrictionsPage from "./AdminRestrictionsPage";
import AdminModerationQueuePage from "./AdminModerationQueuePage";
import "../content-rules.css";

const sections = [
  { id: "themes", label: "Chủ đề cấm", icon: Prohibit },
  { id: "keywords", label: "Từ cấm", icon: TextT, description: "Thiết lập từ khóa, cách khớp và hành động xử lý nội dung." },
  { id: "proposals", label: "Đề xuất cấm", icon: ClockCounterClockwise, description: "Xem xét đề xuất từ Content Manager và quyết định duyệt hoặc trả về nháp." },
];

export function LegacyContentRulesRedirect({ section }) {
  const [params] = useSearchParams();
  const next = new URLSearchParams(params);
  next.set("section", section);
  return <Navigate replace to={`/admin/moderation?${next}`} />;
}

export default function AdminContentRulesPage() {
  const [params] = useSearchParams();
  // Preserve the original moderation deep link as the proposal queue.
  const active = sections.find((item) => item.id === params.get("section")) || sections[2];
  const [visited, setVisited] = useState(() => [active.id]);
  if (!visited.includes(active.id)) setVisited([...visited, active.id]);

  return (
    <div className="workspace-dashboard admin-content-rules">
      <header className="workspace-page-heading">
        <div>
          <p className="workspace-eyebrow">ADMIN / KIỂM DUYỆT</p>
          <h1>Nội dung cấm</h1>
        </div>
        <Prohibit size={42} className="admin-heading-icon" aria-hidden="true" />
      </header>
      <nav className="admin-rules-navigation" aria-label="Quản lý nội dung cấm">
        {sections.map(({ id, label, icon: Icon }) => {
          const next = new URLSearchParams(params);
          next.set("section", id);
          return <Link key={id} to={`?${next}`} aria-current={active.id === id ? "page" : undefined}>
            <Icon size={20} aria-hidden="true" /><span>{label}</span>
          </Link>;
        })}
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
  );
}
