"""Run from the project root with python -m experiments.compare."""
import csv
from pathlib import Path
from models.resource import remaining, run

if __name__ == "__main__":
    if not run():
        raise SystemExit("Спочатку виправте модель.")
    root = Path(__file__).resolve().parents[1]
    target = root / "results" / "comparison.csv"
    with (root / "data" / "cases.csv").open(encoding="utf-8") as stream:
        rows = list(csv.DictReader(stream))
    with target.open("w", encoding="utf-8", newline="") as stream:
        output = csv.writer(stream)
        output.writerow(["s0_L", "rate_L_per_h", "hours", "stock_L"])
        for row in rows:
            args = [float(row[k]) for k in ("s0_L", "rate_L_per_h", "hours")]
            output.writerow([*args, remaining(*args)])
    print(target)
