"""Обмежена область [-4,4]². Результат серії не є доказом глобальності."""
import numpy as np
from scipy.optimize import minimize

STARTS = [(-3, -3), (-3, 2), (0, 0), (2, 2), (3, -2), (4, 4)]


def score(x, y):
    return np.sin(1.7*x)*np.cos(1.3*y) + .15*x - .03*(x*x + y*y)


def search(pair):
    result = minimize(lambda p: -score(*p), pair, bounds=[(-4, 4)]*2, method="L-BFGS-B")
    if not result.success:
        raise RuntimeError(result.message)
    return float(-result.fun)


def grid(n):
    x, y = np.meshgrid(*[np.linspace(-4, 4, n)]*2)
    return float(score(x, y).max())


if __name__ == "__main__":
    values = [search(p) for p in STARTS]
    for p, v in zip(STARTS, values):
        print(p, round(v, 6))
    print("Найкращий зі стартів", max(values), "Сітка 161×161", grid(161))
