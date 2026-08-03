import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { addItem, options } from './helpers';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * Accessibility is a gate, not a report: any WCAG A/AA violation fails the
 * suite. The scan runs on a populated view (with a selected item, so the
 * selected-state contrast is checked) and on the open dialog.
 */
test('populated list with a selection has no WCAG A/AA violations', async ({ page }) => {
  await page.goto('/');
  await addItem(page, 'first item');
  await addItem(page, 'second item');
  await options(page).first().click();

  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
});

test('empty state has no WCAG A/AA violations', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
});

test('open add dialog has no WCAG A/AA violations', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByRole('dialog', { name: 'Add item to list' })).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
});
