import { getByRole, queryByRole, screen, within } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

// The integration tests exercise the real page: the same index.html served
// to the browser is mounted into jsdom and wired up with initApp.
import html from '../index.html?raw';

import { initApp } from './app';

function mountApp() {
  const page = new DOMParser().parseFromString(html, 'text/html');
  document.body.innerHTML = page.body.innerHTML;
  initApp(document);
  return userEvent.setup();
}

async function addItem(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.click(screen.getByRole('button', { name: 'Add' }));
  const dialog = screen.getByRole('dialog', { name: 'Add item to list' });
  await user.type(within(dialog).getByLabelText('Item text'), text);
  await user.click(within(dialog).getByRole('button', { name: 'Add' }));
}

function listbox(): HTMLElement {
  return screen.getByRole('listbox', { name: 'Items' });
}

describe('vanilla app', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    user = mountApp();
  });

  it('starts empty, with Delete and Undo disabled', () => {
    expect(screen.getByText(/no items yet/i)).toBeVisible();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Undo last change' })).toBeDisabled();
  });

  it('adds an item through the dialog and announces it', async () => {
    await addItem(user, 'buy milk');
    expect(getByRole(listbox(), 'option', { name: 'buy milk' })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Added “buy milk”.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('rejects an empty submission and keeps the dialog open with an error', async () => {
    await user.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = screen.getByRole('dialog', { name: 'Add item to list' });
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));
    expect(within(dialog).getByText('The item cannot be empty.')).toBeVisible();
    expect(within(dialog).getByLabelText('Item text')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('rejects whitespace-only submissions', async () => {
    await user.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = screen.getByRole('dialog', { name: 'Add item to list' });
    await user.type(within(dialog).getByLabelText('Item text'), '   ');
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));
    expect(within(dialog).getByText('The item cannot be empty.')).toBeVisible();
  });

  it('renders HTML-looking input as plain text, never as markup', async () => {
    await addItem(user, '<img src=x onerror="window.hacked=true">');
    const option = getByRole(listbox(), 'option', { name: /img src/ });
    expect(option.querySelector('img')).toBeNull();
  });

  it('selects an item, enables Delete and deletes the selection', async () => {
    await addItem(user, 'first');
    await addItem(user, 'second');
    await user.click(getByRole(listbox(), 'option', { name: 'first' }));
    expect(getByRole(listbox(), 'option', { name: 'first' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    expect(deleteButton).toBeEnabled();
    await user.click(deleteButton);

    expect(queryByRole(listbox(), 'option', { name: 'first' })).toBeNull();
    expect(getByRole(listbox(), 'option', { name: 'second' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });

  it('deletes several selected items at once', async () => {
    await addItem(user, 'a');
    await addItem(user, 'b');
    await addItem(user, 'c');
    await user.click(getByRole(listbox(), 'option', { name: 'a' }));
    await user.click(getByRole(listbox(), 'option', { name: 'c' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    const options = within(listbox()).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['b']);
    expect(screen.getByRole('status')).toHaveTextContent('Removed 2 items.');
  });

  it('deletes a single item with a double click', async () => {
    await addItem(user, 'only');
    await user.dblClick(getByRole(listbox(), 'option', { name: 'only' }));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByText(/no items yet/i)).toBeVisible();
  });

  it('undoes the last change and disables Undo when history runs out', async () => {
    await addItem(user, 'kept');
    await addItem(user, 'mistake');

    const undoButton = screen.getByRole('button', { name: 'Undo last change' });
    expect(undoButton).toBeEnabled();
    await user.click(undoButton);
    expect(queryByRole(listbox(), 'option', { name: 'mistake' })).toBeNull();

    await user.click(undoButton);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(undoButton).toBeDisabled();
  });

  it('undo restores a deletion, not the selection clicks made in between', async () => {
    await addItem(user, 'a');
    await addItem(user, 'b');
    const option = getByRole(listbox(), 'option', { name: 'a' });
    await user.click(option);
    await user.click(option);
    await user.click(option);
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(queryByRole(listbox(), 'option', { name: 'a' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Undo last change' }));
    const options = within(listbox()).getAllByRole('option');
    expect(options.map((entry) => entry.textContent)).toEqual(['a', 'b']);
  });

  it('is fully operable with the keyboard: arrows, Space and Delete', async () => {
    await addItem(user, 'a');
    await addItem(user, 'b');
    await addItem(user, 'c');

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    await user.tab();
    expect(getByRole(listbox(), 'option', { name: 'a' })).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(getByRole(listbox(), 'option', { name: 'b' })).toHaveFocus();

    await user.keyboard(' ');
    expect(getByRole(listbox(), 'option', { name: 'b' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.keyboard('{Delete}');
    const options = within(listbox()).getAllByRole('option');
    expect(options.map((entry) => entry.textContent)).toEqual(['a', 'c']);
    expect(listbox().contains(document.activeElement)).toBe(true);
  });
});
