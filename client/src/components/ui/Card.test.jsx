import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card, CardHeader, CardTitle, CardContent } from './Card.jsx';

describe('Card', () => {
  it('renders children inside card container', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Skill Matrix</CardTitle>
        </CardHeader>
        <CardContent>Details here</CardContent>
      </Card>
    );

    expect(screen.getByText('Skill Matrix')).toBeInTheDocument();
    expect(screen.getByText('Details here')).toBeInTheDocument();
  });

  it('applies custom className and card radius', () => {
    const { container } = render(<Card className="p-6">Content</Card>);
    expect(container.firstChild).toHaveClass('bg-white', 'rounded-[12px]', 'p-6');
  });
});
