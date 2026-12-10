import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AboutPage } from '../AboutPage.jsx';
import * as AuthContextModule from '@/context/AuthContext.jsx';

function renderAboutPage() {
  return render(
    <MemoryRouter initialEntries={['/about']}>
      <Routes>
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('AboutPage (/about)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      status: 'unauthenticated',
      logout: vi.fn(),
    });
  });

  it('renders Hero, Our Mission, Our Vision, Our Founders, Outreach Gallery, and unified Navbar + Footer', () => {
    renderAboutPage();

    // Unified Navbar & Footer
    expect(screen.getAllByRole('link', { name: 'About Us' }).length).toBeGreaterThanOrEqual(2);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('Capacity Connect Pvt. Ltd. © All Rights Reserved.');

    // Hero
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByText(/500\+/)).not.toBeInTheDocument();

    // Mission & Vision
    expect(screen.getByRole('heading', { name: /our mission/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /our vision/i })).toBeInTheDocument();
    expect(screen.getAllByText(/80%\+/i).length).toBeGreaterThan(0);

    // Founders
    expect(screen.getByRole('heading', { name: /our founders/i })).toBeInTheDocument();
    expect(screen.getByText('Ashwani Kumar')).toBeInTheDocument();
    expect(screen.getByText('Founder')).toBeInTheDocument();
    expect(screen.getByText('Ganesh Kumar')).toBeInTheDocument();
    expect(screen.getByText('Co-Founder')).toBeInTheDocument();

    const ashwaniImg = screen.getByAltText(/ashwani kumar/i);
    const ganeshImg = screen.getByAltText(/ganesh kumar/i);
    expect(ashwaniImg).toBeInTheDocument();
    expect(ganeshImg).toBeInTheDocument();

    // Outreach Gallery
    expect(
      screen.getByRole('heading', { name: /community outreach & early learning initiatives/i })
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/capacity connect community educational outreach with school children/i)
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(/interactive learning session with young students/i)
    ).toBeInTheDocument();
  });

  it('renders graceful initials and gradient fallbacks when founder or outreach images fail to load', () => {
    renderAboutPage();

    const ashwaniImg = screen.getByAltText(/ashwani kumar/i);
    fireEvent.error(ashwaniImg);
    expect(screen.getByText('AK')).toBeInTheDocument();

    const ganeshImg = screen.getByAltText(/ganesh kumar/i);
    fireEvent.error(ganeshImg);
    expect(screen.getByText('GK')).toBeInTheDocument();

    const outreachImg = screen.getByAltText(
      /capacity connect community educational outreach with school children/i
    );
    fireEvent.error(outreachImg);
    expect(screen.getByTestId('outreach-fallback-outreach-1')).toBeInTheDocument();
  });
});
