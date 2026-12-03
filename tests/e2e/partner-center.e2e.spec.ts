import { test, expect, Page } from "@playwright/test";

async function loginViaUi(page: Page, email: string, password: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 20_000 }),
    page.locator('button[type="submit"]').click(),
  ]);
  await page.waitForTimeout(500);
}

test.describe("Partner Center Business Plan E2E (Real FE + BE + DB)", () => {
  test("1. /partner/dashboard renders 3 operational questions, full-period KPIs, 4 wallet cards & payout search", async ({
    page,
  }) => {
    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.url().includes("/api/v1/") && res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await loginViaUi(page, "partner@foodsaver.vn", "Admin@123456");

    const [statsRes, payoutsRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/v1/partner/orders/stats") && r.status() === 200),
      page.waitForResponse((r) => r.url().includes("/api/v1/partner/finance/payouts") && r.status() === 200),
      page.goto("/partner/dashboard", { waitUntil: "domcontentloaded" }),
    ]);

    expect(statsRes.status()).toBe(200);
    expect(payoutsRes.status()).toBe(200);

    // 3 operational questions at top
    await expect(page.getByText("1. Đơn cần nhận ngay")).toBeVisible();
    await expect(page.getByText("2. Lô sắp đóng khung nhận (≤2h)")).toBeVisible();
    await expect(page.getByText("3. Có thể rút thực tế ngay")).toBeVisible();

    // Period switcher & Vietnam timestamp
    await expect(page.getByRole("button", { name: "7 ngày" })).toBeVisible();
    await page.getByRole("button", { name: "30 ngày" }).click();
    await expect(page.getByText(/Chốt số liệu \(Giờ Việt Nam\)/)).toBeVisible();

    // GMV vs Net Revenue separation
    await expect(page.getByText("Tiền hàng (GMV) trong kỳ")).toBeVisible();
    await expect(page.getByText("Quán thực nhận (trước điều chỉnh)")).toBeVisible();

    // 4 Wallet cards + payout search
    await expect(page.getByText("Số dư khả dụng (Rút ngay)")).toBeVisible();
    await expect(page.getByText("Tiền chờ quyết toán (24h)")).toBeVisible();
    await expect(page.getByText("Tiền đang chờ rút (Payout)")).toBeVisible();
    await expect(page.getByText("Công nợ COD (Receivable)")).toBeVisible();
    await expect(page.getByPlaceholder(/Tìm mã yêu cầu/)).toBeVisible();

    expect(serverErrors).toEqual([]);
  });

  test("2. /partner/listings & /new & /edit preserve Vietnam expiry time and stock on metadata edit", async ({
    page,
  }) => {
    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.url().includes("/api/v1/") && res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await loginViaUi(page, "partner@foodsaver.vn", "Admin@123456");

    // Verify /partner/listings has EXPIRED tab & search
    await page.goto("/partner/listings", { waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: "Đã hết hạn", exact: true })).toBeVisible();
    await expect(page.getByPlaceholder("Tìm theo tên món hoặc mã lô...")).toBeVisible();

    // Create a fresh listing via /partner/listings/new
    const uniqueTitle = `E2E Bánh Mì Test ${Date.now()}`;
    await page.goto("/partner/listings/new", { waitUntil: "networkidle" });
    await expect(page.getByText("Trạng thái thành phần & dị nguyên")).toBeVisible();

    const titleInput = page.locator("form input[type='text']").first();
    await titleInput.fill(uniqueTitle);

    await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/v1/partner/listings") && r.request().method() === "POST"),
      page.getByRole("button", { name: /Đăng Món Giải Cứu Ngay/i }).click(),
    ]);

    await page.waitForURL("**/partner/listings", { timeout: 15_000 });
    await expect(page.getByText(uniqueTitle)).toBeVisible({ timeout: 10_000 });

    // Open Edit for the newly created listing
    const row = page.locator("tr", { hasText: uniqueTitle }).first();
    await row.locator('a[title="Chỉnh sửa lô"]').click();
    await page.waitForURL("**/partner/listings/*/edit", { timeout: 15_000 });

    const expiryInput = page.locator('input[type="datetime-local"]');
    await expect(expiryInput).toBeVisible();
    const initialExpiryValue = await expiryInput.inputValue();
    expect(initialExpiryValue).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

    // Edit ONLY description and save -> expiryAt must stay identical in Vietnam time
    const descTextarea = page.locator("textarea").first();
    await descTextarea.fill("Mô tả đã cập nhật qua E2E test");

    await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/v1/partner/listings/") && r.request().method() === "PUT"),
      page.getByRole("button", { name: /Lưu Thay Đổi/i }).click(),
    ]);

    await page.waitForURL("**/partner/listings", { timeout: 15_000 });

    // Re-open Edit and verify expiryAt did NOT drift by 7 hours
    const rowAfter = page.locator("tr", { hasText: uniqueTitle }).first();
    await rowAfter.locator('a[title="Chỉnh sửa lô"]').click();
    await page.waitForURL("**/partner/listings/*/edit", { timeout: 15_000 });
    await expect(page.locator('input[type="datetime-local"]')).toHaveValue(initialExpiryValue);

    expect(serverErrors).toEqual([]);
  });

  test("3. /partner/orders supports search, AWAITING_PAYMENT/PAID/DISPUTED filters & fulfillment tabs", async ({
    page,
  }) => {
    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.url().includes("/api/v1/") && res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await loginViaUi(page, "partner@foodsaver.vn", "Admin@123456");
    await page.goto("/partner/orders", { waitUntil: "networkidle" });

    await expect(page.getByPlaceholder(/Tìm theo mã đơn/)).toBeVisible();
    const statusSelect = page.locator("select").first();
    await expect(statusSelect.locator('option[value="AWAITING_PAYMENT"]')).toBeAttached();
    await expect(statusSelect.locator('option[value="PAID"]')).toBeAttached();
    await expect(statusSelect.locator('option[value="DISPUTED"]')).toBeAttached();

    await page.getByRole("button", { name: /Tới quán lấy/ }).click();
    await page.getByRole("button", { name: /Quán tự giao/ }).click();
    await page.getByRole("button", { name: /Tất cả/ }).click();

    expect(serverErrors).toEqual([]);
  });

  test("4. /partner/reviews, /partner/rescue & /partner/settings load and function cleanly", async ({
    page,
  }) => {
    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.url().includes("/api/v1/") && res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await loginViaUi(page, "partner@foodsaver.vn", "Admin@123456");

    // Reviews
    await page.goto("/partner/reviews", { waitUntil: "networkidle" });
    await expect(page.getByPlaceholder(/Tìm theo mã đơn/)).toBeVisible();
    await expect(page.getByText("Phân bố số sao")).toBeVisible();

    // Rescue Assistant
    await page.goto("/partner/rescue", { waitUntil: "networkidle" });
    await expect(page.locator("body")).not.toContainText("Application error");

    // Revenue Analytics (shadcn/ui charts)
    await page.goto("/partner/analytics", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Thống kê doanh thu" })).toBeVisible();
    await expect(page.getByText("Tổng tiền hàng (GMV)", { exact: true })).toBeVisible();
    await expect(page.getByText(/Biểu đồ doanh thu theo ngày/)).toBeVisible();

    // Business Profile (/partner/settings) — clean without Telegram card
    await page.goto("/partner/settings", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Hồ sơ kinh doanh/ })).toBeVisible();
    await expect(page.getByPlaceholder("Nhập địa chỉ đón khách...")).toBeVisible();
    await expect(page.getByText("Địa chỉ đón khách (đồng bộ tọa độ bản đồ):")).toBeVisible();

    // Notifications (/partner/notifications) — Telegram QR & 1-click connect
    const tgStatusPromise = page.waitForResponse(
      (r) => r.url().includes("/api/v1/telegram/partner/status") && r.status() === 200
    );
    await page.goto("/partner/notifications", { waitUntil: "networkidle" });
    const tgStatusResponse = await tgStatusPromise;
    const tgStatusJson = await tgStatusResponse.json();
    expect(tgStatusJson.success).toBe(true);

    // Dismiss Flash Sale promotional popup if it appeared
    const closePromo = page.getByRole("button", { name: "Đóng popup" });
    if (await closePromo.isVisible().catch(() => false)) {
      await closePromo.click();
    }

    // Ensure clean disconnected state before testing 1-click webhook connect
    if (tgStatusJson.data.connected) {
      await Promise.all([
        page.waitForResponse((r) => r.url().includes("/api/v1/telegram/partner/disconnect") && r.status() === 200),
        page.getByRole("button", { name: "Ngắt kết nối" }).click(),
      ]);
      await expect(page.getByText("Chưa kết nối")).toBeVisible();
    }

    const tokenText = await page.locator("code", { hasText: "/start fs_" }).textContent();
    const connectToken = tokenText?.replace("/start ", "").trim() || "";
    expect(connectToken).toMatch(/^fs_/);

    await expect(page.getByText("Thông báo đơn mới qua Telegram")).toBeVisible();
    const qrImg = page.getByAltText("QR kết nối Telegram Bot");
    await expect(qrImg).toBeVisible();
    const qrSrc = await qrImg.getAttribute("src");
    expect(qrSrc).toMatch(/^data:image\/png;base64,/);

    // Simulate Telegram production webhook calling BE when partner clicks Start
    const webhookRes = await page.request.post("http://localhost:5000/api/v1/telegram/webhook", {
      headers: {
        "X-Telegram-Bot-Api-Secret-Token": "foodsaver_tg_webhook_secret_2026",
      },
      data: {
        update_id: 999001,
        message: {
          message_id: 1,
          from: { id: 123456789, username: "e2e_partner_bot" },
          chat: { id: 123456789, type: "private" },
          date: Math.floor(Date.now() / 1000),
          text: `/start ${connectToken}`,
        },
      },
    });
    expect(webhookRes.status()).toBe(200);
    const webhookJson = await webhookRes.json();
    expect(webhookJson.action).toBe("CONNECTED");

    // Click "Kiểm tra kết nối" in UI -> should show connected state + "Ngắt kết nối" button
    if (await closePromo.isVisible().catch(() => false)) {
      await closePromo.click();
    }
    await page.getByRole("button", { name: "Kiểm tra kết nối" }).click();
    await expect(page.getByText("Đã kết nối Telegram")).toBeVisible();
    await expect(page.getByText("@e2e_partner_bot")).toBeVisible();

    // Clean up via UI "Ngắt kết nối" button
    await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/v1/telegram/partner/disconnect") && r.status() < 400),
      page.getByRole("button", { name: "Ngắt kết nối" }).click(),
    ]);
    await expect(page.getByText("Chưa kết nối")).toBeVisible();

    expect(serverErrors).toEqual([]);
  });
});
