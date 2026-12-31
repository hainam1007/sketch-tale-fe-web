import { useEffect, useState } from "react";
import { ArrowClockwise } from "@phosphor-icons/react";
import { useQueries } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/useAuth";
import { queryKeys } from "../../../lib/api/queryKeys";
import { adminDashboardService } from "../services/adminDashboardService";
import "../admin-overview.css";

const sections = [
  "overview",
  "revenue",
  "users",
  "subscriptions",
  "stories",
  "reading",
  "aiCredits",
  "moderation",
  "reports",
];
const timeless = new Set(["stories", "moderation", "reports"]);
const number = (value) => typeof value === "number" && Number.isFinite(value);
const dashboardNumber = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const fmt = (value, unit = "") =>
  number(value)
    ? `${dashboardNumber.format(value)}${unit ? ` ${unit}` : ""}`
    : "—";
const dateLabel = (date) =>
  typeof date === "string"
    ? date.slice(0, 10).split("-").reverse().join("/")
    : "—";
const series = (...items) => items.map(([key, label]) => ({ key, label }));
const list = (items) => (Array.isArray(items) ? items : undefined);
const reportStatus = {
  Pending: "Chờ xử lý",
  Processing: "Đang xem xét",
  Resolve: "Đã giải quyết",
  Dismissed: "Đã bác bỏ",
  0: "Chờ xử lý",
  1: "Đang xem xét",
  2: "Đã giải quyết",
  3: "Đã bác bỏ",
};
const targetType = {
  Character: "Nhân vật",
  Story: "Truyện",
  Content: "Nội dung",
  0: "Nhân vật",
  1: "Truyện",
  2: "Nội dung",
};
const quickLinks = [
  ["/admin/users", "Người dùng"],
  ["/admin/subscription-plans", "Gói sử dụng"],
  ["/admin/credit-costs", "Chi phí credit"],
  ["/admin/reports", "Báo cáo nội dung"],
  ["/admin/moderation?section=keywords", "Từ khóa hạn chế"],
  ["/admin/moderation?section=themes", "Chủ đề cấm"],
];

function presetRange(preset) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const from = new Date(`${today}T00:00:00Z`);
  if (preset === "6m") {
    from.setUTCDate(1);
    from.setUTCMonth(from.getUTCMonth() - 5);
  } else from.setUTCDate(from.getUTCDate() - (preset === "7" ? 6 : 29));
  return {
    fromDate: from.toISOString().slice(0, 10),
    toDate: today,
    groupBy: preset === "6m" ? "month" : "day",
  };
}
function scope(data, filter) {
  return `${dateLabel(data?.fromDate ?? filter.fromDate)} – ${dateLabel(data?.toDate ?? filter.toDate)}`;
}
function validRate(row, rate, denominator) {
  return number(row?.[denominator]) &&
    row[denominator] > 0 &&
    number(row?.[rate]) &&
    row[rate] >= 0 &&
    row[rate] <= 100
    ? row[rate]
    : null;
}

// Compare only values returned together in a single response.
function breakdownWarning(rows, key, total) {
  if (!rows) return null;
  if (!number(total)) {
    if (!rows.some((row) => number(row[key]))) return null;
    return "Chưa có tổng trong kỳ để đối chiếu số liệu.";
  }
  const values = rows.map((row) => row[key]);
  if (!values.some(number) && total === 0) return null;
  if (values.some((value) => !number(value) || value < 0))
    return "Chưa đủ số liệu để đối chiếu với tổng trong kỳ.";
  const sum = values.reduce((acc, value) => acc + value, 0);
  return Math.abs(sum - total) > Number.EPSILON * Math.max(sum, total, 1) * values.length
    ? "Số liệu chi tiết chưa khớp với tổng trong kỳ. Hãy làm mới nhóm này để kiểm tra lại."
    : null;
}

