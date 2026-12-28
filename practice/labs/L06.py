"""Транспортний план, синтетичні дані. Перевірка PuLP за наявності CBC."""
from io import StringIO
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.optimize import linprog

DEFAULT = """supplier,D1,D2,D3,D4
S1,4,6,8,7
S2,5,4,3,6
S3,9,7,4,5
"""
path = Path(__file__).with_name("costs.csv") if "__file__" in globals() else Path("costs.csv")
costs = pd.read_csv(path if path.exists() else StringIO(DEFAULT), index_col=0)
costs = costs.loc[["S1", "S2", "S3"], ["D1", "D2", "D3", "D4"]]
supply, demand = [35, 50, 40], [30, 25, 35, 35]


def solve(ban=None):
    if sum(supply) != sum(demand):
        raise ValueError("Незбалансовані дані")
    A = np.vstack([np.kron(np.eye(3), np.ones(4)), np.tile(np.eye(4), 3)])
    edges = [(s, d) for s in costs.index for d in costs.columns]
    bounds = [(0, 0 if pair == ban else None) for pair in edges]
    c = costs.values.flatten()
    r = linprog(c, A_eq=A, b_eq=supply+demand, bounds=bounds, method="highs")
    if not r.success:
        raise RuntimeError(r.message)
    plan = r.x.reshape(3, 4)
    assert np.allclose(plan.sum(axis=0), demand) and np.allclose(plan.sum(axis=1), supply)
    assert np.all(plan >= -1e-8) and (ban is None or abs(r.x[edges.index(ban)]) < 1e-8)
    return plan, float(r.fun)


def crosscheck(ban, expected):
    try:
        import pulp as lp
    except ImportError:
        return "PuLP не встановлено, виконано лише HiGHS"
    solver = lp.PULP_CBC_CMD(msg=False)
    if not solver.available():
        return "CBC недоступний, виконано лише HiGHS"
    prob = lp.LpProblem("transport", lp.LpMinimize)
    x = {(i, j): lp.LpVariable(f"x_{i}_{j}", lowBound=0)
         for i in costs.index for j in costs.columns}
    prob += lp.lpSum(costs.loc[i, j]*v for (i, j), v in x.items())
    for i, count in zip(costs.index, supply):
        prob += lp.lpSum(x[i, j] for j in costs.columns) == count
    for j, count in zip(costs.columns, demand):
        prob += lp.lpSum(x[i, j] for i in costs.index) == count
    if ban:
        prob += x[ban] == 0
    assert prob.solve(solver) == lp.LpStatusOptimal
    assert abs(lp.value(prob.objective) - expected) < 1e-6
    return "PuLP/CBC та HiGHS узгоджені"


if __name__ == "__main__":
    print("CSV" if path.exists() else "Вбудована таблиця")
    for ban in (None, ("S2", "D3"), ("S1", "D1")):
        plan, cost = solve(ban)
        print(ban, cost, crosscheck(ban, cost), plan, sep="\n")
