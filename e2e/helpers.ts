import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export async function addItem(page: Page, text: string): Promise<void> {
  await page.getByRole('button', { name: 'Add' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add item to list' });
  await dialog.getByLabel('Item text').fill(text);
  await dialog.getByRole('button', { name: 'Add' }).click();
  await expect(dialog).toBeHidden();
}

export function options(page: Page) {
  return page.getByRole('listbox', { name: 'Items' }).getByRole('option');
}
