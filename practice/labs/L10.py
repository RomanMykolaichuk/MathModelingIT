"""Символьна тотожність та незалежна чисельна перевірка."""
import math
import sympy as sp
from scipy.integrate import solve_ivp


def verify(loss):
    t, q, k, s = sp.symbols("t q k s", positive=True)
    expr = q/k + (s - q/k)*sp.exp(-k*t)
    assert sp.simplify(sp.diff(expr, t) - (q-k*expr)) == 0
    assert sp.simplify(expr.subs(t, 0)-s) == 0
    assert sp.simplify(sp.limit(expr, k, 0) - (s+q*t)) == 0
    expected = float(expr.subs({t: 10, q: 12, s: 20, k: loss})) if loss else 140.
    r = solve_ivp(lambda time, y: 12-loss*y, (0, 10), [20.], rtol=1e-10, atol=1e-12)
    assert r.success and math.isclose(expected, r.y[0, -1], abs_tol=1e-6, rel_tol=0)
    return expected, abs(expected-r.y[0, -1])


if __name__ == "__main__":
    for k in (0., .05, .10, .12):
        print("k", k, "S(10), похибка", verify(k))
