import { test, expect } from "@playwright/test";

test.describe("Login & Routing", () => {
  test("zeigt Login-Seite auf /", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("text=Zeiterfassung")).toBeVisible();
    await expect(page.locator('input[placeholder="Max Mustermann"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test("zeigt Fehler bei falschem Passwort", async ({ page }) => {
    await page.goto("/");
    await page.fill('input[placeholder="Max Mustermann"]', "Admin");
    await page.fill('input[type="password"]', "falschespasswort");
    await page.click('button[type="submit"]');
    await expect(page.locator("text=Ungültiger Name oder Passwort")).toBeVisible({ timeout: 10_000 });
  });

  test("Admin-Login leitet zu /admin weiter", async ({ page }) => {
    await page.goto("/");
    await page.fill('input[placeholder="Max Mustermann"]', "Admin");
    await page.fill('input[type="password"]', "admin123!");
    await page.click('button[type="submit"]');
    // Middleware leitet eingeloggte Admins von / zu /admin
    await page.waitForURL("**/admin", { timeout: 15_000 });
    await expect(page).toHaveURL(/\/admin/);
  });

  test("Employee-Login leitet zu /dashboard weiter", async ({ page }) => {
    await page.goto("/");
    await page.fill('input[placeholder="Max Mustermann"]', "Max Müller");
    await page.fill('input[type="password"]', "changeme123!");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/dashboard", { timeout: 15_000 });
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("/dashboard ohne Login leitet zu / weiter", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForURL("/", { timeout: 10_000 });
    await expect(page).toHaveURL("/");
  });

  test("/admin ohne Login leitet zu / weiter", async ({ page }) => {
    await page.goto("/admin");
    await page.waitForURL("/", { timeout: 10_000 });
    await expect(page).toHaveURL("/");
  });
});
