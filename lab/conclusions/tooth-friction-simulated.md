---
study: compare-friction
a: ["lab/trials/half-path-simulated"]
b: ["lab/trials/involute-simulated"]
lossANm: 0.2197
lossBNm: 0.2503
differenceNm: 0.0306
uncertaintyNm: 0.0000
lower: A
---

# Friction of A against B

**A loses less to friction,** by 12%.

| | Subject | Source | Passes | Loss at the motor, N·m | Spread, N·m | Weight, N·m |
|---|---|---|---|---|---|---|
| A | ../simulations/half-path-swap.md | simulation | 3 | 0.2197 | 0.0000 | 0.1061 |
| B | ../simulations/involute.md | simulation | 3 | 0.2503 | 0.0000 | 0.1061 |

The procedures are the same apart from their subject.
Simulated losses rest on the assumptions named by the simulation, which are guesses until fitted to a prototype. The tooth stiffness decides
which tooth looks better: see docs/friction.md.

