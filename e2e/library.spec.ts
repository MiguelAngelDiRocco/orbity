import { test, expect } from '@playwright/test';

const LOCALE = 'es';

// Unique user for this spec — doesn't conflict with auth.spec.ts
const user = {
  username: `libuser${Date.now()}`,
  email: `lib+${Date.now()}@orbita.test`,
  password: 'Test1234!',
};

const MOCK_GAME = {
  externalId: 1942,
  title: 'The Witcher 3: Wild Hunt',
  year: '2015',
  posterUrl: null,
  mediaType: 'game',
  overview: 'An open-world RPG.',
  metadata: { rating: 9.3, genres: ['RPG'] },
};

test.describe.serial('Library: search → add → verify', () => {
  test('register user for library tests', async ({ page }) => {
    await page.goto(`/${LOCALE}/register`);
    await page.locator('input[name="username"]').fill(user.username);
    await page.locator('input[name="email"]').fill(user.email);
    await page.locator('input[name="password"]').fill(user.password);
    await page.locator('input[name="confirmPassword"]').fill(user.password);
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /registrarse/i }).click();
    await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), { timeout: 20_000 });
  });

  test('search game → add to library → verify on /games page', async ({ page }) => {
    // Mock the IGDB search API so no real credentials are needed
    await page.route('**/api/search/games**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([MOCK_GAME]),
      });
    });

    // Login
    await page.goto(`/${LOCALE}/login`);
    await page.locator('input[name="email"]').fill(user.email);
    await page.locator('input[name="password"]').fill(user.password);
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), { timeout: 20_000 });

    // Open search modal via desktop trigger
    await page.getByLabel('Buscar').first().click();

    // The dialog should open — type in the search input
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 5_000 });

    await dialog.locator('input').fill('witcher');

    // Wait for debounce + mocked results
    await expect(dialog.getByText('The Witcher 3: Wild Hunt')).toBeVisible({ timeout: 5_000 });

    // Click + button to add
    await dialog.getByRole('button', { name: /agregar a biblioteca/i }).click();

    // Toast confirmation
    await expect(page.getByText(/agregado a tu biblioteca/i)).toBeVisible({ timeout: 5_000 });

    // Close modal and navigate to /games
    await page.keyboard.press('Escape');
    await page.goto(`/${LOCALE}/games`);

    // Game should appear in library
    await expect(page.getByText('The Witcher 3: Wild Hunt')).toBeVisible({ timeout: 8_000 });
  });
});
