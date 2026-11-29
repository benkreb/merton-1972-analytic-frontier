import { solve } from './linalg';
import type { Matrix, Scalars } from './types';

/**
 * PRD 14 §3, §5.1 — dort sayi.
 *
 * Σ⁻¹ HIC hesaplanmiyor: `Σx = μ` ve `Σy = 1` sistemleri cozuluyor ve
 * skalerler ic carpimlardan geliyor.
 *
 *   A = 1ᵀx,   B = μᵀx,   C = 1ᵀy,   D = BC − A²
 *
 * Cauchy-Schwarz'a gore (Σ⁻¹ ic carpiminda) D ≥ 0; esitlik μ ∥ 1, yani
 * butun beklenen getiriler esit oldugunda. O zaman sinir tek bir noktaya
 * coker ve formuldeki 1/D patlar. `D ≤ DEGENERATE · BC` ise hesap
 * REDDEDILIYOR (`null`); sessizce duzeltilmiyor.
 *
 * Esik ilk surumde 1e-10'du. Iki varlikli rastgele problemlerde 500'de biri
 * CLA ile 3,2·10⁻⁹ farkla eslesti; o problemde iki getiri 0,1848 ile 0,1847
 * ve D/BC = 1,6·10⁻⁸. Fark cebirden degil kosullanmadan: 1/D yuvarlama
 * hatasini o oranda buyutuyor ve fark D/BC ile ters orantili. Esik 1e-6:
 * altinda sonuc 10⁻⁹ dogrulukla verilemiyor (plan 14 §2.1).
 */
export const DEGENERATE = 1e-6;

export function scalars(means: readonly number[], covariance: Matrix): Scalars | null {
  const x = solve(covariance, [...means]);
  const y = solve(
    covariance,
    means.map(() => 1),
  );
  if (x === null || y === null) return null;
  const a = x.reduce((s, v) => s + v, 0);
  const b = means.reduce((s, m, i) => s + m * (x[i] ?? 0), 0);
  const c = y.reduce((s, v) => s + v, 0);
  return { a, b, c, d: b * c - a * a, sigmaInvMeans: x, sigmaInvOnes: y };
}

export function isDegenerate(s: Scalars): boolean {
  return !(s.d > DEGENERATE * s.b * s.c);
}
