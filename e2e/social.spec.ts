import { test, expect, type Page } from '@playwright/test';

const LOCALE = 'es';

const userA = {
  username: `socia${Date.now()}`,
  email: `socia+${Date.now()}@orbita.test`,
  password: 'Test1234!',
};

const userB = {
  username: `socib${Date.now()}`,
  email: `socib+${Date.now()}@orbita.test`,
  password: 'Test1234!',
};

async function register(page: Page, user: typeof userA) {
  await page.goto(`/${LOCALE}/register`);
  await page.locator('input[name="username"]').fill(user.username);
  await page.locator('input[name="email"]').fill(user.email);
  await page.locator('input[name="password"]').fill(user.password);
  await page.locator('input[name="confirmPassword"]').fill(user.password);
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /registrarse/i }).click();
  await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), { timeout: 20_000 });
}

async function login(page: Page, user: typeof userA) {
  await page.goto(`/${LOCALE}/login`);
  await page.locator('input[name="email"]').fill(user.email);
  await page.locator('input[name="password"]').fill(user.password);
  await page.getByRole('button', { name: /iniciar sesión/i }).click();
  await expect(page).toHaveURL(new RegExp(`/${LOCALE}/dashboard`), { timeout: 20_000 });
}

async function logout(page: Page) {
  await page.getByLabel('Open user menu').first().click();
  await page.getByRole('menuitem', { name: /cerrar sesión/i }).click();
  await page.waitForTimeout(1000);
}

test.describe.serial('Social: friend request flow', () => {
  test('register both users', async ({ page }) => {
    await register(page, userA);
    await logout(page);
    await register(page, userB);
    await logout(page);
  });

  test('User A sends friend request to User B', async ({ page }) => {
    await login(page, userA);
    await page.goto(`/${LOCALE}/friends`);

    // Switch to search tab
    await page.getByRole('tab', { name: /buscar/i }).click();

    // Search for user B
    await page.locator('input[placeholder*="nombre de usuario"]').fill(userB.username);
    await page.waitForTimeout(600); // debounce

    // Click "Agregar"
    await expect(page.getByText(userB.username)).toBeVisible({ timeout: 5_000 });
    await page.getByRole('button', { name: /agregar/i }).click();

    // Should show success toast
    await expect(page.getByText(/solicitud enviada/i)).toBeVisible({ timeout: 5_000 });

    await logout(page);
  });

  test('User B accepts and both appear in friends list', async ({ page }) => {
    await login(page, userB);
    await page.goto(`/${LOCALE}/friends`);

    // Switch to requests tab
    await page.getByRole('tab', { name: /solicitudes/i }).click();

    // Should see incoming request from User A
    await expect(page.getByText(userA.username)).toBeVisible({ timeout: 5_000 });

    // Accept
    await page.getByRole('button', { name: /aceptar/i }).click();
    await expect(page.getByText(/solicitud aceptada/i)).toBeVisible({ timeout: 5_000 });

    // Go to friends tab — User A should appear
    await page.getByRole('tab', { name: /amigos/i }).click();
    await page.waitForTimeout(500);
    // Reload to get fresh server data
    await page.goto(`/${LOCALE}/friends`);
    await expect(page.getByText(userA.username)).toBeVisible({ timeout: 5_000 });
  });
});
