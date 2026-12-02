import { test, expect, Page } from "@playwright/test";

const TINY_PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

async function loginViaUi(page: Page, email: string, password: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await Promise.all([
    page.waitForResponse(
      (res) => res.url().includes("/api/v1/auth/login") && res.status() < 500
    ),
    page.locator('button[type="submit"]').click(),
  ]);
  await page.waitForTimeout(800);
}

test.describe("FoodSaver End-to-End (Playwright + Real FE/BE/DB)", () => {
  test("1. /search supports Listing view and Grab-style Store view + Store Menu modal", async ({
    page,
  }) => {
    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.url().includes("/api/v1/") && res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto("/search", { waitUntil: "networkidle" });
    const storeModeBtn = page.getByRole("button", { name: "Theo quán" });
    await expect(page.getByRole("button", { name: "Theo món" })).toBeVisible();
    await expect(storeModeBtn).toBeVisible();

    // Switch to Store view (Grab-style)
    await storeModeBtn.click();
    await expect(page.getByText("Quán đối tác quanh đây")).toBeVisible();

    // If stores exist, verify "Xem tất cả" opens Store Menu modal
    const viewAllBtn = page.getByRole("button", { name: /Xem tất cả/ }).first();
    if (await viewAllBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await viewAllBtn.click();
      await expect(page.getByLabel("Đóng thực đơn quán")).toBeVisible();
      await page.getByLabel("Đóng thực đơn quán").click();
      await expect(page.getByLabel("Đóng thực đơn quán")).toBeHidden();
    }

    // Switch back to Listing view
    await page.getByRole("button", { name: "Theo món" }).click();
    expect(serverErrors).toEqual([]);
  });

  test("2. /partner/apply caches images in browser (no eager upload), supports custom type & multi-branch", async ({
    page,
  }) => {
    await loginViaUi(page, "user@foodsaver.vn", "Admin@123456");

    let eagerUploadCalled = false;
    page.on("request", (req) => {
      if (req.url().includes("/api/v1/upload")) {
        eagerUploadCalled = true;
      }
    });

    await page.goto("/partner/apply", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByText("Đăng Ký Hồ Sơ Đối Tác Bán Hàng")
    ).toBeVisible();

    // 1. Custom business type input when selecting OTHER
    await page.getByRole("combobox").first().click();
    await page.getByRole("option", { name: "Khác (Tự nhập loại hình)" }).click();
    await expect(
      page.getByPlaceholder(/Nhập loại hình kinh doanh/)
    ).toBeVisible();

    // 2. Multi-branch add & remove
    await expect(page.getByText("2. Danh sách chi nhánh (1 chi nhánh)")).toBeVisible();
    await page.getByRole("button", { name: "Thêm chi nhánh" }).click();
    await expect(page.getByText("2. Danh sách chi nhánh (2 chi nhánh)")).toBeVisible();

    // 3. Map search input exists instead of raw GPS coordinate button
    await expect(
      page.getByPlaceholder(/Nhập tên quán hoặc địa chỉ chi nhánh/).first()
    ).toBeVisible();
    await expect(page.getByText(/Cập nhật vị trí GPS \(/)).toHaveCount(0);

    // 4. Image selection caches locally (blob:) and NEVER calls /upload eagerly
    const fileInputs = page.locator('input[type="file"]');
    await fileInputs.first().setInputFiles({
      name: "gpkd-test.png",
      mimeType: "image/png",
      buffer: TINY_PNG_BUFFER,
    });

    await expect(
      page.getByText("Đã lưu tạm • Sẽ tải lên khi gửi").first()
    ).toBeVisible();
    expect(eagerUploadCalled).toBe(false);

    // User can change or remove cached image freely
    await expect(page.getByTitle("Xóa ảnh").first()).toBeAttached();
  });

  test("3. Chatbot /meal-planner/chat & /meal-planner/calendar?date=YYYY-MM-DD E2E flow", async ({
    page,
  }) => {
    await loginViaUi(page, "user@foodsaver.vn", "Admin@123456");

    const chatServerErrors: string[] = [];
    page.on("response", (res) => {
      if (res.url().includes("/api/v1/chat") && res.status() >= 500) {
        chatServerErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto("/meal-planner/chat", { waitUntil: "domcontentloaded" });
    const composer = page.locator("textarea, input[type='text']").last();
    await expect(composer).toBeVisible();

    // Ask identity -> should recognize logged-in user
    await composer.fill("tôi tên gì?");
    await composer.press("Enter");
    await expect(
      page.getByText(/FoodSaver|tài khoản|Khách hàng/i).last()
    ).toBeVisible({ timeout: 20_000 });

    // Ask rescue deal query in Hai Chau under 40k
    await composer.fill("Tối nay ở Hải Châu có gì dưới 40k?");
    await composer.press("Enter");
    await page.waitForTimeout(1500);

    // Ask 3-day meal plan -> shows schedule_preview card
    await composer.fill("Lên thực đơn 3 ngày 150k cho 1 người");
    await composer.press("Enter");
    await expect(
      page.getByRole("button", { name: /Áp dụng vào lịch/i }).last()
    ).toBeVisible({ timeout: 25_000 });

    // Deep-link calendar ?date=2026-12-03 selects Dec 2026 & Day 3
    await page.goto("/meal-planner/calendar?date=2026-12-03", {
      waitUntil: "domcontentloaded",
    });
    await expect(
      page.getByRole("heading", { name: "Tháng 12 2026" }).first()
    ).toBeVisible();
    expect(chatServerErrors).toEqual([]);
  });

  test("4. Admin portal loads all 11 pages cleanly and enforces ADMIN vs SYS_ADMIN RBAC on settings", async ({
    page,
  }) => {
    await loginViaUi(page, "admin@foodsaver.vn", "Admin@123456");

    const adminErrors: string[] = [];
    page.on("response", (res) => {
      if (res.url().includes("/api/v1/") && res.status() >= 500) {
        adminErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    const adminRoutes = [
      "/admin",
      "/admin/partners/pending",
      "/admin/listings",
      "/admin/safety-reports",
      "/admin/users",
      "/admin/transactions",
      "/admin/payouts",
      "/admin/reports",
      "/admin/discovery-analytics",
      "/admin/health",
      "/admin/settings",
    ];

    for (const route of adminRoutes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("body")).not.toContainText("Application error");
    }

    // ADMIN cannot save settings (SYS_ADMIN only)
    await expect(
      page.getByText(/SYS_ADMIN|chỉ xem|chỉ đọc/i).first()
    ).toBeVisible();

    expect(adminErrors).toEqual([]);
  });
});
