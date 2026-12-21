import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
});

test('register page loads with form fields', async ({ page }) => {
  await page.goto('/register');

  await expect(page.getByRole('heading', { name: 'Înregistrare' })).toBeVisible();
  await expect(page.getByRole('radiogroup')).toBeVisible();
  await expect(page.locator('input#firstName')).toBeVisible();
  await expect(page.locator('input#lastName')).toBeVisible();
  await expect(page.locator('input#email')).toBeVisible();
  await expect(page.locator('input#password')).toBeVisible();
});

test('login page loads with form fields', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByRole('heading', { name: 'Conectare' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Parolă')).toBeVisible();
});

test('navigation between login and register works', async ({ page }) => {
  // Start on the login page and navigate to register.
  await page.getByRole('link', { name: 'Înregistrează-te' }).click();
  await expect(page).toHaveURL('/register');
  await expect(page.getByRole('heading', { name: 'Înregistrare' })).toBeVisible();

  // Navigate back to login.
  await page.getByRole('link', { name: 'Conectează-te' }).click();
  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('heading', { name: 'Conectare' })).toBeVisible();
});
