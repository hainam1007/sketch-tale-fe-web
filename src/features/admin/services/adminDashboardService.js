import { apiRequest } from "../../../lib/api/httpClient";

// The overview mounts nine independent queries. Bound their network fan-out so
// the first metrics are not competing with every chart for the same connection.
const maxDashboardRequests = 3;
const dashboardQueue = [];
let activeDashboardRequests = 0;

function cancelledRequest() {
  return Object.assign(new Error("Request cancelled."), { name: "AbortError" });
}

function drainDashboardQueue() {
  while (activeDashboardRequests < maxDashboardRequests && dashboardQueue.length) {
    dashboardQueue.shift().start();
  }
}

function dashboardRequest(options) {
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(cancelledRequest());
      return;
    }
    const onAbort = () => {
      const index = dashboardQueue.indexOf(task);
      if (index < 0) return;
      dashboardQueue.splice(index, 1);
      reject(cancelledRequest());
    };
    const task = {
      start() {
        options.signal?.removeEventListener("abort", onAbort);
        activeDashboardRequests += 1;
        Promise.resolve().then(() => apiRequest(options)).then(resolve, reject).finally(() => {
          activeDashboardRequests -= 1;
          drainDashboardQueue();
        });
      },
    };
    options.signal?.addEventListener("abort", onAbort, { once: true });
    dashboardQueue.push(task);
    drainDashboardQueue();
  });
}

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
const timed = new Set([
  "overview",
  "revenue",
  "subscriptions",
  "users",
  "reading",
  "aiCredits",
]);
const grouped = new Set(["revenue", "users", "reading", "aiCredits"]);

function validRows(rows) {
  return Array.isArray(rows) && rows.every(
    (row) => row !== null && typeof row === "object" && !Array.isArray(row),
  );
}

const chartFields = {
  revenue: ["revenueByTime", "revenueByPlan"],
  subscriptions: ["planBreakdown"],
  users: ["activityByTime"],
  reading: ["readingByTime"],
  aiCredits: ["aiCreditsByTime", "creditsByFeature"],
  moderation: ["reportsByStatus", "reportsByTargetType"],
};

function responseRows(value, label) {
  const rows = Array.isArray(value) ? value : value?.items;
  if (!validRows(rows)) throw new Error(`${label} không đúng định dạng.`);
  return rows;
}

function field(row, camel, pascal = camel[0].toUpperCase() + camel.slice(1)) {
  return row?.[camel] ?? row?.[pascal];
}

function storyId(value) {
  return String(value ?? "").toLowerCase();
}

function isPublished(status) {
  return (
    status === 2 ||
    ["2", "active", "published"].includes(
      String(status ?? "").trim().toLowerCase(),
    )
  );
}

async function getStoriesDashboard(signal, topLimit = 10) {
  const query = new URLSearchParams({ topLimit: String(topLimit) });
  const value = await dashboardRequest({
    path: `/admin/dashboard/stories?${query}`,
    signal,
    forceReal: true,
  });
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Dữ liệu dashboard truyện không đúng định dạng.");
  for (const key of ["storiesByTheme", "mostReadStories"]) {
    const rows = field(value, key);
    if (rows != null && !validRows(rows))
      throw new Error("Dữ liệu dashboard truyện không đúng định dạng.");
  }
  return value;
}

async function getStoryCatalog(signal) {
  const value = await dashboardRequest({
    path: "/story-template/all-stories",
    signal,
    forceReal: true,
  });
  return responseRows(value, "Danh sách truyện");
}

function buildStoryAnalytics(dashboard, catalog) {
  const storiesById = new Map(
    catalog.map((story) => [
      storyId(field(story, "id")),
      {
        status: field(story, "status"),
        themeId: storyId(field(story, "educationThemeId")),
      },
    ]),
  );
  const themes = (Array.isArray(field(dashboard, "storiesByTheme"))
    ? field(dashboard, "storiesByTheme")
    : []
  ).map((theme) => ({ ...theme, publishedStoryReadingSessionsCount: 0 }));
  const themesById = new Map(
    themes.map((theme) => [storyId(field(theme, "educationThemeId")), theme]),
  );
  const publishedReads = (Array.isArray(field(dashboard, "mostReadStories"))
    ? field(dashboard, "mostReadStories")
    : []
  )
    .filter((story) => {
      const meta = storiesById.get(storyId(field(story, "storyTemplateId")));
      return meta && isPublished(meta.status);
    })
    .map((story) => {
      const meta = storiesById.get(storyId(field(story, "storyTemplateId")));
      const theme = themesById.get(meta.themeId);
      const totalReadingSessions = field(story, "totalReadingSessions") ?? 0;
      if (theme && Number.isFinite(totalReadingSessions)) {
        theme.publishedStoryReadingSessionsCount += totalReadingSessions;
      }
      return story;
    })
    .filter((story) => (field(story, "totalReadingSessions") ?? 0) > 0)
    .sort(
      (a, b) =>
        (field(b, "totalReadingSessions") ?? 0) -
        (field(a, "totalReadingSessions") ?? 0),
    )
    .slice(0, 10);

  return {
    ...dashboard,
    storiesByTheme: themes,
    mostReadPublishedStories: publishedReads,
  };
}

export const adminDashboardService = {
  async get(section, { signal, fromDate, toDate, groupBy } = {}) {
    if (!paths[section]) throw new Error("Nhóm dashboard không hợp lệ.");
    const query = new URLSearchParams();
    if (timed.has(section)) {
      if (fromDate) query.set("fromDate", fromDate);
      if (toDate) query.set("toDate", toDate);
    }
    if (grouped.has(section) && groupBy) query.set("groupBy", groupBy);
    if (section === "stories") query.set("topLimit", "10");
    const value = await dashboardRequest({
      path: `/admin/dashboard/${paths[section]}${query.size ? `?${query}` : ""}`,
      signal,
      forceReal: true,
    });
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error("Dữ liệu dashboard không đúng định dạng.");
    for (const key of chartFields[section] ?? []) {
      if (value[key] != null && !validRows(value[key]))
        throw new Error("Dữ liệu biểu đồ không đúng định dạng.");
    }
    return value;
  },
  async getStoryAnalytics({ signal } = {}) {
    const [initialDashboard, catalog] = await Promise.all([
      getStoriesDashboard(signal),
      getStoryCatalog(signal),
    ]);
    const initialRows = responseRows(
      field(initialDashboard, "mostReadStories") ?? [],
      "Danh sách truyện được đọc",
    );
    const totalStories = Math.max(
      Number(field(initialDashboard, "totalStoryTemplates")) || 0,
      catalog.length,
    );
    const topLimit = Math.max(10, totalStories);
    const dashboard =
      initialRows.length === 10 && totalStories > 10
        ? await getStoriesDashboard(signal, topLimit)
        : initialDashboard;
    return buildStoryAnalytics(dashboard, catalog);
  },
  async getReports({ signal } = {}) {
    const value = await dashboardRequest({
      path: "/content-reports",
      signal,
      forceReal: true,
    });
    if (!validRows(value))
      throw new Error("Danh sách báo cáo không đúng định dạng.");
    return value;
  },
};
