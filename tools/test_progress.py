"""End-to-end acceptance with synthetic work. Python 3.12 + Playwright + Chromium."""
import json
import os
import shutil
import subprocess
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
ANSWER = "Порівнюю запуск у Python з незалежним обчисленням для змінених умов."


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def lesson(page, url, n, dest):
    page.goto(url)
    page.wait_for_selector("#guess")
    page.locator("#sharing summary").click()
    page.fill("#learner", "A07")
    page.fill("#guess", "-40" if n == 1 else ANSWER)
    page.check("#persist")
    page.click("#next")
    page.click("#next")
    assert page.locator("#route-number").count()
    q = page.evaluate("n=>MMIPath.bank[n]", n)

    def trial(x):
        page.fill("#route-number", str(x).replace(".", ","))
        page.click("#route-submit")

    if n % 2:
        trial(998)
        assert page.locator("#route .note").count()
        page.reload()
        page.wait_for_selector("#route .note")
        trial(q[4])
    else:
        trial(q[1])
        if n > 2:
            trial(q[6])
    if n == 1:
        page.click('[data-rate="5"]')
        page.click('[data-rate="0"]')
        page.fill("#time", "24")
        page.click("#next")
        page.fill("#marker", "MRL-L1-120")
        page.fill("#repo", "https://github.com/learner/project_2027")
        page.click('[data-option="2"]')
        page.click("#next")
        page.fill("#advice", ANSWER)
        page.click('[data-lab="build"]')
        for i, k in enumerate(["YES", "NO", "UNKNOWN"]):
            page.click(f'[data-lab="judge"][data-id="{i}-{k}"]')
        page.fill("#reason_verifyAI", ANSWER)
        page.click("#next")
        page.fill("#before", "-40")
        page.click('[data-lab="reproduce"]')
        page.click('[data-lab="patch"][data-id="4"]')
        page.fill("#reason_debugLab", ANSWER)
        page.click("#next")
        for i in range(5):
            page.click(f'[data-lab="order"][data-id="{i}"]')
        page.fill("#reason_workflowLab", ANSWER)
        page.fill("#test", "48")
        page.fill("#log", "Python 3.12 OK 6/6")
    else:
        page.evaluate("""({n,answer})=>{
          const click=(sel)=>document.querySelector(sel).click();
          const act=(k,i)=>click('[data-lab="'+k+'"][data-id="'+i+'"]');
          function fill(id,value=answer){
            const el=document.getElementById(id);
            if(!el)throw Error(id+' '+document.getElementById('notice').textContent);
            el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));
          }
          const b=composeWorkshop(n).lessons[1].blocks[2];
          const rows=b.rows.split('\\n').map(r=>r.split('|').map(v=>v.trim()));
          if(b.type==='verifyAI')rows.forEach((r,i)=>act('judge',i+'-'+r[1]));
          else if(b.type==='workflowLab')rows.forEach((r,i)=>act('order',i));
          else{act('reproduce',0);act('patch',rows.slice(1).every(r=>r[1]===r[3])?3:4)}
          fill('reason_'+b.type); click('#next');
          for(const i of experiments[n].opts.keys())click('[data-choice="scenario"][data-value="'+i+'"]');
          fill('compare');click('#next');
          fill('request');fill('probe');act('build',0);fill('decision');click('#next');
          fill('log');click('#next');fill('audit');
        }""", {"n": n, "answer": ANSWER})
        if n == 2:
            page.fill("#numeric", "999")
            page.click("#check")
            assert page.locator("#route .note").count()
            trial(q[4])
        page.fill("#numeric", str(page.evaluate("n=>workshops[n].test[1]", n)))
    page.fill("#pr", "https://github.com/learner/project_2027/pull/3")
    page.click("#next")
    page.fill("#limit" if n == 1 else "#defense", ANSWER+"\n## PR")
    page.fill("#transfer", ANSWER)
    with page.expect_download() as download:
        page.click("#next")
    result = download.value
    assert result.suggested_filename == f"MyResearchLab-L{n:02d}.md"
    result.save_as(dest / result.suggested_filename)
    if n == 11:
        if not page.locator("#share").is_visible():
            page.click("#sharing summary")
        with page.expect_download() as download:
            page.click("#share")
        path = dest.parent.parent / "progress.json"
        download.value.save_as(path)
        data = json.loads(path.read_text())
        assert not any(k in data for k in ["pr", "log", "transfer", "decision"])
        assert data["learner"] == "A07" and data["step"] == 7
    page.click("#persist")
    print(f"L{n:02d} export OK", flush=True)


