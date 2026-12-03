import { useState } from "react";
import { BookOpen, ChartLineUp } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { contentService } from "../services/contentService";
import { queryKeys } from "../../../lib/api/queryKeys";
import { MissingAnalytics } from "../components/ContentPerformance";
import { metric, performanceMetrics } from "../utils/performanceMetrics";
import StatusBadge from "../../../components/ui/StatusBadge";
import "../content-statistics.css";

function dateRange(range) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const end = new Date(`${today}T00:00:00Z`);
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - (range === "30d" ? 29 : 6));
  const format = (date) => new Intl.DateTimeFormat("vi-VN", { timeZone: "UTC" }).format(date);
  return `${format(start)} – ${format(end)}`;
}

export default function ContentStatisticsPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const range = params.get("range") === "30d" ? "30d" : "7d";
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("title");
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: queryKeys.contentStatistics(user.id, "catalog-current"), queryFn: ({ signal }) => contentService.getStatistics({ signal }) });
  const data = query.data;
  const stories = (data?.stories || []).filter((story) => story.title.toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi")))
    .sort((a, b) => sort === "status" ? a.status.localeCompare(b.status) || a.title.localeCompare(b.title, "vi") : a.title.localeCompare(b.title, "vi") * (sort === "title-desc" ? -1 : 1));
  const pages = Math.max(1, Math.ceil(stories.length / 10));
  const currentPage = Math.min(page, pages);

  return <div className="workspace-dashboard cm-statistics">
    <header className="workspace-page-heading"><div><p className="workspace-eyebrow">NỘI DUNG / HIỆU QUẢ</p><h1>Hiệu quả nội dung</h1><p>Theo dõi cách những câu chuyện của bạn đến với người đọc.</p></div><Link className="workspace-button workspace-button-quiet" to="/content">Về tổng quan</Link></header>
    <section className="cm-statistics-period" aria-label="Khoảng thống kê">
      <div><label htmlFor="content-statistics-range">Khoảng thời gian</label><select id="content-statistics-range" value={range} onChange={(event) => setParams((previous) => { const next = new URLSearchParams(previous); next.set("range", event.target.value); return next; })}><option value="7d">7 ngày gần đây</option><option value="30d">30 ngày gần đây</option></select></div>
      <div><strong>{dateRange(range)}</strong><span>Giờ Việt Nam · Khoảng dự kiến, chưa có API để áp dụng</span></div>
      <p>Khoảng tùy chỉnh chưa được hỗ trợ.</p>
    </section>
    <MissingAnalytics />
    <dl className="cm-statistics-kpis">{performanceMetrics.map(([label, key, unit]) => <div key={key}><dt>{label}</dt><dd>{key === "publishedStories" && !query.isError ? query.isLoading ? "…" : metric(data?.summary?.[key]) : "—"}</dd><small>{unit}</small></div>)}</dl>
    <div className="cm-statistics-panels">
      <section className="cm-statistics-panel"><header><h2>Xu hướng theo ngày</h2><span>Lượt đọc & hoàn thành · đơn vị: phiên</span></header><div className="cm-statistics-placeholder"><ChartLineUp size={36} aria-hidden="true" /><h3>Chưa có chuỗi số liệu theo ngày</h3><p>Biểu đồ sẽ hiển thị khi có dữ liệu đọc và hoàn thành trong khoảng đã chọn.</p></div></section>
      <section className="cm-statistics-panel"><header><h2>Top truyện</h2><span>Xếp hạng theo lượt đọc trong kỳ</span></header><div className="cm-statistics-placeholder"><BookOpen size={36} aria-hidden="true" /><h3>Chưa thể xếp hạng</h3><p>Cần số liệu lượt đọc để xác định những truyện được đọc nhiều nhất.</p></div></section>
    </div>
    <section className="cm-statistics-panel" aria-labelledby="story-performance-title">
      <header><h2 id="story-performance-title">Hiệu quả từng truyện</h2><p>Danh mục hiện tại chỉ gồm truyện có người tạo khớp tài khoản của bạn. Số liệu đọc chưa khả dụng; danh mục không thay đổi theo khoảng ngày.</p></header>
      {query.isLoading ? <div className="cm-statistics-placeholder" role="status" aria-busy="true">Đang tải danh mục truyện…</div> : query.isError ? <div className="cm-statistics-placeholder" role="alert"><h3>Không tải được danh mục truyện</h3><p>{query.error.message}</p><button className="workspace-button" onClick={() => query.refetch()}>Thử lại</button></div> : !data?.catalogAvailable ? <p className="cm-statistics-placeholder">Danh mục API thật chưa được bật. Không sử dụng dữ liệu mô phỏng cho hiệu quả nội dung.</p> : <>
        {data.scopeIncomplete && <p className="cm-statistics-warning" role="status">Một số truyện thiếu thông tin người tạo nên đã được loại khỏi danh sách. Chưa thể xác định tổng số truyện đã xuất bản của bạn.</p>}
        <div className="cm-statistics-tools"><label>Tìm truyện<input type="search" placeholder="Nhập tên truyện…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label><label><span id="cm-sort-label">Sắp xếp</span><select aria-labelledby="cm-sort-label" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}><option value="title">Tên: A → Z</option><option value="title-desc">Tên: Z → A</option><option value="status">Trạng thái</option></select></label></div>
        {stories.length ? <><div className="cm-statistics-table-scroll" tabIndex={0} role="region" aria-label="Bảng hiệu quả truyện, cuộn ngang để xem tất cả cột"><table><thead><tr><th scope="col">Truyện</th><th scope="col">Trạng thái</th><th scope="col">Lượt đọc</th><th scope="col">Hoàn thành</th><th scope="col">Tỷ lệ</th><th scope="col">Người đọc duy nhất</th></tr></thead><tbody>{stories.slice((currentPage - 1) * 10, currentPage * 10).map((story) => <tr key={story.id}><th scope="row"><Link to={`/content/stories/${story.id}`}><Cover story={story} /><span>{story.title || "Chưa đặt tên"}</span></Link></th><td><StatusBadge value={story.status} tone={story.status === "published" ? "success" : "gold"} /></td>{[1, 2, 3, 4].map((column) => <td key={column} aria-label="Chưa có số liệu">—</td>)}</tr>)}</tbody></table></div><footer className="cm-statistics-pagination"><span>{stories.length} truyện · Trang {currentPage}/{pages}</span>{pages > 1 && <div><button className="workspace-button workspace-button-quiet" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Trước</button><button className="workspace-button workspace-button-quiet" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Sau</button></div>}</footer></> : <div className="cm-statistics-placeholder"><h3>{search ? "Không tìm thấy truyện phù hợp" : data.scopeIncomplete ? "Chưa xác định được truyện của bạn" : "Chưa có truyện do bạn tạo"}</h3><p>{search ? "Thử tìm bằng tên khác." : "Danh sách trống không có nghĩa lượt đọc bằng 0."}</p></div>}
      </>}
    </section>
    <p className="cm-statistics-footnote">Truyện đã xuất bản được đếm từ danh mục API có trạng thái Active, không phải số truyện xuất bản trong kỳ. “Người đọc duy nhất” là số hồ sơ trẻ, không phải tài khoản phụ huynh.</p>
  </div>;
}

function Cover({ story }) {
  const [failed, setFailed] = useState("");
  return <span className="cm-statistics-cover">{story.coverImageUrl && story.coverImageUrl !== failed ? <img src={story.coverImageUrl} alt="" loading="lazy" onError={() => setFailed(story.coverImageUrl)} /> : <BookOpen size={22} aria-hidden="true" />}</span>;
}
