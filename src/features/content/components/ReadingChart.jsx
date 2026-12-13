import { metric } from "../utils/performanceMetrics";
import { useEffect, useRef, useState } from "react";
import { dayLabel } from "../hooks/contentDashboardQueries";

export default function ReadingChart({ data }) {
  const [hovered, setHovered] = useState(null);
  const containerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(600);
  const source = data?.readingByTime;
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [source?.length]);
  if (!Array.isArray(source)) return <p className="cm-statistics-placeholder">Chưa có chuỗi số liệu trong phản hồi.</p>;
  if (!source.length) return <p className="cm-statistics-placeholder">Chưa có hoạt động đọc trong khoảng này.</p>;
  const rows = [...source].sort((a, b) => String(a.period).localeCompare(String(b.period)));
  const values = rows.flatMap(row => [row.totalSessions, row.completedSessions]).filter(Number.isFinite);
  const max = Math.max(2, Math.ceil(Math.max(0, ...values) / 2) * 2);
  const width = Math.max(containerWidth, rows.length * 58 + 70, 320);
  const step = (width - 70) / rows.length;
  return <div className="cm-reading-chart">
    <p className="cm-chart-legend"><span>▰ Lượt đọc</span><span>▧ Hoàn thành</span> · Đơn vị: phiên</p>
    <div ref={containerRef} className="cm-statistics-table-scroll" role="region" aria-label="Biểu đồ đọc theo ngày; cuộn ngang trên màn hình nhỏ" tabIndex={0}>
      <svg width={width} height="280" role="group" aria-label="Lượt đọc và hoàn thành theo ngày UTC. Di chuột hoặc dùng phím Tab để xem số liệu.">
        <defs><pattern id="cm-completed-pattern" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#b77e09" /><path d="M0 0L6 6M-3 3L3 9M3 -3L9 3" stroke="#fff0bd" strokeWidth="2" /></pattern></defs>
        {[0, .5, 1].map(f => <g key={f}><line x1="48" x2={width - 10} y1={220 - f * 180} y2={220 - f * 180} stroke="#dfe4ed" /><text x="40" y={224 - f * 180} textAnchor="end" fontSize="12">{metric(Math.ceil(max * f))}</text></g>)}
        {rows.map((row, index) => <g key={row.period} onMouseEnter={() => setHovered(index)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(index)} onBlur={() => setHovered(null)}>
          <rect x={48 + index * step} y="35" width={step} height="190" fill={hovered === index ? "#234c7c08" : "transparent"} />
          {[["totalSessions", "Lượt đọc", "#234c7c", -20], ["completedSessions", "Hoàn thành", "url(#cm-completed-pattern)", 2]].map(([key, label, fill, offset]) => Number.isFinite(row[key]) && <rect key={key} x={48 + (index + .5) * step + offset} y={220 - row[key] / max * 180} width="18" height={row[key] / max * 180} rx="3" fill={fill} tabIndex={0} aria-label={`${dayLabel(row.period)}: ${label} ${metric(row[key])} phiên`} />)}
          <text x={48 + (index + .5) * step} y="246" fontSize="12" textAnchor="middle">{dayLabel(row.period)}</text>
        </g>)}
        {hovered !== null && rows[hovered] && <g pointerEvents="none" transform={`translate(${Math.min(width - 205, Math.max(50, 48 + (hovered + .5) * step - 97))}, 4)`}>
          <rect width="195" height="74" rx="9" fill="#182b46" />
          <text x="12" y="20" fill="white" fontSize="12" fontWeight="700">{dayLabel(rows[hovered].period)}</text>
          <text x="12" y="42" fill="white" fontSize="12">Lượt đọc: {metric(rows[hovered].totalSessions)} phiên</text>
          <text x="12" y="61" fill="#ffda85" fontSize="12">Hoàn thành: {metric(rows[hovered].completedSessions)} phiên</text>
        </g>}
      </svg>
    </div>
  </div>;
}