def simulate_pr(root):
    repo = root / "submission"

    def run(*args, **kw):
        return subprocess.run(args, cwd=repo, check=True, capture_output=True, text=True, **kw).stdout.strip()

    with ZipFile(WEB / "lesson-01/MyResearchLab.zip") as archive:
        archive.extractall(repo)
    shutil.copytree(ROOT / "practice/labs", repo / "labs", ignore=shutil.ignore_patterns("__pycache__"))
    run("git", "init", "-q")
    run("git", "config", "user.name", "Synthetic")
    run("git", "config", "user.email", "synthetic@example.org")
    run("git", "add", ".")
    run("git", "commit", "-qm", "template")
    base = run("git", "rev-parse", "HEAD")
    return repo, base


def checks(root, repo, base):
    model = repo / "models/resource.py"
    model.write_text(model.read_text().replace("return s0 - rate * hours", "return max(0, s0 - rate * hours)"))
    run = lambda *a: subprocess.check_output(a, cwd=repo, text=True).strip()
    run("git", "add", ".")
    run("git", "commit", "-qm", "reports")
    sha = run("git", "rev-parse", "HEAD")
    event = root / "event.json"
    event.write_text(json.dumps({"pull_request": {"html_url": "https://github.com/learner/project_2027/pull/3",
                                                "head": {"sha": sha}, "base": {"sha": base}}}))
    result = subprocess.run(["node", str(repo / "checks/check.cjs"), "--pr", "--models"], cwd=root,
                            env={**os.environ, "GITHUB_EVENT_PATH": str(event)}, capture_output=True, text=True)
    assert result.returncode == 0, result.stdout+result.stderr
    data = json.loads((root / "mmi-check.json").read_text())
    assert len(data) == 11 and all(r["model"] == "pass" and r["sha"] == sha for r in data)
    print("Synthetic PR, SHA, 11 Markdown and Python checks OK", flush=True)
    model.write_text(model.read_text().replace("return max(0, s0 - rate * hours)", "return abs(s0 - rate * hours)"))
    assert subprocess.run(["node", "checks/check.cjs", "L01", "--models"], cwd=repo).returncode == 1
    assert json.loads((repo / "mmi-check.json").read_text())[0]["errors"] == ["model"]


def dashboard(page, url, root, repo):
    page.goto(url+"/progress/index.html")
    page.click("#demo")
    assert page.locator("#matrix tbody tr").count() == 4
    page.click("#demo")
    page.set_input_files("#files", sorted((repo / "reports").glob("MyResearchLab-*.md")))
    page.wait_for_selector("#matrix button.ready")
    assert page.locator("#matrix button.ready").count() == 11
    page.on("dialog", lambda dialog: dialog.accept())
    page.click("#clear")
    page.set_input_files("#files", root / "mmi-check.json")
    page.wait_for_selector("#matrix button.ready")
    assert page.locator("#matrix button.ready").count() == 11
    page.click('[data-key="A07/1"]')
    for i, score in enumerate([0, 2, 2, 2, 2]):
        page.select_option(f"#score{i}", str(score))
    page.click("#grade")
    assert page.locator("#matrix button.retry").count() == 1
    page.select_option("#score0", "1")
    page.click("#grade")
    assert page.locator("#matrix button.pass").count() == 1
    for button, name in [("#csv", "table.csv"), ("#backup", "backup.json")]:
        with page.expect_download() as download:
            page.click(button)
        download.value.save_as(root / name)
    assert "Зараховано" in (root / "table.csv").read_text()
    page.click("#clear")
    page.set_input_files("#files", root / "backup.json")
    page.wait_for_selector("#matrix button.pass")
    page.set_input_files("#files", root / "progress.json")
    page.locator("#notice").filter(has_text="Пропущено 1").wait_for()
    assert page.locator("#matrix button").count() == 11
    page.set_input_files("#files", {"name": "test.json", "mimeType": "application/json",
                        "buffer": b'{"learner":"<img src=x>"}'})
    page.locator("#notice").filter(has_text="Помилок 1").wait_for()
    assert page.locator("img").count() == 0
    for width in [390, 1280]:
        page.set_viewport_size({"width": width, "height": 850})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print("Dashboard, grading, backup, invalid input, 390/1280 px OK")


