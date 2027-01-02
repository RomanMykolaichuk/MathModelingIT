"""Build the student ZIP and optionally a standalone lesson using only Python 3."""
import argparse
import base64
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / 'templates' / 'MyResearchLab'
WEB = ROOT / 'web' / 'lesson-01'
FILES = ('README.md AGENTS.md CLAUDE.md models/resource.py tests/checks.py '
         'experiments/compare.py data/cases.csv prompts/ChatGPT.md prompts/Claude.md '
         'research/question.md results/README.md reports/lesson-01.md web/README.md '
         'notebooks/README.md checks/rules.cjs checks/check.cjs checks/models.py '
         '.github/workflows/submission.yml').split()


def build(offline=None):
    archive = WEB / 'MyResearchLab.zip'
    with ZipFile(archive, 'w') as z:
        for name in FILES:
            info = ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, (LAB / name).read_text(encoding='utf-8'), ZIP_DEFLATED)
    if offline:
        encoded = base64.b64encode(archive.read_bytes()).decode()
        course = (WEB / 'course.json').read_text(encoding='utf-8')
        json.loads(course)
        source = (WEB / 'index.html').read_text(encoding='utf-8')
        source = source.replace('<link rel="stylesheet" href="lesson.css">',
                                '<style>' + (WEB / 'lesson.css').read_text(encoding='utf-8') + '</style>')
        source = source.replace('<script src="../progress/route.js"></script>',
                                '<script>' + (WEB.parent / 'progress/route.js').read_text(encoding='utf-8') + '</script>')
        source = source.replace('<script src="../lab-engine.js"></script>',
                                '<script>' + (WEB.parent / 'lab-engine.js').read_text(encoding='utf-8') + '</script>')
        source = source.replace('<script src="../labs/research-ui.js"></script>',
                                '<script>' + (WEB.parent / 'labs/research-ui.js').read_text(encoding='utf-8') + '</script>')
        source = source.replace('<script src="lesson.js"></script>',
                                '<script>window.lessonData=' + course.replace('<',r'\u003c') +
                                ';window.labZip="data:application/zip;base64,' + encoded +
                                '";</script><script>' + (WEB / 'lesson.js').read_text(encoding='utf-8') + '</script>')
        offline.write_text(source, encoding='utf-8')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--offline', type=Path)
    build(cli.parse_args().offline)
