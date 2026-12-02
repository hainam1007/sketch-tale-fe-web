import { apiRequest } from "../../../lib/api/httpClient";

const paths = {
  overview: "overview",
  revenue: "revenue",
  subscriptions: "subscriptions",
  users: "users",
  stories: "stories",
  reading: "reading",
  aiCredits: "ai-credits",
  moderation: "moderation",
};

function queryString(params) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params || {})) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  return query.size ? `?${query}` : "";
}

function object(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Backend trả ${label} không đúng định dạng.`);
  }
  return value;
}

function finite(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function dateOnly(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

async function get(section, { signal, ...params } = {}) {
  const path = paths[section];
  if (!path) throw new Error("Nhóm dashboard không hợp lệ.");
  return object(await apiRequest({ path: `/admin/dashboard/${path}${queryString(params)}`, signal, forceReal: true }), section);
}

function reportRows(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  throw new Error("Backend trả danh sách báo cáo không đúng định dạng.");
}

export const adminDashboardService = {
  get,
  async getOverviewView({ signal } = {}) {
    const firstMonth = new Date();
    firstMonth.setDate(1);
    firstMonth.setMonth(firstMonth.getMonth() - 5);
    const requests = [
      ["overview", get("overview", { signal })],
      ["revenue", get("revenue", { signal, fromDate: dateOnly(firstMonth), groupBy: "month" })],
      ["subscriptions", get("subscriptions", { signal })],
      ["users", get("users", { signal })],
      ["stories", get("stories", { signal })],
      ["reading", get("reading", { signal })],
      ["aiCredits", get("aiCredits", { signal })],
      ["moderation", get("moderation", { signal })],
      ["reports", apiRequest({ path: "/content-reports", signal, forceReal: true }).then(reportRows)],
    ];
    const settled = await Promise.allSettled(requests.map(([, request]) => request));
    const values = Object.fromEntries(settled.map((result, index) => [requests[index][0], result.status === "fulfilled" ? result.value : null]));
    const errors = settled.flatMap((result, index) => result.status === "rejected"
      ? [{ section: requests[index][0], message: result.reason?.message || `Không tải được ${requests[index][0]}.` }]
      : []);
    if (errors.length === requests.length) throw new Error(errors.map((error) => error.message).join(" · "));

    const reportItems = values.reports || [];
    const pendingQueue = reportItems.filter((item) => [0, 1].includes(Number(item.status)));
    const totalRevenueInChart = finite(values.revenue?.totalRevenue);
    const packages = Array.isArray(values.revenue?.revenueByPlan) ? values.revenue.revenueByPlan.map((plan) => {
      const amount = finite(plan.totalRevenue) ?? 0;
      return {
        name: plan.planName || plan.planCode || "Gói chưa có tên",
        unitPrice: finite(plan.planPrice),
        rawCount: finite(plan.transactionsCount) ?? 0,
        count: finite(plan.transactionsCount) ?? 0,
        amount,
        share: totalRevenueInChart > 0 ? Math.round(amount * 100 / totalRevenueInChart) : 0,
      };
    }) : [];

    return {
      fetchedAt: new Date().toISOString(),
      errors,
      counts: {
        reportsOpen: finite(values.moderation?.pendingReportsCount),
        reportsUnderReview: finite(values.moderation?.processingReportsCount),
        totalUsers: finite(values.users?.totalUsers),
        activePlans: finite(values.subscriptions?.totalActivePaidSubscriptions),
      },
      revenue: {
        total: finite(values.overview?.revenue?.totalAllTime),
        subscriptionTotal: finite(values.overview?.revenue?.currentPeriod),
        creditUsed: finite(values.overview?.creditsUsed?.totalAllTime),
        monthlyTrend: Array.isArray(values.revenue?.revenueByTime)
          ? values.revenue.revenueByTime.map((item) => ({ label: item.period, sub: finite(item.revenue) ?? 0 })) : [],
        packages,
        recentSubscriptions: [],
      },
      analytics: {
        publishedStories: finite(values.stories?.publishedStoryTemplates),
        personalizedStories: finite(values.stories?.totalPersonalizedStories),
        readingSessions: finite(values.reading?.totalReadingSessions),
        readingCompletionRate: finite(values.reading?.completionRatePercentage),
        successfulAiGenerations: finite(values.aiCredits?.successfulAiCharacterGenerations),
        pendingRules: finite(values.moderation?.pendingRestrictedKeywordsCount) !== null
          && finite(values.moderation?.pendingProhibitedThemesCount) !== null
          ? values.moderation.pendingRestrictedKeywordsCount + values.moderation.pendingProhibitedThemesCount
          : null,
      },
      queue: pendingQueue.slice(0, 10).map((item) => ({
        id: item.id,
        kind: "report",
        kindLabel: "Báo cáo nội dung",
        title: item.reason || "",
        meta: item.createdAt ? `Tạo lúc ${new Date(item.createdAt).toLocaleDateString("vi-VN")}` : "",
        status: Number(item.status) === 0 ? "open" : "under_review",
        to: `/admin/reports/${item.id}`,
      })),
    };
  },
};
