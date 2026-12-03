import { test, expect } from '@playwright/test';
import { SearchPage } from '../pages/SearchPage';

test.describe('Smart Search (Typo Map & Vietnamese Synonyms)', () => {
  test('should normalize typo "ao thun" -> "áo thun" and return t-shirt products', async ({ page }) => {
    const searchPage = new SearchPage(page);
    await searchPage.goto('/');
    await searchPage.searchFromHeader('ao thun');

    const count = await searchPage.getResultCount();
    expect(count).toBeGreaterThan(0);

    const titles = await searchPage.getAllProductTitles();
    const hasTshirt = titles.some((t) => t.toLowerCase().includes('áo thun'));
    expect(hasTshirt).toBeTruthy();
  });

  test('should normalize typo "jean" -> "jeans" and return denim products', async ({ page }) => {
    const searchPage = new SearchPage(page);
    await searchPage.gotoSearch('jean');

    const count = await searchPage.getResultCount();
    expect(count).toBeGreaterThan(0);

    const titles = await searchPage.getAllProductTitles();
    const hasJeans = titles.some((t) => t.toLowerCase().includes('jeans'));
    expect(hasJeans).toBeTruthy();
  });

  test('should expand semantic synonyms "mùa hè" and "công sở"', async ({ page }) => {
    const searchPage = new SearchPage(page);

    await searchPage.gotoSearch('mùa hè');
    expect(await searchPage.getResultCount()).toBeGreaterThan(0);

    await searchPage.gotoSearch('công sở');
    expect(await searchPage.getResultCount()).toBeGreaterThan(0);
  });

  test('should display empty state when keyword matches no active product', async ({ page }) => {
    const searchPage = new SearchPage(page);
    await searchPage.gotoSearch('xyzabc999notexist');

    expect(await searchPage.getResultCount()).toBe(0);
    await expect(searchPage.noProductsMessage).toBeVisible();
  });
});