function Metric({ label, value, unit, note, to, change }) {
  const content = (
    <>
      <span>{label}</span>
      <div className="ao-metric-value">
        <strong>{fmt(value, unit)}</strong>
        {number(change) && (
          <small
            className={`ao-metric-change ${change > 0 ? "positive" : change < 0 ? "negative" : "neutral"}`}
          >
            {change > 0 ? "+" : ""}
            {fmt(change)}%
          </small>
        )}
      </div>
      {note && <small>{note}</small>}
    </>
  );
  return to ? (
    <Link className="ao-metric" to={to}>
      {content}
    </Link>
  ) : (
    <div className="ao-metric">{content}</div>
  );
}
function Group({ title, query, children, label }) {
  return (
    <section
      className="ao-section"
      aria-label={title}
      aria-busy={query.isFetching}
    >
      <header className="ao-section-heading">
        <div>
          <h2>{title}</h2>
          {label && <p>{label}</p>}
        </div>
        <div className="ao-update">
          <button
            className="workspace-button workspace-button-quiet"
            type="button"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
            aria-label={`${query.isError ? "Thử lại" : "Làm mới"} ${title}`}
          >
            <ArrowClockwise size={16} aria-hidden="true" />{" "}
            {query.isError ? "Thử lại" : "Làm mới"}
          </button>
        </div>
      </header>
      {query.isError && (
        <p className="ao-error" role="alert">
          Không tải được {title.toLowerCase()}. {query.error?.message}{" "}
          {query.data && "Đang hiển thị bản đã tải trước đó."}
        </p>
      )}
      {query.isPending ? (
        <div className="ao-loading" role="status">
          Đang tải {title.toLowerCase()}…
        </div>
      ) : query.data ? (
        children
      ) : (
        <p className="ao-empty">Dữ liệu chưa khả dụng. Vui lòng thử lại.</p>
      )}
    </section>
  );
}

