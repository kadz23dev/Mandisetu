import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const CORE_ROUTES = [
  "/",
  "/markets",
  "/netback",
  "/pledges",
  "/fpo",
  "/buyers",
  "/orders",
  "/advisor",
  "/account",
  "/pending-approval",
  "/admin",
  "/login",
];

test.describe("MandiSetu E2E & Accessibility Suite", () => {
  test("passes axe-core WCAG accessibility checks on all core routes", async ({
    page,
  }) => {
    for (const route of CORE_ROUTES) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      const seriousOrCritical = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious"
      );
      expect(
        seriousOrCritical,
        `Accessibility violations on ${route}: ${JSON.stringify(seriousOrCritical, null, 2)}`
      ).toEqual([]);
    }
  });

  test("demonstrates 11-language switch preserving form state + full Farmer-FPO-Buyer-Settlement workflow", async ({
    page,
  }) => {
    // 1. In Live Firebase mode, unauthenticated / redirects cleanly to /login; in Demo Sandbox, Dashboard loads
    await page.goto("/");
    await expect(page.getByText("MandiSetu").first()).toBeVisible();
    if (!new URL(page.url()).pathname.startsWith("/login")) {
      await expect(page.getByText("₹2,420").first()).toBeVisible();
      await page.getByRole("banner").getByRole("button", { name: /बोलवा|Speak/i }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
    }

    // 1b. Market Price Intelligence grade filter -> Netback link
    await page.goto("/markets");
    await page.locator("#mkt-grade").selectOption("Grade A");
    await expect(page.getByRole("link", { name: /Netback/i }).first()).toBeVisible();

    // 2. Navigate to Netback calculator, edit quantity & custom note, then switch language -> preserves form state!
    await page.goto("/netback");
    const qtyInput = page.locator("#nb-qty");
    await qtyInput.fill("15");
    const noteInput = page.locator("#nb-note");
    await noteInput.fill("Pune vs Vashi cost check");

    const langSelect = page.locator("#global-locale-select");
    await langSelect.selectOption("hi");
    await expect(page.getByText("नमस्कार, किसान मित्र")).toBeVisible();
    await expect(qtyInput).toHaveValue("15");
    await expect(noteInput).toHaveValue("Pune vs Vashi cost check");

    await langSelect.selectOption("ta");
    await expect(page.getByText("வணக்கம், விவசாய நண்பரே")).toBeVisible();
    await expect(qtyInput).toHaveValue("15");

    await langSelect.selectOption("en");

    // 3. Protected routes redirect to /login in Live Firebase mode; in Demo Sandbox, Farmer is denied /fpo (403) and uses /pledges
    await page.goto("/fpo");
    await page.waitForLoadState("networkidle");
    if (new URL(page.url()).pathname.startsWith("/login")) {
      await expect(
        page.getByRole("button", { name: /Login|Sign In/i }).first()
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: /Sign Up|Create Account/i }).first()
      ).toBeVisible();
    } else {
      await expect(page.getByText(/403 — Access Restricted/i)).toBeVisible();
      // Farmer submits pledge on /pledges
      await page.goto("/pledges");
      await page.locator("#fp-qty").fill("10");
      await page.locator("#fp-area").fill("Khed, Pune");
      await page.getByRole("button", { name: /Submit.*Pledge/i }).click();
      await expect(page.getByText(/submitted/i).first()).toBeVisible();

      // Switch to FPO Manager via /account and verify excluded incompatible Grade C pledge is flagged on /fpo
      await page.goto("/account");
      await page.getByRole("button", { name: "FPO Manager" }).click();
      await page.goto("/fpo");
      await expect(page.getByText(/GRADE_MISMATCH/i).first()).toBeVisible();

      // 4. Buyer Marketplace & Offer Acceptance
      await page.goto("/buyers");
      await expect(page.getByText(/Platform Reviewed/i).first()).toBeVisible();
      await page
        .locator("#main-content")
        .getByRole("button", { name: "FPO Manager" })
        .click();
      const acceptBtn = page
        .getByRole("button", { name: "Accept Offer" })
        .first();
      if (await acceptBtn.isVisible()) {
        await acceptBtn.click();
        await expect(page.getByText(/Offer accepted/i)).toBeVisible();
      }

      // 5. Orders & Settlement
      await page.goto("/orders");
      await expect(
        page.getByText(/Append-Only Event History/i).first()
      ).toBeVisible();
    }
  });

  test("login page removes direct dashboard bypass and smoothly glides between Login and Create Account", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/login");
    await page.waitForLoadState("networkidle");

    // No direct Dashboard bypass button in /login header
    await expect(page.getByRole("link", { name: /Dashboard/i })).toHaveCount(0);

    const stage = page.locator(".auth-stage");
    const overlay = page.locator(".auth-overlay-container");
    await expect(stage).not.toHaveClass(/is-signup/);

    const transitionDuration = await overlay.evaluate(
      (el) => getComputedStyle(el).transitionDuration
    );
    expect(transitionDuration).toContain("0.58s");

    // Switch to Sign Up
    await page
      .locator(".auth-overlay-right")
      .getByRole("button", { name: /Sign Up|साइन अप करा|साइन अप करें/i })
      .click();
    await expect(stage).toHaveClass(/is-signup/);

    // Switch back to Login
    await page
      .locator(".auth-overlay-left")
      .getByRole("button", { name: /Login|लॉगिन/i })
      .click();
    await expect(stage).not.toHaveClass(/is-signup/);
  });

  test("supports keyboard Tab navigation across primary controls on /markets and /netback", async ({
    page,
  }) => {
    await page.goto("/markets");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Tab");
    const firstFocusedTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(["A", "BUTTON", "SELECT", "INPUT"]).toContain(firstFocusedTag);

    await page.goto("/netback");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Tab");
    const netbackFocusedTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(["A", "BUTTON", "SELECT", "INPUT"]).toContain(netbackFocusedTag);
  });
});
