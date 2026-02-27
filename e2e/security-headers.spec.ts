import { test, expect } from "@playwright/test";

/**
 * Security Headers E2E Test
 * Prüft dass alle Security-Headers in der Produktion gesetzt sind
 */
test.describe("Security Headers", () => {
  test("alle Security Headers sind gesetzt", async ({ page }) => {
    const response = await page.goto("/");
    expect(response).not.toBeNull();
    const headers = response!.headers();

    // Content-Security-Policy (der fehlende Header aus dem Audit!)
    expect(headers["content-security-policy"]).toBeDefined();
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toContain("script-src 'self'");
    expect(headers["content-security-policy"]).toContain("frame-src 'none'");

    // X-Frame-Options
    expect(headers["x-frame-options"]).toBe("DENY");

    // X-Content-Type-Options
    expect(headers["x-content-type-options"]).toBe("nosniff");

    // Referrer-Policy
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");

    // Strict-Transport-Security
    expect(headers["strict-transport-security"]).toContain("max-age=63072000");

    // X-XSS-Protection
    expect(headers["x-xss-protection"]).toBe("1; mode=block");
  });

  test("CSP blockiert unsafe-inline Scripts", async ({ page }) => {
    const response = await page.goto("/");
    const csp = response!.headers()["content-security-policy"] ?? "";
    const scriptSrc = csp.match(/script-src[^;]*/)?.[0] ?? "";

    // script-src darf NICHT unsafe-inline enthalten
    expect(scriptSrc).not.toContain("unsafe-inline");
  });
});
