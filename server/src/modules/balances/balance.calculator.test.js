import { describe, it, expect } from 'vitest';
import { computeNetBalances } from './balance.calculator.js';

const dinner = {
  paidBy: 'a',
  amountPaise: 30000,
  splits: [
    { userId: 'a', sharePaise: 10000 },
    { userId: 'b', sharePaise: 10000 },
    { userId: 'c', sharePaise: 10000 },
  ],
};

describe('computeNetBalances', () => {
  it('shows what each person is owed or owes', () => {
    const net = computeNetBalances(['a', 'b', 'c'], [dinner], []);
    expect(net.get('a')).toBe(20000);
    expect(net.get('b')).toBe(-10000);
    expect(net.get('c')).toBe(-10000);
  });

  it('reduces the debt when someone settles up', () => {
    const settlement = { from: 'b', to: 'a', amountPaise: 10000 };
    const net = computeNetBalances(['a', 'b', 'c'], [dinner], [settlement]);
    expect(net.get('a')).toBe(10000);
    expect(net.get('b')).toBe(0);
    expect(net.get('c')).toBe(-10000);
  });

  it('refuses corrupted data', () => {
    const broken = { ...dinner, splits: dinner.splits.slice(0, 2) };
    expect(() => computeNetBalances(['a', 'b', 'c'], [broken], [])).toThrow();
  });
});