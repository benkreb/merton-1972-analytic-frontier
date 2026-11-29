/**
 * When the constraint is added. The unconstrained frontier (closed form) and
 * the long-only frontier (critical line algorithm) coincide exactly where
 * every closed-form weight is positive. In this equal-correlation universe
 * that range does not depend on the correlation; the spread of returns sets it.
 */
import { buildUniverse, constrainedFrontier, scalars, varianceAt, weightsAt } from '../src/index';

for (const [spread, correlation] of [
  [0.04, 0.0],
  [0.04, 0.6],
  [0.08, 0.3],
  [0.12, 0.6],
] as const) {
  const u = buildUniverse({ assets: 6, spread, correlation });
  const s = scalars(u.means, u.covariance);
  if (s === null) throw new Error('singular covariance');
  let lo = Infinity;
  let hi = -Infinity;
  for (let k = 0; k <= 2000; k += 1) {
    const e = 0.25 * (k / 2000);
    if ((weightsAt(s, e) ?? []).every((w) => w >= 0)) {
      lo = Math.min(lo, e);
      hi = Math.max(hi, e);
    }
  }
  const constrained = constrainedFrontier(u.means, u.covariance, 30);
  const worst = Math.max(...constrained.map((p) => p.variance / (varianceAt(s, p.mean) ?? NaN) - 1));
  console.log(
    `spread ${spread.toFixed(2)}, correlation ${correlation.toFixed(1)}: closed-form weights all positive for E in [${(lo * 100).toFixed(2)}%, ${(hi * 100).toFixed(2)}%]; long-only variance exceeds unconstrained by up to ${(worst * 100).toFixed(1)}%`,
  );
}
