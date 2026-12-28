"""Маніфест для повторного запуску на синтетичних даних."""
import json
import platform
from pathlib import Path
import numpy as np

CONFIG = dict(resource=40, load=50, seed=2026, n=100, sigma=2)


def run(resource, load, seed, n, sigma):
    base = 20 + 1.8 * resource - 1.2 * load
    noise = np.random.default_rng(seed).normal(0, sigma, n)
    return dict(base=base, sample_mean=float((base + noise).mean()))


if __name__ == "__main__":
    result = run(**CONFIG)
    assert result == run(**CONFIG)
    manifest = dict(config=CONFIG, results=result, numpy=np.__version__,
                    python=platform.python_version(), synthetic=True)
    text = json.dumps(manifest, indent=2)
    Path("L03-run.json").write_text(text, encoding="utf-8")
    print(text)
