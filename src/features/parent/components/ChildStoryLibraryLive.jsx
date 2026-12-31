import { familyStoriesQuery } from "../services/familyStoryService";
import FamilyBooks from "./FamilyBooks";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BookOpen } from "@phosphor-icons/react";
import { parentCatalogService } from "../services/parentCatalogService";
import { childStoryLibraryService, libraryCards } from "../services/childStoryLibraryService";

const statusNames = ["Đang đọc", "Đã hoàn thành", "Đã ẩn"];
function statusLabel(status) {
  if (typeof status === "number") return statusNames[status] || "Chưa rõ trạng thái";
  return { InProgress: "Đang đọc", Completed: "Đã hoàn thành", Hidden: "Đã ẩn" }[status] || "Chưa rõ trạng thái";
}

function Retry({ query, label, message }) {
  return <div>
    <p className="parent-form-alert" role="alert">{message}: {query.error.message}</p>
    <button className="workspace-button workspace-button-quiet" type="button" disabled={query.isFetching} onClick={() => query.refetch()}>{label}</button>
  </div>;
}

export default function ChildStoryLibraryLive({ childId, userId }) {
  const scope = ["parent-child-story-library", userId, childId];
  const generated = useQuery({
    queryKey: [...scope, "generated"],
    queryFn: ({ signal }) => childStoryLibraryService.generated({ childId, signal }),
  });
  const completed = useQuery({
    queryKey: [...scope, "completed"],
    queryFn: ({ signal }) => childStoryLibraryService.completed({ childId, signal }),
  });
  const catalog = useQuery({
    queryKey: ["parent-library-templates", userId],
    queryFn: ({ signal }) => parentCatalogService.listStories({ signal }),
  });
  const published = useQuery(familyStoriesQuery(userId, childId));
  const logs = completed.isSuccess ? completed.data : [];
  const cards = libraryCards(generated.isSuccess ? generated.data : [], logs, catalog.isSuccess ? catalog.data : [], published.isSuccess ? published.data : []);

  return <section className="family-panel child-story-library">
    <div className="family-section-heading"><div><h2>Tủ truyện của bé</h2></div><Link className="workspace-button workspace-button-quiet" to="/parent/library">Khám phá thư viện</Link></div>
    {generated.isError && completed.isError && <p role="alert">Không tải được tủ truyện của bé.</p>}
    <h3>Truyện bé đã tạo</h3>
    {generated.isPending ? <p role="status">Đang tải truyện bé đã tạo…</p>
      : generated.isError ? <Retry query={generated} message="Chưa tải được truyện bé đã tạo" label="Tải lại truyện bé đã tạo" />
      : cards.length ? (
      <div className="child-story-library-grid">
        {cards.map((story) => {
          const cover = story.coverImageUrl
            ? <img src={story.coverImageUrl} alt="" loading="lazy" />
            : <div className="child-story-library-cover"><BookOpen size={30} aria-hidden="true" /></div>;
          return (
            <article className="child-story-library-card" key={story.id}>
              {story.templateAvailable
                ? <Link
                  className="child-story-library-cover-link"
                  to={`/parent/library/${encodeURIComponent(story.storyTemplateId)}/read`}
                  aria-label={`Mở truyện ${story.title}`}
                  title={`Mở truyện ${story.title}`}
                >{cover}</Link>
                : cover}
              <div>
                <strong>{story.title}</strong>
                {story.sourceKind === "Custom" && story.title !== "Truyện gia đình" && <span>Truyện gia đình</span>}
                {!story.sourceKind && <span>Chưa rõ nguồn truyện</span>}
                <span>{statusLabel(story.status)}{story.isFavorite ? " · Đã đánh dấu yêu thích" : ""}</span></div>
            </article>
          );
        })}
      </div>
    ) : <p>Chưa có truyện nào được tạo cho bé.</p>}
    {catalog.isError && cards.length > 0 && <Retry query={catalog} message="Chưa tải được truyện mẫu" label="Tải lại truyện mẫu" />}
    <h3>Truyện gia đình đã xuất bản</h3>
    <FamilyBooks query={published} publishedOnly />
    <h3>Đã đọc xong</h3>
    {completed.isPending ? <p role="status">Đang tải lịch sử đọc…</p>
      : completed.isError ? <Retry query={completed} message="Chưa tải được lịch sử đọc" label="Tải lại lịch sử đọc" />
      : logs.length ? <div className="child-story-library-completed">{logs.map((log) => <article key={log.id}><strong>{log.storyTitle || "Truyện chưa có tên"}</strong><span>{log.completedAt ? `Hoàn thành ${new Date(log.completedAt).toLocaleDateString("vi-VN")}` : "Đã hoàn thành"}</span></article>)}</div> : <p>Chưa có lượt đọc hoàn thành được ghi nhận.</p>}

  </section>;
}
