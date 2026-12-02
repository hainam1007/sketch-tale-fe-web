import { expect, test } from "@playwright/test";

const actor = "11111111-1111-1111-1111-111111111111";
const otherActor = "22222222-2222-2222-2222-222222222222";

function keyword(id, value, createBy, status, description = "", matchType = 0, severityLevel = 1, action = 0) {
  return { id, keyword: value, description, createBy, status, matchType, severityLevel, action, createdAt: "2026-11-30T10:00:00Z" };
}

async function prepareContentManager(page) {
  await page.addInitScript(() => {
    localStorage.setItem("sketchtale.access-token.v1", "test-content-manager-token");
    localStorage.setItem("sketchtale.refresh-token.v1", "test-refresh");
  });
}

test("Content Manager sees only Active rules in the shared catalog and can search both tabs", async ({ page }) => {
  await prepareContentManager(page);
  let keywords = [
    keyword("keyword-active-own", "rude word", actor, 2, "Sensitive language", 1, 2, 0),
    keyword("keyword-active-other", "threat phrase", otherActor, 2, "Threatening content", 0, 3, 2),
    keyword("keyword-draft-other", "other private draft", otherActor, 0, "Must not be displayed"),
    keyword("keyword-pending-other", "other private pending", otherActor, 1, "Must not be displayed"),
    keyword("keyword-draft-own", "my keyword draft", actor, 0, "My draft"),
    keyword("keyword-pending-own", "my keyword pending", actor, 1, "My pending proposal"),
  ];
  const themes = [
    { ...keyword("theme-active-other", "unsafe theme", otherActor, 2, "Theme policy", 2, 2, 1), name: "unsafe theme" },
    { ...keyword("theme-draft-other", "other theme draft", otherActor, 0, "Must not be displayed"), name: "other theme draft" },
  ];
  const requests = [];

  await page.route("http://127.0.0.1:5181/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    requests.push({ path: url.pathname, method: request.method(), origin: url.origin });
    if (url.pathname === "/api/auth/profile") {
      return route.fulfill({ json: { id: actor, role: "ContentManager", name: "CM QA", email: "cm@example.test" } });
    }
    if (url.pathname === "/api/auth/refresh-token") return route.fulfill({ json: { accessToken: "test-content-manager-token" } });

    const isKeyword = url.pathname === "/api/restricted-keywords" || url.pathname.startsWith("/api/restricted-keywords/");
    const isTheme = url.pathname === "/api/prohibited-themes" || url.pathname.startsWith("/api/prohibited-themes/");
    if (isKeyword && request.method() === "GET") {
      const id = url.pathname.split("/").at(-1);
      return route.fulfill({ json: url.pathname === "/api/restricted-keywords" ? keywords : keywords.find((item) => item.id === id) || {} });
    }
    if (isTheme && request.method() === "GET") {
      const id = url.pathname.split("/").at(-1);
      return route.fulfill({ json: url.pathname === "/api/prohibited-themes" ? themes : themes.find((item) => item.id === id) || {} });
    }
    return route.fulfill({ status: 404, json: { message: `Unexpected test request: ${request.method()} ${url.pathname}` } });
  });

  await page.goto("/content/moderation");
  const applied = page.getByRole("region", { name: "Danh mục đang áp dụng" });
  await expect(applied).toBeVisible();
  await expect(applied.getByText("rude word", { exact: true })).toBeVisible();
  await expect(applied.getByText("threat phrase", { exact: true })).toBeVisible();
  await expect(applied.getByText("Đang áp dụng", { exact: true })).toHaveCount(2);
  await expect(applied.getByText("Cách khớp", { exact: true })).toHaveCount(2);
  await expect(applied.getByText("Mức độ", { exact: true })).toHaveCount(2);
  await expect(applied.getByText("Hành động", { exact: true })).toHaveCount(2);
  await expect(applied.getByText("other private draft", { exact: true })).toHaveCount(0);
  await expect(applied.getByText("other private pending", { exact: true })).toHaveCount(0);
  await expect(page.getByText("my keyword draft", { exact: true })).toBeVisible();
  await expect(page.getByText("my keyword pending", { exact: true })).toBeVisible();
  await expect(page.getByText("other private draft", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sửa nháp", exact: true })).toHaveCount(1);
  await expect(applied.getByRole("button")).toHaveCount(0);

  await applied.getByRole("searchbox", { name: "Tìm trong danh mục từ khóa hạn chế" }).fill("threatening");
  await expect(applied.getByText("threat phrase", { exact: true })).toBeVisible();
  await expect(applied.getByText("rude word", { exact: true })).toHaveCount(0);
  await expect(applied.getByText("Hiển thị 1 / 2 quy tắc đang áp dụng.")).toBeVisible();
  await applied.getByRole("searchbox").fill("not present");
  await expect(applied.getByText("Không tìm thấy quy tắc phù hợp")).toBeVisible();

  const themeRequest = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/prohibited-themes" && request.method() === "GET");
  await page.getByRole("button", { name: "Chủ đề cấm", exact: true }).click();
  await themeRequest;
  await expect(applied.getByText("unsafe theme", { exact: true })).toBeVisible();
  await expect(applied.getByText("other theme draft", { exact: true })).toHaveCount(0);
  expect(requests.every((request) => request.origin === "http://127.0.0.1:5181")).toBe(true);
});

test("applied catalog shows loading, error with retry, and empty states", async ({ page }) => {
  await prepareContentManager(page);
  let releaseLoading;
  const loadingGate = new Promise((resolve) => { releaseLoading = resolve; });
  let stage = "loading";
  await page.route("http://127.0.0.1:5181/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/auth/profile") return route.fulfill({ json: { id: actor, role: "ContentManager", name: "CM QA" } });
    if (path === "/api/auth/refresh-token") return route.fulfill({ json: { accessToken: "test-content-manager-token" } });
    if (path === "/api/restricted-keywords" && request.method() === "GET") {
      if (stage === "loading") {
        await loadingGate;
        return route.fulfill({ json: [] });
      }
      if (stage === "failure") return route.fulfill({ status: 503, json: { message: "Test server unavailable" } });
      return route.fulfill({ json: [] });
    }
    return route.fulfill({ status: 404, json: { message: `Unexpected test request ${path}` } });
  });

  await page.goto("/content/moderation");
  const applied = page.getByRole("region", { name: "Danh mục đang áp dụng" });
  await expect(applied.getByRole("status", { name: "Đang tải danh mục đang áp dụng" })).toBeVisible();
  stage = "empty";
  releaseLoading();
  await expect(applied.getByText("Chưa có quy tắc đang áp dụng")).toBeVisible();
  stage = "failure";
  await page.reload();
  await expect(applied.getByRole("alert").getByText("Không thể tải danh mục đang áp dụng")).toBeVisible();
  stage = "success";
  await applied.getByRole("button", { name: "Thử lại", exact: true }).click();
  await expect(applied.getByText("Chưa có quy tắc đang áp dụng")).toBeVisible();
});

