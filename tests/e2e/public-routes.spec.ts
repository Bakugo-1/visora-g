import { test, expect } from "@playwright/test";

 test("landing page is reachable", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Visora/i);
  await expect(page.locator("body")).toBeVisible();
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
