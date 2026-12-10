import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '../App.jsx';

describe('App', () => {
  it('renders the navbar and CrowdHero headline', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      /Find your skill gaps\. Close them\./i
    );
    expect(screen.getAllByAltText('Capacity Connect').length).toBeGreaterThan(0);
  });

  it('renders the Choose your role section with Trainee, Trainer, and Admin cards', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Choose your role' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Trainee' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Trainer' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Admin' })).toBeInTheDocument();
  });

  it('renders the How it works section with Assess, Learn, and Reassess steps', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'How it works' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Assess' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Learn' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Reassess' })).toBeInTheDocument();
  });

  it('renders Feature Highlights, Skill Categories, Platform in Numbers, Learning Resources, and Footer', async () => {
    render(<App />);
    expect(await screen.findByText('Skill Assessments')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Skills your team can build' })).toBeInTheDocument();
    expect(screen.getByText('Data Analysis')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Built to measure real progress' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Learning Resources' })).toBeInTheDocument();
    expect(screen.getByText('Course Modules')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Email support' })).toBeInTheDocument();
    expect(screen.getByText('Capacity Connect · Smart Education · SIH26075')).toBeInTheDocument();
  });
});
