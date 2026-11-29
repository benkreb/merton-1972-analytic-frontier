import { makeRandom } from './random';
import type { Inputs, UniverseParams } from './types';

/**
 * Figurlerin girdileri.
 *
 * `buildUniverse` (Figur 1 ve 3): volatilite %15–35, butun ciftler arasinda
 * ayni korelasyon, beklenen getiriler %8 cevresinde `spread` genisliginde
 * esit aralikli. Yayilim 0 oldugunda butun getiriler esit ve D = 0: dejenere
 * durum (PRD §4.5).
 *
 * `randomInputs` (Figur 2 ve 4): her kosu numarasi icin ayri, tohumlu,
 * rastgele gecerli bir problem. Kovaryans `LLᵀ + 0,01·I` (her zaman pozitif
 * tanimli), getiriler %1–30. Markowitz sayfasinin dogrulamasiyla ayni
 * kurulum.
 */
export function buildUniverse(params: UniverseParams): Inputs {
  const { assets, spread, correlation } = params;
  if (!Number.isInteger(assets) || assets < 2) throw new Error('buildUniverse: en az 2 varlik');
  if (correlation <= -1 / (assets - 1) || correlation >= 1) {
    throw new Error('buildUniverse: korelasyon pozitif tanimli bir Σ vermiyor');
  }
  const vols = Array.from({ length: assets }, (_, i) => 0.15 + (0.2 * i) / (assets - 1));
  const means = vols.map((_, i) => 0.08 + spread * (i / (assets - 1) - 0.5));
  const covariance = vols.map((si, i) =>
    vols.map((sj, j) => (i === j ? 1 : correlation) * si * sj),
  );
  return { means, covariance };
}

export function randomInputs(assets: number, run: number): Inputs {
  const random = makeRandom(1972 + 7919 * run + 104729 * assets);
  const means = Array.from({ length: assets }, () => 0.01 + random() * 0.29);
  const lower = Array.from({ length: assets }, () =>
    Array.from({ length: assets }, () => random() * 0.8 - 0.4),
  );
  const covariance = Array.from({ length: assets }, (_, i) =>
    Array.from({ length: assets }, (_, j) => {
      let total = i === j ? 0.01 : 0;
      for (let k = 0; k < assets; k += 1) total += (lower[i]?.[k] ?? 0) * (lower[j]?.[k] ?? 0);
      return total;
    }),
  );
  return { means, covariance };
}
