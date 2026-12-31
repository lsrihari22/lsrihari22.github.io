import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("every section is readable and accessible", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/no-webgl/);
  for (const name of ["Culprit", "TempLink", "Hookyard", "StillNeed", "Smaller builds", "SAY HELLO"]) {
    const heading = page.getByRole("heading", { level: 2, name });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeVisible();
  }
  for (const element of await page.locator("[data-rise]").all()) {
    await element.scrollIntoViewIfNeeded();
    await expect(element).toHaveCSS("opacity", "1");
  }
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(violations.map((violation) => [violation.id, violation.nodes.map((node) => node.html)])).toEqual([]);
  expect(errors).toEqual([]);
});

test("the page never scrolls sideways", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 390, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test("the project buttons change state and announce it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Cause an outage" }).click();
  await expect(page.getByRole("status")).toHaveText("One service got slow, and five others slowed down with it");
  await page.getByRole("button", { name: "Find the culprit" }).click();
  await expect(page.getByRole("status")).toHaveText("Found it. The slow calls all lead to one service");
  await page.getByRole("button", { name: "Fix it" }).click();
  await expect(page.getByRole("button", { name: "Cause an outage" })).toBeVisible();
  await page.getByRole("button", { name: "Expire this link" }).click();
  await expect(page.getByRole("button", { name: "Make a new link" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("The link crumbled into dust");
  await page.getByRole("button", { name: "Break a receiver" }).click();
  await expect(page.getByRole("button", { name: "Fix the receiver" })).toBeVisible();
  await page.getByRole("button", { name: "Receive the next document" }).click();
  await expect(page.getByRole("status")).toHaveText("2 of 3 documents received");
});

test("the motion switch is remembered", async ({ page }, info) => {
  await page.goto("/");
  const before = info.project.name === "reduced-motion";
  const button = page.getByRole("button", { name: "Reduce motion" });
  await expect(button).toHaveAttribute("aria-pressed", String(before));
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", String(!before));
  await page.reload();
  await expect(button).toHaveAttribute("aria-pressed", String(!before));
});

test("the skip link is the first stop for the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("the content works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(baseURL!);
  await expect(page.getByRole("heading", { level: 1, name: "Sri Hari L" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the live demo" })).toHaveCount(3);
  await context.close();
});
