"""Залежності задач. Створює локальний HTML для трьох серій затримок."""
from pathlib import Path
import json

TASKS = {"A": (4, ""), "B": (3, ""), "C": (5, "A"), "D": (4, "A"),
         "E": (6, "BC"), "F": (3, "D"), "G": (2, "EF")}


def duration(task, delay):
    if task not in TASKS or delay < 0:
        raise ValueError("Перевірте роботу і затримку")
    end = {}
    for name, (days, parents) in TASKS.items():
        start = max((end[p] for p in parents), default=0)
        end[name] = start + days + (delay if name == task else 0)
    return max(end.values())


def network_check(task, delay):
    import networkx as nx
    graph = nx.DiGraph()
    for name, (days, parents) in TASKS.items():
        for p in parents or ["Start"]:
            graph.add_edge(p, name, weight=days + (delay if name == task else 0))
    return nx.dag_longest_path_length(graph, weight="weight")


if __name__ == "__main__":
    series = {name: [duration(name, d) for d in range(9)] for name in "CDB"}
    try:
        for name, values in series.items():
            for d, v in enumerate(values):
                assert network_check(name, d) == v
        print("NetworkX OK")
    except ImportError:
        print("Без NetworkX, перевірте шляхи вручну")
    print(series)
    page = """<!doctype html><html lang="uk"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>CPM · строки</title><style>body{background:#08121f;color:#edf4fb;
    max-width:42rem;margin:12vh auto;padding:16px;font:18px system-ui}
    input,select{accent-color:#f2c94c;font:inherit}output{display:block;color:#f2c94c;
    font-size:2rem;margin:30px 0}</style><h1>Коли завершується проєкт?</h1>
    <p>Три шляхи без затримок · ACEG = 17, ADFG = 13, BEG = 11 днів.</p>
    <label>Робота <select id="job"><option>C</option><option>D</option><option>B</option></select></label>
    <label>Затримка <input type="range" id="days" min="0" max="8" value="3"></label>
    <output id="result"></output><script>const table=DATA;
    const job=document.querySelector('#job'),days=document.querySelector('#days');
    function draw(){document.querySelector('#result').textContent=
    job.value+' + '+days.value+' дн. → проєкт '+table[job.value][days.value]+' дн.'}
    job.onchange=days.oninput=draw;draw()</script></html>"""
    Path("L08.html").write_text(page.replace("DATA", json.dumps(series)), encoding="utf-8")
