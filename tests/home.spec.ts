import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('home page loads with correct title', async ({ page }) => {
  await expect(page).toHaveTitle('CogniSpace');
});

test('hero section displays main heading', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'CogniSpace', level: 1 })).toBeVisible();
});

test('"Înregistrează-te gratuit" button navigates to /register', async ({ page }) => {
  await page.locator('a:has-text("Înregistrează-te gratuit")').first().click();
  await expect(page).toHaveURL('/register');
});

test('"Conectare" button navigates to /login', async ({ page }) => {
  await page.getByRole('link', { name: 'Conectare' }).click();
  await expect(page).toHaveURL('/login');
});

test('feature cards are visible', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Lecții interactive' })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Test pentru stilul de învățare' })
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Analiză progres' })).toBeVisible();
});
