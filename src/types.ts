/**
 * PRD 14 §5 — Merton (1972) hesap katmaninin ortak tipleri.
 *
 * SAF TypeScript; React, DOM ve worker kablolamasi yok. Is bittiginde bu
 * klasor repo'ya kopyalanacak (PRD 03 §9). Getiriler yillik.
 */

export type Matrix = readonly (readonly number[])[];

/**
 * Makalenin kendi gosterimi (Merton 1972):
 *   A = 1ᵀΣ⁻¹μ,  B = μᵀΣ⁻¹μ,  C = 1ᵀΣ⁻¹1,  D = BC − A²
 */
export interface Scalars {
  a: number;
  b: number;
  c: number;
  d: number;
  /** Σ⁻¹μ ve Σ⁻¹1; sistem cozumuyle, ters matris kurulmadan. */
  sigmaInvMeans: number[];
  sigmaInvOnes: number[];
}

export interface Inputs {
  means: number[];
  covariance: number[][];
}

export interface UniverseParams {
  assets: number;
  /** Beklenen getirilerin yayilimi: en yuksek ile en dusuk arasindaki fark. */
  spread: number;
  correlation: number;
}

export interface FrontierPoint {
  mean: number;
  variance: number;
  sd: number;
}

export interface Comparison {
  target: number;
  merton: number[];
  cla: number[];
  /** Agirliklar arasindaki en buyuk bagil fark. */
  gap: number;
}
