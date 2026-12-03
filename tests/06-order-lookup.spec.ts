import { test, expect } from '@playwright/test';
import { LookupOrderPage } from '../pages/LookupOrderPage';

test.describe('Public Order Lookup (/api/orders/lookup)', () => {
  test('should return order details for valid order_code + phone without authentication', async ({ page, request }) => {
    const lookupPage = new LookupOrderPage(page);
    const response = await lookupPage.lookupOrderByApi(
      request,
      'ORD1794317430XSEI',
      '0999999999'
    );

    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('success');
    expect(body.data.order_code).toBe('ORD1794317430XSEI');
    expect(body.data.phone).toBe('0999999999');
    expect(Array.isArray(body.data.order_items)).toBe(true);
  });

  test('should return 404 when order_code and phone do not match', async ({ page, request }) => {
    const lookupPage = new LookupOrderPage(page);
    const response = await lookupPage.lookupOrderByApi(
      request,
      'ORD1794317430XSEI',
      '0900000000'
    );

    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body.status).toBe('error');
    expect(body.message).toContain('không chính xác');
  });
});
