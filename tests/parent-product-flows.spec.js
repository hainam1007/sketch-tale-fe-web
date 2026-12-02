import { expect, test } from "@playwright/test";

test.use({ channel: "chromium" });

const parentId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const childId = "11111111-1111-1111-1111-111111111111";
const themeId = "22222222-2222-2222-2222-222222222222";
const storyId = "33333333-3333-3333-3333-333333333333";
const generatedId = "44444444-4444-4444-4444-444444444444";

test("Parent saves themes and recommendations, then reads the child's real library", async ({ page }) => {
  let allowed = [];
  let recommended = [];
  const writes = [];
  await page.addInitScript(() => localStorage.setItem("sketchtale.access-token.v1", "test-token"));
  await page.route((url) => url.pathname.startsWith("/api/"), async (route) => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (path === "/api/auth/profile") return route.fulfill({ json: { id: parentId, name: "Mai", role: "Parent", email: "mai@example.com" } });
    if (path === "/api/parent-profiles/child") return route.fulfill({ json: [{ id: childId, nickName: "Mây", dailyTimeLimit: 30, dailyCharacterLimit: 3 }] });
    if (path === `/api/child-profiles/${childId}`) return route.fulfill({ json: { id: childId, nickName: "Mây", dailyTimeLimit: 30, dailyCharacterLimit: 3 } });
    if (path === "/api/education-themes") return route.fulfill({ json: [{ id: themeId, nameVi: "Thiên nhiên", status: 2 }] });
    if (path === "/api/story-template/stories") return route.fulfill({ json: [{ id: storyId, title: "Khu vườn", status: 2, educationThemeId: themeId }] });
    if (path === `/api/child-profiles/${childId}/allowed-themes`) {
      if (method === "PUT") { writes.push({ path, body: route.request().postDataJSON() }); allowed = writes.at(-1).body.themeIds; return route.fulfill({ json: { message: "saved" } }); }
      return route.fulfill({ json: allowed.map((id) => ({ id, nameVi: "Thiên nhiên", status: 2 })) });
    }
    if (path === `/api/child-profiles/${childId}/story-recommends`) {
      if (method === "PUT") { writes.push({ path, body: route.request().postDataJSON() }); recommended = writes.at(-1).body.storyTemplateIds; return route.fulfill({ json: { message: "saved" } }); }
      return route.fulfill({ json: recommended.map((id) => ({ id, title: "Khu vườn", status: 2 })) });
    }
    if (path === `/api/generated-stories/child-profiles/${childId}`) return route.fulfill({ json: [{ id: generatedId, childProfileId: childId, storyTemplateId: storyId, status: 1, isFavorite: false }] });
    if (path === `/api/reading-logs/child-profiles/${childId}/completed`) return route.fulfill({ json: [{ id: "55555555-5555-5555-5555-555555555555", childProfileId: childId, generatedStoryId: generatedId, storyTemplateId: storyId, storyTitle: "Khu vườn", isCompleted: true, completedAt: "2026-12-01T08:00:00Z" }] });
    return route.fulfill({ status: 501, json: { message: `Unexpected ${method} ${path}` } });
  });

  await page.goto(`/parent/children/${childId}/settings`);
  const themes = page.getByRole("region", { name: "Chủ đề bé được xem" });
  await expect(themes.getByRole("checkbox", { name: "Thiên nhiên" })).toBeVisible();
  await themes.getByRole("checkbox", { name: "Thiên nhiên" }).check();
  await themes.getByRole("button", { name: "Lưu lựa chọn" }).click();
  await expect(themes.getByText("Đã lưu và đọc lại từ máy chủ.")).toBeVisible();

  const stories = page.getByRole("region", { name: "Truyện đề xuất cho bé" });
  await stories.getByRole("checkbox", { name: "Khu vườn" }).check();
  await stories.getByRole("button", { name: "Lưu lựa chọn" }).click();
  await expect(stories.getByText("Đã lưu và đọc lại từ máy chủ.")).toBeVisible();
  expect(writes).toEqual([
    { path: `/api/child-profiles/${childId}/allowed-themes`, body: { themeIds: [themeId] } },
    { path: `/api/child-profiles/${childId}/story-recommends`, body: { storyTemplateIds: [storyId] } },
  ]);

  await page.goto(`/parent/children/${childId}/library`);
  await expect(page.getByRole("heading", { name: "Tủ truyện của bé" })).toBeVisible();
  await expect(page.getByText("Khu vườn").first()).toBeVisible();
  await expect(page.getByText("Đã hoàn thành").first()).toBeVisible();
});

test("Content Manager asset library reads server gallery without mock assets", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("sketchtale.access-token.v1", "test-token"));
  await page.route((url) => url.pathname.startsWith("/api/"), (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/profile") return route.fulfill({ json: { id: parentId, name: "CM", role: "ContentManager", email: "cm@example.com" } });
    if (path === "/api/story-template/all-stories") return route.fulfill({ json: [] });
    if (path === "/api/upload/content-manager-images") return route.fulfill({ json: ["https://example.com/cloud/hoa.png"] });
    return route.fulfill({ status: 501, json: { message: `Unexpected ${path}` } });
  });
  await page.goto("/content/assets");
  await page.getByRole("tab", { name: /Ảnh chưa phân loại/ }).click();
  await expect(page.locator(".asset-local-card")).toHaveCount(1);
  await expect(page.locator(".asset-local-card")).toContainText("hoa.png");
});

test("Parent reader recommendation persists through the child API", async ({ page }) => {
  let recommended = [];
  const writes = [];
  await page.addInitScript(() => localStorage.setItem("sketchtale.access-token.v1", "test-token"));
  await page.route((url) => url.pathname.startsWith("/api/"), (route) => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (path === "/api/auth/profile") return route.fulfill({ json: { id: parentId, name: "Mai", role: "Parent", email: "mai@example.com" } });
    if (path === "/api/parent-profiles/child") return route.fulfill({ json: [{ id: childId, nickName: "Mây" }] });
    if (path === `/api/story-template/stories/${storyId}`) return route.fulfill({ json: { id: storyId, title: "Khu vườn", status: 2 } });
    if (path === `/api/storypage-template/pages/${storyId}`) return route.fulfill({ json: [] });
    if (path === `/api/story-template/${storyId}/roles`) return route.fulfill({ json: [] });
    if (path === "/api/education-themes") return route.fulfill({ json: [] });
    if (path === `/api/child-profiles/${childId}/story-recommends`) {
      if (method === "PUT") { writes.push(route.request().postDataJSON()); recommended = writes.at(-1).storyTemplateIds; return route.fulfill({ json: { message: "saved" } }); }
      return route.fulfill({ json: recommended.map((id) => ({ id, title: "Khu vườn" })) });
    }
    return route.fulfill({ status: 501, json: { message: `Unexpected ${method} ${path}` } });
  });
  await page.goto(`/parent/library/${storyId}/read`);
  await page.getByRole("button", { name: /Đề xuất truyện/ }).click();
  await page.getByRole("checkbox", { name: "Mây" }).check();
  await page.getByRole("button", { name: "Lưu đề xuất" }).click();
  await expect(page.getByText("Đã lưu đề xuất và kiểm tra lại với máy chủ.")).toBeVisible();
  expect(writes).toEqual([{ storyTemplateIds: [storyId] }]);
});
