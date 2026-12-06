import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Skeleton } from './Skeleton.jsx';

describe('Skeleton', () => {
  it('renders with pulse animation and hidden from assistive tech', () => {
    const { container } = render(<Skeleton className="h-6 w-32" />);
    const el = container.firstChild;
    expect(el).toHaveAttribute('aria-hidden', 'true');
    expect(el).toHaveClass('animate-pulse', 'h-6', 'w-32');
  });
});
