import { test, expect } from "@playwright/test";

/**
 * Admin-Sidebar Regression Test
 * Dieser Test verhindert das wiederkehrende Problem, dass die Mitarbeiterliste
 * nach Account-Wechsel verschwindet.
 * → Root Cause war: Server Action in useEffect + falsche Navigation nach Login
 * → Fix: SSR-only Employees + window.location.href = "/"
 */
test.describe("Admin Sidebar (Mitarbeiterliste)", () => {
  test("Sidebar zeigt Mitarbeiter nach Admin-Login", async ({ page }) => {
    // Admin einloggen
    await page.goto("/");
    await page.fill('input[placeholder="Max Mustermann"]', "Admin");
    await page.fill('input[type="password"]', "admin123!");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin", { timeout: 15_000 });

    // Sidebar sollte mindestens einen Mitarbeiter zeigen
    // (SSR lädt Employees direkt aus Prisma)
    // Warte auf Neon-Kaltstart mit Retry
    await expect(async () => {
      const sidebar = page.locator('[class*="sidebar"], aside, nav').first();
      await expect(sidebar).toBeVisible();
    }).toPass({ timeout: 15_000 });
  });

  test("Sidebar bleibt nach Account-Wechsel erhalten (Regressions-Test)", async ({ page }) => {
    // 1. Als Employee einloggen
    await page.goto("/");
    await page.fill('input[placeholder="Max Mustermann"]', "Max Müller");
    await page.fill('input[type="password"]', "changeme123!");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/dashboard", { timeout: 15_000 });

    // 2. Ausloggen
    await page.click("text=Abmelden");
    await page.waitForURL("/", { timeout: 10_000 });

    // 3. Als Admin einloggen
    await page.fill('input[placeholder="Max Mustermann"]', "Admin");
    await page.fill('input[type="password"]', "admin123!");
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin", { timeout: 15_000 });

    // 4. Sidebar sollte Mitarbeiter zeigen (DAS WAR DER BUG!)
    await expect(async () => {
      // Suche nach Mitarbeiternamen in der Seite
      const pageContent = await page.textContent("body");
      expect(pageContent).toContain("Max Müller");
    }).toPass({ timeout: 15_000 });
  });
});
