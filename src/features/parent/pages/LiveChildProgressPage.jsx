import { useState } from "react";
import { BookOpen, Brain, ChartLineUp, Clock, Star } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { EmptyState, ErrorState, LoadingState } from "../../../components/feedback/States";
import { childLearningService } from "../services/childLearningService";
import { LiveQuizHistory } from "./ChildProgressPage";

import "../parent-progress.css";

const DAY_MS = 86_400_000;

function dateInVietnam(offsetDays = 0) {
  return new Date(Date.now() + 7 * 3_600_000 + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

function valueOrDash(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : "—";
}

export default function LiveChildProgressPage({ child: suppliedChild }) {
  const context = useOutletContext();
  const child = suppliedChild || context?.child;
  return <ChildProgressContent key={child.id} child={child} />;
}

function ChildProgressContent({ child }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedWordId, setSelectedWordId] = useState("");
  const [selectedStoryId, setSelectedStoryId] = useState("");
  const [selectedPageId, setSelectedPageId] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const range = searchParams.get("range") === "7d" ? "7d" : "30d";
  const days = range === "7d" ? 7 : 30;
  const fromDate = dateInVietnam(1 - days);
  const toDate = dateInVietnam();

  const usage = useQuery({
    queryKey: ["child-daily-usage", user.id, child.id, fromDate, toDate],
    queryFn: ({ signal }) => childLearningService.usageSummary({ childId: child.id, fromDate, toDate, signal }),
  });
  const today = useQuery({
    queryKey: ["child-daily-usage-today", user.id, child.id],
    queryFn: ({ signal }) => childLearningService.usageToday({ childId: child.id, signal }),
  });
  const vocabulary = useQuery({
    queryKey: ["child-vocabulary-progress", user.id, child.id],
    queryFn: ({ signal }) => childLearningService.vocabularySummary({ childId: child.id, signal }),
  });
  const dailyDetail = useQuery({
    queryKey: ["child-daily-usage-date", user.id, child.id, selectedDate],
    queryFn: ({ signal }) => childLearningService.usageByDate({ childId: child.id, date: selectedDate, signal }),
    enabled: Boolean(selectedDate),
  });
  const wordDetail = useQuery({
    queryKey: ["child-vocabulary-detail", user.id, child.id, selectedWordId],
    queryFn: ({ signal }) => childLearningService.vocabularyDetail({ childId: child.id, vocabularyId: selectedWordId, signal }),
    enabled: Boolean(selectedWordId),
  });
  const storyWords = useQuery({
    queryKey: ["child-vocabulary-story", user.id, child.id, selectedStoryId],
    queryFn: ({ signal }) => childLearningService.vocabularyForStory({ childId: child.id, storyId: selectedStoryId, signal }),
    enabled: Boolean(selectedStoryId),
  });
  const pageWords = useQuery({
    queryKey: ["child-vocabulary-page", user.id, child.id, selectedPageId],
    queryFn: ({ signal }) => childLearningService.vocabularyForPage({ childId: child.id, pageId: selectedPageId, signal }),
    enabled: Boolean(selectedPageId),
  });
  const resetLimits = useMutation({
    mutationFn: () => childLearningService.resetDailyLimits({ childId: child.id }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["child-daily-usage", user.id, child.id] }),
        client.invalidateQueries({ queryKey: ["child-daily-usage-today", user.id, child.id] }),
        client.invalidateQueries({ queryKey: ["child-daily-usage-date", user.id, child.id] }),
      ]);
    },
  });
  const resetWord = useMutation({
    mutationFn: (progressId) => childLearningService.resetVocabulary({ progressId }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["child-vocabulary-progress", user.id, child.id] });
      await client.invalidateQueries({ queryKey: ["child-vocabulary-detail", user.id, child.id] });
      await client.invalidateQueries({ queryKey: ["child-vocabulary-story", user.id, child.id] });
      await client.invalidateQueries({ queryKey: ["child-vocabulary-page", user.id, child.id] });
    },
  });

  const logs = Array.isArray(usage.data?.dailyLogs) ? usage.data.dailyLogs : [];
  const words = Array.isArray(vocabulary.data?.vocabularies) ? vocabulary.data.vocabularies : [];
  const stories = [...new Map(words.filter((word) => word.storyTemplateId).map((word) => [word.storyTemplateId, word.storyTitle || word.storyTemplateId])).entries()];
  const pages = [...new Map(words.filter((word) => word.storyPageTemplateId && (!selectedStoryId || word.storyTemplateId === selectedStoryId)).map((word) => [word.storyPageTemplateId, `Trang ${word.pageNumber ?? "—"}`])).entries()];

  return (
    <div className="progress-page live-child-progress">
      <div className="progress-page-heading">
        <div>
          <p className="workspace-eyebrow">TIẾN ĐỘ CỦA {child.displayName.toUpperCase()}</p>
          <h2>Hoạt động của bé</h2>
          <p>Theo dõi hoạt động đọc và những từ bé đã học.</p>
        </div>
        <label className="data-range-control">
          <span>Thời gian thống kê</span>
          <select aria-label="Khoảng thời gian dùng ứng dụng" value={range} onChange={(event) => setSearchParams({ range: event.target.value })}>
            <option value="7d">7 ngày gần đây</option>
            <option value="30d">30 ngày gần đây</option>
          </select>
        </label>
      </div>

      {usage.isPending ? <LoadingState label="Đang tải hoạt động của bé" /> : usage.isError ? (
        <ErrorState title="Không tải được hoạt động" message={usage.error.message} onRetry={() => usage.refetch()} />
      ) : (
        <>
          <div className="workspace-stat-grid progress-stat-grid">
            <article className="workspace-stat-card"><span className="workspace-stat-icon"><Clock size={21} /></span><span className="workspace-stat-label">Phút dùng ứng dụng</span><strong>{valueOrDash(usage.data.totalDurationMinutes)}</strong></article>
            <article className="workspace-stat-card"><span className="workspace-stat-icon"><BookOpen size={21} /></span><span className="workspace-stat-label">Lượt đọc truyện</span><strong>{valueOrDash(usage.data.totalStoriesRead)}</strong></article>
            <article className="workspace-stat-card"><span className="workspace-stat-icon"><Star size={21} /></span><span className="workspace-stat-label">Nhân vật đã tạo</span><strong>{valueOrDash(usage.data.totalCharactersCreated)}</strong></article>
          </div>
          <section className="analytics-card progress-history-card">
            <div className="analytics-card-heading"><div><p className="workspace-eyebrow">HOẠT ĐỘNG THEO NGÀY</p><h3>Nhật ký sử dụng</h3></div><span className="analytics-card-note">{fromDate} – {toDate}</span></div>
            {logs.length === 0 ? <EmptyState icon={ChartLineUp} title="Chưa có hoạt động" message="Chưa có nhật ký sử dụng trong khoảng ngày này." /> : (
              <div className="analytics-table-wrap"><table className="analytics-table"><caption className="sr-only">Nhật ký sử dụng của {child.displayName}</caption><thead><tr><th>Ngày</th><th>Phút dùng ứng dụng</th><th>Lượt đọc</th><th>Nhân vật tạo</th></tr></thead><tbody>{logs.map((log) => <tr key={log.id || log.logDate}><th scope="row"><button className="workspace-button workspace-button-quiet" type="button" onClick={() => setSelectedDate(log.logDate)}>{log.logDate}</button></th><td>{valueOrDash(log.durationMinutes)}</td><td>{valueOrDash(log.storyReadCount)}</td><td>{valueOrDash(log.characterCreatedCount)}</td></tr>)}</tbody></table></div>
            )}
            {selectedDate && (dailyDetail.isPending ? <LoadingState label="Đang tải ngày đã chọn" /> : dailyDetail.isError ? <ErrorState title="Không tải được ngày đã chọn" message={dailyDetail.error.message} onRetry={() => dailyDetail.refetch()} /> : <p className="progress-latest">Ngày {selectedDate}: {valueOrDash(dailyDetail.data.durationMinutes)} phút dùng ứng dụng, {valueOrDash(dailyDetail.data.storyReadCount)} lượt đọc.</p>)}
          </section>
        </>
      )}

      {today.isPending ? <LoadingState label="Đang tải hạn mức hôm nay" /> : today.isError ? (
        <ErrorState title="Không tải được hạn mức hôm nay" message={today.error.message} onRetry={() => today.refetch()} />
      ) : <div className="progress-daily-limits"><span>Hôm nay còn {valueOrDash(today.data.remainingTimeLimitMinutes)} phút dùng ứng dụng và {valueOrDash(today.data.remainingCharacterLimit)} lượt tạo nhân vật.</span>{" "}<button className="workspace-button workspace-button-quiet" type="button" disabled={resetLimits.isPending} onClick={() => { if (window.confirm("Khôi phục hạn mức hôm nay cho bé?")) resetLimits.mutate(); }}>Khôi phục hạn mức</button>{resetLimits.isError && <span role="alert"> {resetLimits.error.message}</span>}</div>}

      <section className="analytics-card progress-history-card" aria-labelledby="vocabulary-progress-title">
        <div className="analytics-card-heading"><div><p className="workspace-eyebrow">TỪ VỰNG · TOÀN THỜI GIAN</p><h3 id="vocabulary-progress-title">Từ bé đã học</h3></div></div>
        {vocabulary.isPending ? <LoadingState label="Đang tải tiến độ từ vựng" /> : vocabulary.isError ? (
          <ErrorState title="Không tải được từ vựng" message={vocabulary.error.message} onRetry={() => vocabulary.refetch()} />
        ) : <>
          <div className="workspace-stat-grid progress-stat-grid">
            <article className="workspace-stat-card"><span className="workspace-stat-icon"><BookOpen size={21} /></span><span className="workspace-stat-label">Từ đã học</span><strong>{valueOrDash(vocabulary.data.totalLearnedVocabularies)}</strong></article>
            <article className="workspace-stat-card"><span className="workspace-stat-icon"><Star size={21} /></span><span className="workspace-stat-label">Từ đã thành thạo</span><strong>{valueOrDash(vocabulary.data.totalMasteredVocabularies)}</strong></article>
            <article className="workspace-stat-card"><span className="workspace-stat-icon"><Brain size={21} /></span><span className="workspace-stat-label">Độ chính xác ôn từ</span><strong>{typeof vocabulary.data.overallAccuracyPercentage === "number" ? `${vocabulary.data.overallAccuracyPercentage}%` : "—"}</strong></article>
          </div>
          {words.length === 0 && <EmptyState icon={BookOpen} title="Chưa có từ vựng" message="Từ vựng sẽ xuất hiện khi bé bắt đầu học qua các câu chuyện." />}
          {words.length > 0 && <div className="analytics-table-wrap"><table className="analytics-table"><caption className="sr-only">Từ vựng của {child.displayName}</caption><thead><tr><th>Từ</th><th>Số lần nghe</th><th>Đúng / lượt ôn</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{words.map((word) => <tr key={word.id || word.vocabularyTemplateId}><th scope="row"><button className="workspace-button workspace-button-quiet" type="button" onClick={() => setSelectedWordId(word.vocabularyTemplateId)}>{word.wordVi || word.wordEn || "—"}</button></th><td>{valueOrDash(word.totalListenCount)}</td><td>{valueOrDash(word.correctAnswersCount)} / {valueOrDash(word.totalQuizAttempts)}</td><td>{word.isMastered ? "Đã thành thạo" : "Đang học"}</td><td><button className="workspace-button workspace-button-quiet" type="button" disabled={!word.id || resetWord.isPending} onClick={() => { if (window.confirm(`Đặt lại tiến độ từ “${word.wordVi || word.wordEn}”?`)) resetWord.mutate(word.id); }}>Đặt lại</button></td></tr>)}</tbody></table></div>}
          {resetWord.isError && <p role="alert">{resetWord.error.message}</p>}
          {selectedWordId && (wordDetail.isPending ? <LoadingState label="Đang tải chi tiết từ" /> : wordDetail.isError ? <ErrorState title="Không tải được chi tiết từ" message={wordDetail.error.message} onRetry={() => wordDetail.refetch()} /> : <p className="progress-latest">{wordDetail.data.wordVi || wordDetail.data.wordEn}: nghe {valueOrDash(wordDetail.data.totalListenCount)} lần, đúng {valueOrDash(wordDetail.data.correctAnswersCount)} / {valueOrDash(wordDetail.data.totalQuizAttempts)} lượt ôn.</p>)}
          {stories.length > 0 && <div className="progress-latest"><label>Truyện <select value={selectedStoryId} onChange={(event) => { setSelectedStoryId(event.target.value); setSelectedPageId(""); }}><option value="">Chọn truyện</option>{stories.map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>{selectedStoryId && <span> {storyWords.isPending ? "Đang tải…" : storyWords.isError ? storyWords.error.message : `${Array.isArray(storyWords.data) ? storyWords.data.length : 0} từ trong truyện`}</span>}</div>}
          {selectedStoryId && pages.length > 0 && <div className="progress-latest"><label>Trang <select value={selectedPageId} onChange={(event) => setSelectedPageId(event.target.value)}><option value="">Chọn trang</option>{pages.map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>{selectedPageId && <span> {pageWords.isPending ? "Đang tải…" : pageWords.isError ? pageWords.error.message : `${Array.isArray(pageWords.data) ? pageWords.data.length : 0} từ trên trang`}</span>}</div>}
        </>}
      </section>

      <LiveQuizHistory child={child} userId={user.id} />
    </div>
  );
}
