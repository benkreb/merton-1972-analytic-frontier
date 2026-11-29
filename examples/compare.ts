/**
 * Two roads, one point. For random valid problems, the closed-form weights
 * and the unconstrained critical line algorithm's weights at the same target
 * return, and the largest relative gap. The two share no line of code.
 */
import { gapsForRuns, isDegenerate, randomInputs, scalars } from '../src/index';

console.log(['assets', 'runs', 'refused', 'largest gap', '< 1e-9', '< 1e-12', '< 1e-15'].map((c) => c.padStart(12)).join(''));
for (const assets of [2, 3, 5, 8, 10]) {
  const runs = 1000;
  let refused = 0;
  for (let run = 1; run <= runs; run += 1) {
    const inputs = randomInputs(assets, run);
    const s = scalars(inputs.means, inputs.covariance);
    if (s === null || isDegenerate(s)) refused += 1;
  }
  const gaps = gapsForRuns(assets, runs, 0.5);
  const below = (t: number) => String(gaps.filter((g) => g < t).length);
  console.log(
    [String(assets), String(gaps.length), String(refused), Math.max(...gaps).toExponential(2), below(1e-9), below(1e-12), below(1e-15)]
      .map((c) => c.padStart(12))
      .join(''),
  );
}
