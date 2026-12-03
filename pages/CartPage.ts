import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface CheckoutFormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  paymentMethod: 'cod' | 'vnpay';
  note?: string;
}

export class CartPage extends BasePage {
  readonly cartRows: Locator;
  readonly loadingBanner: Locator;
  readonly emptyCartBox: Locator;
  readonly couponInput: Locator;
  readonly applyCouponBtn: Locator;
  readonly couponMessage: Locator;
  readonly bulkDiscountRow: Locator;
  readonly couponDiscountRow: Locator;
  readonly totalPriceText: Locator;
  readonly checkoutBtn: Locator;
  readonly customNotification: Locator;

  // Checkout modal fields
  readonly checkoutModal: Locator;
  readonly fullNameInput: Locator;
  readonly emailInput: Locator;
  readonly phoneInput: Locator;
  readonly addressInput: Locator;
  readonly paymentMethodSelect: Locator;
  readonly confirmPaymentBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.cartRows = page.locator('.cart-table tbody tr');
    this.loadingBanner = page.locator('.loading');
    this.emptyCartBox = page.locator('.empty-cart');
    this.couponInput = page.locator('.coupon-input-group input');
    this.applyCouponBtn = page.locator('.coupon-input-group button');
    this.couponMessage = page.locator('.coupon-section small');
    this.bulkDiscountRow = page.locator('.summary-row', { hasText: 'Ưu đãi mua sỉ (10+ SP):' });
    this.couponDiscountRow = page.locator('.summary-row', { hasText: 'Mã khuyến mại:' });
    this.totalPriceText = page.locator('.total-row .total-price');
    this.checkoutBtn = page.locator('button.btn-checkout');
    this.customNotification = page.locator('.custom-notification');

    this.checkoutModal = page.locator('.checkout-modal');
    this.fullNameInput = page.locator('.checkout-modal input[placeholder="Nhập họ tên"]');
    this.emailInput = page.locator('.checkout-modal input[type="email"]');
    this.phoneInput = page.locator('.checkout-modal input[placeholder*="số điện thoại"]');
    this.addressInput = page.locator('.checkout-modal textarea[placeholder*="địa chỉ"]');
    this.paymentMethodSelect = page.locator('.checkout-modal select');
    this.confirmPaymentBtn = page.locator('.checkout-modal button.btn-confirm');
  }

  async open(): Promise<void> {
    await this.goto('/user/cart');
    await expect(this.loadingBanner).toBeHidden({ timeout: 15000 });
  }

  async applyCoupon(code: string): Promise<void> {
    await this.couponInput.fill(code);
    await this.applyCouponBtn.click();
  }

  async getTotalAmountNumber(): Promise<number> {
    const raw = await this.totalPriceText.innerText();
    const digits = raw.replace(/[^\d]/g, '');
    return Number(digits);
  }

  async openCheckoutModal(): Promise<void> {
    await this.checkoutBtn.click();
    await expect(this.checkoutModal).toBeVisible();
  }

  async submitCheckout(data: CheckoutFormData): Promise<void> {
    await this.fullNameInput.fill(data.fullName);
    await this.emailInput.fill(data.email);
    await this.phoneInput.fill(data.phone);
    await this.addressInput.fill(data.address);
    await this.paymentMethodSelect.selectOption(data.paymentMethod);
    await this.confirmPaymentBtn.click();
  }
}
