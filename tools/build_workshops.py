"""Generate the student extension and browser reference tables from the Python tasks."""
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "practice"
LAB = SRC / "labs"
WEB = ROOT / "web/labs"
SCRIPTS = [f"L{i:02d}" for i in range(2, 12)]


def resources():
    files = {"README.md": (SRC / "README.md").read_text(encoding="utf8")}
    tasks = []
    for name in SCRIPTS:
        filename = f"labs/{name}.py"
        src = (SRC / filename).read_text(encoding="utf8")
        files[filename] = src
        tasks.append(dict(label=name, type="process", command="python",
                          args=[filename], problemMatcher=[]))
        intro = f"# {name} · MathModelingIT 2.0\nСинтетичні дані. Запишіть прогноз до запуску. Збережіть контрольну комірку. У наступній змініть один параметр."
        if name in ("L06", "L11"):
            intro += "\nЗавантажте потрібний CSV у поточну папку або використайте вбудовані дані."
        if name == "L09":
            intro += "\nТут доступний табличний розрахунок. Для панелі запустіть Streamlit локально."
        notebook = dict(nbformat=4, nbformat_minor=5, metadata={
            "kernelspec": dict(name="python3", language="python", display_name="Python 3")},
            cells=[dict(id="intro", cell_type="markdown", metadata={}, source=intro),
                   dict(id="control", cell_type="code", metadata={}, execution_count=None, outputs=[], source=src),
                   dict(id="trial", cell_type="code", metadata={}, execution_count=None, outputs=[],
                        source="# Моя зміна, незалежна перевірка і висновок\n")])
        files[f"labs/{name}.ipynb"] = json.dumps(notebook, ensure_ascii=False, indent=1)
    for filename in ("costs.csv", "observations.csv", "requirements.txt", "verify-L10.txt"):
        files["labs/"+filename] = (LAB / filename).read_text(encoding="utf8")
    tasks.append(dict(label="L09 · Панель", type="process", command="python",
                      args=["-m", "streamlit", "run", "labs/L09.py"], problemMatcher=[]))
    files[".vscode/tasks.json"] = json.dumps(dict(version="2.0.0", tasks=tasks), ensure_ascii=False, indent=2)
    return files


def reference():
    sys.path.insert(0, str(LAB))
    import L02, L05, L06, L07, L11
    table = {}
    table["2"] = [[round(L02.risk(sd, t), 6) for sd in [0, .5, 1.5, 3]] for t in [19, 20, 21, 22]]
    table["5"] = {}
    for b in [100, 105, 150, 200, 250, 300, 350]:
        r = L05.allocate(b)
        table["5"][b] = [r[0].round(6).tolist(), round(r[1], 6)] if r else None
    table["6"] = []
    for ban in [None, ("S2", "D3"), ("S1", "D1")]:
        plan, cost = L06.solve(ban)
        table["6"].append([plan.astype(int).tolist(), cost])
    table["7"] = [[list(p), round(L07.search(p), 6)] for p in L07.STARTS]
    table["11"] = L11.report()
    return table


if __name__ == "__main__":
    with ZipFile(WEB / "MyResearchLab-02-11.zip", "w") as z:
        for name, content in resources().items():
            item = ZipInfo(name)
            item.external_attr = 0o100644 << 16
            item.create_system = 3
            z.writestr(item, content, ZIP_DEFLATED)
    data = json.dumps(reference(), indent=2, allow_nan=False)
    (WEB / "results.js").write_text("globalThis.labReference = " + data + ";\n", encoding="utf8")