test("creating and submitting a proposal refreshes server data without retrying a mutation", async ({ page }) => {
  await prepareContentManager(page);
  let keywords = [];
  let mutationCount = 0;
  let listReadCount = 0;
  await page.route("http://127.0.0.1:5181/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === "/api/auth/profile") return route.fulfill({ json: { id: actor, role: "ContentManager", name: "CM QA" } });
    if (url.pathname === "/api/auth/refresh-token") return route.fulfill({ json: { accessToken: "test-content-manager-token" } });
    if (url.pathname === "/api/restricted-keywords" && request.method() === "GET") {
      listReadCount += 1;
      return route.fulfill({ json: keywords });
    }
    if (url.pathname === "/api/restricted-keywords" && request.method() === "POST") {
      mutationCount += 1;
      const body = request.postDataJSON();
      keywords = [{ id: "created-keyword", ...body, createBy: actor }];
      return route.fulfill({ status: 201, json: keywords[0] });
    }
    if (url.pathname === "/api/restricted-keywords/created-keyword" && request.method() === "GET") {
      return route.fulfill({ json: keywords[0] });
    }
    if (url.pathname === "/api/restricted-keywords/created-keyword" && request.method() === "PATCH") {
      mutationCount += 1;
      keywords = [{ ...keywords[0], ...request.postDataJSON() }];
      return route.fulfill({ status: 204 });
    }
    return route.fulfill({ status: 404, json: { message: `Unexpected test request ${request.method()} ${url.pathname}` } });
  });

  await page.goto("/content/moderation");
  await expect(page.getByText("Chưa có đề xuất của bạn")).toBeVisible();
  await page.getByRole("button", { name: "Tạo đề xuất" }).click();
  await page.getByLabel("Từ khóa *").fill("new proposal");
  await page.getByLabel("Cách khớp *").selectOption("1");
  await page.getByLabel("Mức độ *").selectOption("2");
  await page.getByLabel("Hành động *").selectOption("0");
  await page.getByLabel("Trạng thái *").selectOption("0");
  const firstRefresh = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/restricted-keywords" && request.method() === "GET" && listReadCount >= 1);
  await page.getByRole("button", { name: "Lưu nháp", exact: true }).click();
  await firstRefresh;
  await expect(page.getByText("new proposal", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Gửi duyệt", exact: true }).click();
  await expect(page.getByText("Đã gửi đề xuất vào hàng chờ Admin duyệt.")).toBeVisible();
  await expect(page.getByText("Đang chờ Admin", { exact: true })).toBeVisible();
  expect(mutationCount).toBe(2);
  expect(listReadCount).toBeGreaterThanOrEqual(3);
});
