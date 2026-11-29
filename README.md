# An Analytic Derivation of the Efficient Portfolio Frontier — Merton (1972)

Robert C. Merton, "An Analytic Derivation of the Efficient Portfolio Frontier", _The Journal of Financial and Quantitative Analysis_ 7(4), September 1972, pp. 1851–1872.
[doi:10.2307/2330018](https://doi.org/10.2307/2330018)

**This repository deliberately contains two solvers for the same problem.** Merton's closed form and Markowitz's critical line algorithm reach the efficient frontier by unrelated routes and share no code. In the unconstrained case they must agree, and checking that they do is the point. It is also how every numerical claim in this series was verified: by reaching the same result two independent ways.

## What the paper says

Markowitz drew the efficient frontier for three assets with ellipses and lines. Merton solves the problem for `N` assets in closed form, when the only constraint is that the weights sum to one (short sales allowed). The Lagrange conditions reduce to four scalars, in the paper's own notation:

```
A = 1' Sigma^-1 mu,   B = mu' Sigma^-1 mu,   C = 1' Sigma^-1 1,   D = B C - A^2
```

and the whole frontier follows from them:

```
w(E) = Sigma^-1 [ (C E - A) mu + (B - A E) 1 ] / D
V(E) = (C E^2 - 2 A E + B) / D
w_gmv = Sigma^-1 1 / C,   E_gmv = A / C,   V_gmv = 1 / C
```

The frontier is a parabola in `(V, E)` and a hyperbola in `(sigma, mu)`: the same set of portfolios in two planes. `D >= 0`, with equality only when every expected return is the same, in which case the frontier collapses to a point.

The closed form holds **only without the `X_i >= 0` constraint**. Once short sales are ruled out there is no closed form, and that is why Markowitz's algorithm exists.

## What is implemented

All of it in TypeScript, with no runtime dependencies.

- `scalars.ts` — `A`, `B`, `C`, `D`. **`Sigma^-1` is never formed**: the systems `Sigma x = mu` and `Sigma y = 1` are solved and the scalars are inner products. Inputs with `D <= 1e-6 * B C` are refused as nearly degenerate; nothing is silently repaired.
- `frontier.ts` — `w(E)`, `V(E)`, the frontier as points in both planes, the global minimum-variance portfolio.
- `compare.ts` — the comparison with the critical line algorithm in unconstrained mode, and the long-only frontier from the algorithm's turning points (weights move affinely between neighbouring turning points, so every point is exact).
- `inputs.ts` — a structured universe (volatilities 15–35 per cent, one correlation, expected returns spread around 8 per cent) and seeded random problems (`L L' + 0.01 I`, returns 1–30 per cent).
- `cla.ts`, `moments.ts`, `linalg.ts`, `random.ts` — copied from this series' Markowitz (1952) implementation. Including the algorithm is not a shortcut: the comparison has to be possible inside this repository.

### What the measurements say

- **The two roads meet.** Over 1,000 random problems each, the largest relative gap between the closed-form and critical-line weights is `1.1e-14` with ten assets, `4.5e-14` with five, `1.1e-12` with three.
- **Except where the problem is ill-conditioned.** In one in 500 random two-asset problems the gap was `3.2e-9`: the two expected returns were 0.1848 and 0.1847 and `D / B C` was `1.6e-8`. The gap shrinks in proportion as `D / B C` grows; it is `1/D` magnifying rounding error, not an error in the algebra. Hence the threshold `1e-6`, below which a result cannot be given to `1e-9`. It refuses 2 of 1,000 two-asset problems and none with three or more assets.
- **Where precision runs out.** Every run passes at `1e-9` and almost every run at `1e-12`; between `1e-15` and `1e-16`, float64's precision, the share passing falls to 46–87 per cent depending on the number of assets. The `1e-9` tolerance used throughout the series is comfortable, not arbitrary.
- **The constraint.** The long-only and unconstrained frontiers coincide exactly where every closed-form weight is positive. In this equal-correlation universe that range does not depend on the correlation at all; it widens with the spread of expected returns (from 1.9 to 3.7 points as the spread doubles from 0.04 to 0.08).

## What is deliberately left out

- **The risk-free asset** (Tobin 1958 in this series), **the constrained problem** (Markowitz 1952), **Merton's continuous-time work** (1969, 1971), **the zero-beta CAPM**, **quadratic programming in general**.
- **Real market data.**

## Verification

- **Closed form against the critical line algorithm**, unconstrained, property-based over 1,000 random problems (2–10 assets, target returns from half a range below the lowest expected return to half a range above the highest): within `1e-9`. The site runs the same comparison on 10,000 problems; the largest gap is `1.76e-10`.
- **`w(E)` delivers what it promises**: weights summing to one, expected return `E`, variance `V(E)`.
- **The global minimum is minimal**: no budget-preserving perturbation lowers its variance, and it is the vertex of `V(E)`.
- **`D`**: positive on valid inputs; equal expected returns, and nearly equal ones (`D / B C < 1e-6`), are refused.
- **The two planes** describe the same portfolios: `sigma^2 = V` at every frontier point, with the same weights.
- **The scalars without an inverse** match those computed with an explicit inverse on small problems.
- **The long-only frontier** never lies outside the unconstrained one, and equals it where every closed-form weight is positive.

Every check was confirmed to fail when the code it protects is broken on purpose: ten deliberate mutations, ten failures.

```
pnpm install
pnpm test                 # 11 tests
pnpm typecheck
pnpm lint
pnpm example:frontier
pnpm example:compare
pnpm example:constraint
```

## The series, and what each repository was checked against

This repository closes a series of twelve. Each stands alone; this list shows where the chain of verification closes.

| Repository | Verified against |
| --- | --- |
| [markowitz-1952-portfolio-selection](https://github.com/benkreb/markowitz-1952-portfolio-selection) | the critical line algorithm against Merton's closed form, unconstrained (2,000 inputs, `3.8e-12`) |
| [roy-1952-safety-first](https://github.com/benkreb/roy-1952-safety-first) | the closed-form tangency point against a derivative-free golden-section search (1,500 inputs, `2.6e-15`) |
| [tobin-1958-liquidity-preference](https://github.com/benkreb/tobin-1958-liquidity-preference) | the closed-form tangency portfolio against the constrained numerical solution (1,200 inputs, `5.8e-15`) |
| [sharpe-1964-capital-asset-prices](https://github.com/benkreb/sharpe-1964-capital-asset-prices) | equilibrium prices re-solved by a solver that never sees the pricing equation (900 inputs, `9.6e-14`) |
| [michaud-1989-optimization-enigma](https://github.com/benkreb/michaud-1989-optimization-enigma) | the mean inverse sample covariance against `(T-1)/(T-n-2)`, Monte Carlo (8 set-ups, `1.8e-3`) |
| [chopra-ziemba-1993-effect-of-errors](https://github.com/benkreb/chopra-ziemba-1993-effect-of-errors) | no perturbed portfolio beats the true optimum at the true parameters (4,000 portfolios, `0`) |
| [black-litterman-1992-global-portfolio-optimization](https://github.com/benkreb/black-litterman-1992-global-portfolio-optimization) | the posterior from the published equation against the Woodbury form (1,000 set-ups, `7.2e-11`) |
| [he-litterman-1999-bl-intuition](https://github.com/benkreb/he-litterman-1999-bl-intuition) | the view-portfolio decomposition against the optimiser's direct answer (1,000 set-ups, `8.5e-13`) |
| [ledoit-wolf-2004-covariance-shrinkage](https://github.com/benkreb/ledoit-wolf-2004-covariance-shrinkage) | the expected loss with `delta*` against the best intensity chosen knowing the truth (36 settings, 7.6 per cent) |
| [demiguel-2009-optimal-versus-naive](https://github.com/benkreb/demiguel-2009-optimal-versus-naive) | the critical-window formula against Monte Carlo (4 settings, 2.6 per cent) |
| [lopez-de-prado-2016-hierarchical-risk-parity](https://github.com/benkreb/lopez-de-prado-2016-hierarchical-risk-parity) | recovery of a known group structure (600 set-ups, every group found) |
| this repository | the closed form against the critical line algorithm (10,000 problems, `1.8e-10`) |

The first and the last rows are the same comparison, run from opposite ends.

Source comments cite this project's own requirement and plan documents by number, in Turkish; those are not part of this repository.

The interactive version, with the four numbers, both planes, the constraint and a run counter, is at
[berkgunberk.me/en/work/quant-papers/merton-1972](https://berkgunberk.me/en/work/quant-papers/merton-1972).
