# MathModelingIT Lab

Статична дослідницька платформа для GitHub Pages. Її завдання — скоротити шлях від відкриття курсу до першого осмисленого обчислювального експерименту, не підміняючи Python/notebooks.

## Навчальний цикл

Кожна інтерактивна лабораторія використовує один шаблон:

**Predict → Run → Explain → Break → Transfer**

- **Predict** — слухач фіксує очікування до запуску;
- **Run** — змінює параметри та спостерігає наслідок;
- **Explain** — пояснює механізм зміни;
- **Break** — знаходить межу застосовності або контрприклад;
- **Transfer** — переносить структуру методу на власне дослідження.

## Обов’язкові матеріали перед лабораторною

Кожна повна інтерактивна лабораторія має блок ресурсів **до** циклу Predict → Run → Explain → Break → Transfer:

- **Конспект** — відкриває короткий lesson `README.md` у новій вкладці;
- **Теорія** — відкриває web-версію MathModelingIT MiniBook, якщо книга вже опублікована;
- **Інструкція до лабораторної (PDF)** — відкриває версіонований PDF з `web/instructions/` у новій вкладці.

PDF-інструкція формується на основі чинних `README.md` та `assignment.md`, описує саме браузерний сценарій роботи та окремо зазначає, де повний Python assignment має ширший обсяг.

Ця пара ресурсів є частиною Definition of Done для кожної майбутньої інтерактивної лабораторії.

## Course map

Платформа показує всі 11 занять. Окремі тренажери на головній сторінці доповнюють практикуми для трьох тем.

- T1.L1 — ресурсна модель;
- T2.L4 — CPM / critical path / delay experiment;
- T2.L5 — WSM / TOPSIS / sensitivity.

Практикуми 2–11 мають спільний інтерфейс `labs/index.html?lesson=2` … `?lesson=11`. Відповідність тем, критерії перевірки, робота з ContentCreator та інструкції збірки описані в [посібнику](../docs/Workshops-UK.md).

## Режими

- **Student** — експеримент, пояснення, прогрес і model passport.
- **Instructor** — додаткові teaching checkpoints та research-transfer підказки.

На головній сторінці режим та записи зберігаються локально. У практикумах L01–L11 збереження відповідей вмикає слухач. Картка показує останній збережений етап, без автоматичного зарахування. Експорт прогресу містить номери збережених етапів і дані тренажерів головної сторінки. Повний звіт завантажуйте окремо з кожного практикуму. Для репетиції обліковий запис не потрібен.

## Архітектура

- `index.html` — структура платформи;
- `styles.css` — responsive UI;
- `course-catalog.js` — карта 11 занять;
- `lab-engine.js` — чисті математичні функції, придатні і для браузера, і для Node;
- `app.js` — UI state, rendering, localStorage та export;
- `control-cases.json` — спільні контрольні сценарії Python↔JavaScript;
- `control-cases.test.js` — перевірка browser engine у Node.

Python-side parity перевіряє `tools/verify_web_control_cases.py`.

## Quality gate

Course CI виконує:

1. syntax check JavaScript;
2. Node control cases;
3. Python verification тих самих control cases;
4. повний `tools/course_smoke.py` для 11 lesson packages і capstone.

Таким чином browser layer не може непомітно розійтися з контрольними результатами Python.

## GitHub Pages

`.github/workflows/pages.yml` публікує лише каталог `web/`. У Settings → Pages джерелом має бути **GitHub Actions**.

## Наступне масштабування

Для кожного наступного заняття browser laboratory додається лише після визначення:

1. baseline control case;
2. параметра для інтерактивного експерименту;
3. counterexample / “break the model” case;
4. research-transfer question;
5. Python↔JavaScript parity check.


## MiniBooks build

MiniBook має canonical source у `books/<lesson>/book.md`.

Web-версії генерує:

```bash
python tools/build_minibooks.py
```

Наразі опубліковано дев’ять MiniBooks:

- T1.L1 — `web/books/t1_l1/index.html`;
- T1.L2 — `web/books/t1_l2/index.html`;
- T1.L3 — `web/books/t1_l3/index.html`;
- T2.L1 — `web/books/t2_l1/index.html`;
- T2.L2 — `web/books/t2_l2/index.html`;
- T2.L3 — `web/books/t2_l3/index.html`;
- T2.L4 — `web/books/t2_l4/index.html`;
- T2.L5 — `web/books/t2_l5/index.html`;
- T2.L6 — `web/books/t2_l6/index.html`.

Усі web-версії будуються з canonical `books/<lesson>/book.md`. PDF-версія MiniBook за технічним стандартом також повинна бути 1:1 конвертацією canonical Markdown без скорочення змісту.

GitHub Pages workflow виконує MiniBook build перед публікацією, тому кнопка **Теорія** завжди веде на web-видання, а **Конспект** — на lesson README.
