import { test, expect } from '@playwright/test';

const LOCALE = 'es';

// Shared test user — tests run serially so test 1 creates, test 3 reuses
const testUser = {
  username: `e2euser${Date.now()}`,
  email: `e2e+${Date.now()}@orbita.test`,
  password: 'Test1234!',
};

test.describe.serial('Auth flows', () => {
  test('register → dashboard', async ({ page }) => {
    await page.goto(`/${LOCALE}/register`);

    // Use name-based selectors — react-hook-form sets name attr on inputs
    await page.locator('input[name="username"]').fill(testUser.username);
    await page.locator('input[name="email"]').fill(testUser.email);
    await page.locator('input[name="password"]').fill(testUser.password);
    await page.locator('input[name="confirmPassword"]').fill(testUser.password);

    // Wait for username debounce check to settle before submitting
    await page.waitForTimeout(500);

    await page.getByRole('button', { name: /registrarse/i }).click();

    await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), {
      timeout: 20_000,
    });
  });

  test('invalid login → shows error', async ({ page }) => {
    await page.goto(`/${LOCALE}/login`);

    await page.locator('input[name="email"]').fill('nobody@orbita.test');
    await page.locator('input[name="password"]').fill('wrongpassword1');

    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    await expect(page.getByRole('alert')).toBeVisible({ timeout: 8_000 });
  });

  test('login → logout → home', async ({ page }) => {
    // Login with user created in test 1
    await page.goto(`/${LOCALE}/login`);

    await page.locator('input[name="email"]').fill(testUser.email);
    await page.locator('input[name="password"]').fill(testUser.password);

    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), {
      timeout: 20_000,
    });

    // Open user menu and log out (sidebar + header both have UserMenu — take first)
    await page.getByLabel('Open user menu').first().click();
    await page.getByRole('menuitem', { name: /cerrar sesión/i }).click();

    // Should land on home or login page after logout
    await expect(page).toHaveURL(new RegExp(`/(${LOCALE}(/login)?)?$`), {
      timeout: 10_000,
    });
  });
});
