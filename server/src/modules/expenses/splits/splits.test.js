import { describe, it, expect } from 'vitest';
import { calculateSplits } from './index.js';

const people = (...ids) => ids.map((userId) => ({ userId }));
const percents = (...list) => list.map(([userId, percent]) => ({ userId, percent }));
const amounts = (shares) => shares.map((s) => s.sharePaise);
const total = (shares) => shares.reduce((sum, s) => sum + s.sharePaise, 0);

describe('equal split', () => {
  it('divides evenly when it can', () => {
    const shares = calculateSplits({ type: 'equal', totalPaise: 9000, participants: people('a', 'b', 'c') });
    expect(amounts(shares)).toEqual([3000, 3000, 3000]);
  });

  it('gives the leftover paise to different people', () => {
    const run = (seed) =>
      amounts(calculateSplits({ type: 'equal', totalPaise: 10000, participants: people('a', 'b', 'c'), seed }));
    expect(run(0)).toEqual([3334, 3333, 3333]);
    expect(run(1)).toEqual([3333, 3334, 3333]);
    expect(run(2)).toEqual([3333, 3333, 3334]);
  });

  it('never differs by more than one paisa and always adds up', () => {
    const ids = people('a', 'b', 'c', 'd', 'e', 'f', 'g');
    for (let totalPaise = 1; totalPaise <= 300; totalPaise++) {
      for (let seed = 0; seed < 7; seed++) {
        const result = amounts(calculateSplits({ type: 'equal', totalPaise, participants: ids, seed }));
        expect(result.reduce((a, b) => a + b, 0)).toBe(totalPaise);
        expect(Math.max(...result) - Math.min(...result)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('is fair over many expenses', () => {
    const totals = { a: 0, b: 0, c: 0 };
    for (let seed = 1; seed <= 300; seed++) {
      const shares = calculateSplits({ type: 'equal', totalPaise: 10000, participants: people('a', 'b', 'c'), seed });
      for (const share of shares) totals[share.userId] += share.sharePaise;
    }
    expect(totals.a).toBe(totals.b);
    expect(totals.b).toBe(totals.c);
  });

  it('gives the same answer whatever order people are listed in', () => {
    const one = calculateSplits({ type: 'equal', totalPaise: 10000, participants: people('c', 'a', 'b'), seed: 5 });
    const two = calculateSplits({ type: 'equal', totalPaise: 10000, participants: people('a', 'b', 'c'), seed: 5 });
    expect(one).toEqual(two);
  });
});

describe('exact split', () => {
  it('accepts amounts that add up', () => {
    const participants = [
      { userId: 'a', amountPaise: 7000 },
      { userId: 'b', amountPaise: 3000 },
    ];
    const shares = calculateSplits({ type: 'exact', totalPaise: 10000, participants });
    expect(amounts(shares)).toEqual([7000, 3000]);
  });

  it('rejects amounts that do not add up', () => {
    const participants = [
      { userId: 'a', amountPaise: 7000 },
      { userId: 'b', amountPaise: 2000 },
    ];
    expect(() => calculateSplits({ type: 'exact', totalPaise: 10000, participants })).toThrow(
      'The amounts must add up to the total'
    );
  });
});

describe('percent split', () => {
  it('gives the leftover paisa to whoever lost the most from rounding', () => {
    const participants = percents(['a', 33.33], ['b', 33.33], ['c', 33.34]);
    const shares = calculateSplits({ type: 'percent', totalPaise: 100, participants });
    expect(amounts(shares)).toEqual([33, 33, 34]);
  });

  it('splits cleanly when the numbers are round', () => {
    const participants = percents(['a', 50], ['b', 30], ['c', 20]);
    const shares = calculateSplits({ type: 'percent', totalPaise: 1000, participants });
    expect(amounts(shares)).toEqual([500, 300, 200]);
  });

  it('always adds up to the total', () => {
    const participants = percents(['a', 33.33], ['b', 33.33], ['c', 33.34]);
    for (let totalPaise = 1; totalPaise <= 500; totalPaise++) {
      const shares = calculateSplits({ type: 'percent', totalPaise, participants });
      expect(total(shares)).toBe(totalPaise);
    }
  });

  it('rejects percentages that do not add up to 100', () => {
    const participants = percents(['a', 50], ['b', 30]);
    expect(() => calculateSplits({ type: 'percent', totalPaise: 1000, participants })).toThrow(
      'Percentages must add up to 100'
    );
  });

  it('rejects more than 2 decimals', () => {
    const participants = percents(['a', 33.333], ['b', 66.667]);
    expect(() => calculateSplits({ type: 'percent', totalPaise: 1000, participants })).toThrow();
  });
});

describe('input checks', () => {
  it('rejects unknown split types, including tricky names', () => {
    expect(() => calculateSplits({ type: 'banana', totalPaise: 100, participants: people('a') })).toThrow();
    expect(() => calculateSplits({ type: 'constructor', totalPaise: 100, participants: people('a') })).toThrow();
  });

  it('rejects an empty list and duplicates', () => {
    expect(() => calculateSplits({ type: 'equal', totalPaise: 100, participants: [] })).toThrow();
    expect(() => calculateSplits({ type: 'equal', totalPaise: 100, participants: people('a', 'a') })).toThrow();
  });

  it('rejects amounts that are not whole paise', () => {
    expect(() => calculateSplits({ type: 'equal', totalPaise: 10.5, participants: people('a', 'b') })).toThrow();
    expect(() => calculateSplits({ type: 'equal', totalPaise: 0, participants: people('a', 'b') })).toThrow();
  });
});