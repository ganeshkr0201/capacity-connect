import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmptyState } from './EmptyState.jsx';
import { Button } from './Button.jsx';

describe('EmptyState', () => {
  it('renders title, description, and optional action', async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    render(
      <EmptyState
        title="No pending trainers"
        description="All trainer registrations have been reviewed."
        action={<Button onClick={onRefresh}>Refresh</Button>}
      />
    );

    expect(screen.getByText('No pending trainers')).toBeInTheDocument();
    expect(screen.getByText('All trainer registrations have been reviewed.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(onRefresh).toHaveBeenCalledOnce();
  });
});