// SVG/CSS, following the existing dashboard's inline chart approach. No synthetic buckets.
function Chart({
  title,
  rows,
  category = "period",
  lines,
  unit,
  temporal = false,
  pie = false,
  warning,
  emptyPieMessage = "Không có lượt mua theo gói trong khoảng thời gian này.",
}) {
  const [active, setActive] = useState(null);
  const data = warning ? undefined : list(rows);
  const values =
    data?.flatMap((row) => lines.map(({ key }) => row[key]).filter(number)) ??
    [];
  const max = unit === "%" ? 100 : Math.max(...values, 1);
  const pieEntries =
    pie && data && lines.length
      ? data.filter(
          (row) => number(row[lines[0].key]) && row[lines[0].key] >= 0,
        )
      : [];
  const pieRows = pieEntries.filter((row) => row[lines[0].key] > 0);
  const pieTotal = pieRows.reduce((total, row) => total + row[lines[0].key], 0);
  let previousValue = 0;
  const pieSlices = [];
  for (const [index, row] of pieEntries.entries()) {
    const value = row[lines[0].key];
    if (!value) continue;
    const sweep = (value / pieTotal) * Math.PI * 2;
    const startAngle = -Math.PI / 2 + (previousValue / pieTotal) * Math.PI * 2;
    previousValue += value;
    const endAngle = startAngle + sweep;
    const startX = 120 + 108 * Math.cos(startAngle);
    const startY = 120 + 108 * Math.sin(startAngle);
    const endX = 120 + 108 * Math.cos(endAngle);
    const endY = 120 + 108 * Math.sin(endAngle);
    const path =
      pieRows.length === 1
        ? null
        : `M 120 120 L ${startX} ${startY} A 108 108 0 ${sweep > Math.PI ? 1 : 0} 1 ${endX} ${endY} Z`;
    pieSlices.push({
      row,
      index,
      value,
      path,
      percentage: new Intl.NumberFormat("vi-VN", {
        maximumFractionDigits: 1,
      }).format((value / pieTotal) * 100),
    });
  }
  const pieLegend = pieEntries.map((row, index) => {
    const value = row[lines[0].key];
    return {
      row,
      index,
      value,
      percentage: new Intl.NumberFormat("vi-VN", {
        maximumFractionDigits: 1,
      }).format(pieTotal ? (value / pieTotal) * 100 : 0),
    };
  });
  const compactTemporal = temporal && (data?.length ?? 0) <= 4;
  const width = Math.max(404, (data?.length ?? 0) * 76 + 100);
  const plotWidth = width - 100;
  const step = plotWidth / Math.max(data?.length ?? 0, 1);
  const tooltip =
    active && `${active.name} · ${active.label}: ${fmt(active.value, unit)}`;
  const showTooltip = (event, row, line) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const pointerX = event.clientX || bounds.left + bounds.width / 2;
    const pointerY = event.clientY || bounds.top + bounds.height / 2;
    const left = Math.max(8, Math.min(pointerX + 14, window.innerWidth - 288));
    const top =
      pointerY + 64 < window.innerHeight
        ? pointerY + 14
        : Math.max(8, pointerY - 56);
    setActive({
      name: row[category],
      label: line.label,
      value: row[line.key],
      left,
      top,
    });
  };
  return (
    <article className="ao-chart" aria-label={title}>
      <h3>{title}</h3>
      {!pie && (
        <div className="ao-legend">
          {lines.map((line, index) => (
            <span key={line.key}>
              <i className={`ao-color-${index % 4}`} aria-hidden="true" />
              {index + 1}. {line.label}
            </span>
          ))}
        </div>
      )}
      {warning ? (
        <p className="ao-error" role="alert">{warning}</p>
      ) : !data ? (
        <p className="ao-empty">Chưa có dữ liệu cho biểu đồ này.</p>
      ) : !data.length ? (
        <p className="ao-empty">Không có dữ liệu trong phạm vi này.</p>
      ) : pie ? (
        pieSlices.length ? (
          <div className="ao-pie-layout">
            <svg
              className="ao-pie-chart"
              viewBox="0 0 240 240"
              role="img"
              aria-label={`${title}: ${pieLegend.map(({ row, percentage }) => `${row[category] || "—"} ${percentage}%`).join(", ")}`}
            >
              <title>{title}</title>
              {pieSlices.map(({ row, index, value, path, percentage }) =>
                path ? (
                  <path
                    key={`${row[category]}-${index}`}
                    d={path}
                    className={`ao-pie-slice ao-color-${index % 4}`}
                  >
                    <title>{`${row[category] || "—"}: ${fmt(value, unit)} (${percentage}%)`}</title>
                  </path>
                ) : (
                  <circle
                    key={`${row[category]}-${index}`}
                    cx="120"
                    cy="120"
                    r="108"
                    className={`ao-pie-slice ao-color-${index % 4}`}
                  >
                    <title>{`${row[category] || "—"}: ${fmt(value, unit)} (${percentage}%)`}</title>
                  </circle>
                ),
              )}
            </svg>
            <ul className="ao-pie-legend">
              {pieLegend.map(({ row, index, value, percentage }) => (
                <li key={`${row[category]}-${index}`}>
                  <i className={`ao-color-${index % 4}`} aria-hidden="true" />
                  <span className="ao-pie-entry">
                    <strong>{row[category] || "—"}</strong>
                    <small>
                      {fmt(value, unit)} · {percentage}%
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="ao-empty">
            {pieEntries.length
              ? emptyPieMessage
              : "Các giá trị chưa được cung cấp (—)."}
          </p>
        )
      ) : !values.length ? (
        <p className="ao-empty">Các giá trị chưa được cung cấp (—).</p>
      ) : temporal ? (
        <>
          {tooltip && (
            <div
              className="ao-tooltip"
              role="tooltip"
              style={{ left: active.left, top: active.top }}
            >
              {tooltip}
            </div>
          )}
          <div
            className={`ao-chart-scroll ao-temporal-plot${compactTemporal ? " ao-chart-scroll-fit" : ""}`}
            tabIndex={compactTemporal ? undefined : 0}
            role="region"
            aria-label={
              compactTemporal ? title : `${title}, cuộn ngang để xem các kỳ`
            }
          >
            <svg
              width={compactTemporal ? "100%" : width}
              height="270"
              viewBox={compactTemporal ? `0 0 ${width} 270` : undefined}
              preserveAspectRatio={compactTemporal ? "none" : undefined}
              role="img"
              aria-label={`${title}. Trục ngang: thời gian. Trục dọc: ${unit}.`}
            >
              <text x="8" y="16" className="ao-axis">
                {unit}
              </text>
              {[0, 0.5, 1].map((ratio) => (
                <g key={ratio}>
                  <line
                    x1="74"
                    x2={width - 20}
                    y1={212 - ratio * 170}
                    y2={212 - ratio * 170}
                    className="ao-grid-line"
                  />
                  <text
                    x="68"
                    y={216 - ratio * 170}
                    textAnchor="end"
                    className="ao-axis"
                  >
                    {new Intl.NumberFormat("vi-VN", {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(max * ratio)}
                  </text>
                </g>
              ))}
              {data.map((row, rowIndex) => (
                <g key={`${row[category]}-${rowIndex}`}>
                  {lines.map((line, index) => {
                    const value = row[line.key];
                    if (!number(value)) return null;
                    const barWidth = Math.min(22, (step - 12) / lines.length);
                    const x =
                      74 +
                      rowIndex * step +
                      step / 2 +
                      (index - lines.length / 2) * barWidth;
                    const height = Math.max(0, (value / max) * 170);
                    const description = `${row[category] ?? "—"} · ${index + 1}. ${line.label}: ${fmt(value, unit)}`;
                    return (
                      <g
                        key={line.key}
                        tabIndex={0}
                        aria-label={description}
                        onFocus={(event) => showTooltip(event, row, line)}
                        onBlur={() => setActive(null)}
                        onMouseEnter={(event) => showTooltip(event, row, line)}
                        onMouseMove={(event) => showTooltip(event, row, line)}
                        onMouseLeave={() => setActive(null)}
                      >
                        <rect
                          x={x}
                          y={212 - height}
                          width={barWidth - 2}
                          height={height}
                          className={`ao-color-${index % 4}`}
                        />
                        <text
                          x={x + barWidth / 2 - 1}
                          y={207 - height}
                          textAnchor="middle"
                          className="ao-series-number"
                        >
                          {value === 0 ? "0" : index + 1}
                        </text>
                        <rect
                          x={x}
                          y="28"
                          width={barWidth}
                          height="190"
                          fill="transparent"
                        />
                      </g>
                    );
                  })}
                  <text
                    x={74 + rowIndex * step + step / 2}
                    y="238"
                    textAnchor="middle"
                    className="ao-axis"
                  >
                    {row[category] ?? "—"}
                  </text>
                </g>
              ))}
              <text x={width - 20} y="263" textAnchor="end" className="ao-axis">
                Thời gian →
              </text>
            </svg>
          </div>
          <details className="ao-data">
            <summary>Xem bảng dữ liệu</summary>
            <div tabIndex={0} role="region" aria-label={title + " theo kỳ"}>
              <table aria-label={title}>
                <thead><tr><th scope="col">Kỳ</th>{lines.map(line => <th key={line.key} scope="col">{line.label} ({unit})</th>)}</tr></thead>
                <tbody>{data.map((row, index) => <tr key={index}>
                  <th scope="row">{row[category] ?? "—"}</th>
                  {lines.map(line => <td key={line.key}>{number(row[line.key]) ? fmt(row[line.key]) : "—"}</td>)}
                </tr>)}</tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <div
          className="ao-horizontal"
          aria-label={`Trục ngang: ${unit}; trục dọc: danh mục`}
        >
          {data.map((row, rowIndex) => (
            <div className="ao-bar-row" key={`${row[category]}-${rowIndex}`}>
              <strong>{row[category] || "—"}</strong>
              {lines.map((line, index) => (
                <div
                  className="ao-bar-detail"
                  key={line.key}
                  title={`${line.label}: ${fmt(row[line.key], unit)}`}
                >
                  <span>
                    {lines.length > 1
                      ? `${index + 1}. ${line.label}`
                      : line.label}
                  </span>
                  <b>{fmt(row[line.key], unit)}</b>
                  <div className="ao-bar-track">
                    <i
                      className={`ao-color-${index % 4}`}
                      style={{
                        width: number(row[line.key])
                          ? `${Math.max(0, (row[line.key] / max) * 100)}%`
                          : "0%",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [preset, setPreset] = useState("30");
  const [filter, setFilter] = useState(() => presetRange("30"));
  useEffect(() => {
    const updateRange = () => {
      const next = presetRange(preset);
      if (next.toDate !== filter.toDate) setFilter(next);
    };
    const onVisible = () => {
      if (!document.hidden) updateRange();
    };
    // The API uses calendar dates in Vietnam, regardless of the browser zone.
    const midnight = Date.parse(filter.toDate + "T00:00:00+07:00") + 86400000;
    const timer = window.setTimeout(updateRange, Math.max(0, midnight - Date.now()));
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", updateRange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", updateRange);
    };
  }, [filter.toDate, preset]);

  const queries = useQueries({
    queries: sections.map((section) => ({
      queryKey: [
        ...queryKeys.adminOverview(user.id),
        section === "stories" ? "stories-mixed-analytics-v1" : section,
        ...(timeless.has(section) ? [] : [filter]),
      ],
      queryFn: ({ signal }) =>
        section === "reports"
          ? adminDashboardService.getReports({ signal })
          : section === "stories"
            ? adminDashboardService.getStoryAnalytics({ signal })
          : adminDashboardService.get(section, { ...filter, signal }),
      staleTime: 30_000,
      retry: false,
    })),
  });
  const q = Object.fromEntries(
    sections.map((key, index) => [key, queries[index]]),
  );
  const d = Object.fromEntries(sections.map((key) => [key, q[key].data ?? {}]));
  const revenuePlans = list(d.revenue.revenueByPlan)?.filter(
    (plan) =>
      plan.totalRevenue > 0 ||
      plan.transactionsCount > 0 ||
      (plan.planPrice !== 0 &&
        String(plan.planCode ?? "").trim().toLowerCase() !== "free" &&
        String(plan.planName ?? "").trim().toLowerCase() !== "free" &&
        plan.subscriptionPlanId !== "66666666-6666-6666-6666-666666666666"),
  );
  const paidPlans = list(d.subscriptions.planBreakdown)?.filter(
    (plan) =>
      number(plan.price) &&
      plan.price > 0 &&
      plan.subscriptionPlanId !== "66666666-6666-6666-6666-666666666666",
  );
  const { newPurchasesInPeriod, renewalsInPeriod } = d.subscriptions;
  const purchaseTotal = number(newPurchasesInPeriod) && number(renewalsInPeriod)
    ? newPurchasesInPeriod + renewalsInPeriod
    : null;
  const purchasePlans = paidPlans?.map((plan) => ({
    ...plan,
    totalPurchases:
      number(plan.newPurchasesCount) && number(plan.renewalsCount)
        ? plan.newPurchasesCount + plan.renewalsCount
        : null,
  }));
  const reading = list(d.reading.readingByTime)?.map((row) => ({
    ...row,
    completionRatePercentage: validRate(
      row,
      "completionRatePercentage",
      "totalSessions",
    ),
    quizAccuracyPercentage: validRate(
      row,
      "quizAccuracyPercentage",
      "totalQuizAnswers",
    ),
  }));
  const topicReadRanking = list(d.stories.storiesByTheme)
    ?.filter((row) => number(row?.publishedStoryReadingSessionsCount) && row.publishedStoryReadingSessionsCount > 0)
    .slice()
    .sort((a, b) => {
      const aReads = number(a?.publishedStoryReadingSessionsCount)
        ? a.publishedStoryReadingSessionsCount
        : -1;
      const bReads = number(b?.publishedStoryReadingSessionsCount)
        ? b.publishedStoryReadingSessionsCount
        : -1;
      return bReads - aReads || String(a?.themeNameVi ?? "").localeCompare(String(b?.themeNameVi ?? ""));
    });
  const personalizedThemeRanking = list(d.stories.storiesByTheme)
    ?.filter((row) => number(row?.personalizedStoriesCount) && row.personalizedStoriesCount > 0)
    .slice()
    .sort((a, b) => {
      const aCount = number(a?.personalizedStoriesCount) ? a.personalizedStoriesCount : -1;
      const bCount = number(b?.personalizedStoriesCount) ? b.personalizedStoriesCount : -1;
      return bCount - aCount || String(a?.themeNameVi ?? "").localeCompare(String(b?.themeNameVi ?? ""));
    });
  const queue = Array.isArray(q.reports.data)
    ? q.reports.data
        .filter((row) =>
          [0, 1, "Pending", "Processing", "0", "1"].includes(row.status),
        )
        .sort(
          (a, b) =>
            (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
        )
        .slice(0, 10)
    : [];
  const changePreset = (value) => {
    setPreset(value);
    setFilter(presetRange(value));
  };
  const presetLabel = { 7: "7 ngày", 30: "30 ngày", "6m": "6 tháng" }[preset];
  return (
    <div className="workspace-dashboard ao-dashboard">
      <header className="ao-heading">
        <div>
          <h1>Tổng quan</h1>
        </div>
        <div className="ao-heading-actions">
          <div className="ao-period-control">
            <select
              className="ao-period-select"
              aria-label="Khoảng thời gian"
              value={preset}
              onChange={(event) => changePreset(event.target.value)}
            >
              <option value="7">7 ngày</option>
              <option value="30">30 ngày</option>
              <option value="6m">6 tháng</option>
            </select>
            <span className="ao-period-value" aria-hidden="true">
              {presetLabel}
            </span>
          </div>
          <button
            className="workspace-button workspace-button-quiet"
            type="button"
            disabled={queries.some((query) => query.isFetching)}
            onClick={() => queries.forEach((query) => query.refetch())}
          >
            <ArrowClockwise size={18} /> Làm mới
          </button>
        </div>
      </header>
      <Group
        title="Chỉ số trọng tâm"
        query={q.overview}
        label={scope(d.overview, filter)}
      >
        <div className="ao-kpis">
          {[
            ["revenue", "Doanh thu trong kỳ", "VND"],
            ["parentsCount", "Phụ huynh mới", "người"],
            ["readingSessionsCount", "Lượt đọc trong kỳ", "lượt"],
            ["creditsUsed", "Credit đã dùng", "credit"],
          ].map(([key, label, unit]) => {
            const metric = d.overview[key];
            const growth =
              number(metric?.currentPeriod) &&
              number(metric?.previousPeriod) &&
              metric.previousPeriod > 0
                ? ((metric.currentPeriod - metric.previousPeriod) /
                    metric.previousPeriod) *
                  100
                : null;
            return (
              <Metric
                key={key}
                label={label}
                value={metric?.currentPeriod}
                unit={unit}
                change={growth}
                note={`Toàn thời gian: ${fmt(metric?.totalAllTime, unit)}`}
              />
            );
          })}
        </div>
      </Group>
      <Group
        title="Kinh doanh"
        query={q.revenue}
      >
        <div className="ao-metrics ao-metrics-centered">
          <Metric label="Doanh thu" value={d.revenue.totalRevenue} unit="VND" />
          <Metric
            label="Giao dịch thành công"
            value={d.revenue.totalSuccessfulTransactions}
            unit="lượt"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Doanh thu theo thời gian"
            warning={breakdownWarning(list(d.revenue.revenueByTime), "revenue", d.revenue.totalRevenue)}
            temporal
            rows={d.revenue.revenueByTime}
            lines={series(["revenue", "Doanh thu"])}
            unit="VND"
          />
          <Chart
            title="Cơ cấu doanh thu theo gói"
            warning={breakdownWarning(revenuePlans, "totalRevenue", d.revenue.totalRevenue)}
            rows={revenuePlans}
            category="planName"
            lines={series(["totalRevenue", "Doanh thu"])}
            unit="VND"
            pie
          />
        </div>
        <Chart
          title="Giao dịch mua theo gói"
          warning={breakdownWarning(revenuePlans, "transactionsCount", d.revenue.totalSuccessfulTransactions)}
          rows={revenuePlans}
          category="planName"
          lines={series(["transactionsCount", "Giao dịch mua"])}
          unit="lượt"
        />
      </Group>
      <Group title="Người dùng" query={q.users}>
        <div className="ao-metrics">
          <Metric
            label="Tổng người dùng"
            value={d.users.totalUsers}
            unit="người"
            to="/admin/users"
          />
          <Metric label="Phụ huynh" value={d.users.totalParents} unit="người" />
          <Metric
            label="Hồ sơ trẻ"
            value={d.users.totalChildren}
            unit="hồ sơ"
          />
        </div>
        <div className="ao-charts ao-charts-single">
          <Chart
            title="Phụ huynh và trẻ mới"
            temporal
            rows={d.users.activityByTime}
            lines={series(
              ["newParentsCount", "Phụ huynh mới"],
              ["newChildrenCount", "Hồ sơ trẻ mới"],
            )}
            unit="người / hồ sơ"
          />
        </div>
      </Group>
      <Group
        title="Gói sử dụng"
        query={q.subscriptions}
      >
        <div className="ao-metrics">
          <Metric
            label="Phụ huynh dùng gói trả phí"
            value={d.subscriptions.totalActivePaidSubscriptions}
            unit="người"
            to="/admin/subscription-plans"
          />
          <Metric
            label="Mua mới"
            value={d.subscriptions.newPurchasesInPeriod}
            unit="lượt"
          />
          <Metric
            label="Gia hạn"
            value={d.subscriptions.renewalsInPeriod}
            unit="lượt"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Thống kê gói sử dụng"
            warning={breakdownWarning(purchasePlans, "totalPurchases", purchaseTotal)}
            rows={purchasePlans}
            category="planName"
            lines={series(["totalPurchases", "Lượt mua"])}
            unit="lượt mua"
            pie
          />
          <Chart
            title="Số lượt mua"
            rows={paidPlans}
            category="planName"
            lines={series(
              ["newPurchasesCount", "Mua mới"],
              ["renewalsCount", "Gia hạn"],
            )}
            unit="lượt"
          />
        </div>
      </Group>
      <Group title="Truyện" query={q.stories} label="Số liệu tổng hợp toàn hệ thống">
        <div className="ao-metrics">
          <Metric
            label="Truyện đã xuất bản"
            value={d.stories.publishedStoryTemplates}
            unit="truyện"
          />
          <Metric
            label="Truyện cá nhân hóa"
            value={d.stories.totalPersonalizedStories}
            unit="truyện"
            note="Tổng hệ thống, mọi trạng thái truyện"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Chủ đề có nhiều lượt đọc nhất · truyện đã xuất bản"
            rows={topicReadRanking}
            category="themeNameVi"
            lines={series(["publishedStoryReadingSessionsCount", "Lượt đọc"])}
            unit="lượt đọc"
          />
          <Chart
            title="Kiểm soát trạng thái nội dung"
            rows={[
              { label: "Tổng truyện đã tạo", count: d.stories.totalStoryTemplates },
              { label: "Đã xuất bản", count: d.stories.publishedStoryTemplates },
              { label: "Nháp + chờ duyệt", count: d.stories.draftOrPendingStoryTemplates },
              { label: "Ngừng hoạt động + lưu trữ", count: d.stories.inactiveStoryTemplates },
            ]}
            category="label"
            lines={series(["count", "Số truyện"])}
            unit="truyện"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Top truyện đã xuất bản theo lượt đọc"
            rows={d.stories.mostReadPublishedStories}
            category="title"
            lines={series(["totalReadingSessions", "Lượt đọc"])}
            unit="lượt đọc"
          />
          <Chart
            title="Top chủ đề theo số truyện cá nhân hóa · mọi trạng thái"
            rows={personalizedThemeRanking}
            category="themeNameVi"
            lines={series(["personalizedStoriesCount", "Truyện cá nhân hóa"])}
            unit="truyện"
          />
        </div>
      </Group>
      <Group
        title="Hoạt động đọc và quiz"
        query={q.reading}
      >
        <div className="ao-metrics">
          <Metric
            label="Lượt đọc"
            value={d.reading.totalReadingSessions}
            unit="lượt"
          />
          <Metric
            label="Thời gian đọc"
            value={d.reading.totalReadDurationMinutes}
            unit="phút"
          />
          <Metric
            label="Hoàn thành đọc"
            value={validRate(
              d.reading,
              "completionRatePercentage",
              "totalReadingSessions",
            )}
            unit="%"
          />
          <Metric
            label="Độ chính xác quiz"
            value={validRate(
              d.reading,
              "quizAccuracyPercentage",
              "totalQuizAnswers",
            )}
            unit="%"
          />
        </div>
        <div className="ao-charts ao-charts-even">
          <Chart
            title="Lượt đọc theo thời gian"
            temporal
            rows={reading}
            lines={series(
              ["totalSessions", "Lượt đọc"],
              ["completedSessions", "Hoàn thành"],
            )}
            unit="lượt"
          />
          <Chart
            title="Tỷ lệ hoàn thành và độ chính xác quiz"
            temporal
            rows={reading}
            lines={series(
              ["completionRatePercentage", "Hoàn thành đọc"],
              ["quizAccuracyPercentage", "Độ chính xác quiz"],
            )}
            unit="%"
          />
        </div>
      </Group>
      <Group
        title="AI và credit"
        query={q.aiCredits}
      >
        <div className="ao-metrics">
          <Metric
            label="Credit đã dùng"
            value={d.aiCredits.totalCreditsUsed}
            unit="credit"
          />
          <Metric
            label="Credit đã cấp"
            value={d.aiCredits.totalCreditsGranted}
            unit="credit"
          />
          <Metric
            label="Credit hoàn lại"
            value={d.aiCredits.totalCreditsRefunded}
            unit="credit"
          />
          <Metric
            label="Token AI"
            value={d.aiCredits.totalAiTokensUsed}
            unit="token"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Credit sử dụng theo thời gian"
            warning={breakdownWarning(
              list(d.aiCredits.aiCreditsByTime),
              "creditsUsed",
              d.aiCredits.totalCreditsUsed,
            )}
            temporal
            rows={d.aiCredits.aiCreditsByTime}
            lines={series(["creditsUsed", "Credit sử dụng"])}
            unit="credit"
          />
          <Chart
            title="Credit sử dụng theo tính năng"
            warning={breakdownWarning(
              list(d.aiCredits.creditsByFeature),
              "totalCreditsUsed",
              d.aiCredits.totalCreditsUsed,
            )}
            emptyPieMessage="Chưa sử dụng credit trong kỳ này."
            rows={d.aiCredits.creditsByFeature}
            category="featureNameVi"
            lines={series(["totalCreditsUsed", "Credit sử dụng"])}
            unit="credit"
            pie
          />
        </div>
        <div className="ao-charts ao-charts-single">
          <Chart
            title="Số lượt tạo nhân vật theo thời gian"
            warning={breakdownWarning(
              list(d.aiCredits.aiCreditsByTime),
              "successfulAiGenerations",
              d.aiCredits.successfulAiCharacterGenerations,
            )}
            temporal
            rows={d.aiCredits.aiCreditsByTime}
            lines={series(["successfulAiGenerations", "Thành công"])}
            unit="lượt"
          />
        </div>
      </Group>
      <Group title="Kiểm duyệt" query={q.moderation}>
        <div className="ao-metrics">
          <Metric
            label="Báo cáo chờ xử lý"
            value={d.moderation.pendingReportsCount}
            to="/admin/reports?status=0"
          />
          <Metric
            label="Báo cáo đang xem xét"
            value={d.moderation.processingReportsCount}
            to="/admin/reports?status=1"
          />
          <Metric
            label="Nhân vật chờ duyệt"
            value={d.moderation.totalPendingCharactersApprovalCount}
          />
          <Metric
            label="Từ khóa cần xử lý"
            value={d.moderation.pendingRestrictedKeywordsCount}
            to="/admin/moderation?section=keywords"
          />
          <Metric
            label="Chủ đề cấm cần xử lý"
            value={d.moderation.pendingProhibitedThemesCount}
            to="/admin/moderation?section=themes"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Báo cáo theo trạng thái"
            rows={list(d.moderation.reportsByStatus)?.map((row) => ({
              ...row,
              label: reportStatus[row.status] ?? row.status,
            }))}
            category="label"
            lines={series(["count", "Báo cáo"])}
            unit="báo cáo"
          />
          <Chart
            title="Báo cáo theo đối tượng"
            rows={list(d.moderation.reportsByTargetType)?.map((row) => ({
              ...row,
              label: targetType[row.targetType] ?? row.targetType,
            }))}
            category="label"
            lines={series(["count", "Báo cáo"])}
            unit="báo cáo"
          />
        </div>
      </Group>
      <Group
        title="Hàng chờ báo cáo"
        query={q.reports}
      >
        {queue.length ? (
          <ul className="ao-queue">
            {queue.map((row, index) => (
              <li key={row.id ?? index}>
                <div className="ao-queue-copy">
                  <div className="ao-queue-meta">
                    <span
                      className={`ao-queue-status ${[0, "Pending", "0"].includes(row.status) ? "pending" : "processing"}`}
                    >
                      {reportStatus[row.status] ?? "—"}
                    </span>
                    <span>{targetType[row.targetType] ?? "—"}</span>
                    <time dateTime={row.createdAt || undefined}>
                      {dateLabel(row.createdAt)}
                    </time>
                  </div>
                  <strong>{row.reason || "Chưa có lý do"}</strong>
                </div>
                {row.id && (
                  <Link className="ao-queue-link" to={`/admin/reports/${row.id}`}>
                    Xem báo cáo <span aria-hidden="true">→</span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="ao-empty">
            Không có báo cáo chờ xử lý hoặc đang xem xét.
          </p>
        )}
        <div className="ao-queue-footer">
          {queue.length > 0 && (
            <small>Đang hiển thị {queue.length} báo cáo cần xử lý</small>
          )}
          <Link className="workspace-button workspace-button-quiet" to="/admin/reports">
            Mở hàng đợi báo cáo →
          </Link>
        </div>
      </Group>
      <nav className="ao-links" aria-label="Truy cập nhanh">
        {quickLinks.map(([to, label]) => (
          <Link key={to} to={to}>
            {label} <span aria-hidden="true">↗</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
