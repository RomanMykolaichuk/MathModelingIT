"""T1.L1 • Синтетичний запас. Запустіть цей файл як один блок Python 3."""
from math import isfinite, isclose


def remaining(s0, rate, hours):
    """Фізичний запас у літрах. Перевірте реалізацію за граничним прикладом."""
    for number in (s0, rate, hours):
        if not isfinite(number) or number < 0:
            raise ValueError("Потрібні скінченні невід’ємні величини")
    # Навчальна чернетка ШІ. Змініть тільки наступний рядок.
    return s0 - rate * hours


def run():
    print("Синтетичні дані • запас у літрах на 20-й годині")
    for rate in (8, 5, 0):
        stock = remaining(120, rate, 20)
        print(f"{rate:2} л/год | {stock:4} л | " + "▰" * max(0, round(stock / 5)))
    cases = [(120, 8, 10, 40), (120, 8, 15, 0), (120, 8, 20, 0),
             (120, 5, 20, 20), (120, 0, 20, 120), (0, 0, 0, 0)]
    for s0, v, t, expected in cases:
        actual = remaining(s0, v, t)
        if not isclose(actual, expected):
            print(f"STOP • S0={s0}, v={v}, t={t} • маємо {actual}, очікуємо {expected}")
            return False
    print("OK 6/6 • перевірено шість контрольних прикладів")
    return True


if __name__ == "__main__":
    if not run() and "__file__" in globals():
        raise SystemExit(1)
