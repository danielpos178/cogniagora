import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/dashboard');
});

test('unauthenticated access to /dashboard redirects to login', async ({ page }) => {
  // The dashboard is a server component that redirects unauthenticated users to /login.
  await expect(page).toHaveURL('/login');
  // Confirm the login page actually loaded by checking for its form fields.
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Parolă')).toBeVisible();
});
