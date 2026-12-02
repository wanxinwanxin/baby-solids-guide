import { expect, test, type Page } from "@playwright/test";

/**
 * What you track (design/modules.md): a family turns off breastfeeding and
 * sleep on /more. Each disappears from the log picker, the tabs, /care,
 * and the Full day Today editor; /sleep explains itself instead of a 404;
 * a past breastfeed stays in the day list. Turning them back on brings
 * everything back.
 */

const DAY = 86400000;
function isoDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * DAY);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function completeOnboarding(page: Page, nickname = "Kai") {
  await page.goto("/onboarding");
  await page.getByLabel("Name or nickname").fill(nickname);
  await page.getByLabel("Birth date").fill(isoDaysAgo(240));
  await page.getByRole("button", { name: "A mix of both" }).click();
  await page.getByRole("button", { name: "Next: allergy questions" }).click();
  for (const i of [0, 1, 2]) {
    await page.getByRole("button", { name: "No", exact: true }).nth(i).click();
  }
  await page.getByRole("button", { name: "Next: readiness" }).click();
  for (const sign of ["Sits upright", "Steady head control", "Brings hands", "Watches your food", "tongue-thrust"]) {
    await page.getByRole("checkbox", { name: new RegExp(sign) }).check();
  }
  await page.getByRole("button", { name: "Next: one last thing" }).click();
  await page.getByRole("checkbox", { name: /educational guide/ }).check();
  await page.getByRole("button", { name: /Start fresh/ }).click();
  await page.waitForURL("**/today");
}

async function enableFullDay(page: Page) {
  await page.goto("/account");
  await page.getByRole("button", { name: "Switch to full day view" }).click();
}

/** Flip one module's switch in What you track on /more. */
async function setTracking(page: Page, module: string, on: boolean) {
  await page.goto("/more#tracking");
  await expect(page.getByRole("heading", { name: "What you track" })).toBeVisible();
  const toggle = page.getByRole("switch", { name: `Track ${module}` });
  await expect(toggle).toBeVisible();
  if ((await toggle.getAttribute("aria-checked")) !== String(on)) await toggle.click();
  if (on) await expect(toggle).toBeChecked();
  else await expect(toggle).not.toBeChecked();
}

async function openLogPicker(page: Page) {
  await page.goto("/today");
  await page.getByRole("button", { name: "Log a feed, diaper, sleep, or food" }).click();
  return page.getByRole("navigation", { name: "Primary" });
}

async function openTodayEditor(page: Page) {
  await page.goto("/today");
  await page.getByRole("button", { name: "Customize" }).first().click();
  await expect(page.getByRole("heading", { name: "Choose your cards" })).toBeVisible();
}

test("turning breastfeeding off hides it everywhere, and turning it on brings it back", async ({ page }) => {
  await completeOnboarding(page);
  await enableFullDay(page);

  // A past breastfeed, so there is data to keep.
  await page.goto("/care");
  const breast = page.locator("#breast");
  await breast.getByRole("button", { name: "Enter a past feed" }).click();
  await breast.getByLabel("Right (min)").fill("12");
  await breast.getByRole("button", { name: "Save feed" }).click();
  await expect(page.getByText("Breastfeed · right 12 min")).toBeVisible();

  await setTracking(page, "Breastfeeding", false);

  // /care: the breastfeeding card is gone, the others stay, the entry stays.
  await page.goto("/care");
  await expect(page.getByRole("heading", { name: "Feeding & diapers" })).toBeVisible();
  await expect(page.locator("#bottle")).toBeVisible();
  await expect(page.locator("#diaper")).toBeVisible();
  await expect(page.locator("#breast")).toHaveCount(0);
  await expect(page.getByText("Breastfeed · right 12 min")).toBeVisible();

  // Today editor: the Feeding card now speaks only of bottles.
  await openTodayEditor(page);
  await expect(page.getByText("Bottles today", { exact: true })).toBeVisible();
  await expect(page.getByText("Bottles and breastfeeds today")).toHaveCount(0);

  // Log picker (mobile): no Breastfeed, the rest stay.
  await page.setViewportSize({ width: 390, height: 844 });
  let tabbar = await openLogPicker(page);
  await expect(tabbar.getByRole("link", { name: "Bottle" })).toBeVisible();
  await expect(tabbar.getByRole("link", { name: "Diaper" })).toBeVisible();
  await expect(tabbar.getByRole("link", { name: "Breastfeed" })).toHaveCount(0);

  // Back on: every place offers it again.
  await page.setViewportSize({ width: 1280, height: 800 });
  await setTracking(page, "Breastfeeding", true);
  await page.goto("/care");
  await expect(page.locator("#breast")).toBeVisible();
  await openTodayEditor(page);
  await expect(page.getByText("Bottles and breastfeeds today")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  tabbar = await openLogPicker(page);
  await expect(tabbar.getByRole("link", { name: "Breastfeed" })).toBeVisible();
});

test("turning sleep off removes its tab and card, and /sleep offers it back", async ({ page }) => {
  await completeOnboarding(page);
  await enableFullDay(page);
  await setTracking(page, "Sleep", false);

  // Desktop nav: no Sleep link; Care stays.
  await page.goto("/today");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Care", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Sleep", exact: true })).toHaveCount(0);

  // Today editor: no Sleep row.
  await openTodayEditor(page);
  await expect(page.getByRole("switch", { name: "Show Diapers" })).toBeVisible();
  await expect(page.getByRole("switch", { name: "Show Sleep" })).toHaveCount(0);

  // Mobile: History takes the Sleep tab's slot, and the picker has no Sleep.
  await page.setViewportSize({ width: 390, height: 844 });
  const tabbar = await openLogPicker(page);
  await expect(tabbar.getByRole("link", { name: "History" })).toBeVisible();
  await expect(tabbar.getByRole("link", { name: "Care" })).toBeVisible();
  await expect(tabbar.getByRole("link", { name: "Sleep" })).toHaveCount(0);

  // /sleep explains itself and turns sleep back on in one tap.
  await page.goto("/sleep");
  await expect(page.getByRole("heading", { name: "Turned off: Sleep" })).toBeVisible();
  await page.getByRole("button", { name: "Turn sleep back on" }).click();
  await expect(page.getByRole("heading", { name: "Turned off: Sleep" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Sleep", exact: true })).toBeVisible();
  await page.goto("/today");
  await expect(tabbar.getByRole("link", { name: "Sleep" })).toBeVisible();
});
