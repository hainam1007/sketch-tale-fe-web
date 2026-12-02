import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BookOpen, Clock, Star, CheckCircle, ShieldCheck, Gear } from "@phosphor-icons/react";
import { moduleApiModes } from "../../../lib/api/featureApi";
import { parentApprovalService } from "../services/parentApprovalService";
import { childLearningService } from "../services/childLearningService";
import LiveChildProgressPage from "../pages/LiveChildProgressPage";
import ParentApprovalsLive from "./ParentApprovalsLive";
import ParentCharactersLive from "./ParentCharactersLive";
import LiveChildProfilePage from "../pages/LiveChildProfilePage";
import ChildPreferencesLive from "./ChildPreferencesLive";
import ChildStoryLibraryLive from "./ChildStoryLibraryLive";

// This branch only renders server-backed information. Preview fixtures remain
// in ParentChildExperience and never supply statistics for a real child.
const DAY_MS = 86_400_000;
function dateInVietnam(offsetDays = 0) {
  return new Date(Date.now() + 7 * 3_600_000 + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

export default function LiveChildSection({ child, userId, section }) {
  const base = `/parent/children/${encodeURIComponent(child.id)}`;
  const isOverview = !section || section === "dashboard";
  const [days, setDays] = useState(7);
  const fromDate = dateInVietnam(1 - days);
  const toDate = dateInVietnam();
  const approvalsEnabled = moduleApiModes.parentApprovals === "real";
  const pending = useQuery({
    queryKey: ["child-approvals", userId, child.id, "pending-count", "real"],
    queryFn: ({ signal }) => parentApprovalService.list({ childId: child.id, status: "pending", pageSize: 1, signal }),
    enabled: isOverview && approvalsEnabled,
  });
  const usage = useQuery({
    queryKey: ["child-daily-usage", userId, child.id, fromDate, toDate],
    queryFn: ({ signal }) => childLearningService.usageSummary({ childId: child.id, fromDate, toDate, signal }),
    enabled: isOverview,
  });
  const vocabulary = useQuery({
    queryKey: ["child-vocabulary-progress", userId, child.id],
    queryFn: ({ signal }) => childLearningService.vocabularySummary({ childId: child.id, signal }),
    enabled: isOverview,
  });

  if (section === "progress") return <LiveChildProgressPage child={{ ...child, displayName: child.nickName || child.displayName }} />;

  if (section === "approvals") {
    return approvalsEnabled
      ? <><ParentCharactersLive child={child} userId={userId} /><ParentApprovalsLive child={child} userId={userId} /></>
      : <Unavailable title="Phê duyệt chưa khả dụng" message="Yêu cầu phê duyệt của bé sẽ xuất hiện khi tính năng sẵn sàng." />;
  }
  if (section === "settings") {
    return <>
      <LiveChildProfilePage childId={child.id} />
      <ChildPreferencesLive childId={child.id} />
      <Unavailable title="Cài đặt mở rộng" message="Mục tiêu đọc, lịch nhắc và quyền chia sẻ chưa khả dụng." />
    </>;
  }
  if (section === "library") {
    return <ChildStoryLibraryLive childId={child.id} />;
  }
  if (!isOverview) return <Unavailable title="Nội dung chưa khả dụng" message="Thông tin sẽ xuất hiện khi tính năng sẵn sàng." />;

  const pendingLabel = !approvalsEnabled ? "Chưa khả dụng"
    : pending.isPending ? "Đang tải yêu cầu…"
      : pending.isError ? "Chưa tải được yêu cầu"
        : `${pending.data.total} yêu cầu chờ bố mẹ`;
  const dailyLogs = Array.isArray(usage.data?.dailyLogs)
    ? [...usage.data.dailyLogs].sort((left, right) => String(right.logDate).localeCompare(String(left.logDate)))
    : [];
  return <>
    <div className="family-section-heading">
      <div><p className="workspace-eyebrow">HOẠT ĐỘNG CỦA BÉ</p><h2>Theo dõi {child.nickName || child.displayName}</h2></div>
      <div className="family-range" role="group" aria-label="Khoảng thời gian">
        {[7, 30].map((value) => <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)}>{value} ngày</button>)}
      </div>
    </div>
    <div className="family-metrics">
      {[
        [Clock, "Phút dùng ứng dụng", usage.data?.totalDurationMinutes],
        [BookOpen, "Lượt đọc truyện", usage.data?.totalStoriesRead],
        [Star, "Từ đã học", vocabulary.data?.totalLearnedVocabularies],
        [CheckCircle, "Nhân vật đã tạo", usage.data?.totalCharactersCreated],
      ].map(([Icon, label, value]) => (
        <article key={label}>
          <Icon size={24} aria-hidden="true" />
          <span>{label}</span>
          <strong>{typeof value === "number" && Number.isFinite(value) ? value : "—"}</strong>
        </article>
      ))}
    </div>
    {usage.isError && <p className="family-demo-note" role="alert">Không tải được hoạt động: {usage.error.message} <button type="button" className="workspace-text-link" onClick={() => usage.refetch()}>Thử lại</button></p>}
    {vocabulary.isError && <p className="family-demo-note" role="alert">Không tải được từ vựng: {vocabulary.error.message} <button type="button" className="workspace-text-link" onClick={() => vocabulary.refetch()}>Thử lại</button></p>}
    <section className="family-panel">
      <div className="family-section-heading"><h2>Nhật ký sử dụng theo ngày</h2><Link className="workspace-button" to={`${base}/progress?range=${days}d`}>Tiến độ</Link></div>
      {usage.isPending ? <p role="status">Đang tải nhật ký…</p>
        : usage.isError ? <p>Chưa tải được nhật ký sử dụng.</p>
          : dailyLogs.length === 0 ? <p>Chưa có hoạt động được ghi nhận trong khoảng ngày này.</p>
            : <div className="analytics-table-wrap"><table className="analytics-table"><caption className="sr-only">Nhật ký sử dụng của {child.nickName || child.displayName}</caption><thead><tr><th>Ngày</th><th>Phút dùng ứng dụng</th><th>Lượt đọc</th><th>Nhân vật đã tạo</th></tr></thead><tbody>{dailyLogs.map((log) => <tr key={log.id || log.logDate}><th scope="row">{log.logDate}</th><td>{log.durationMinutes}</td><td>{log.storyReadCount}</td><td>{log.characterCreatedCount}</td></tr>)}</tbody></table></div>}
    </section>
    <section className="family-panel">
      <div className="family-action-grid">
        <Link to={`${base}/approvals`}><ShieldCheck size={25} /><strong>Duyệt nhân vật</strong><span>{pendingLabel}</span></Link>
        <Link to="/parent/library"><BookOpen size={25} /><strong>Chọn truyện đọc cùng bé</strong><span>Khám phá thư viện truyện</span></Link>
        <Link to={`${base}/profile`}><Gear size={25} /><strong>Giới hạn tài khoản</strong><span>Cập nhật hồ sơ và giới hạn của bé</span></Link>
      </div>
      {pending.isError && approvalsEnabled && <button type="button" className="workspace-button workspace-button-quiet" onClick={() => pending.refetch()}>Tải lại số yêu cầu</button>}
    </section>
  </>;
}

function Unavailable({ title, message }) {
  return <section className="family-panel" role="status"><h2>{title}</h2><p>{message}</p></section>;
}
