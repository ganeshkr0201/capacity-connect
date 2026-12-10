import { describe, it, expect } from 'vitest';
import {
  formatCategoryTitle,
  isTrustedIconUrl,
  resolveCategoryIconUrl,
} from '../categoryIconResolver.js';

describe('Topic-to-Flaticon Category Icon Resolver', () => {
  it('maps JavaScript, AI, Python, React, and other core topics to cdn-icons-png.flaticon.com URLs', () => {
    expect(resolveCategoryIconUrl('Javascript')).toBe(
      'https://cdn-icons-png.flaticon.com/512/5968/5968292.png'
    );
    expect(resolveCategoryIconUrl('JavaScript')).toBe(
      'https://cdn-icons-png.flaticon.com/512/5968/5968292.png'
    );
    expect(resolveCategoryIconUrl(' js ')).toBe(
      'https://cdn-icons-png.flaticon.com/512/5968/5968292.png'
    );
    expect(resolveCategoryIconUrl('Artificial Intelligence')).toBe(
      'https://cdn-icons-png.flaticon.com/512/8637/8637099.png'
    );
    expect(resolveCategoryIconUrl('AI')).toBe(
      'https://cdn-icons-png.flaticon.com/512/8637/8637099.png'
    );
    expect(resolveCategoryIconUrl('Python')).toBe(
      'https://cdn-icons-png.flaticon.com/512/5968/5968350.png'
    );
    expect(resolveCategoryIconUrl('ReactJS')).toBe(
      'https://cdn-icons-png.flaticon.com/512/1126/1126012.png'
    );
    expect(resolveCategoryIconUrl('Unknown Niche Topic')).toBeNull();
  });

  it('formats canonical category title casing', () => {
    expect(formatCategoryTitle('javascript')).toBe('JavaScript');
    expect(formatCategoryTitle('artificial intelligence')).toBe('Artificial Intelligence');
    expect(formatCategoryTitle('Custom Craft')).toBe('Custom Craft');
  });

  it('validates trusted https icon CDN URLs and rejects unsafe protocols/hosts', () => {
    expect(isTrustedIconUrl('https://cdn-icons-png.flaticon.com/512/5968/5968292.png')).toBe(
      true
    );
    expect(isTrustedIconUrl('https://img.icons8.com/?size=100&id=114332')).toBe(true);
    expect(isTrustedIconUrl('http://cdn-icons-png.flaticon.com/512/5968/5968292.png')).toBe(
      false
    );
    expect(isTrustedIconUrl('javascript:alert(1)')).toBe(false);
    expect(isTrustedIconUrl('data:image/png;base64,AAA')).toBe(false);
    expect(isTrustedIconUrl('https://untrusted.example.com/icon.png')).toBe(false);
  });
});
