import { test, expect } from '@playwright/test';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { CartPage } from '../pages/CartPage';
import { injectAuthSession } from '../utils/authHelper';

test.describe('Checkout COD (Authenticated User vs Guest Restriction)', () => {
  test('should reject Guest COD checkout at API level', async ({ request }) => {
    const response = await request.post('/api/checkout/process', {
      data: {
        full_name: 'Guest Tester',
        email: 'guest@example.com',
        phone: '0901234567',
        address: '123 Vintage Street',
        payment_method: 'cod',
        session_id: 'sess_playwright_guest_test',
        items: [
          {
            id: 1,
            quantity: 1,
            attributes: { Size: 'L', 'Màu': 'Đen' },
          },
        ],
      },
    });

    expect(response.status()).toBe(500);
    const body = await response.json();
    expect(body.success).toBe(false);
    expect(body.message).toContain('Khách vãng lai bắt buộc phải thanh toán qua VNPay');
  });

  test('should complete COD checkout for authenticated user with injected Sanctum token', async ({ page }) => {
    const userToken = process.env.TEST_USER_TOKEN;
    test.skip(!userToken, 'Skipped: set TEST_USER_TOKEN in .env to run authenticated COD checkout');

    await injectAuthSession(page, {
      token: userToken!,
      role: 'user',
    });

    const detailPage = new ProductDetailPage(page);
    const cartPage = new CartPage(page);

    await detailPage.openProduct('ao-thun-basic-cotton-trang');
    await detailPage.selectSize('L');
    await detailPage.selectColor('Đen');
    await detailPage.setQuantity(1);
    await detailPage.clickAddToCart();
    await detailPage.expectToastMessage('Đã thêm sản phẩm vào giỏ hàng!');

    await cartPage.open();
    await cartPage.openCheckoutModal();

    const checkoutResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/checkout/process') && res.request().method() === 'POST'
    );

    await cartPage.submitCheckout({
      fullName: 'User QA Automation',
      email: 'user1@example.com',
      phone: '0901234567',
      address: 'So 1 Dai Co Viet, Ha Noi',
      paymentMethod: 'cod',
    });

    const checkoutResponse = await checkoutResponsePromise;
    expect(checkoutResponse.status()).toBe(200);
    const data = await checkoutResponse.json();
    expect(data.success).toBe(true);
    expect(data.type).toBe('cod');
    expect(data.order_code).toMatch(/^ORD/);

    await expect(cartPage.emptyCartBox).toBeVisible({ timeout: 10000 });
  });
});
