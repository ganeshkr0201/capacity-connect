import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Spinner } from './Spinner.jsx';

describe('Spinner', () => {
  it('renders an accessible status indicator with default label', () => {
    render(<Spinner />);
    const status = screen.getByRole('status');
    expect(status).toBeInTheDocument();
    expect(status).toHaveTextContent('Loading');
  });

  it('renders custom label', () => {
    render(<Spinner label="Checking session" />);
    expect(screen.getByRole('status')).toHaveTextContent('Checking session');
  });
});
