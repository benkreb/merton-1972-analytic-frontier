import {
  criticalLine,
  pointAtMean,
  portfolioAt,
  unconstrainedLine,
} from './cla';
import { weightsAt } from './frontier';
import { randomInputs } from './inputs';
import { scalars } from './scalars';
import type { Comparison, FrontierPoint, Inputs, Matrix } from './types';

/**
 * PRD 14 §4.2 — iki yol, ayni nokta.
 *
 * Merton'in kapali formu Lagrange sistemini cozuyor. Critical line algorithm
 * (Markowitz katmani) kisitsiz modda serbest kumenin dogrusunu kuruyor,
 * butceyi normalize ediyor ve λ ile parametrelendiriyor. Ortak kod yok: bu
 * dosya CLA'yi yalnizca CAGIRIYOR, kapali form ise `scalars.ts` ve
 * `frontier.ts`'te. Karsilastirma kisitsiz problemde (PRD §5.1); kisit
 * aktifken iki yol farkli problemleri cozer.
 *
 * Fark: `max |wₘ − w_c| / max(1, |wₘ|)`, Markowitz dogrulamasiyla ayni olcu.
 */
export function compare(inputs: Inputs, target: number): Comparison | null {
  const s = scalars(inputs.means, inputs.covariance);
  const line = unconstrainedLine(inputs.means, inputs.covariance);
  if (s === null || line === null) return null;
  const merton = weightsAt(s, target);
  const cla = pointAtMean(line, inputs.means, target);
  if (merton === null || cla === null) return null;
  let gap = 0;
  for (let i = 0; i < merton.length; i += 1) {
    gap = Math.max(
      gap,
      Math.abs((merton[i] ?? 0) - (cla[i] ?? 0)) / Math.max(1, Math.abs(merton[i] ?? 0)),
    );
  }
  return { target, merton, cla, gap };
}

/**
 * `run` numarali rastgele problemde, hedef getiri en dusuk ile en yuksek
 * beklenen getiri arasinda `position` oraninda.
 */
export function compareRun(assets: number, run: number, position: number): Comparison | null {
  const inputs = randomInputs(assets, run);
  const low = Math.min(...inputs.means);
  const high = Math.max(...inputs.means);
  return compare(inputs, low + (high - low) * position);
}

/** Kosu 1..runs icin farklar; tanimsiz kosular atlaniyor. */
export function gapsForRuns(assets: number, runs: number, position: number): number[] {
  const gaps: number[] = [];
  for (let run = 1; run <= runs; run += 1) {
    const result = compareRun(assets, run, position);
    if (result !== null) gaps.push(result.gap);
  }
  return gaps;
}

/**
 * PRD 14 §4.3 — kisitli (Xᵢ ≥ 0) sinir, CLA'nin turning point'leri arasinda.
 * Komsu iki turning point arasinda agirliklar affine ilerliyor; aradaki her λ
 * icin portfoy kesin (interpolasyon yaklasik degil).
 */
export function constrainedFrontier(
  means: readonly number[],
  covariance: Matrix,
  points: number,
): FrontierPoint[] {
  const result = criticalLine([...means], covariance);
  if (result.failure !== null || result.turningPoints.length === 0) return [];
  const lambdas = result.turningPoints.map((p) => p.lambda).filter(Number.isFinite);
  const top = Math.max(...lambdas, 1) * 1.05;
  const out: FrontierPoint[] = [];
  for (let k = 0; k < points; k += 1) {
    const lambda = top * (1 - k / (points - 1));
    const w = portfolioAt(result, lambda);
    if (w === null) continue;
    const mean = w.reduce((s, v, i) => s + v * (means[i] ?? 0), 0);
    let variance = 0;
    for (let i = 0; i < w.length; i += 1) {
      for (let j = 0; j < w.length; j += 1)
        variance += (w[i] ?? 0) * (w[j] ?? 0) * (covariance[i]?.[j] ?? 0);
    }
    out.push({ mean, variance, sd: Math.sqrt(variance) });
  }
  return out.sort((p, q) => p.mean - q.mean);
}
