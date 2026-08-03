import { expect, test } from '@playwright/test';

import { addItem, options } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('starts empty with Delete and Undo disabled', async ({ page }) => {
  await expect(page.getByText(/no items yet/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Undo last change' })).toBeDisabled();
});

test('adds entries through the dialog', async ({ page }) => {
  await addItem(page, 'first');
  await addItem(page, 'second');
  await expect(options(page)).toHaveText(['first', 'second']);
});

test('rejects empty and whitespace-only entries', async ({ page }) => {
  await page.getByRole('button', { name: 'Add' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add item to list' });

  await dialog.getByRole('button', { name: 'Add' }).click();
  await expect(dialog.getByText('The item cannot be empty.')).toBeVisible();

  await dialog.getByLabel('Item text').fill('   ');
  await dialog.getByRole('button', { name: 'Add' }).click();
  await expect(dialog.getByText('The item cannot be empty.')).toBeVisible();
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/no items yet/i)).toBeVisible();
});

test('selects items and deletes the selection', async ({ page }) => {
  await addItem(page, 'a');
  await addItem(page, 'b');
  await addItem(page, 'c');

  await options(page).filter({ hasText: 'a' }).click();
  await options(page).filter({ hasText: 'c' }).click();
  await expect(options(page).filter({ hasText: 'a' })).toHaveAttribute('aria-selected', 'true');

  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(options(page)).toHaveText(['b']);
  await expect(page.getByRole('button', { name: 'Delete' })).toBeDisabled();
});

test('removes a single item with a double click', async ({ page }) => {
  await addItem(page, 'only');
  await options(page).filter({ hasText: 'only' }).dblclick();
  await expect(page.getByText(/no items yet/i)).toBeVisible();
});

test('undoes the last change with the undo button', async ({ page }) => {
  await addItem(page, 'kept');
  await addItem(page, 'mistake');

  await page.getByRole('button', { name: 'Undo last change' }).click();
  await expect(options(page)).toHaveText(['kept']);

  await page.getByRole('button', { name: 'Undo last change' }).click();
  await expect(page.getByText(/no items yet/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo last change' })).toBeDisabled();
});

test('undo restores a multi-delete, ignoring selection clicks', async ({ page }) => {
  await addItem(page, 'a');
  await addItem(page, 'b');
  await options(page).filter({ hasText: 'a' }).click();
  await options(page).filter({ hasText: 'b' }).click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText(/no items yet/i)).toBeVisible();

  await page.getByRole('button', { name: 'Undo last change' }).click();
  await expect(options(page)).toHaveText(['a', 'b']);
});

test('escape closes the dialog and focus returns to the Add button', async ({ page }) => {
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByRole('dialog', { name: 'Add item to list' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Add item to list' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Add' })).toBeFocused();
});

test('supports a keyboard-only session', async ({ page }) => {
  await addItem(page, 'a');
  await addItem(page, 'b');

  // Focus is on Add after the dialog closes; Delete is disabled (skipped by
  // Shift+Tab), so two steps back reach the listbox.
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(options(page).filter({ hasText: 'a' })).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expect(options(page).filter({ hasText: 'b' })).toBeFocused();

  await page.keyboard.press(' ');
  await expect(options(page).filter({ hasText: 'b' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Delete' })).toBeEnabled();

  await page.keyboard.press('Delete');
  await expect(options(page)).toHaveText(['a']);
  await expect(options(page).filter({ hasText: 'a' })).toBeFocused();
});

test('a button that disables itself hands focus back to Add', async ({ page }) => {
  await addItem(page, 'a');
  await addItem(page, 'b');
  await options(page).filter({ hasText: 'a' }).click();

  // Delete becomes disabled while focused; focus must not be dropped on <body>.
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(options(page)).toHaveText(['b']);
  await expect(page.getByRole('button', { name: 'Add' })).toBeFocused();
});

test('the card lays out identically in both apps: exactly 50rem wide', async ({ page }) => {
  const card = await page.getByRole('main').boundingBox();
  expect(card && Math.round(card.width)).toBe(800);
});

test('the add dialog straddles the top edge of the card, as in the design', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1400 });
  await page.getByRole('button', { name: 'Add' }).click();

  const dialog = await page.getByRole('dialog', { name: 'Add item to list' }).boundingBox();
  const card = await page.getByRole('main').boundingBox();
  if (!dialog || !card) {
    throw new Error('dialog or card not rendered');
  }
  expect(dialog.y).toBeLessThan(card.y);
  expect(dialog.y + dialog.height).toBeGreaterThan(card.y);
});

test('very long entries wrap without breaking the layout', async ({ page }) => {
  await addItem(page, 'x'.repeat(400));
  await expect(options(page)).toHaveCount(1);
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflows).toBe(false);
});
