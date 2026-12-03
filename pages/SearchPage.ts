import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class SearchPage extends BasePage {
  readonly productCards: Locator;
  readonly productNames: Locator;
  readonly noProductsMessage: Locator;
  readonly loadingSpinner: Locator;

  constructor(page: Page) {
    super(page);
    this.productCards = page.locator('.product-card');
    this.productNames = page.locator('.product-card .product-name');
    this.noProductsMessage = page.locator('.no-products');
    this.loadingSpinner = page.locator('.loading');
  }

  async searchFromHeader(keyword: string): Promise<void> {
    await this.searchToggleBtn.click();
    await expect(this.headerSearchInput).toBeVisible();
    await this.headerSearchInput.fill(keyword);
    await this.headerSearchBtn.click();
    await this.page.waitForURL(/\/search\?keyword=/);
  }

  async gotoSearch(keyword: string): Promise<void> {
    await this.goto(`/search?keyword=${encodeURIComponent(keyword)}`);
    await expect(this.loadingSpinner).toBeHidden({ timeout: 15000 });
  }

  async getResultCount(): Promise<number> {
    await expect(this.loadingSpinner).toBeHidden({ timeout: 15000 });
    return await this.productCards.count();
  }

  async getAllProductTitles(): Promise<string[]> {
    await expect(this.loadingSpinner).toBeHidden({ timeout: 15000 });
    return await this.productNames.allInnerTexts();
  }
}
