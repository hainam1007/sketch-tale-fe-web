import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BookOpen } from "@phosphor-icons/react";
import { childStoryLibraryService } from "../services/childStoryLibraryService";

const statusNames = ["Đang đọc", "Đã hoàn thành", "Đã ẩn"];
function statusLabel(status) {
  if (typeof status === "number") return statusNames[status] || "Chưa rõ trạng thái";
  return { InProgress: "Đang đọc", Completed: "Đã hoàn thành", Hidden: "Đã ẩn" }[status] || "Chưa rõ trạng thái";
}

export default function ChildStoryLibraryLive({ childId }) {
  const query = useQuery({
    queryKey: ["parent-child-story-library", childId],
    queryFn: ({ signal }) => childStoryLibraryService.get({ childId, signal }),
  });

  return <section className="family-panel child-story-library">
    <div className="family-section-heading"><div><h2>Tủ truyện của bé</h2></div><Link className="workspace-button workspace-button-quiet" to="/parent/library">Khám phá thư viện</Link></div>
    {query.isPending ? <p role="status">Đang tải tủ truyện…</p>
      : query.isError ? <div><p role="alert">Không tải được tủ truyện: {query.error.message}</p><button className="workspace-button workspace-button-quiet" type="button" onClick={() => query.refetch()}>Thử lại</button></div>
        : <>
          {query.data.warnings.map((warning) => <p className="parent-form-alert" role="alert" key={warning}>{warning}</p>)}
          <h3>Truyện bé đã tạo</h3>
          {query.data.generated.length ? (
            <div className="child-story-library-grid">
              {query.data.generated.map((story) => {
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
                    <div><strong>{story.title}</strong><span>{statusLabel(story.status)}{story.isFavorite ? " · Đã đánh dấu yêu thích" : ""}</span></div>
                  </article>
                );
              })}
            </div>
          ) : <p>Chưa có truyện nào được tạo cho bé.</p>}
          <h3>Đã đọc xong</h3>
          {query.data.completed.length ? <div className="child-story-library-completed">{query.data.completed.map((log) => <article key={log.id}><strong>{log.storyTitle || "Truyện chưa có tên"}</strong><span>{log.completedAt ? `Hoàn thành ${new Date(log.completedAt).toLocaleDateString("vi-VN")}` : "Đã hoàn thành"}</span></article>)}</div> : <p>Chưa có lượt đọc hoàn thành được ghi nhận.</p>}
        </>}
  </section>;
}
