"""Verify published practice materials and numerical results with Python 3.12."""
import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock
from zipfile import ZipFile

import numpy as np
from build_workshops import LAB, SCRIPTS, WEB, reference, resources


def main():
    files = resources()
    with ZipFile(WEB / "MyResearchLab-02-11.zip") as z:
        assert not z.testzip() and sorted(z.namelist()) == sorted(files)
        for name, content in files.items():
            assert z.read(name).decode("utf8").replace("\r\n", "\n") == content, name
    with TemporaryDirectory() as tmp:
        for name in SCRIPTS:
            notebook = json.loads(files[f"labs/{name}.ipynb"])
            control = notebook["cells"][1]["source"]
            assert control == files[f"labs/{name}.py"]
            # No __file__ or CSV in this directory. Also check the standalone paths.
            for cmd in ([sys.executable, "-B", str(LAB / (name+".py"))],
                        [sys.executable, "-B", "-c", control]):
                stdout = subprocess.check_output(cmd, cwd=tmp, text=True, timeout=90)
                assert stdout.strip()
                if name in ("L06", "L08", "L09"):
                    for line in set(stdout.splitlines()):
                        if any(word in line for word in ("PuLP", "CBC", "NetworkX", "Streamlit")):
                            print(name, line)
        assert json.loads(Path(tmp, "L03-run.json").read_text())["results"]["base"] == 32
        assert "DATA" not in Path(tmp, "L08.html").read_text(encoding="utf8")
        assert json.loads(Path(tmp, "L11-report.json").read_text())["synthetic"]
    expected = json.loads((WEB / "results.js").read_text().split("=", 1)[1].strip().removesuffix(";"))
    actual = json.loads(json.dumps(reference()))
    for n in ("2", "5", "6", "7"):
        if n == "2":
            np.testing.assert_allclose(expected[n], actual[n], atol=1e-6)
        if n == "5":
            for b, plan in expected[n].items():
                if plan is None:
                    assert actual[n][b] is None
                else:
                    np.testing.assert_allclose(plan[1], actual[n][b][1], atol=1e-5)
        if n == "6":
            for (_, cost), (_, value) in zip(expected[n], actual[n], strict=True):
                assert abs(cost - value) < 1e-5
        if n == "7":
            for (p, v), (start, value) in zip(expected[n], actual[n], strict=True):
                assert p == start and abs(v-value) < 1e-4
    for field in ("q", "k", "rmse"):
        assert abs(expected["11"][field]-actual["11"][field]) < 1e-5
    for level, ref in expected["11"]["thresholds"].items():
        current = actual["11"]["thresholds"][level]
        assert ref["reached"] == current["reached"]
        if ref["time"] is None:
            assert current["time"] is None
        else:
            assert abs(ref["time"]-current["time"]) < 1e-4
        np.testing.assert_allclose(ref["conditional95"], current["conditional95"], rtol=1e-3)
    import L04, L05, L06, L08, L09, L10
    assert abs(L04.balance(L04.depletion(10, 15))) < 1e-7
    try:
        L04.depletion(0, 10)
    except ValueError:
        pass
    else:
        raise AssertionError("Missing sign check")
    assert L05.allocate(100) is None and L05.allocate(105)[1] == 285
    assert L06.solve(("S2", "D3"))[1] - L06.solve()[1] == 55
    assert [L08.duration("D", i) for i in (3, 4, 5, 6)] == [17, 17, 18, 19]
    st = Mock()
    st.slider.return_value = .1
    L09.dashboard(st)
    assert "WSM B + C" in st.write.call_args.args[0]
    assert L10.verify(0)[0] == 140
    mutated = files["labs/L10.py"].replace("sp.exp(-k*t)", "sp.exp(k*t)")
    ns = {"__name__": "mutation"}
    exec(mutated, ns)
    try:
        ns["verify"](.1)
    except AssertionError:
        pass
    else:
        raise AssertionError("Wrong sign was not detected")
    assert actual["11"]["thresholds"]["125"]["reached"] == 16
    print("PASS · 10 Python files, 10 notebook cells, archive parity and control cases")


if __name__ == "__main__":
    main()
