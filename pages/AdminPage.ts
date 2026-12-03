import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class AdminPage extends BasePage {
  readonly sidebarNav: Locator;
  readonly navLinks: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebarNav = page.locator('.admin-sidebar .sidebar-nav');
    this.navLinks = page.locator('.admin-sidebar .sidebar-nav .nav-item');
  }

  async openRoute(path: string): Promise<void> {
    await this.goto(path);
  }

  async expectRedirectedToLogin(): Promise<void> {
    await expect(this.page).toHaveURL(/\/login/);
  }
}
