import { test, expect } from '@playwright/test';

test.describe('University Tender Management System — E2E Smoke & Responsive Journeys', () => {
  test('Public Visitor: Landing page -> Explore Tenders -> Tender Details', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /University Procurement/i })).toBeVisible();
    await page.getByRole('link', { name: /Explore Active Tenders/i }).click();
    await expect(page).toHaveURL(/\/tenders/);
    await expect(page.getByText('UNI/PROC/2026/041')).toBeVisible();
    await page.getByRole('link', { name: /View Tender Details/i }).first().click();
    await expect(page.getByText(/Scope of Work/i)).toBeVisible();
  });

  test('Vendor Login -> Vendor Dashboard -> My Bids', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Vendor \(Approved\)/i }).click();
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/vendor/);
    await expect(page.getByText(/Verified University Supplier/i)).toBeVisible();
  });

  test('Responsive layout has no horizontal overflow at 360px mobile width', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(hasOverflow).toBe(false);
  });
});
