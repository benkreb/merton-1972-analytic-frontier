import { isDegenerate } from './scalars';
import type { FrontierPoint, Scalars } from './types';

/**
 * PRD 14 §3 — kapali form sinir.
 *
 *   w(E) = Σ⁻¹ [ (C E − A) μ + (B − A E) 1 ] / D
 *        = [ (C E − A) x + (B − A E) y ] / D,   x = Σ⁻¹μ, y = Σ⁻¹1
 *   V(E) = (C E² − 2 A E + B) / D
 *
 * (V, E) duzleminde bir parabol, (σ, μ) duzleminde σ = √V(E) ile bir
 * hiperbol: ayni portfoy kumesi, iki gosterim (PRD §4.1). Dejenere girdide
 * `null`.
 */
export function weightsAt(s: Scalars, target: number): number[] | null {
  if (isDegenerate(s)) return null;
  const k1 = (s.c * target - s.a) / s.d;
  const k2 = (s.b - s.a * target) / s.d;
  return s.sigmaInvMeans.map((x, i) => k1 * x + k2 * (s.sigmaInvOnes[i] ?? 0));
}

export function varianceAt(s: Scalars, target: number): number | null {
  if (isDegenerate(s)) return null;
  return (s.c * target * target - 2 * s.a * target + s.b) / s.d;
}

export function frontier(s: Scalars, means: readonly number[], points: number): FrontierPoint[] {
  if (isDegenerate(s)) return [];
  const gmv = s.a / s.c;
  const top = Math.max(...means) * 1.15 + 0.01;
  const bottom = 2 * gmv - top;
  return Array.from({ length: points }, (_, k) => {
    const mean = bottom + ((top - bottom) * k) / (points - 1);
    const variance = varianceAt(s, mean) ?? Number.NaN;
    return { mean, variance, sd: Math.sqrt(variance) };
  });
}

/** PRD 14 §3 — global en kucuk varyans: w = Σ⁻¹1 / C, E = A/C, V = 1/C. */
export function globalMinimum(s: Scalars): { weights: number[]; mean: number; variance: number } {
  return {
    weights: s.sigmaInvOnes.map((y) => y / s.c),
    mean: s.a / s.c,
    variance: 1 / s.c,
  };
}
