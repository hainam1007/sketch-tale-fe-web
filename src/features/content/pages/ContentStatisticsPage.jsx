import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { completion, readingDates, readingOptions, dashboardStoriesOptions } from "../hooks/contentDashboardQueries";
import { metric } from "../utils/performanceMetrics";
import { QueryState, TopStories } from "../components/ContentDashboardParts";
import ReadingChart from "../components/ReadingChart";
import "../content-statistics.css";

export default function ContentStatisticsPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const range = params.get("range") === "30d" ? "30d" : "7d";
  const reading = useQuery(readingOptions(user.id, readingDates(range)));
  const stories = useQuery(dashboardStoriesOptions(user.id));
  const data = reading.data;
  const kpis = [
    ["Lượt đọc", metric(data?.totalReadingSessions)],
    ["Lượt hoàn thành", metric(data?.completedReadingSessions)],
    ["Tỷ lệ hoàn thành", completion(data?.completedReadingSessions, data?.totalReadingSessions)],
    ["Truyện đã xuất bản", metric(stories.data?.publishedStoryTemplates)],
  ];
  return <div className="workspace-dashboard cm-statistics">
    <header className="workspace-page-heading"><div><p className="workspace-eyebrow">NỘI DUNG / HIỆU QUẢ</p><h1>Hiệu quả nội dung</h1></div><div className="cm-statistics-period cm-statistics-heading-filter"><label htmlFor="content-statistics-range">Khoảng thời gian<select id="content-statistics-range" value={range} onChange={event => setParams(previous => { const next = new URLSearchParams(previous); next.set("range", event.target.value); return next; })}><option value="7d">7 ngày gần đây</option><option value="30d">30 ngày gần đây</option></select></label></div></header>
    <QueryState query={reading} label="hoạt động đọc" />
    <dl className="cm-statistics-kpis">{kpis.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <section className="cm-statistics-panel"><header><h2>Xu hướng theo ngày</h2></header>{data && <ReadingChart data={data} />}</section>
    <section className="cm-statistics-panel" aria-labelledby="story-performance-title"><header><h2 id="story-performance-title">Top truyện · Toàn thời gian</h2></header><div className="cm-top-content"><TopStories query={stories} /></div></section>
  </div>;
}
