# 22.Décembre — Playwright TypeScript E2E Automation (POM)

Repository kiểm thử tự động End-to-End (E2E) cho hệ thống thương mại điện tử **22.Décembre** (`http://localhost:8000`), được xây dựng bằng **Playwright + TypeScript** theo mô hình **Page Object Model (POM)**.

---

## 1. Cấu trúc Thư mục

```text
22decembre-playwright-qa/
├── .github/workflows/
│   └── playwright.yml          # Pipeline CI/CD chạy test & lưu artifact report/trace
├── api-db-tests/
│   ├── 22decembre_api_tests.postman_collection.json # Bộ test API RBAC 4 cấp, throttle:5,1 & validation đặt hàng
│   └── mysql_verification.sql  # Script SQL đối soát mã hóa PII, giá snapshot & đồng bộ tồn kho
├── docs/
│   └── playwright-report.png   # Ảnh chụp màn hình báo cáo Playwright HTML Report
├── pages/
│   ├── BasePage.ts             # Hàm dùng chung + xử lý popup SweetAlert2 (.swal2-*)
│   ├── SearchPage.ts           # Tìm kiếm từ Header & trang /search
│   ├── ProductDetailPage.ts    # Chi tiết sản phẩm, chọn biến thể Size/Màu, Toast
│   ├── CartPage.ts             # Giỏ hàng, giảm giá mua sỉ 10%, Coupon, Checkout Modal
│   ├── LookupOrderPage.ts      # Tra cứu đơn hàng công khai (/api/orders/lookup)
│   └── AdminPage.ts            # Kiểm tra bảo vệ route quản trị (/admin/*)
├── tests/
│   ├── 01-smart-search.spec.ts          # Typo map (ao -> áo, jean -> jeans) & từ đồng nghĩa
│   ├── 02-product-variant-price.spec.ts # Chọn biến thể & cập nhật giá cộng thêm
│   ├── 03-guest-cart-session.spec.ts    # Duy trì giỏ Guest qua sessionStorage.cart_session_id
│   ├── 04-bulk-discount-coupon.spec.ts  # Giảm giá mua sỉ 10% (>=10 SP) + Coupon & chặn trần
│   ├── 05-checkout-cod.spec.ts          # Đặt hàng COD (User đã đăng nhập vs chặn Guest)
│   ├── 06-order-lookup.spec.ts          # Tra cứu đơn công khai bằng order_code + phone
│   └── 07-admin-rbac.spec.ts            # Kiểm tra chặn truy cập trái phép trang & API quản trị
├── utils/
│   └── authHelper.ts           # page.addInitScript() bơm Sanctum token & expires_at
├── playwright.config.ts        # baseURL: http://localhost:8000, screenshot & trace on failure
├── tsconfig.json
└── package.json
```

---

## 2. Phạm vi Tự động hóa & Lý do Loại trừ (Exclusions)

### Các luồng ĐƯỢC loại trừ khỏi bộ E2E tự động:
1. **Đăng nhập / Đăng ký qua UI (`/login`, `/register`):**
   - Endpoint `POST /api/login` bắt buộc **Mews Captcha** (`captcha_api`) và áp dụng giới hạn tần suất **`throttle:5,1`** (tối đa 5 request/phút, vượt ngưỡng trả HTTP `429`). Việc tự động giải hoặc vượt qua Captcha vi phạm nguyên tắc bảo mật kiểm thử và gây flaky test.
2. **Đăng nhập Mạng xã hội OAuth2 (Google / Facebook):**
   - Phụ thuộc luồng xác thực bên thứ ba (2FA, chính sách chống bot của Google/Meta), không phù hợp để chạy trong pipeline E2E định kỳ.
3. **Thanh toán qua cổng VNPay Sandbox:**
   - Redirect ra tên miền ngoài (`sandbox.vnpayment.vn`) có thể thay đổi giao diện hoặc áp dụng cơ chế chống bot/OTP ngân hàng.

### Giải pháp thay thế cho kịch bản cần đăng nhập:
Sử dụng hàm `injectAuthSession()` trong [`utils/authHelper.ts`](utils/authHelper.ts) với `page.addInitScript()` để bơm sẵn Sanctum Bearer Token (`token`), `user_role`, và `expires_at` vào `localStorage` trước khi trang được tải (lấy từ biến môi trường `.env` hoặc GitHub Secrets `TEST_USER_TOKEN`, `TEST_STAFF_TOKEN`, `TEST_ADMIN_TOKEN`).

---

## 3. Hướng dẫn Cài đặt & Chạy kiểm thử

```bash
# 1. Cài đặt dependencies & trình duyệt Chromium
npm install
npx playwright install chromium

# 2. Tạo file .env từ mẫu (bổ sung token nếu chạy các case cần đăng nhập)
cp .env.example .env

# 3. Kiểm tra kiểu TypeScript
npm run typecheck

# 4. Chạy toàn bộ test (đảm bảo web app đang chạy tại http://localhost:8000)
npm test

# 5. Xem báo cáo HTML
npm run report
```

---

## 4. Kết quả Playwright HTML Report

![Playwright HTML Report](docs/playwright-report.png)

> Kết quả chạy trên `http://localhost:8000`: **14 passed**, **2 skipped** (các case yêu cầu biến môi trường `TEST_USER_TOKEN` / `TEST_STAFF_TOKEN`), **0 failed** (14.9s).

---

## 5. Kiểm thử API (Postman) & Đối soát Dữ liệu (MySQL)

- **Postman Collection:** Import file [`api-db-tests/22decembre_api_tests.postman_collection.json`](api-db-tests/22decembre_api_tests.postman_collection.json) vào Postman, cấu hình các biến `baseUrl`, `userToken`, `staffToken`, `adminToken` và chạy qua Collection Runner để kiểm tra:
  - Phân quyền RBAC 4 cấp (`Guest` → `401`, `User` → `403`, `Staff` → `200`/`403` SuperAdmin, `Admin` → `200`, bảo vệ Root Admin `403`).
  - Giới hạn tần suất `throttle:5,1` trên `/api/forgot-password` và `/api/login` (`429 Too Many Attempts` ở request thứ 6 trong 1 phút).
  - Validation đặt hàng `/api/checkout/process` (`422` thiếu trường/sai email/sai coupon/sai `payment_method`, chặn Guest đặt COD).
- **MySQL Verification:** Chạy file [`api-db-tests/mysql_verification.sql`](api-db-tests/mysql_verification.sql) trên database `laravel_app` để đối soát mã hóa AES-256 (`users.phone`, `users.address`), toàn vẹn giá snapshot (`order_items`), đồng bộ tồn kho (`products.stock_quantity` vs `SUM(product_variants.quantity)`) và schema/enum thực tế.

