import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  buildUniverse,
  compare,
  constrainedFrontier,
  frontier,
  globalMinimum,
  isDegenerate,
  randomInputs,
  scalars,
  varianceAt,
  weightsAt,
} from '../src/index';

/**
 * PRD 14 §6 — DOGRULAMA.
 *
 *   1. Kapali form ile kisitsiz critical line ayni (property, 1e-9).
 *   2. w(E) gercekten E getirisini ve V(E) varyansini veriyor.
 *   3. Global en kucuk varyans gercekten en kucuk.
 *   4. D > 0 gecerli girdilerde; μ ∝ 1'de dejenere.
 *   5. (σ, μ) ve (V, E) duzlemleri ayni portfoy kumesi.
 *   6. Skalerler, dogrudan ters alinarak hesaplananlarla ayni.
 */

const problemArb = fc.record({
  assets: fc.integer({ min: 2, max: 10 }),
  run: fc.integer({ min: 1, max: 1_000_000 }),
  position: fc.double({ min: -0.5, max: 1.5, noNaN: true }),
});

const portfolioMean = (w: readonly number[], mu: readonly number[]) =>
  w.reduce((s, v, i) => s + v * (mu[i] ?? 0), 0);
const portfolioVariance = (w: readonly number[], cov: readonly (readonly number[])[]) => {
  let total = 0;
  for (let i = 0; i < w.length; i += 1) {
    for (let j = 0; j < w.length; j += 1) total += (w[i] ?? 0) * (w[j] ?? 0) * (cov[i]?.[j] ?? 0);
  }
  return total;
};

/** Gauss-Jordan ile acik ters; yalnizca test icin, kucuk boyutlarda. */
function inverse(m: readonly (readonly number[])[]): number[][] {
  const n = m.length;
  const a = m.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1)
      if (Math.abs(a[r]?.[col] ?? 0) > Math.abs(a[pivot]?.[col] ?? 0)) pivot = r;
    const tmp = a[col] ?? [];
    a[col] = a[pivot] ?? [];
    a[pivot] = tmp;
    const p = a[col]?.[col] ?? 1;
    a[col] = (a[col] ?? []).map((v) => v / p);
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const f = a[r]?.[col] ?? 0;
      a[r] = (a[r] ?? []).map((v, k) => v - f * (a[col]?.[k] ?? 0));
    }
  }
  return a.map((row) => row.slice(n));
}

describe('§6 birincil — iki yol, ayni nokta', () => {
  it('kapali form ile kisitsiz CLA 1e-9 icinde (property)', () => {
    let checked = 0;
    fc.assert(
      fc.property(problemArb, ({ assets, run, position }) => {
        const inputs = randomInputs(assets, run);
        const s = scalars(inputs.means, inputs.covariance);
        if (s === null || isDegenerate(s)) return;
        const low = Math.min(...inputs.means);
        const high = Math.max(...inputs.means);
        const result = compare(inputs, low + (high - low) * position);
        expect(result).not.toBeNull();
        expect(result?.gap).toBeLessThan(1e-9);
        checked += 1;
      }),
      { numRuns: 1000 },
    );
    expect(checked).toBeGreaterThan(990);
  });
});

describe('§6 ikincil — sinir denklemi', () => {
  it('w(E): butce 1, getiri E, varyans V(E) (property)', () => {
    fc.assert(
      fc.property(problemArb, ({ assets, run, position }) => {
        const inputs = randomInputs(assets, run);
        const s = scalars(inputs.means, inputs.covariance);
        if (s === null || isDegenerate(s)) return;
        const target = 0.05 + 0.2 * position;
        const w = weightsAt(s, target) ?? [];
        expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
        expect(portfolioMean(w, inputs.means)).toBeCloseTo(target, 9);
        const v = varianceAt(s, target) ?? NaN;
        expect(portfolioVariance(w, inputs.covariance) / v).toBeCloseTo(1, 8);
      }),
      { numRuns: 300 },
    );
  });
});

describe('§6 ucuncu — global en kucuk varyans', () => {
  it('butceyi koruyan hicbir komsu daha dusuk varyans vermiyor; V(E)’nin tepesi', () => {
    fc.assert(
      fc.property(
        problemArb,
        fc.array(fc.double({ min: -0.1, max: 0.1, noNaN: true }), { minLength: 10, maxLength: 10 }),
        ({ assets, run }, raw) => {
          const inputs = randomInputs(assets, run);
          const s = scalars(inputs.means, inputs.covariance);
          if (s === null || isDegenerate(s)) return;
          const g = globalMinimum(s);
          const step = raw.slice(0, assets);
          const meanStep = step.reduce((a, b) => a + b, 0) / assets;
          const neighbour = g.weights.map((w, i) => w + (step[i] ?? 0) - meanStep);
          expect(portfolioVariance(neighbour, inputs.covariance)).toBeGreaterThanOrEqual(
            g.variance * (1 - 1e-12),
          );
          expect(varianceAt(s, g.mean)).toBeCloseTo(g.variance, 12);
          expect(portfolioMean(g.weights, inputs.means)).toBeCloseTo(g.mean, 12);
        },
      ),
      { numRuns: 300 },
    );
  });
});

