import { Page } from '@playwright/test';

export type UserRole = 'user' | 'staff' | 'admin';

export interface AuthInjectionOptions {
  token: string;
  role: UserRole;
  expiresAt?: string;
}

/**
 * Injects a pre-issued Laravel Sanctum Bearer token, user_role, and expires_at
 * into localStorage before any application script executes.
 *
 * Used to keep E2E tests deterministic without hitting POST /api/login
 * (which is gated by Mews Captcha and throttle:5,1 rate limiting).
 */
export async function injectAuthSession(
  page: Page,
  options: AuthInjectionOptions
): Promise<void> {
  const expiresAt =
    options.expiresAt ??
    new Date(Date.now() + 60 * 60 * 1000).toISOString(); // Default: +1 hour

  await page.addInitScript(
    ({ token, role, expires }) => {
      window.localStorage.setItem('token', token);
      window.localStorage.setItem('user_role', role);
      window.localStorage.setItem('expires_at', expires);
    },
    { token: options.token, role: options.role, expires: expiresAt }
  );
}

/**
 * Clears Sanctum auth keys from localStorage before page load.
 */
export async function clearAuthSession(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.removeItem('token');
    window.localStorage.removeItem('user_role');
    window.localStorage.removeItem('expires_at');
  });
}
