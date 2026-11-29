/**
 * PRD 14 §5 — public API.
 *
 * Dogrusal sistem cozucu, PRNG ve critical line algorithm `markowitz-1952`'den
 * PAYLASILIYOR (plan 14 D5); o klasor okunuyor, degistirilmiyor. Repo
 * cikarildiginda kopyalanacak. Kapali form bu klasorun kendisi; CLA ile
 * hicbir satir paylasmiyor.
 */
export { DEGENERATE, isDegenerate, scalars } from './scalars';
export { frontier, globalMinimum, varianceAt, weightsAt } from './frontier';
export { buildUniverse, randomInputs } from './inputs';
export { compare, compareRun, constrainedFrontier, gapsForRuns } from './compare';
export type { Comparison, FrontierPoint, Inputs, Matrix, Scalars, UniverseParams } from './types';
