import { test, expect } from "@playwright/test";

test("Content preview renders every role slot from the contract fixture", async ({ page }) => {
  await page.goto("/auth/login");
  await page.locator("#auth-email").fill("content@example.com");
  await page.locator("#auth-password").fill("content123");
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/content$/);

  await page.goto("/content/stories/story-contract-multi-role/preview");
  await expect(page.locator(".story-preview-stage")).toBeVisible();
  expect(await page.locator(".parent-reader-spread-grid").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(2);
  await expect(page.locator(".story-reader-narration")).toContainText("Một giọt mưa ấm áp lăn qua khu vườn đang say ngủ.");
  await expect(page.locator(".story-preview-slot")).toHaveCount(1);

  await page.getByRole("button", { name: "Trang tiếp theo" }).click();
  await expect(page.locator(".story-reader-narration")).toContainText("Mầm Non và Bướm Đêm cùng lần theo ánh sáng nhỏ giữa những tán lá.");
  await expect(page.locator(".story-preview-slot")).toHaveCount(2);
  await expect(page.locator('[data-role-id="role-contract-sprout"]')).toBeVisible();
  await expect(page.locator('[data-role-id="role-contract-moth"]')).toBeVisible();

  await expect(page.getByRole("button", { name: "Đọc thử", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Rà soát bản xem trước" })).toHaveCount(0);
  await expect(page.getByLabel("Tự phát các trang")).toHaveCount(0);
  await page.getByRole("button", { name: "Trang tiếp theo" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Phát", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("dialog")).toContainText("Điều gì giúp khu vườn sáng hơn?");
  await page.getByRole("button", { name: "B Tất cả người bạn" }).click();
  await expect(page.getByRole("dialog")).toContainText("Tuyệt lắm, chính xác rồi!");
  await page.getByRole("button", { name: "Hoàn thành", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.screenshot({ path: "artifacts/content-shared-reader-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.locator(".parent-reader-spread-grid").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "artifacts/content-shared-reader-mobile.png", fullPage: true });
});

