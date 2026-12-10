import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '../App.jsx';

describe('App', () => {
  it('renders the Allen-style navbar and CrowdHero headline', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      /Find your skill gaps\. Close them\./i
    );
    expect(screen.getAllByAltText('Capacity Connect').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Online Courses' }).length).toBeGreaterThanOrEqual(1);
    const testSeriesLinks = screen.getAllByRole('link', { name: 'Test Series' });
    expect(testSeriesLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of testSeriesLinks) {
      expect(link).toHaveAttribute('href', 'https://test.sanfoundry.com/programming-tests/');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }

    const studyMaterialLinks = screen.getAllByRole('link', { name: 'Study Material' });
    expect(studyMaterialLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of studyMaterialLinks) {
      expect(link).toHaveAttribute(
        'href',
        'https://github.com/EbookFoundation/free-programming-books/blob/main/courses/free-courses-hi.md'
      );
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    const aboutLinks = screen.getAllByRole('link', { name: 'About Us' });
    expect(aboutLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of aboutLinks) {
      expect(link).toHaveAttribute('href', '/about');
    }
    expect(screen.getAllByRole('link', { name: 'Contact' }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Policy' })).toHaveAttribute('href', '/policy');
  });

  it('does not render removed COMPETENCY-BASED LEARNING, Choose your role, or How it works sections', async () => {
    render(<App />);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByText(/competency-based learning/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Choose your role' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'How it works' })).not.toBeInTheDocument();
  });

  it('renders Feature Highlights, Skill Categories, Platform in Numbers, Learning Resources, and Capacity Connect-only Footer', async () => {
    render(<App />);
    expect(await screen.findByText('Skill Assessments')).toBeInTheDocument();
    const highlightsSection = screen.getByRole('region', { name: 'Platform highlights' });
    const expectedFeatureIcons = [
      'https://img.icons8.com/?size=100&id=114332&format=png&color=000000',
      'https://img.icons8.com/?size=100&id=f35ivmW8y15E&format=png&color=000000',
      'https://img.icons8.com/?size=100&id=FRmT4wzNtrsH&format=png&color=000000',
      'https://img.icons8.com/?size=100&id=FqwL2jwJCq2o&format=png&color=000000',
    ];
    for (const src of expectedFeatureIcons) {
      expect(highlightsSection.querySelector(`img[src="${src}"]`)).not.toBeNull();
    }
    expect(screen.getByRole('heading', { name: 'Skills your team can build' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Built to measure real progress' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Learning Resources' })).toBeInTheDocument();
    expect(screen.getByText('Course Modules')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Email support' })).toBeInTheDocument();
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent('Capacity Connect Pvt. Ltd. © All Rights Reserved.');
    expect(footer).not.toHaveTextContent('Smart Education · SIH26075');
    expect(screen.getByRole('link', { name: 'LinkedIn' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Instagram' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Twitter' })).toBeInTheDocument();
  });
});
