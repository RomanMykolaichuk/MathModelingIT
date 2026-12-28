"""Verify lesson defaults, bundled files and the intentional red → green exercise."""
import csv
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile

from build_lesson01 import FILES, LAB, WEB

data = json.loads((WEB / "course.json").read_text(encoding="utf-8"))
assert data["schema"] == "cc.course/1" and data["assessment"] == "external"
lessons = data["lessons"]
assert [s["code"] for s in lessons] == ["D1", "E5", "B4", "T6", "T7", "T8", "K5"]
assert sum(s["minutes"] for s in lessons) == 90
assert all(s["mode"] == "practice" for s in lessons)
assert [b["key"] for s in lessons for b in s["blocks"] if "key" in b] == ["24", "2", "48"]
assert {b["type"] for s in lessons for b in s["blocks"]} >= {
    "experimentLab", "promptLab", "verifyAI", "debugLab", "workflowLab", "portfolioLab"}
assert "lesson-01/index.html" in (WEB.parent / "index.html").read_text(encoding="utf-8")

with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    with ZipFile(WEB / "MyResearchLab.zip") as z:
        assert sorted(z.namelist()) == sorted(FILES)
        for name in FILES:
            assert z.read(name).decode("utf-8") == (LAB / name).read_text(encoding="utf-8")
        z.extractall(root)

    def run(args, code=0):
        result = subprocess.run([sys.executable, "-X", "utf8", *args.split()], cwd=root,
                                capture_output=True, encoding="utf-8", timeout=20)
        assert result.returncode == code, result
        return result.stdout + result.stderr

    checks = "-m unittest discover -s tests -p checks.py"
    assert "STOP" in run("models/resource.py", 1)
    assert "failures=2" in run(checks, 1)
    run("-m experiments.compare", 1)
    assert not (root / "results/comparison.csv").exists()
    file = root / "models/resource.py"
    src = file.read_text(encoding="utf-8")
    line = "return s0 - rate * hours"
    assert src.count(line) == 1
    file.write_text(src.replace(line, "return max(0, s0 - rate * hours)"), encoding="utf-8")
    assert "OK 6/6" in run("models/resource.py")
    assert "Ran 8 tests" in run(checks)
    run("-m experiments.compare")
    with (root / "results/comparison.csv").open(encoding="utf-8") as stream:
        assert [float(row["stock_L"]) for row in csv.DictReader(stream)] == [0, 20, 120, 48]

print("T1.L1: 7 stages, archive parity, expected failures, corrected model and CSV PASS")