describe('§6 dorduncu — D', () => {
  it('gecerli girdilerde D > 0 (property)', () => {
    fc.assert(
      fc.property(problemArb, ({ assets, run }) => {
        const inputs = randomInputs(assets, run);
        const s = scalars(inputs.means, inputs.covariance);
        expect(s?.d).toBeGreaterThan(0);
      }),
      { numRuns: 300 },
    );
  });

  it('butun getiriler esitse dejenere, reddediliyor', () => {
    const u = buildUniverse({ assets: 6, spread: 0, correlation: 0.3 });
    const s = scalars(u.means, u.covariance);
    expect(s).not.toBeNull();
    if (s === null) return;
    expect(isDegenerate(s)).toBe(true);
    expect(weightsAt(s, 0.08)).toBeNull();
    expect(Math.abs(s.d) / (s.b * s.c)).toBeLessThan(1e-12);
  });
});

describe('§6 besinci — iki duzlem', () => {
  it('(σ, μ) ve (V, E) ayni portfoyler: σ² = V ve agirliklar ayni', () => {
    const u = buildUniverse({ assets: 6, spread: 0.08, correlation: 0.3 });
    const s = scalars(u.means, u.covariance);
    if (s === null) throw new Error('beklenmedik');
    for (const p of frontier(s, u.means, 40)) {
      expect(p.sd * p.sd).toBeCloseTo(p.variance, 14);
      const w = weightsAt(s, p.mean) ?? [];
      expect(portfolioVariance(w, u.covariance)).toBeCloseTo(p.variance, 12);
    }
  });
});

describe('§6 altinci — skalerler ters matrisle', () => {
  it('kucuk boyutlarda acik tersle ayni (property)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 6 }),
        fc.integer({ min: 1, max: 1_000_000 }),
        (assets, run) => {
          const { means, covariance } = randomInputs(assets, run);
          const s = scalars(means, covariance);
          const inv = inverse(covariance);
          const ones = means.map(() => 1);
          const quad = (u: number[], v: number[]) =>
            u.reduce(
              (acc, ui, i) => acc + ui * (inv[i] ?? []).reduce((t, x, j) => t + x * (v[j] ?? 0), 0),
              0,
            );
          expect((s?.a ?? NaN) / quad(ones, means)).toBeCloseTo(1, 9);
          expect((s?.b ?? NaN) / quad(means, means)).toBeCloseTo(1, 9);
          expect((s?.c ?? NaN) / quad(ones, ones)).toBeCloseTo(1, 9);
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('kisitli sinir', () => {
  it('kisitli sinir hep kisitsizin icinde ya da ustunde; cakisma araliginda ayni', () => {
    for (const [spread, correlation] of [
      [0.08, 0.3],
      [0.12, 0.6],
      [0.03, 0.1],
    ] as const) {
      const u = buildUniverse({ assets: 6, spread, correlation });
      const s = scalars(u.means, u.covariance);
      if (s === null) throw new Error('beklenmedik');
      for (const p of constrainedFrontier(u.means, u.covariance, 40)) {
        const free = varianceAt(s, p.mean) ?? NaN;
        expect(p.variance).toBeGreaterThanOrEqual(free * (1 - 1e-9));
        const w = weightsAt(s, p.mean) ?? [];
        if (w.every((v) => v > 1e-6)) expect(p.variance / free).toBeCloseTo(1, 8);
      }
    }
  });

  it('cakisma araligi bu evrende korelasyondan bagimsiz (plan 14 §2.3)', () => {
    const range = (correlation: number) => {
      const u = buildUniverse({ assets: 6, spread: 0.08, correlation });
      const s = scalars(u.means, u.covariance);
      if (s === null) throw new Error('beklenmedik');
      const ok: number[] = [];
      for (let k = 0; k <= 400; k += 1) {
        const e = 0.25 * (k / 400);
        if ((weightsAt(s, e) ?? []).every((v) => v >= 0)) ok.push(e);
      }
      return [Math.min(...ok), Math.max(...ok)];
    };
    expect(range(0)).toEqual(range(0.6));
  });
});

describe('esik ve fark olcusu', () => {
  it('neredeyse esit iki getiri: D/BC < 1e-6, reddediliyor (plan 14 §2.1)', () => {
    // Iki varlikli rastgele problemlerin 500'de birinde gorulen durum: getiriler
    // 0,1848 ve 0,1847. Esik 1e-10 iken CLA ile fark 3,2·10⁻⁹ cikti.
    const covariance = [
      [0.04, 0.01],
      [0.01, 0.09],
    ];
    const s = scalars([0.1848, 0.1847], covariance);
    if (s === null) throw new Error('beklenmedik');
    expect(s.d / (s.b * s.c)).toBeLessThan(1e-6);
    expect(s.d).toBeGreaterThan(0);
    expect(isDegenerate(s)).toBe(true);
    expect(weightsAt(s, 0.1848)).toBeNull();
  });

  it('fark, donen iki vektorun en buyuk bagil farki', () => {
    const inputs = randomInputs(4, 7);
    const result = compare(inputs, 0.15);
    if (result === null) throw new Error('beklenmedik');
    const manual = Math.max(
      ...result.merton.map(
        (m, i) => Math.abs(m - (result.cla[i] ?? NaN)) / Math.max(1, Math.abs(m)),
      ),
    );
    expect(result.gap).toBe(manual);
    expect(result.gap).toBeGreaterThan(0);
  });
});
