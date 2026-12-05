import { useState } from "react";
import { BookOpen } from "@phosphor-icons/react";
import { metric } from "../utils/performanceMetrics";
import { completion } from "../hooks/contentDashboardQueries";

export function QueryState({ query, label }) {
  if (query.isPending) return <p role="status">Đang tải {label}…</p>;
  if (query.isError) return <div role="alert"><p>Không tải được {label}.{query.data && " Đang hiển thị dữ liệu lần tải trước."}</p><button className="workspace-button workspace-button-quiet" onClick={() => query.refetch()}>Thử lại {label}</button></div>;
  return query.isFetching ? <p role="status">Đang cập nhật {label}…</p> : null;
}
export function Cover({ story }) {
  const [failed, setFailed] = useState("");
  return <span className="cm-statistics-cover">{story.coverImageUrl && story.coverImageUrl !== failed ? <img src={story.coverImageUrl} alt="" loading="lazy" onError={() => setFailed(story.coverImageUrl)} /> : <BookOpen size={22} aria-hidden="true" />}</span>;
}
export function TopStories({ query, compact = false }) {
  const rows = query.data?.mostReadStories;
  return <><QueryState query={query} label="top truyện" />{query.data && !Array.isArray(rows) ? <p>Chưa có dữ liệu top truyện trong phản hồi.</p> : rows?.length === 0 ? <p>Chưa có truyện trong bảng xếp hạng.</p> : compact ? <ol className="cm-top-list">{rows?.slice(0, 3).map(story => <li key={story.storyTemplateId}><Cover story={story} /><div><strong>{story.title || "Chưa đặt tên"}</strong><small>{metric(story.totalReadingSessions)} phiên đọc · {metric(story.uniqueChildrenReaders)} trẻ</small></div></li>)}</ol> : rows?.length > 0 && <div className="cm-statistics-table-scroll" tabIndex={0} role="region" aria-label="Top truyện, cuộn ngang để xem tất cả cột"><table><thead><tr><th>Truyện</th><th>Lượt đọc (phiên)</th><th>Hoàn thành (phiên)</th><th>Số trẻ đọc</th><th>Tỷ lệ hoàn thành</th></tr></thead><tbody>{rows.map(story => <tr key={story.storyTemplateId}><th scope="row"><div className="cm-story-name"><Cover story={story} /><span>{story.title || "Chưa đặt tên"}</span></div></th><td>{metric(story.totalReadingSessions)}</td><td>{metric(story.completedReadingSessions)}</td><td>{metric(story.uniqueChildrenReaders)}</td><td>{completion(story.completedReadingSessions, story.totalReadingSessions)}</td></tr>)}</tbody></table></div>}</>;
}
