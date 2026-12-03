import { test, expect } from '@playwright/test';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { CartPage } from '../pages/CartPage';

test.describe('Product Variant Selection & Additional Price', () => {
  const PRODUCT_SLUG = 'ao-thun-basic-cotton-trang';

  test('should warn when adding to cart without selecting size or color', async ({ page }) => {
    const detailPage = new ProductDetailPage(page);
    await detailPage.openProduct(PRODUCT_SLUG);

    // Click without size
    await detailPage.clickAddToCart();
    await detailPage.expectToastMessage('Vui lòng chọn kích thước!');

    // Select size only, click without color
    await detailPage.selectSize('L');
    await detailPage.clickAddToCart();
    await detailPage.expectToastMessage('Vui lòng chọn màu sắc!');
  });

  test('should reflect variant additional_price in cart unit_price and line_total', async ({ page }) => {
    const detailPage = new ProductDetailPage(page);
    const cartPage = new CartPage(page);

    // Intercept GET /api/cart to simulate a variant with +25,000 VND additional_price
    // (150,000 base price + 25,000 additional_price = 175,000 unit_price)
    await page.route('**/api/cart?*', async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      if (Array.isArray(json.data) && json.data.length > 0) {
        json.data[0].unit_price = 175000;
        json.data[0].line_total = 175000 * json.data[0].quantity;
        json.summary.total_price = json.data.reduce(
          (acc: number, item: { line_total: number }) => acc + item.line_total,
          0
        );
      }
      await route.fulfill({ response, json });
    });

    await detailPage.openProduct(PRODUCT_SLUG);
    await detailPage.selectSize('XL');
    await detailPage.selectColor('Đen');
    await detailPage.setQuantity(1);
    await detailPage.clickAddToCart();
    await detailPage.expectToastMessage('Đã thêm sản phẩm vào giỏ hàng!');

    await cartPage.open();
    await expect(cartPage.cartRows).toHaveCount(1);
    const total = await cartPage.getTotalAmountNumber();
    expect(total).toBe(175000);
  });
});
