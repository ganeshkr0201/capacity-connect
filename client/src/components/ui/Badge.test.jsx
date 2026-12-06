import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { USER_STATUS } from '@shared/constants/status';
import { Badge } from './Badge.jsx';

describe('Badge', () => {
  it('renders status variants mapped to USER_STATUS', () => {
    const { rerender } = render(<Badge variant={USER_STATUS.PENDING}>Pending</Badge>);
    expect(screen.getByText('Pending')).toHaveClass('bg-amber-100', 'text-amber-900');

    rerender(<Badge variant={USER_STATUS.ACTIVE}>Active</Badge>);
    expect(screen.getByText('Active')).toHaveClass('bg-emerald-100', 'text-emerald-900');

    rerender(<Badge variant={USER_STATUS.REJECTED}>Rejected</Badge>);
    expect(screen.getByText('Rejected')).toHaveClass('bg-red-100', 'text-red-900');

    rerender(<Badge variant={USER_STATUS.SUSPENDED}>Suspended</Badge>);
    expect(screen.getByText('Suspended')).toHaveClass('bg-slate-100', 'text-slate-700');
  });

  it('defaults to neutral styling when no variant is provided', () => {
    render(<Badge>Default</Badge>);
    expect(screen.getByText('Default')).toHaveClass('bg-slate-100');
  });
});
