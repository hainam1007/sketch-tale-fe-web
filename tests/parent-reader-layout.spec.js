import { expect, test } from "@playwright/test";

test("parent reader places narration beside the stage on desktop and below on small screens", async ({ page }) => {
  await page.goto("/auth/login");
  await page.locator("#auth-email").fill("parent.pro@example.com");
  await page.locator("#auth-password").fill("parent123");
  await page.locator("form button[type=submit]").click();
  await expect(page).toHaveURL(/\/parent$/);
  await page.goto("/parent/library");
  await page.getByRole("button", { name: "Khám phá câu chuyện" }).click();
  await expect(page.locator(".parent-reader-spread-grid")).toBeVisible();
  await expect(page.locator(".story-reader-text-panel")).toBeVisible();
  expect(await page.locator(".parent-reader-spread-grid").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(2);
  const narration = page.locator(".story-reader-narration-line").first();
  await expect(narration).toHaveCSS("font-size", "18px");
  await page.getByRole("button", { name: "Tăng cỡ chữ" }).click();
  await expect(narration).toHaveCSS("font-size", "21px");
  await expect(page.getByRole("button", { name: "Tăng cỡ chữ" })).toBeDisabled();
  await page.getByRole("button", { name: "Giảm cỡ chữ" }).click();
  await expect(narration).toHaveCSS("font-size", "18px");
  await page.screenshot({ path: "artifacts/reader-polish-desktop.png", fullPage: true });

  for (const viewport of [{ width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    expect(await page.locator(".parent-reader-spread-grid").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: "artifacts/reader-polish-mobile.png", fullPage: true });
});
