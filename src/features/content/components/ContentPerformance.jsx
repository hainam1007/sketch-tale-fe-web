import { ChartLineUp } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

import { metric } from "../utils/performanceMetrics";

export default function ContentPerformance({ query }) {
  return <section className="cm-home-performance" aria-labelledby="cm-performance-title">
    <div className="cm-home-side-title"><ChartLineUp size={19} aria-hidden="true" /><h2 id="cm-performance-title">Hiệu quả nội dung</h2></div>
    <span className="cm-home-caption">Truyện do bạn tạo · số liệu đọc chưa khả dụng</span>
    <dl><div><dt>Lượt đọc</dt><dd>—</dd></div><div><dt>Tỷ lệ hoàn thành</dt><dd>—</dd></div></dl>
    {query.isLoading ? <p role="status">Đang tải danh mục truyện…</p> : query.isError ? <p role="alert">Không tải được danh mục truyện. <button type="button" className="workspace-button workspace-button-quiet" onClick={() => query.refetch()}>Thử lại</button></p> : <p>Đã xuất bản hiện tại: <strong>{metric(query.data?.summary?.publishedStories)}</strong></p>}
    <p className="cm-home-analytics-note">Top truyện sẽ xuất hiện khi có số liệu lượt đọc.</p>
    <Link className="workspace-button workspace-button-quiet" to="/content/statistics">Xem hiệu quả nội dung →</Link>
  </section>;
}
