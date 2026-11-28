import { describe, expect, it } from 'vitest';
import { resolveTheme } from './theme';

describe('resolveTheme', () => {
  it('uses the chosen theme directly', () => {
    expect(resolveTheme({ choice: 'b', systemLight: 'a' }, true)).toBe('b');
  });
  it('follows the system with the chosen light theme and Dark Roast for dark', () => {
    expect(resolveTheme({ choice: 'system', systemLight: 'c' }, false)).toBe('c');
    expect(resolveTheme({ choice: 'system', systemLight: 'c' }, true)).toBe('d');
  });
});
