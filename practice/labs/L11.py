"""Синтетичні спостереження T2.L7. Оцінка часу досягнення порогу."""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares

FALLBACK = [[0.0, 18.5724], [2.0, 38.56], [4.0, 49.5546], [6.0, 67.6312], [8.0, 76.216], [10.0, 82.6864], [12.0, 89.3191], [14.0, 95.8872], [16.0, 99.3286], [18.0, 103.0635], [20.0, 107.7626]]
path = Path(__file__).with_name("observations.csv") if "__file__" in globals() else Path("observations.csv")
DATA = np.loadtxt(path, delimiter=",", skiprows=1) if path.exists() else np.array(FALLBACK)
T, Y = DATA.T
SEED, N = 2026, 200


def curve(t, q, k):
    return 20 + (q/k - 20)*(-np.expm1(-k*t))


def fit(y):
    r = least_squares(lambda p: curve(T, *p)-y, [10, .08], bounds=(1e-7, np.inf))
    if not r.success:
        raise ArithmeticError(r.message)
    return r.x


def crossing(q, k, threshold):
    if threshold <= 20:
        return 0.
    if q/k <= threshold:
        return None
    return float(-np.log1p(-(threshold-20)/(q/k-20))/k)


def report(n=N):
    q, k = fit(Y)
    baseline = curve(T, q, k)
    errors = Y - baseline
    rng = np.random.default_rng(SEED)
    samples = [fit(baseline+rng.choice(errors, size=len(T))) for _ in range(n)]
    out = dict(synthetic=True, seed=SEED, n=n, q=float(q), k=float(k),
               rmse=float(np.sqrt(np.mean(errors**2))), thresholds={})
    for level in (60, 80, 100, 125):
        times = [crossing(*p, level) for p in samples]
        finite = [v for v in times if v is not None]
        interval = np.quantile(finite, [.025, .975]).tolist() if finite else None
        out["thresholds"][level] = dict(time=crossing(q, k, level),
                                        reached=len(finite), conditional95=interval)
    return out


if __name__ == "__main__":
    text = json.dumps(report(), indent=2, allow_nan=False)
    Path("L11-report.json").write_text(text, encoding="utf-8")
    print(text)
