import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProductDetailPage extends BasePage {
  readonly title: Locator;
  readonly priceWrapper: Locator;
  readonly salePrice: Locator;
  readonly sizeButtons: Locator;
  readonly colorCircles: Locator;
  readonly quantityInput: Locator;
  readonly increaseQtyBtn: Locator;
  readonly addToCartBtn: Locator;
  readonly centerToast: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.locator('.info-section .title');
    this.priceWrapper = page.locator('.price-wrapper');
    this.salePrice = page.locator('.price-wrapper .sale-price');
    this.sizeButtons = page.locator('.size-list .size-btn');
    this.colorCircles = page.locator('.color-list .color-circle');
    this.quantityInput = page.locator('.qty-box input[type="number"]');
    this.increaseQtyBtn = page.locator('.qty-box button', { hasText: '+' });
    this.addToCartBtn = page.locator('button.add-cart-btn');
    this.centerToast = page.locator('.center-toast');
  }

  async openProduct(slug: string): Promise<void> {
    await this.goto(`/product/${slug}`);
    await expect(this.title).toBeVisible({ timeout: 15000 });
  }

  async selectSize(size: string): Promise<void> {
    await this.page.locator('.size-list .size-btn', { hasText: new RegExp(`^${size}$`) }).click();
  }

  async selectColor(colorTitle: string): Promise<void> {
    await this.page.locator(`.color-list .color-circle[title="${colorTitle}"]`).click();
  }

  async setQuantity(qty: number): Promise<void> {
    await this.quantityInput.fill(String(qty));
  }

  async clickAddToCart(): Promise<void> {
    await this.addToCartBtn.click();
  }

  async expectToastMessage(text: string | RegExp): Promise<void> {
    await expect(this.centerToast).toBeVisible({ timeout: 5000 });
    await expect(this.centerToast).toContainText(text);
  }
}
