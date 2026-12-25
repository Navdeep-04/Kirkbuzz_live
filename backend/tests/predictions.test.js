import { describe, it, expect } from 'vitest';
import { getBucketForRuns, scoreBucket } from '../src/services/predictionService.js';

describe('Prediction bucketing and scoring', () => {
  it('maps runs to the right bucket', () => {
    expect(getBucketForRuns(0)).toBe('0-5');
    expect(getBucketForRuns(5)).toBe('0-5');
    expect(getBucketForRuns(6)).toBe('6-10');
    expect(getBucketForRuns(10)).toBe('6-10');
    expect(getBucketForRuns(11)).toBe('11+');
    expect(getBucketForRuns(24)).toBe('11+');
  });

  it('awards 10 for exact, 3 for adjacent, 0 otherwise', () => {
    expect(scoreBucket('0-5', '0-5')).toBe(10);
    expect(scoreBucket('0-5', '6-10')).toBe(3);
    expect(scoreBucket('6-10', '0-5')).toBe(3);
    expect(scoreBucket('6-10', '11+')).toBe(3);
    expect(scoreBucket('0-5', '11+')).toBe(0);
    expect(scoreBucket('11+', '0-5')).toBe(0);
  });
});
