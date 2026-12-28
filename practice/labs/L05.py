"""Безперервний розподіл ресурсу. Рядки в порядку A, B, C, D."""
import numpy as np
from scipy.optimize import linprog

VALUE = np.array([8, 6, 9, 5])
COST = np.array([3, 2, 4, 1])
LIMITS = [(10, 40), (15, 35), (10, 30), (5, 25)]


def allocate(budget):
    result = linprog(-VALUE, A_ub=[np.ones(4), COST], b_ub=[100, budget],
                     bounds=LIMITS, method="highs")
    if result.status == 2:
        return None
    if not result.success:
        raise RuntimeError(result.message)
    x = result.x
    assert sum(x) <= 100 + 1e-7 and COST @ x <= budget + 1e-7
    assert all(lo - 1e-7 <= v <= hi + 1e-7 for v, (lo, hi) in zip(x, LIMITS))
    return x, float(VALUE @ x)


if __name__ == "__main__":
    for budget in [100, 200, 250, 300, 350]:
        print(budget, allocate(budget))
