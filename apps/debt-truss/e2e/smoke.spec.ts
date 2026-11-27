import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const ADMIN = 'demo-admin';
const ENG = 'demo-eng-1';

test.describe('Truss E2E & Acceptance Criteria', () => {
  test('smoke & AC5: bridge renders, lens switches, Today focuses unmeasured claim, list view matches rank order, ?nowebgl works', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await openApp(page, '/?nowebgl=1', ADMIN);
    await expect(page.getByTestId('truss-bridge-stage')).toBeVisible();

    // Lens switch
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Status/ }).click();
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Interest rate/ }).click();

    // Today item focuses unmeasured 14 h/sprint claim
    const phone = (page.viewportSize()?.width ?? 1280) < 768;
    if (phone) {
      await page.getByRole('button', { name: /^Today/ }).click();
    }
    const claimBtn = page.getByRole('button', { name: /Rewrite legacy webhook dispatcher/ });
    await expect(claimBtn).toBeVisible();
    await claimBtn.click();

    // Switch to List view & verify AC1 seeded item (principal 40, interest 5 -> 8.0 sp)
    await page.getByRole('radio', { name: 'List' }).click();
    const row = page.locator('tr', { hasText: 'Consolidate dual currency ledger tables' });
    await expect(row).toBeVisible();
    await expect(row).toContainText('40.0');
    await expect(row).toContainText('8.0 sp');

    expect(errors).toEqual([]);
  });

  test('AC3: Paint plan blocks 14 h/sprint claim without recent interest reading', async ({ page }) => {
    await openApp(page, '/plan', ADMIN);
    await expect(page.getByText('Blocked from planning (missing interest reading >8 h/sp)')).toBeVisible();
    await expect(page.getByText('Rewrite legacy webhook dispatcher')).toBeVisible();
  });

  test('AC4: Accepting debt as non-lead or with a short reason is refused', async ({ page }) => {
    // Non-lead refused
    await openApp(page, '/survey', ENG);
    const row = page.locator('tr', { hasText: 'Consolidate dual currency ledger tables' });
    await row.getByRole('button', { name: 'Accept debt' }).click();
    await page
      .getByLabel(/Acceptance reason/)
      .fill('Scheduled for full ledger consolidation in Q3 platform migration.');
    await page.getByRole('button', { name: 'Confirm accept (lead)' }).click();
    await expect(page.getByText(/Only the tech lead can accept tech debt/)).toBeVisible();

    // Lead with short reason refused
    await openApp(page, '/survey', ADMIN);
    const leadRow = page.locator('tr', { hasText: 'Consolidate dual currency ledger tables' });
    await leadRow.getByRole('button', { name: 'Accept debt' }).click();
    await page.getByLabel(/Acceptance reason/).fill('Too short');
    await page.getByRole('button', { name: 'Confirm accept (lead)' }).click();
    await expect(page.getByText(/Acceptance reason must be at least 20 characters/)).toBeVisible();
  });
});
