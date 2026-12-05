import { metric } from "../utils/performanceMetrics";
import { dayLabel } from "../hooks/contentDashboardQueries";

export default function ReadingChart({ data }) {
  const source = data?.readingByTime;
  if (!Array.isArray(source)) return <p className="cm-statistics-placeholder">Chưa có chuỗi số liệu trong phản hồi.</p>;
  if (!source.length) return <p className="cm-statistics-placeholder">Chưa có hoạt động đọc trong khoảng này.</p>;
  const rows = [...source].sort((a, b) => String(a.period).localeCompare(String(b.period)));
  const values = rows.flatMap(row => [row.totalSessions, row.completedSessions]).filter(Number.isFinite);
  const max = Math.max(2, Math.ceil(Math.max(0, ...values) / 2) * 2);
  const width = Math.max(600, rows.length * 58 + 70);
  const step = (width - 70) / rows.length;
  return <div className="cm-reading-chart">
    <p className="cm-chart-legend"><span>▰ Lượt đọc</span><span>▧ Hoàn thành</span> · Đơn vị: phiên</p>
    <div className="cm-statistics-table-scroll" role="region" aria-label="Biểu đồ đọc theo ngày; cuộn ngang trên màn hình nhỏ" tabIndex={0}>
      <svg width={width} height="280" role="img" aria-label="Lượt đọc và hoàn thành theo ngày UTC. Số liệu chi tiết trong bảng bên dưới.">
        <defs><pattern id="cm-completed-pattern" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="#b77e09" /><path d="M0 0L6 6M-3 3L3 9M3 -3L9 3" stroke="#fff0bd" strokeWidth="2" /></pattern></defs>
        {[0, .5, 1].map(f => <g key={f}><line x1="48" x2={width - 10} y1={220 - f * 180} y2={220 - f * 180} stroke="#dfe4ed" /><text x="40" y={224 - f * 180} textAnchor="end" fontSize="12">{metric(Math.ceil(max * f))}</text></g>)}
        {rows.map((row, index) => <g key={row.period}>
          {[["totalSessions", "Lượt đọc", "#234c7c", 0], ["completedSessions", "Hoàn thành", "url(#cm-completed-pattern)", 19]].map(([key, label, fill, offset]) => Number.isFinite(row[key]) && <rect key={key} x={58 + index * step + offset} y={220 - row[key] / max * 180} width="16" height={row[key] / max * 180} fill={fill} tabIndex={0}><title>{dayLabel(row.period)}: {label} {metric(row[key])} phiên</title></rect>)}
          <text x={76 + index * step} y="246" fontSize="12" textAnchor="middle">{dayLabel(row.period)}</text>
        </g>)}
      </svg>
    </div>
    <details><summary>Xem số phiên theo ngày</summary><div className="cm-statistics-table-scroll"><table><thead><tr><th>Ngày (UTC)</th><th>Lượt đọc (phiên)</th><th>Hoàn thành (phiên)</th></tr></thead><tbody>{rows.map(row => <tr key={row.period}><th>{row.period}</th><td>{metric(row.totalSessions)}</td><td>{metric(row.completedSessions)}</td></tr>)}</tbody></table></div></details>
  </div>;
}
