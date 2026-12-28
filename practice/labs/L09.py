"""СППР. Для інтерактивного режиму запустіть python -m streamlit run labs/L09.py."""
import numpy as np

NAMES = "ABCD"
X = np.array([[82, 18, .92, 75, .18], [70, 22, .88, 90, .25],
              [92, 15, .96, 80, .12], [76, 20, .90, 85, .20]])
BENEFIT = np.array([False, False, True, True, False])


def scores(weight):
    if not 0 <= weight <= 1:
        raise ValueError("Вага поза межами [0, 1]")
    w = np.array([.25, .2, 0, .2, .1]) * (1-weight)/.75
    w[2] = weight
    assert np.isclose(w.sum(), 1)
    norm = (X-X.min(axis=0))/np.ptp(X, axis=0)
    wsm = np.where(BENEFIT, norm, 1-norm) @ w
    v = X / np.linalg.norm(X, axis=0) * w
    best = np.where(BENEFIT, v.max(axis=0), v.min(axis=0))
    worst = np.where(BENEFIT, v.min(axis=0), v.max(axis=0))
    near = np.linalg.norm(v-best, axis=1)
    far = np.linalg.norm(v-worst, axis=1)
    return wsm, far/(near+far)


def leaders(values):
    return " + ".join(NAMES[i] for i in np.flatnonzero(values.max()-values <= 1e-10))


def dashboard(st):
    st.title("Як вага надійності змінює вибір?")
    w = st.slider("Надійність", 0.0, 1.0, 0.25, 0.01)
    a, b = scores(w)
    st.table({"Варіант": list(NAMES), "WSM": a, "TOPSIS": b})
    st.write(f"Лідери за заданих умов · WSM {leaders(a)} · TOPSIS {leaders(b)}")


if __name__ == "__main__":
    for weight in (.05, .10, .25, .45):
        print(weight, [(leaders(v), v.round(4).tolist()) for v in scores(weight)])
    try:
        import streamlit as st
        from streamlit.runtime import exists
    except ImportError:
        print("Табличний режим без Streamlit")
    else:
        if exists():
            dashboard(st)
