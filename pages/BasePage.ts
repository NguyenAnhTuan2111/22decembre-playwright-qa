import { Page, Locator, expect } from '@playwright/test';

export class BasePage {
  readonly page: Page;

  // SweetAlert2 shared selectors
  readonly swalPopup: Locator;
  readonly swalTitle: Locator;
  readonly swalHtmlContainer: Locator;
  readonly swalConfirmButton: Locator;
  readonly swalCancelButton: Locator;

  // Header & shared UI elements
  readonly searchToggleBtn: Locator;
  readonly headerSearchInput: Locator;
  readonly headerSearchBtn: Locator;
  readonly cartBadgeCount: Locator;

  constructor(page: Page) {
    this.page = page;
    this.swalPopup = page.locator('.swal2-popup');
    this.swalTitle = page.locator('.swal2-title');
    this.swalHtmlContainer = page.locator('.swal2-html-container');
    this.swalConfirmButton = page.locator('.swal2-confirm');
    this.swalCancelButton = page.locator('.swal2-cancel');

    this.searchToggleBtn = page.locator('button.search-toggle');
    this.headerSearchInput = page.locator('input.search-input');
    this.headerSearchBtn = page.locator('button.search-btn');
    this.cartBadgeCount = page.locator('.cart-count');
  }

  async goto(path: string): Promise<void> {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  /**
   * Waits for SweetAlert2 dialog, asserts title & optional message body, and clicks confirm.
   */
  async assertAndConfirmSwal(
    expectedTitle?: string | RegExp,
    expectedBody?: string | RegExp
  ): Promise<void> {
    await expect(this.swalPopup).toBeVisible({ timeout: 10000 });
    if (expectedTitle) {
      await expect(this.swalTitle).toContainText(expectedTitle);
    }
    if (expectedBody) {
      await expect(this.swalHtmlContainer).toContainText(expectedBody);
    }
    await this.swalConfirmButton.click();
    await expect(this.swalPopup).toBeHidden();
  }

  async getSwalTitleText(): Promise<string> {
    await expect(this.swalTitle).toBeVisible();
    return (await this.swalTitle.innerText()).trim();
  }

  async getSwalBodyText(): Promise<string> {
    await expect(this.swalHtmlContainer).toBeVisible();
    return (await this.swalHtmlContainer.innerText()).trim();
  }

  async confirmSwal(): Promise<void> {
    await expect(this.swalConfirmButton).toBeVisible();
    await this.swalConfirmButton.click();
  }

  async getCartSessionId(): Promise<string | null> {
    return await this.page.evaluate(() =>
      window.sessionStorage.getItem('cart_session_id')
    );
  }
}
