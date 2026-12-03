import { APIRequestContext, APIResponse } from '@playwright/test';
import { BasePage } from './BasePage';
import { Page } from '@playwright/test';

export class LookupOrderPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  /**
   * Queries the public order lookup endpoint (GET /api/orders/lookup)
   * which requires exact match of (order_code, phone) without login.
   */
  async lookupOrderByApi(
    request: APIRequestContext,
    orderCode: string,
    phone: string
  ): Promise<APIResponse> {
    return await request.get('/api/orders/lookup', {
      params: {
        order_code: orderCode,
        phone,
      },
    });
  }
}
