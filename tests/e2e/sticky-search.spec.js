import { test, expect } from '@playwright/test';

// The owner, 13 December 2026: the search field and "Filtreler" stay under the header while the
// catalogue scrolls. On a computer the reading counts share their row and stay with them.
const EMPTY = { schemaVersion: 2, updatedAt: '1970-01-01T00:00:00.000Z', books: {}, queue: null };

test.beforeEach(async ({ context }) => {
  await context.route('https://raw.githubusercontent.com/titanlar-com/kitaps-state/**', route => route.request().url().includes('routes.json') ? route.fulfill({ status: 404, json: {} }) : route.fulfill({ json: EMPTY }));
  await context.route('https://api.github.com/**', route => route.fulfill({ status: 404, json: { message: 'Not Found' } }));
});

const search = page => page.getByRole('searchbox', { name: /Kitap/ }).or(page.locator('.catalog-search input'));
const place = page => page.evaluate(() => {
  const box = selector => document.querySelector(selector).getBoundingClientRect();
  return { header: box('.site-header').bottom, field: box('.catalog-search .mantine-Input-input').top, filter: box('.search-tools .mantine-Button-root').bottom,
    counts: document.querySelector('.reading-summary') ? box('.reading-summary').top : null, fits: document.documentElement.scrollWidth <= window.innerWidth };
});

for (const width of [320, 390, 768, 1280]) {
  test(`at ${width} px the search row stays under the header while the page scrolls`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    await expect(search(page).first()).toBeVisible();
    await expect(page.locator('.books-grid > *').first()).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 2400, behavior: 'instant' }));
    await expect.poll(() => page.locator('.site-header').getAttribute('data-joined')).toBe('true');
    const at = await place(page);
    expect(at.field - at.header, 'the field sits just under the header').toBeGreaterThanOrEqual(0);
    expect(at.field - at.header).toBeLessThanOrEqual(16);
    expect(at.filter).toBeLessThanOrEqual(800);
    expect(at.fits, 'no sideways scrolling').toBe(true);
    if (width >= 1200) expect(Math.abs(at.counts - at.header)).toBeLessThanOrEqual(16);
    // A focused card never hides under the row.
    const card = page.locator('.books-grid .book-title, .books-grid a, .books-grid button').nth(30);
    await card.focus();
    const cardTop = await card.evaluate(element => element.getBoundingClientRect().top);
    const rowBottom = await page.evaluate(() => document.querySelector('[data-stuck]').getBoundingClientRect().bottom);
    expect(cardTop).toBeGreaterThanOrEqual(rowBottom);
  });
}

test('a short window lets the search row scroll away with the page', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('./');
  await expect(search(page).first()).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 2400, behavior: 'instant' }));
  const at = await place(page);
  expect(at.field).toBeLessThan(0);
  await expect(page.locator('[data-stuck]')).toHaveCount(0);
});
