"""Класифікація моделей. Синтетичне споживання на 21 кроці."""
import numpy as np

SEED = 2026
N = 3000
HORIZON = 21


def risk(sigma, steps=HORIZON, seed=SEED, n=N):
    if steps < 1 or n < 1 or sigma < 0:
        raise ValueError("Перевірте горизонт, число запусків і розкид")
    rng = np.random.default_rng(seed)
    # Як у T1.L2, кожна траєкторія отримує власний seed.
    seeds = rng.integers(0, 2**32 - 1, size=n)
    demand = np.array([np.random.default_rng(s).normal(6, sigma, steps) for s in seeds])
    exhausted = np.maximum(demand, 0).sum(axis=1) >= 120
    return float(exhausted.mean())


if __name__ == "__main__":
    assert risk(0, 19, n=2) == 0 and risk(0, 20, n=2) == 1
    for sd in (0, 0.5, 1.5, 3):
        print(f"σ={sd}  n={N}  seed={SEED}  кроків={HORIZON}  P={risk(sd):.4f}")
