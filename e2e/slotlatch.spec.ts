import { expect, test } from "@playwright/test";

test("Concurrency Simulator (201 vs 409), Embed Widget, and RBAC Role Switcher", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "SlotLatch" })).toBeVisible();

  // Trigger Race-Condition Simulator
  await page.getByRole("button", { name: "Simulate 2 Concurrent Users" }).click();
  await expect(page.getByTestId("race-results")).toBeVisible();
  await expect(page.getByText("201 Created", { exact: true })).toBeVisible();
  await expect(page.getByText("409 Conflict", { exact: true })).toBeVisible();

  // Navigate to Embed Widget
  await page.getByRole("link", { name: "2. Embed Widget" }).click();
  await page.waitForURL(/\/embed/);
  await page.getByRole("button", { name: "Light Daylight" }).click();
  await expect(page.getByTestId("embed-snippet")).toContainText(
    'data-theme="light"'
  );

  // Navigate to RBAC Dashboard
  await page.getByRole("link", { name: "3. RBAC Dashboard" }).click();
  await page.waitForURL(/\/dashboard/);
  await expect(page.getByRole("button", { name: "Reset Demo Data" })).toBeVisible();

  // Switch role to Customer -> Reset Demo Data & Delete hidden
  await page.getByRole("button", { name: "Customer" }).click();
  await expect(page.getByRole("button", { name: "Reset Demo Data" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);

  // Switch back to Admin
  await page.getByRole("button", { name: "Admin" }).click();
  await expect(page.getByRole("button", { name: "Reset Demo Data" })).toBeVisible();
});
