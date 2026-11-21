import { describe, it, expect } from 'vitest';
import { simplifyDebts } from './simplifyDebts.js';

function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('simplifyDebts', () => {
  it('does nothing when everyone is settled', () => {
    expect(simplifyDebts(new Map([['a', 0], ['b', 0]]))).toEqual([]);
  });

  it('collapses a chain into one payment', () => {
    const net = new Map([['a', -10000], ['b', 0], ['c', 10000]]);
    expect(simplifyDebts(net)).toEqual([{ from: 'a', to: 'c', amountPaise: 10000 }]);
  });

  it('handles one creditor and two debtors', () => {
    const net = new Map([['a', 20000], ['b', -10000], ['c', -10000]]);
    expect(simplifyDebts(net)).toEqual([
      { from: 'b', to: 'a', amountPaise: 10000 },
      { from: 'c', to: 'a', amountPaise: 10000 },
    ]);
  });

  it('gives the same answer whatever order the map was built in', () => {
    const one = simplifyDebts(new Map([['a', 500], ['b', -300], ['c', -200]]));
    const two = simplifyDebts(new Map([['c', -200], ['a', 500], ['b', -300]]));
    expect(one).toEqual(two);
  });

  it('settles everyone with at most n-1 payments, for random groups', () => {
    const random = makeRandom(42);

    for (let round = 0; round < 300; round++) {
      const people = 2 + Math.floor(random() * 9);
      const net = new Map();
      let sum = 0;

      for (let i = 0; i < people - 1; i++) {
        const value = Math.floor(random() * 10001) - 5000;
        net.set(`user${i}`, value);
        sum += value;
      }
      net.set(`user${people - 1}`, -sum);

      const transfers = simplifyDebts(net);
      const after = new Map(net);

      for (const t of transfers) {
        expect(t.amountPaise).toBeGreaterThan(0);
        after.set(t.from, after.get(t.from) + t.amountPaise);
        after.set(t.to, after.get(t.to) - t.amountPaise);
      }

      for (const value of after.values()) expect(value).toBe(0);

      const nonZero = [...net.values()].filter((v) => v !== 0).length;
      expect(transfers.length).toBeLessThanOrEqual(Math.max(nonZero - 1, 0));
    }
  });
});