import { test, expect } from '@playwright/test';
import { AdminPage } from '../pages/AdminPage';
import { clearAuthSession } from '../utils/authHelper';

test.describe('Admin Access Control & RBAC Protection', () => {
  test('should redirect unauthenticated visitor from /admin routes to /login', async ({ page }) => {
    await clearAuthSession(page);
    const adminPage = new AdminPage(page);

    await adminPage.openRoute('/admin');
    await adminPage.expectRedirectedToLogin();

    await adminPage.openRoute('/admin/quan-ly-nguoi-dung');
    await adminPage.expectRedirectedToLogin();

    await adminPage.openRoute('/admin/thong-ke-bao-cao');
    await adminPage.expectRedirectedToLogin();
  });

  test('should block unauthenticated requests to protected admin APIs with 401', async ({ request }) => {
    const headers = { Accept: 'application/json' };
    const usersRes = await request.get('/api/admin/users', { headers });
    expect(usersRes.status()).toBe(401);

    const statsRes = await request.get('/api/admin/statistics/overview', { headers });
    expect(statsRes.status()).toBe(401);

    const ordersRes = await request.get('/api/admin/orders', { headers });
    expect(ordersRes.status()).toBe(401);
  });

  test('should block non-admin (user/staff) tokens on SuperAdmin APIs with 403', async ({ request }) => {
    const staffToken = process.env.TEST_STAFF_TOKEN;
    const userToken = process.env.TEST_USER_TOKEN;
    test.skip(!staffToken && !userToken, 'Skipped: set TEST_STAFF_TOKEN or TEST_USER_TOKEN to verify 403 RBAC');

    if (userToken) {
      const res = await request.get('/api/admin/products', {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      expect(res.status()).toBe(403);
    }

    if (staffToken) {
      const usersRes = await request.get('/api/admin/users', {
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(usersRes.status()).toBe(403);

      const statsRes = await request.get('/api/admin/statistics/overview', {
        headers: { Authorization: `Bearer ${staffToken}` },
      });
      expect(statsRes.status()).toBe(403);
    }
  });
});
