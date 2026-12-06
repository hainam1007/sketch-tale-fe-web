import { useState } from "react";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import ParentReaderStage from "../../parent/components/ParentReaderStage";
import StoryReaderTextPanel from "../../content/components/StoryReaderTextPanel";
import "../../parent/parent-library.css";
import "../../parent/parent-experience.css";
import "../../parent/parent-library-redesign.css";

export default function ReportedStoryReader({ story, singlePage = false }) {
  const [index, setIndex] = useState(0);
  const pages = story.pages || [];
  const current = Math.min(index, Math.max(0, pages.length - 1));
  const page = pages[current];
  if (!page) return <p>Truyện không có trang nào để xem xét.</p>;
  return <div className="library-redesign admin-report-reader">
    <div className="admin-report-reader-heading">
      <span aria-live="polite">{singlePage ? `Trang ${page.pageNumber}` : `Trang ${current + 1} / ${pages.length}`}</span>
    </div>
    {Number(story.expectedPageCount) > pages.length && <p className="admin-report-reader-warning" role="alert">Đã tải {pages.length} / {story.expectedPageCount} trang theo thông tin truyện. Dữ liệu hiện chưa đủ để xem xét toàn bộ truyện.</p>}
    <ParentReaderStage key={page.id} story={story} page={page}
      renderNarration={({ isPlaying, playheadMs }) => <StoryReaderTextPanel page={page} vocabulary={story.vocabulary || []} isPlaying={isPlaying} playheadMs={playheadMs} />} />
    {!singlePage && <nav className="admin-report-reader-navigation" aria-label="Điều hướng trang truyện">
      <button className="workspace-button workspace-button-quiet" type="button" disabled={current === 0} onClick={() => setIndex(current - 1)}><ArrowLeft size={18} /> Trang trước</button>
      <label><span>Chọn trang</span><select aria-label="Chọn trang truyện" value={current} onChange={event => setIndex(Number(event.target.value))}>{pages.map((item, position) => <option key={item.id} value={position}>Trang {position + 1}</option>)}</select></label>
      <button className="workspace-button workspace-button-quiet" type="button" disabled={current === pages.length - 1} onClick={() => setIndex(current + 1)}>Trang sau <ArrowRight size={18} /></button>
    </nav>}
  </div>;
}
