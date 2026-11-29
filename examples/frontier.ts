/**
 * Four numbers and the frontier. Six assets, volatilities 15-35 per cent,
 * correlation 0.3, expected returns spread 0.08 around 8 per cent.
 */
import { buildUniverse, frontier, globalMinimum, isDegenerate, scalars } from '../src/index';

for (const spread of [0.08, 0]) {
  const u = buildUniverse({ assets: 6, spread, correlation: 0.3 });
  const s = scalars(u.means, u.covariance);
  if (s === null) throw new Error('singular covariance');
  console.log(`spread ${spread.toFixed(2)}: A = ${s.a.toFixed(4)}, B = ${s.b.toFixed(4)}, C = ${s.c.toFixed(3)}, D = ${s.d.toExponential(3)}`);
  if (isDegenerate(s)) {
    console.log('  D/BC below 1e-6: all expected returns equal, the frontier is undefined\n');
    continue;
  }
  const g = globalMinimum(s);
  console.log(`  global minimum variance: E = ${(g.mean * 100).toFixed(2)}%, sigma = ${(Math.sqrt(g.variance) * 100).toFixed(2)}%`);
  console.log('  frontier (E, V, sigma):');
  for (const p of frontier(s, u.means, 9)) {
    console.log(`    ${(p.mean * 100).toFixed(2).padStart(7)}%  ${p.variance.toFixed(5)}  ${(p.sd * 100).toFixed(2)}%`);
  }
  console.log();
}
