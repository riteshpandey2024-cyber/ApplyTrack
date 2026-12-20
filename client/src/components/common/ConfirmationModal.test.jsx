import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ConfirmationModal from './ConfirmationModal';

const renderModal = (props = {}) => {
  const handlers = { onConfirm: vi.fn(), onCancel: vi.fn() };
  render(
    <ConfirmationModal
      open
      title="Delete application?"
      message="This cannot be undone."
      confirmLabel="Delete application"
      danger
      {...handlers}
      {...props}
    />
  );
  return handlers;
};

describe('ConfirmationModal', () => {
  it('renders nothing when closed', () => {
    render(<ConfirmationModal open={false} title="Hidden" message="x" onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is labelled by its title and focuses Cancel first so Enter does not delete by accident', () => {
    renderModal();
    expect(screen.getByRole('dialog', { name: 'Delete application?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('calls onConfirm only when the confirm button is clicked', async () => {
    const user = userEvent.setup();
    const { onConfirm, onCancel } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Delete application' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('closes on Escape and on Cancel', async () => {
    const user = userEvent.setup();
    const { onCancel } = renderModal();

    fireEvent.keyDown(document, { key: 'Escape' });
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('cannot be dismissed while a delete is in progress', () => {
    const { onCancel } = renderModal({ loading: true });

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe('ConfirmationModal keyboard focus', () => {
  it('keeps Tab and Shift+Tab inside the dialog so focus cannot reach the page behind it', async () => {
    const user = userEvent.setup();
    renderModal();
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const confirm = screen.getByRole('button', { name: 'Delete application' });

    await user.tab();
    expect(confirm).toHaveFocus();
    await user.tab();
    expect(cancel).toHaveFocus();

    await user.tab({ shift: true });
    expect(confirm).toHaveFocus();
  });
});
