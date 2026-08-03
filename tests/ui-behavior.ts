import { getByRole, queryByRole, screen, within } from '@testing-library/dom';
import type userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

type User = ReturnType<typeof userEvent.setup>;

/**
 * Both apps promise the same behaviour and the same accessibility contract,
 * so they run the exact same integration suite — only the mount differs.
 * Divergence between the two UIs is a test failure, not a code review find.
 */
export function describeUiBehavior(name: string, mount: () => User, unmount?: () => void): void {
  async function addItem(user: User, text: string) {
    await user.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = screen.getByRole('dialog', { name: 'Add item to list' });
    await user.type(within(dialog).getByLabelText('Item text'), text);
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));
  }

  function listbox(): HTMLElement {
    return screen.getByRole('listbox', { name: 'Items' });
  }

  function optionTexts(): (string | null)[] {
    return within(listbox())
      .getAllByRole('option')
      .map((option) => option.textContent);
  }

  async function focusFirstOption(user: User) {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    await user.tab();
  }

  describe(name, () => {
    let user: User;

    beforeEach(() => {
      user = mount();
    });

    afterEach(() => {
      unmount?.();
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
      const input = within(dialog).getByLabelText('Item text');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAccessibleDescription('The item cannot be empty.');
      expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('rejects whitespace-only submissions', async () => {
      await user.click(screen.getByRole('button', { name: 'Add' }));
      const dialog = screen.getByRole('dialog', { name: 'Add item to list' });
      await user.type(within(dialog).getByLabelText('Item text'), '   ');
      await user.click(within(dialog).getByRole('button', { name: 'Add' }));
      expect(within(dialog).getByText('The item cannot be empty.')).toBeVisible();
    });

    it('cancelling the dialog discards the draft and the error state', async () => {
      await user.click(screen.getByRole('button', { name: 'Add' }));
      let dialog = screen.getByRole('dialog', { name: 'Add item to list' });
      await user.click(within(dialog).getByRole('button', { name: 'Add' }));
      await user.type(within(dialog).getByLabelText('Item text'), 'draft');
      await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

      await user.click(screen.getByRole('button', { name: 'Add' }));
      dialog = screen.getByRole('dialog', { name: 'Add item to list' });
      const input = within(dialog).getByLabelText('Item text');
      expect(input).toHaveValue('');
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(input).not.toHaveAccessibleDescription();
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

      expect(optionTexts()).toEqual(['b']);
      expect(screen.getByRole('status')).toHaveTextContent('Removed 2 items.');
    });

    it('deletes a single item with a double click', async () => {
      await addItem(user, 'only');
      await user.dblClick(getByRole(listbox(), 'option', { name: 'only' }));
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(screen.getByText(/no items yet/i)).toBeVisible();
    });

    it('after a double-click removal, focus lands on a neighbouring option', async () => {
      await addItem(user, 'a');
      await addItem(user, 'b');
      await user.dblClick(getByRole(listbox(), 'option', { name: 'a' }));
      expect(getByRole(listbox(), 'option', { name: 'b' })).toHaveFocus();
    });

    it('undoes the last change and disables Undo when history runs out', async () => {
      await addItem(user, 'kept');
      await addItem(user, 'mistake');

      const undoButton = screen.getByRole('button', { name: 'Undo last change' });
      expect(undoButton).toBeEnabled();
      await user.click(undoButton);
      expect(queryByRole(listbox(), 'option', { name: 'mistake' })).toBeNull();
      expect(getByRole(listbox(), 'option', { name: 'kept' })).toBeVisible();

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
      expect(optionTexts()).toEqual(['a', 'b']);
    });

    it('is fully operable with the keyboard: arrows, Space and Delete', async () => {
      await addItem(user, 'a');
      await addItem(user, 'b');
      await addItem(user, 'c');

      await focusFirstOption(user);
      expect(getByRole(listbox(), 'option', { name: 'a' })).toHaveFocus();

      await user.keyboard('{ArrowDown}');
      expect(getByRole(listbox(), 'option', { name: 'b' })).toHaveFocus();

      await user.keyboard(' ');
      expect(getByRole(listbox(), 'option', { name: 'b' })).toHaveAttribute(
        'aria-selected',
        'true',
      );

      await user.keyboard('{Delete}');
      expect(optionTexts()).toEqual(['a', 'c']);
      expect(listbox().contains(document.activeElement)).toBe(true);
    });

    it('supports Home/End navigation and Enter as selection toggle', async () => {
      await addItem(user, 'a');
      await addItem(user, 'b');
      await addItem(user, 'c');

      await focusFirstOption(user);
      await user.keyboard('{End}');
      expect(getByRole(listbox(), 'option', { name: 'c' })).toHaveFocus();

      await user.keyboard('{Home}');
      expect(getByRole(listbox(), 'option', { name: 'a' })).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(getByRole(listbox(), 'option', { name: 'a' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('keyboard-deleting a selection keeps focus on the focused survivor', async () => {
      await addItem(user, 'a');
      await addItem(user, 'b');
      await addItem(user, 'c');

      await focusFirstOption(user);
      await user.keyboard(' '); // select "a"
      await user.keyboard('{ArrowDown}'); // focus "b", which will survive
      await user.keyboard('{Delete}'); // removes "a"

      expect(optionTexts()).toEqual(['b', 'c']);
      expect(getByRole(listbox(), 'option', { name: 'b' })).toHaveFocus();
    });

    it('Delete with nothing selected is a no-op and never steals focus later', async () => {
      await addItem(user, 'a');

      await focusFirstOption(user);
      await user.keyboard('{Delete}'); // nothing selected: must change nothing
      expect(optionTexts()).toEqual(['a']);

      // The next unrelated change must not pull focus into the list.
      await addItem(user, 'b');
      expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus();
    });

    it('deleting the last remaining item recovers focus onto Add', async () => {
      await addItem(user, 'only');

      await focusFirstOption(user);
      await user.keyboard(' ');
      await user.keyboard('{Delete}');

      expect(screen.getByText(/no items yet/i)).toBeVisible();
      expect(screen.getByRole('button', { name: 'Add' })).toHaveFocus();
    });
  });
}
