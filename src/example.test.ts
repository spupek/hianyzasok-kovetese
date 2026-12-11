import { describe, it, expect } from 'vitest';

// Example unit test – replace with tests for your real modules.
describe('sanity', () => {
  it('runs in jsdom', () => {
    expect(document.title).toBe('');
    expect(1 + 1).toBe(2);
  });
});