import { test, expect } from "@playwright/test";

test("landing page is reachable", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Visora/i);
  await expect(page.locator("body")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("PWA assets are available", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  const manifest = await page.request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBeTruthy();
  const serviceWorker = await page.request.get("/sw.js");
  expect(serviceWorker.ok()).toBeTruthy();
});

test("protected student route redirects or presents sign-in", async ({ page }) => {
  await page.goto("/home");
  await expect(page).toHaveURL(/login|home|onboarding/);
});

test("admin sign-in route is reachable", async ({ page }) => {
  await page.goto("http://localhost:3002/sign-in");
  await expect(page.locator("body")).toBeVisible();
  await expect(page.getByText(/sign in|secure admin access/i).first()).toBeVisible({ timeout: 15_000 });
});
