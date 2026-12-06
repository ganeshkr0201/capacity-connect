import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SegmentedControl } from './SegmentedControl.jsx';

const OPTIONS = [
  { value: 'trainee', label: 'Trainee' },
  { value: 'trainer', label: 'Trainer' },
];

describe('SegmentedControl', () => {
  it('renders options with radiogroup semantics', () => {
    render(
      <SegmentedControl
        label="Select role"
        options={OPTIONS}
        value="trainee"
        onChange={() => {}}
      />
    );

    expect(screen.getByRole('radiogroup', { name: 'Select role' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Trainee' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Trainer' })).toHaveAttribute('aria-checked', 'false');
  });

  it('calls onChange when another option is clicked', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <SegmentedControl
        label="Select role"
        options={OPTIONS}
        value="trainee"
        onChange={handleChange}
      />
    );

    await user.click(screen.getByRole('radio', { name: 'Trainer' }));
    expect(handleChange).toHaveBeenCalledWith('trainer');
  });

  it('supports keyboard arrow navigation', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <SegmentedControl
        label="Select role"
        options={OPTIONS}
        value="trainee"
        onChange={handleChange}
      />
    );

    const traineeRadio = screen.getByRole('radio', { name: 'Trainee' });
    traineeRadio.focus();
    await user.keyboard('{ArrowRight}');
    expect(handleChange).toHaveBeenCalledWith('trainer');
  });
});
