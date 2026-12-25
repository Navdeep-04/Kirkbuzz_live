import { describe, it, expect } from 'vitest';
import { formatOvers, calculateRunRate } from '../src/services/matchService.js';

describe('Scorecard calculations', () => {
  it('formats legal balls into overs correctly', () => {
    expect(formatOvers(0)).toBe('0.0');
    expect(formatOvers(1)).toBe('0.1');
    expect(formatOvers(6)).toBe('1.0');
    expect(formatOvers(13)).toBe('2.1');
    expect(formatOvers(120)).toBe('20.0');
  });

  it('calculates run rate correctly', () => {
    expect(calculateRunRate(0, 0)).toBe(0);
    expect(calculateRunRate(12, 6)).toBe(12);
    expect(calculateRunRate(45, 30)).toBe(9);
    expect(calculateRunRate(50, 24)).toBe(12.5);
  });
});
