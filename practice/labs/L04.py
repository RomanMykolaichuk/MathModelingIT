"""Пошук часу вичерпання за нелінійної витрати."""
from scipy.optimize import root_scalar


def balance(t):
    return 120 - 6*t - 0.2*t*t


def depletion(a, b):
    if not 0 <= a < b or balance(a)*balance(b) > 0:
        raise ValueError("Потрібен інтервал t ≥ 0, що охоплює нуль")
    result = root_scalar(balance, bracket=(a, b), method="brentq")
    if not result.converged or abs(balance(result.root)) > 1e-7:
        raise ArithmeticError("Завелика нев’язка")
    return result.root


if __name__ == "__main__":
    for interval in [(0, 10), (10, 15), (0, 30)]:
        try:
            t = depletion(*interval)
            print(interval, f"t={t:.6f}  f(t)={balance(t):.2e}")
        except ValueError as error:
            print(interval, error)
