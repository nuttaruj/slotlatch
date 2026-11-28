import { expect, test } from "@playwright/test";

test("v5.0 4-Step Booking Flow, Concurrency Simulator (201 vs 409), Embed, RBAC, and Mobile 375px", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "SlotLatch" })).toBeVisible();

  // 1. Trigger Concurrent Request Simulation in API Inspector
  await page
    .getByRole("button", { name: "Simulate Concurrent Request" })
    .click();
  await expect(page.getByTestId("race-results")).toBeVisible();
  await expect(page.getByText("201 Created", { exact: true })).toBeVisible();
  await expect(page.getByText("409 Conflict", { exact: true })).toBeVisible();

  // 2. Complete 4-Step Booking Flow on free slot (15:30)
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "15:30" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Confirm Booking" }).click();
  await expect(page.getByTestId("booking-confirmed-receipt")).toBeVisible();

  // 3. Verify Embed Widget theme toggle
  await page.getByRole("link", { name: "2. Embed" }).click();
  await page.waitForURL(/\/embed/);
  await page.getByRole("button", { name: "Midnight Slate" }).click();
  await expect(page.getByTestId("embed-snippet")).toContainText(
    'data-theme="dark"'
  );

  // 4. Verify RBAC Role Switcher
  await page.getByRole("link", { name: "3. RBAC" }).click();
  await page.waitForURL(/\/dashboard/);
  await expect(page.getByRole("button", { name: "Reset Data" })).toBeVisible();

  await page.getByRole("button", { name: "Customer" }).click();
  await expect(page.getByRole("button", { name: "Reset Data" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);

  await page.getByRole("button", { name: "Admin" }).click();
  await expect(page.getByRole("button", { name: "Reset Data" })).toBeVisible();

  // 5. Verify 375px mobile has zero horizontal overflow
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth
  );
  expect(overflow).toBe(true);
});
