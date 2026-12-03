import { test, expect } from '@playwright/test';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { CartPage } from '../pages/CartPage';

test.describe('Bulk Discount (10% for >=10 items) + Coupon Stacking & Subtotal Cap', () => {
  test('should apply 10% bulk discount for 10 items and stack with WELCOME2026 coupon', async ({ page }) => {
    const detailPage = new ProductDetailPage(page);
    const cartPage = new CartPage(page);

    await detailPage.openProduct('ao-thun-basic-cotton-trang');
    await detailPage.selectSize('L');
    await detailPage.selectColor('Đen');
    await detailPage.setQuantity(10);
    await detailPage.clickAddToCart();
    await detailPage.expectToastMessage('Đã thêm sản phẩm vào giỏ hàng!');

    await cartPage.open();

    // 10 * 150,000 = 1,500,000; 10% bulk discount = -150,000 -> 1,350,000
    await expect(cartPage.bulkDiscountRow).toBeVisible();
    await expect(cartPage.bulkDiscountRow).toContainText('150.000');
    expect(await cartPage.getTotalAmountNumber()).toBe(1350000);

    // Apply fixed coupon WELCOME2026 (-50,000) -> 1,300,000
    await cartPage.applyCoupon('WELCOME2026');
    await expect(cartPage.couponDiscountRow).toBeVisible();
    await expect(cartPage.couponDiscountRow).toContainText('50.000');
    expect(await cartPage.getTotalAmountNumber()).toBe(1300000);
  });

  test('should cap total discount at subtotal so finalTotal never goes negative', async ({ page }) => {
    const detailPage = new ProductDetailPage(page);
    const cartPage = new CartPage(page);

    // Simulate a large coupon discount (> subtotal) from /api/cart/check-coupon
    await page.route('**/api/cart/check-coupon', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          discount_amount: 5000000,
          message: 'Áp dụng mã giảm giá thành công',
        }),
      });
    });

    await detailPage.openProduct('ao-thun-basic-cotton-trang');
    await detailPage.selectSize('L');
    await detailPage.selectColor('Đen');
    await detailPage.setQuantity(1);
    await detailPage.clickAddToCart();
    await detailPage.expectToastMessage('Đã thêm sản phẩm vào giỏ hàng!');

    await cartPage.open();
    await cartPage.applyCoupon('MEGA_DISCOUNT');
    await expect(cartPage.couponDiscountRow).toBeVisible();

    const finalTotal = await cartPage.getTotalAmountNumber();
    expect(finalTotal).toBe(0);
  });
});
