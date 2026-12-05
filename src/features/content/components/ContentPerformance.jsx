import { useQuery } from "@tanstack/react-query";
import { ChartLineUp } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { metric } from "../utils/performanceMetrics";
import { completion, readingDates, readingOptions, dashboardStoriesOptions } from "../hooks/contentDashboardQueries";
import { QueryState, TopStories } from "./ContentDashboardParts";

export default function ContentPerformance() {
  const { user } = useAuth();
  const reading = useQuery(readingOptions(user.id, readingDates("7d")));
  const stories = useQuery(dashboardStoriesOptions(user.id));
  const data = reading.data;
  return <section className="cm-home-performance" aria-labelledby="cm-performance-title">
    <div className="cm-home-side-title"><ChartLineUp size={19} aria-hidden="true" /><h2 id="cm-performance-title">Hiệu quả nội dung</h2></div>
    <QueryState query={reading} label="hoạt động đọc" />
    <dl><div><dt>Lượt đọc</dt><dd>{metric(data?.totalReadingSessions)}</dd></div><div><dt>Tỷ lệ hoàn thành</dt><dd>{completion(data?.completedReadingSessions, data?.totalReadingSessions)}</dd></div></dl>
    <h3>Đọc nhiều nhất</h3>
    <TopStories query={stories} compact />
    <Link className="workspace-button workspace-button-quiet" to="/content/statistics">Xem hiệu quả nội dung →</Link>
  </section>;
}
