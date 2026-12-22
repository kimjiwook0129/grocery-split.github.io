import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

/** jsdom has no layout, so tests choose the wide (table) or narrow (cards) view. */
export function setWide(matches: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => setWide(true));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
