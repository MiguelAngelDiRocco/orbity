import { test, expect } from '@playwright/test';

const LOCALE = 'es';

const user = {
  username: `track${Date.now()}`,
  email: `track+${Date.now()}@orbita.test`,
  password: 'Test1234!',
};

const MOCK_GAME = {
  externalId: 999,
  title: 'Tracking Test Game',
  year: '2024',
  posterUrl: null,
  mediaType: 'game',
  overview: 'A test game.',
  metadata: { rating: 8.0 },
};

test.describe.serial('Tracking: game detail flow', () => {
  test('register and add a game', async ({ page }) => {
    // Mock search API
    await page.route('**/api/search/games**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([MOCK_GAME]),
      });
    });

    // Register
    await page.goto(`/${LOCALE}/register`);
    await page.locator('input[name="username"]').fill(user.username);
    await page.locator('input[name="email"]').fill(user.email);
    await page.locator('input[name="password"]').fill(user.password);
    await page.locator('input[name="confirmPassword"]').fill(user.password);
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /registrarse/i }).click();
    await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), { timeout: 20_000 });

    // Open search and add game
    await page.getByLabel('Buscar').first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 5_000 });
    await dialog.locator('input').fill('tracking test');
    await expect(dialog.getByText('Tracking Test Game')).toBeVisible({ timeout: 5_000 });
    await dialog.getByRole('button', { name: /agregar a biblioteca/i }).click();
    await expect(page.getByText(/agregado a tu biblioteca/i)).toBeVisible({ timeout: 5_000 });
    await page.keyboard.press('Escape');
  });

  test('navigate to game detail and change status to COMPLETED', async ({ page }) => {
    // Login
    await page.goto(`/${LOCALE}/login`);
    await page.locator('input[name="email"]').fill(user.email);
    await page.locator('input[name="password"]').fill(user.password);
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), { timeout: 20_000 });

    // Go to games
    await page.goto(`/${LOCALE}/games`);
    await expect(page.getByText('Tracking Test Game')).toBeVisible({ timeout: 8_000 });

    // Click on the game card (it's a link now)
    await page.getByText('Tracking Test Game').click();

    // Should be on detail page
    await expect(page.getByText('Tracking Test Game')).toBeVisible({ timeout: 5_000 });

    // Change status to Completado
    await page.getByRole('combobox').click();
    await page.getByRole('option', { name: 'Completado' }).click();

    // Should show XP toast
    await expect(page.getByText(/\+\d+ XP/)).toBeVisible({ timeout: 5_000 });
  });
});
