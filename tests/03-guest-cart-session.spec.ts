import { test, expect } from '@playwright/test';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { CartPage } from '../pages/CartPage';

test.describe('Guest Cart Persistence via sessionStorage.cart_session_id', () => {
  test('should persist guest cart items across page reload and enforce VNPay-only checkout', async ({ page }) => {
    const detailPage = new ProductDetailPage(page);
    const cartPage = new CartPage(page);

    await detailPage.openProduct('ao-thun-basic-cotton-trang');
    await detailPage.selectSize('M');
    await detailPage.selectColor('Đen');
    await detailPage.setQuantity(1);
    await detailPage.clickAddToCart();
    await detailPage.expectToastMessage('Đã thêm sản phẩm vào giỏ hàng!');

    const sessionId = await detailPage.getCartSessionId();
    expect(sessionId).toBeTruthy();
    expect(sessionId).toMatch(/^sess_/);

    await cartPage.open();
    await expect(cartPage.cartRows).toHaveCount(1);

    // Reload and verify persistence via sessionStorage.cart_session_id
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(cartPage.loadingBanner).toBeHidden({ timeout: 15000 });
    await expect(cartPage.cartRows).toHaveCount(1);
    expect(await cartPage.getCartSessionId()).toBe(sessionId);

    // Open checkout modal and verify Guest is restricted to VNPay (no COD option)
    await cartPage.openCheckoutModal();
    const paymentOptions = await cartPage.paymentMethodSelect.locator('option').allInnerTexts();
    expect(paymentOptions.some((opt) => opt.includes('VNPAY'))).toBeTruthy();
    expect(paymentOptions.some((opt) => opt.includes('COD'))).toBeFalsy();
  });
});
