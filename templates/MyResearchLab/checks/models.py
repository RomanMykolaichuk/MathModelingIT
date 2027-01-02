"""Contract checks. Only run on your own code or in a disposable CI runner."""
import importlib.util
import math
from pathlib import Path
import sys


def probe(root, n):
    target = "models/resource.py" if n == 1 else f"labs/L{n:02d}.py"
    path = root / target
    if path.resolve() != path:
        raise ValueError("Expected a regular source file")
    spec = importlib.util.spec_from_file_location("submission", path)
    model = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(model)
    close = math.isclose
    if n == 1:
        for args, expected in [((120, 8, 20), 0), ((120, 6, 12), 48),
                               ((6, 1.5, 1.5), 3.75), ((12, 3, 4), 0),
                               ((0, 7, 1), 0), ((15, 0, 20), 15)]:
            assert close(model.remaining(*args), expected)
        for x in [-1, math.nan, math.inf]:
            try:
                model.remaining(10, x, 0)
            except ValueError:
                continue
            raise AssertionError("Invalid rate accepted")
    elif n == 2:
        assert model.risk(0, 19, n=20) == 0
        assert model.risk(0, 20, n=20) == 1
        a = model.risk(1.5, 21, seed=2027, n=100)
        assert 0 < a < 1 and a == model.risk(1.5, 21, seed=2027, n=100)
    elif n == 3:
        for r, base in [(40, 32), (45, 41)]:
            args = (r, 50, 2026, 100, 2)
            result = model.run(*args)
            assert result["base"] == base and result == model.run(*args)
            assert math.isfinite(result["sample_mean"])
    elif n == 4:
        assert model.balance(15) == -15
        assert close(model.depletion(13, 14), (math.sqrt(132)-6)/.4)
        try:
            model.depletion(0, 10)
        except ValueError:
            return
        raise AssertionError("Interval without a sign change")
    elif n == 5:
        assert model.allocate(100) is None
        for budget, expected in [(105, 285), (250, 707.5), (300, 765)]:
            x, value = model.allocate(budget)
            assert close(value, expected) and sum(x) <= 100 + 1e-6
            assert sum(a*b for a, b in zip(x, [3, 2, 4, 1], strict=True)) <= budget+1e-6
            assert close(sum(a*b for a, b in zip(x, [8, 6, 9, 5])), value)
    elif n == 6:
        import numpy as np
        assert path.with_name("costs.csv").is_file()
        tariff = model.costs.loc["S2", "D3"]
        assert tariff in (3, 4)
        for ban, expected in [(None, 515 if tariff == 3 else 545), (("S2", "D3"), 570)]:
            plan, cost = model.solve(ban)
            assert close(cost, expected) and close(float((plan*model.costs.values).sum()), cost)
            assert np.allclose(plan.sum(0), [30, 25, 35, 35])
            assert np.allclose(plan.sum(1), [35, 50, 40])
            assert np.all(plan >= -1e-8) and (not ban or abs(plan[1, 2]) < 1e-8)
    elif n == 7:
        def value(x, y):
            return math.sin(1.7*x)*math.cos(1.3*y)+.15*x-.03*(x*x+y*y)
        grid = [i/10 for i in range(-40, 41)]
        assert close(model.grid(81), max(value(x, y) for x in grid for y in grid))
        assert model.search((0, 0)) >= value(0, 0)
    elif n == 8:
        assert [model.duration("D", i) for i in (3, 4, 5, 6)] == [17, 17, 18, 19]
        assert model.duration("F", 5) == 18
    elif n == 9:
        a, b = model.scores(.1)
        assert set(model.leaders(a).split(" + ")) == {"B", "C"}
        assert len(b) == 4 and all(0 <= x <= 1 for x in b)
        assert model.leaders(model.scores(.25)[0]) != model.leaders(a)
    elif n == 10:
        for k in (0, .05, .1):
            value, error = model.verify(k)
            expected = 12/k+(20-12/k)*math.exp(-10*k) if k else 140
            assert close(value, expected) and 0 <= error <= 1e-6
    elif n == 11:
        assert model.crossing(12, .1, 125) is None
        assert close(model.crossing(12, .1, 70), 10*math.log(2))
        q, k = model.fit(model.Y)
        assert 10 < q < 14 and .08 < k < .12
        assert model.report(n=5)["synthetic"] is True
    else:
        raise ValueError("Expected L01–L11")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run without -O")
    probe(Path(sys.argv[1]).resolve(), int(sys.argv[2]))
