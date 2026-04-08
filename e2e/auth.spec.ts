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

    await page.getByLabel(/nombre de usuario/i).fill(testUser.username);
    await page.getByLabel(/^email/i).fill(testUser.email);
    await page.getByLabel(/^contraseña$/i).fill(testUser.password);
    await page.getByLabel(/confirmar contraseña/i).fill(testUser.password);

    await page.getByRole('button', { name: /registrarse/i }).click();

    await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), {
      timeout: 15_000,
    });
  });

  test('invalid login → shows error', async ({ page }) => {
    await page.goto(`/${LOCALE}/login`);

    await page.getByLabel(/^email/i).fill('nobody@orbita.test');
    await page.getByLabel(/^contraseña$/i).fill('wrongpassword1');

    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    await expect(page.getByRole('alert')).toBeVisible({ timeout: 8_000 });
  });

  test('login → logout → home', async ({ page }) => {
    // Login with user created in test 1
    await page.goto(`/${LOCALE}/login`);

    await page.getByLabel(/^email/i).fill(testUser.email);
    await page.getByLabel(/^contraseña$/i).fill(testUser.password);

    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), {
      timeout: 15_000,
    });

    // Open user menu and log out
    await page.getByLabel('Open user menu').click();
    await page.getByRole('menuitem', { name: /cerrar sesión/i }).click();

    // Should land on home page
    await expect(page).toHaveURL(new RegExp(`^http://localhost:\\d+/(${LOCALE})?/?$`), {
      timeout: 10_000,
    });
  });
});
