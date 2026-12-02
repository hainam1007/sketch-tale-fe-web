import { useState } from "react";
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
const allTime = "Toàn thời gian · không áp dụng bộ lọc ngày";
const present = "Hiện tại · không áp dụng bộ lọc ngày";
const number = (value) => typeof value === "number" && Number.isFinite(value);
const fmt = (value, unit = "") =>
  number(value)
    ? `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(value)}${unit ? ` ${unit}` : ""}`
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
  return `${dateLabel(data?.fromDate ?? filter.fromDate)} – ${dateLabel(data?.toDate ?? filter.toDate)} · theo ${(data?.groupBy ?? filter.groupBy) === "month" ? "tháng" : "ngày"}`;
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

function Metric({ label, value, unit, note, to }) {
  const content = (
    <>
      <span>{label}</span>
      <strong>{fmt(value, unit)}</strong>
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
          <span>
            {query.isFetching
              ? "Đang tải…"
              : query.dataUpdatedAt
                ? `Đã tải ${new Date(query.dataUpdatedAt).toLocaleString("vi-VN")}`
                : "Chưa có bản cập nhật"}
          </span>
          <button
            type="button"
            className="workspace-button workspace-button-quiet"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
            aria-label={`Thử lại ${title}`}
          >
            <ArrowClockwise size={16} /> {query.isError ? "Thử lại" : "Làm mới"}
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
  period,
  temporal = false,
}) {
  const [active, setActive] = useState(null);
  const data = list(rows);
  const values =
    data?.flatMap((row) => lines.map(({ key }) => row[key]).filter(number)) ??
    [];
  const max = unit === "%" ? 100 : Math.max(...values, 1);
  const width = Math.max(580, (data?.length ?? 0) * 76 + 100);
  const plotWidth = width - 100;
  const step = plotWidth / Math.max(data?.length ?? 0, 1);
  const tooltip =
    active && `${active.name} · ${active.label}: ${fmt(active.value, unit)}`;
  return (
    <article className="ao-chart" aria-label={title}>
      <h3>{title}</h3>
      <p className="ao-scope">{period}</p>
      <div className="ao-legend">
        {lines.map((line, index) => (
          <span key={line.key}>
            <i className={`ao-color-${index % 4}`} aria-hidden="true" />
            {index + 1}. {line.label}
          </span>
        ))}
      </div>
      {!data ? (
        <p className="ao-empty">Chưa có dữ liệu cho biểu đồ này.</p>
      ) : !data.length ? (
        <p className="ao-empty">Không có dữ liệu trong phạm vi này.</p>
      ) : !values.length ? (
        <p className="ao-empty">Các giá trị chưa được cung cấp (—).</p>
      ) : temporal ? (
        <>
          <p className="ao-tooltip" aria-live="polite">
            {tooltip ||
              `Đơn vị: ${unit}. Di chuột hoặc dùng Tab vào điểm dữ liệu để xem chi tiết.`}
          </p>
          <div
            className="ao-chart-scroll"
            tabIndex={0}
            role="region"
            aria-label={`${title}, cuộn ngang để xem các kỳ`}
          >
            <svg
              width={width}
              height="270"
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
                        onFocus={() =>
                          setActive({
                            name: row[category],
                            label: line.label,
                            value,
                          })
                        }
                        onBlur={() => setActive(null)}
                        onMouseEnter={() =>
                          setActive({
                            name: row[category],
                            label: line.label,
                            value,
                          })
                        }
                        onMouseLeave={() => setActive(null)}
                      >
                        <title>{description}</title>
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
          <p className="ao-chart-note">
            Chỉ hiển thị các kỳ API trả về; kỳ vắng không được tự điền 0. Cuộn
            ngang để xem thêm.
          </p>
        </>
      ) : (
        <div
          className="ao-horizontal"
          aria-label={`Trục ngang: ${unit}; trục dọc: danh mục`}
        >
          <p className="ao-axis-caption">Danh mục / {unit} →</p>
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
      {!!data?.length && (
        <details className="ao-data">
          <summary>Xem bảng dữ liệu</summary>
          <div className="ao-chart-scroll">
            <table>
              <caption>
                {title} · {period}
              </caption>
              <thead>
                <tr>
                  <th>{temporal ? "Kỳ" : "Danh mục"}</th>
                  {lines.map((line) => (
                    <th key={line.key}>
                      {line.label} ({unit})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, index) => (
                  <tr key={index}>
                    <th>{row[category] ?? "—"}</th>
                    {lines.map((line) => (
                      <td key={line.key}>{fmt(row[line.key])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </article>
  );
}

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [preset, setPreset] = useState("30");
  const [filter, setFilter] = useState(() => presetRange("30"));
  const [draft, setDraft] = useState(filter);
  const queries = useQueries({
    queries: sections.map((section) => ({
      queryKey: [
        ...queryKeys.adminOverview(user.id),
        section,
        ...(timeless.has(section) ? [] : [filter]),
      ],
      queryFn: ({ signal }) =>
        section === "reports"
          ? adminDashboardService.getReports({ signal })
          : adminDashboardService.get(section, { ...filter, signal }),
      staleTime: 30_000,
      retry: false,
    })),
  });
  const q = Object.fromEntries(
    sections.map((key, index) => [key, queries[index]]),
  );
  const d = Object.fromEntries(sections.map((key) => [key, q[key].data ?? {}]));
  const selectedScope = scope(null, filter);
  const paidPlans = list(d.subscriptions.planBreakdown)?.filter(
    (plan) =>
      number(plan.price) &&
      plan.price > 0 &&
      plan.subscriptionPlanId !== "66666666-6666-6666-6666-666666666666",
  );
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
  const invalidRange =
    !draft.fromDate || !draft.toDate || draft.fromDate > draft.toDate;
  const changePreset = (value) => {
    setPreset(value);
    if (value !== "custom") {
      const next = presetRange(value);
      setFilter(next);
      setDraft(next);
    }
  };
  return (
    <div className="workspace-dashboard ao-dashboard">
      <header className="ao-heading">
        <div>
          <p className="workspace-eyebrow">ADMIN / TỔNG QUAN</p>
          <h1>Nhịp vận hành SketchTale</h1>
          <p>Doanh thu, trải nghiệm đọc và những việc cần xử lý.</p>
        </div>
        <button
          className="workspace-button workspace-button-quiet"
          type="button"
          disabled={queries.some((query) => query.isFetching)}
          onClick={() => queries.forEach((query) => query.refetch())}
        >
          <ArrowClockwise size={18} /> Làm mới tất cả
        </button>
      </header>
      <div className="ao-filters">
        <div className="ao-presets" role="group" aria-label="Khoảng thời gian">
          {[
            ["7", "7 ngày"],
            ["30", "30 ngày"],
            ["6m", "6 tháng"],
            ["custom", "Tùy chỉnh"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={preset === value}
              onClick={() => changePreset(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <p>{selectedScope}</p>
        {preset === "custom" && (
          <form
            className="ao-custom"
            onSubmit={(event) => {
              event.preventDefault();
              if (!invalidRange) setFilter({ ...draft });
            }}
          >
            <label>
              Từ ngày
              <input
                type="date"
                required
                value={draft.fromDate}
                onChange={(event) =>
                  setDraft({ ...draft, fromDate: event.target.value })
                }
              />
            </label>
            <label>
              Đến ngày
              <input
                type="date"
                required
                min={draft.fromDate}
                value={draft.toDate}
                onChange={(event) =>
                  setDraft({ ...draft, toDate: event.target.value })
                }
              />
            </label>
            <label>
              Gom nhóm
              <select
                value={draft.groupBy}
                onChange={(event) =>
                  setDraft({ ...draft, groupBy: event.target.value })
                }
              >
                <option value="day">Theo ngày</option>
                <option value="month">Theo tháng</option>
              </select>
            </label>
            <button className="workspace-button" disabled={invalidRange}>
              Áp dụng
            </button>
            {invalidRange && (
              <p role="status">
                Chọn ngày hợp lệ; ngày kết thúc không trước ngày bắt đầu.
              </p>
            )}
          </form>
        )}
        <small>
          Ngày được gửi theo lịch Việt Nam. BE hiện xử lý biên ngày UTC; các chỉ
          số hiện tại/toàn thời gian được ghi nhãn riêng.
        </small>
      </div>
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
                note={`${number(growth) ? `${growth > 0 ? "+" : ""}${fmt(growth, "%")} so với kỳ trước` : "Chưa đủ cơ sở so sánh kỳ trước"} · Toàn thời gian: ${fmt(metric?.totalAllTime, unit)}`}
              />
            );
          })}
        </div>
      </Group>
      <Group
        title="Kinh doanh"
        query={q.revenue}
        label={scope(d.revenue, filter)}
      >
        <div className="ao-metrics">
          <Metric label="Doanh thu" value={d.revenue.totalRevenue} unit="VND" />
          <Metric
            label="Giao dịch thành công"
            value={d.revenue.totalSuccessfulTransactions}
            unit="lượt"
          />
          <Metric
            label="Phụ huynh thanh toán"
            value={d.revenue.totalPayingParents}
            unit="người"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Doanh thu theo thời gian"
            temporal
            rows={d.revenue.revenueByTime}
            lines={series(["revenue", "Doanh thu"])}
            unit="VND"
            period={scope(d.revenue, filter)}
          />
          <Chart
            title="Cơ cấu doanh thu theo gói"
            rows={d.revenue.revenueByPlan}
            category="planName"
            lines={series(["totalRevenue", "Doanh thu"])}
            unit="VND"
            period={scope(d.revenue, filter)}
          />
        </div>
        <Chart
          title="Giao dịch mua theo gói"
          rows={d.revenue.revenueByPlan}
          category="planName"
          lines={series(["transactionsCount", "Giao dịch mua"])}
          unit="lượt"
          period={scope(d.revenue, filter)}
        />
      </Group>
      <Group title="Người dùng" query={q.users} label={scope(d.users, filter)}>
        <div className="ao-metrics">
          <Metric
            label="Tổng người dùng"
            value={d.users.totalUsers}
            unit="người"
            note={allTime}
            to="/admin/users"
          />
          <Metric
            label="Phụ huynh"
            value={d.users.totalParents}
            unit="người"
            note={allTime}
          />
          <Metric
            label="Hồ sơ trẻ"
            value={d.users.totalChildren}
            unit="hồ sơ"
            note={allTime}
          />
          <Metric
            label="Người dùng hoạt động"
            value={d.users.activeUsersInPeriod}
            unit="người"
            note="Trong kỳ chọn"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Phụ huynh và trẻ mới"
            temporal
            rows={d.users.activityByTime}
            lines={series(
              ["newParentsCount", "Phụ huynh mới"],
              ["newChildrenCount", "Hồ sơ trẻ mới"],
            )}
            unit="người / hồ sơ"
            period={scope(d.users, filter)}
          />
          <Chart
            title="Hoạt động người dùng"
            temporal
            rows={d.users.activityByTime}
            lines={series(
              ["activeUsersCount", "Người dùng hoạt động"],
              ["activeChildrenCount", "Trẻ hoạt động"],
            )}
            unit="người"
            period={scope(d.users, filter)}
          />
        </div>
        <p className="ao-note">
          Hoạt động theo cách tính của hệ thống (nhật ký sử dụng, đọc và dữ liệu
          người dùng); không cộng các kỳ để suy ra số người duy nhất.
        </p>
      </Group>
      <Group
        title="Thuê bao"
        query={q.subscriptions}
        label={`${dateLabel(d.subscriptions.fromDate ?? filter.fromDate)} – ${dateLabel(d.subscriptions.toDate ?? filter.toDate)}`}
      >
        <div className="ao-metrics">
          <Metric
            label="Phụ huynh đang dùng gói trả phí"
            value={d.subscriptions.totalActivePaidSubscriptions}
            unit="người"
            note={present}
            to="/admin/subscription-plans"
          />
          <Metric
            label="Mua mới trong kỳ"
            value={d.subscriptions.newPurchasesInPeriod}
            unit="lượt"
          />
          <Metric
            label="Gia hạn trong kỳ"
            value={d.subscriptions.renewalsInPeriod}
            unit="lượt"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Thuê bao trả phí đang hoạt động theo gói"
            rows={paidPlans}
            category="planName"
            lines={series(["currentActiveParentsCount", "Phụ huynh đang dùng"])}
            unit="người"
            period={present}
          />
          <Chart
            title="Mua mới và gia hạn theo gói trả phí"
            rows={paidPlans}
            category="planName"
            lines={series(
              ["newPurchasesCount", "Mua mới"],
              ["renewalsCount", "Gia hạn"],
            )}
            unit="lượt"
            period={`${dateLabel(filter.fromDate)} – ${dateLabel(filter.toDate)} · tổng trong kỳ`}
          />
        </div>
        <p className="ao-note">
          Số đang hoạt động phản ánh gói hiện gán cho hồ sơ phụ huynh. Mua
          mới/gia hạn là lượt đăng ký, không phải lượt giao dịch thanh toán.
        </p>
      </Group>
      <Group title="Nội dung" query={q.stories} label={allTime}>
        <div className="ao-metrics">
          <Metric
            label="Truyện mẫu"
            value={d.stories.totalStoryTemplates}
            unit="truyện"
          />
          <Metric
            label="Truyện đã xuất bản"
            value={d.stories.publishedStoryTemplates}
            unit="truyện"
          />
          <Metric
            label="Truyện cá nhân hóa"
            value={d.stories.totalPersonalizedStories}
            unit="truyện"
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Truyện theo chủ đề"
            rows={d.stories.storiesByTheme}
            category="themeNameVi"
            lines={series(
              ["totalTemplatesCount", "Truyện mẫu"],
              ["publishedTemplatesCount", "Đã xuất bản"],
            )}
            unit="truyện"
            period={allTime}
          />
          <Chart
            title="Trạng thái truyện mẫu"
            rows={[
              ["Đã xuất bản", d.stories.publishedStoryTemplates],
              ["Bản nháp + chờ duyệt", d.stories.draftOrPendingStoryTemplates],
              ["Ngừng hoạt động + lưu trữ", d.stories.inactiveStoryTemplates],
            ].map(([label, count]) => ({ label, count }))}
            category="label"
            lines={series(["count", "Truyện mẫu"])}
            unit="truyện"
            period={allTime}
          />
        </div>
        <Chart
          title="Top 10 truyện được đọc"
          rows={d.stories.mostReadStories}
          category="title"
          lines={series(
            ["totalReadingSessions", "Lượt đọc"],
            ["completedReadingSessions", "Lượt hoàn thành"],
          )}
          unit="lượt"
          period={allTime}
        />
      </Group>
      <Group
        title="Hoạt động đọc và quiz"
        query={q.reading}
        label={scope(d.reading, filter)}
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
        <div className="ao-charts">
          <Chart
            title="Lượt đọc theo thời gian"
            temporal
            rows={reading}
            lines={series(
              ["totalSessions", "Lượt đọc"],
              ["completedSessions", "Hoàn thành"],
            )}
            unit="lượt"
            period={scope(d.reading, filter)}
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
            period={scope(d.reading, filter)}
          />
        </div>
        <p className="ao-note">
          Tỷ lệ hiển thị — khi không có lượt đọc hoặc câu trả lời làm mẫu số.
        </p>
      </Group>
      <Group
        title="AI và credit"
        query={q.aiCredits}
        label={scope(d.aiCredits, filter)}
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
            temporal
            rows={d.aiCredits.aiCreditsByTime}
            lines={series(["creditsUsed", "Credit sử dụng"])}
            unit="credit"
            period={scope(d.aiCredits, filter)}
          />
          <Chart
            title="Credit sử dụng theo tính năng"
            rows={d.aiCredits.creditsByFeature}
            category="featureNameVi"
            lines={series(["totalCreditsUsed", "Credit sử dụng"])}
            unit="credit"
            period={scope(d.aiCredits, filter)}
          />
        </div>
        <div className="ao-charts">
          <Chart
            title="Kết quả tạo nhân vật AI"
            rows={[
              ["Thành công", d.aiCredits.successfulAiCharacterGenerations],
              ["Thất bại", d.aiCredits.failedAiCharacterGenerations],
            ].map(([label, count]) => ({ label, count }))}
            category="label"
            lines={series(["count", "Lượt tạo"])}
            unit="lượt"
            period={scope(d.aiCredits, filter)}
          />
          <Chart
            title="Tạo AI thành công theo thời gian"
            temporal
            rows={d.aiCredits.aiCreditsByTime}
            lines={series(["successfulAiGenerations", "Thành công"])}
            unit="lượt"
            period={scope(d.aiCredits, filter)}
          />
        </div>
        <p className="ao-note">
          Giá trị chi phí AI do hệ thống trả về:{" "}
          <strong>{fmt(d.aiCredits.totalAiCostAmount)}</strong> · BE chưa xác
          định đơn vị tiền tệ; không quy đổi sang VND. Chưa có chuỗi số lượt
          thất bại theo thời gian.
        </p>
      </Group>
      <Group title="Kiểm duyệt" query={q.moderation} label={allTime}>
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
            note="Bản nháp + chờ duyệt (Draft + Pending)"
            to="/admin/moderation?section=keywords"
          />
          <Metric
            label="Chủ đề cấm cần xử lý"
            value={d.moderation.pendingProhibitedThemesCount}
            note="Bản nháp + chờ duyệt (Draft + Pending)"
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
            period={allTime}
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
            period={allTime}
          />
        </div>
      </Group>
      <Group
        title="Hàng chờ báo cáo"
        query={q.reports}
        label="Tối đa 10 báo cáo chờ xử lý/đang xem xét mới nhất · không lọc ngày"
      >
        {queue.length ? (
          <ul className="ao-queue">
            {queue.map((row, index) => (
              <li key={row.id ?? index}>
                <div>
                  <strong>{row.reason || "—"}</strong>
                  <small>
                    {reportStatus[row.status] ?? "—"} ·{" "}
                    {targetType[row.targetType] ?? "—"} ·{" "}
                    {dateLabel(row.createdAt)}
                  </small>
                </div>
                {row.id && (
                  <Link to={`/admin/reports/${row.id}`}>
                    Xem báo cáo <span className="sr-only">{row.reason}</span> →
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
        <Link
          className="workspace-button workspace-button-quiet"
          to="/admin/reports"
        >
          Mở hàng đợi báo cáo →
        </Link>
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