def roster_test(page, root, repo):
    """Use synthetic GitHub API responses. No external requests or credentials."""
    url = "https://github.com/learner/project_2027"
    first = repo / "reports/MyResearchLab-L01.md"
    second = repo / "reports/MyResearchLab-L02.md"
    page.click("#clear")
    calls = []
    sha = "a" * 40

    def mock(route):
        request = route.request
        endpoint = request.url.split("/repos/")[1]
        assert request.method == "GET" and "authorization" not in request.headers
        calls.append(endpoint)
        headers = {"access-control-allow-origin": "*"}
        if endpoint.startswith("student-b/"):
            route.fulfill(status=404, headers=headers, json={})
            return
        assert endpoint.startswith("learner/project_2027/")
        suffix = endpoint.split("project_2027/")[1]
        if suffix == "pulls?state=open&per_page=20":
            data = [{"number": 3}]
        elif suffix == "pulls/3":
            data = {"base": {"repo": {"full_name": "learner/project_2027"}}, "head": {"sha": sha}}
        elif suffix == "pulls/3/files?per_page=100":
            data = [{"filename": "reports/"+second.name, "status": "added"}]
        elif suffix == "commits/HEAD":
            data = {"sha": sha}
        elif suffix == "contents/reports?ref="+sha:
            data = [{"type": "file", "path": "reports/"+first.name}, {"type": "file", "path": "other.md"}]
        elif suffix in ("contents/reports/"+f.name+"?ref="+sha for f in [first, second]):
            src = first if first.name in suffix else second
            route.fulfill(headers=headers, body=src.read_text(), content_type="text/plain; charset=utf-8")
            return
        else:
            raise AssertionError(suffix)
        route.fulfill(headers=headers, json=data)

    page.route("https://api.github.com/**", mock)
    page.fill("#links", f"Повідомлення {url}\n{url}/\nB02 https://github.com/student-b/lab\nhttps://invalid.example/lab/x")
    page.click("#register")
    assert not calls and page.locator("#roster article").count() == 2
    assert page.locator("#links").input_value() == ""
    assert page.locator("#matrix tbody tr").count() == 2
    with page.expect_download() as download:
        page.click("#backup")
    download.value.save_as(root / "links.json")
    assert "Повідомлення" not in (root / "links.json").read_text()
    page.click("#clear")
    page.set_input_files("#files", root / "links.json")
    page.wait_for_selector("#entry-G001")
    page.locator("#entry-G001").get_by_text("Перевірити публічний").click()
    page.wait_for_selector('[data-key="G001/1"].ready')
    page.locator("#entry-G001").get_by_text("Звірити PR №3").click()
    page.wait_for_selector('[data-key="G001/2"].ready')
    page.locator("#entry-B02").get_by_text("Перевірити публічний").click()
    page.locator("#entry-B02 p").filter(has_text="доступу").wait_for()
    page.set_input_files("#files", first)
    page.locator("#notice").filter(has_text="Додано 1").wait_for()
    assert page.locator("#matrix tbody tr").count() == 2
    assert page.locator("button[data-key]").count() == 2
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print("Personal links, restore, public reports and PR, private fallback (mock API) OK")


def main():
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        root = Path(tmp)
        repo, base = simulate_pr(root)
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(WEB)))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}"
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        page = browser.new_page()
        page.set_default_timeout(4000)
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        try:
            for n in range(1, 12):
                lesson(page, url+("/lesson-01/" if n == 1 else f"/labs/?lesson={n}"), n, repo / "reports")
            checks(root, repo, base)
            dashboard(page, url, root, repo)
            roster_test(page, root, repo)
            assert not errors, errors
        except Exception:
            print(errors, page.locator("body").inner_text()[-650:])
            raise
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
