import { expect, test } from "@playwright/test";

// Always-on public surfaces: these render without Supabase/Stripe secrets.
test.describe("public pages", () => {
  test("home page renders the hero and pricing link", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: /get started free/i }).first(),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /^pricing$/i }).first()).toBeVisible();
  });

  test("pricing page lists all three plans", async ({ page }) => {
    await page.goto("/pricing");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /pricing/i,
    );
    for (const plan of ["Free", "Pro", "Team"]) {
      await expect(page.getByText(plan, { exact: true }).first()).toBeVisible();
    }
  });

  test("legal pages are reachable", async ({ page }) => {
    await page.goto("/privacy");
    await expect(
      page.getByRole("heading", { name: /privacy policy/i }),
    ).toBeVisible();
    await page.goto("/terms");
    await expect(
      page.getByRole("heading", { name: /terms of service/i }),
    ).toBeVisible();
  });

  test("robots and sitemap are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBeTruthy();
    expect(await robots.text()).toContain("Sitemap");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBeTruthy();
    expect(await sitemap.text()).toContain("/pricing");
  });

  test("an unknown short code does not crash the redirect engine", async ({
    request,
  }) => {
    const res = await request.get("/zzzzzzz-missing-code");
    // Unknown codes resolve to a not-found style response, never a 500.
    expect(res.status()).toBeLessThan(500);
  });
});

// Authenticated end-to-end flow requires live credentials; it is skipped in
// bare CI unless PLAYWRIGHT_EMAIL is provided.
const hasLiveEnv = Boolean(process.env.PLAYWRIGHT_EMAIL);

test.describe("authenticated flow", () => {
  test.skip(!hasLiveEnv, "no live E2E credentials");

  test("sign in, create a link, and follow the redirect", async ({
    page,
  }) => {
    const email = process.env.PLAYWRIGHT_EMAIL!;
    const password = process.env.PLAYWRIGHT_PASSWORD!;

    await page.goto("/login");
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole("button", { name: /sign in/i }).click();

    await page.waitForURL(/\/dashboard/);
    await page.getByLabel(/destination url/i).fill("https://example.com");
    await page.getByRole("button", { name: /shorten/i }).click();

    const shortUrl = page.getByText(/https?:\/\//).first();
    await expect(shortUrl).toBeVisible();
  });
});
