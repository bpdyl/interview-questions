# Interview Prep

A Flask app serving categorized interview questions across 20 tracks with
an editorial, dark/light themed UI.

## Quick start

```bash
pip install -r requirements.txt
python app.py
```

Then open <http://127.0.0.1:5000>.

## Status

- 22 topics ready: Python, FastAPI, Docker, SQL, Data & Analytics, Power BI / Tableau,
  Linux, Cloud (AWS / Azure / GCP), AI / ML / CV / RL / NLP,
  ETL & Data Warehousing, Git, Documentation, dbt, Snowflake, Java, Go, JavaScript, React,
  MERN Stack, C++, OOP, Programming Puzzles.
- 0 topics pending.

Each track is split across five categories (Beginner, Intermediate, Advanced,
Non-Technical, On-The-Spot). Most tracks target 20 questions per category; the
app renders whatever counts are present.

## Adding a new topic

1. Add a JSON file `data/<slug>.json` matching the schema of any existing
   topic file (see `data/python.json`).
2. The slug must already exist in `app.py`'s `TOPICS` list. New topics need
   an entry there too.
3. Restart the app. The homepage detects the file's presence and turns the
   tile from "soon" into a working link automatically.

## Schema

```json
{
  "topic": "Display name",
  "categories": {
    "beginner": [{"question": "...", "answer": "<html ok>"}],
    "average": [...],
    "advanced": [...],
    "non_technical": [...],
    "on_the_spot": [
      {"question": "...", "code": "...", "lang": "python", "explanation": "..."}
    ]
  }
}
```

`answer` and `explanation` accept inline HTML (rendered with `|safe`).
On-the-spot questions carry runnable code; everything else is question + answer.

## Features

- Theme toggle (top right). Persisted to `localStorage`; pre-paint script
  prevents flash-of-wrong-theme.
- Per-page question filter. Press `/` from anywhere to jump to it.
- Expand-all / collapse-all on category pages.
- Responsive 3-column → 2-column → 1-column grid.
- Open question cards span full row width so the answer has room.

## Project layout

```
interview_prep/
├── app.py
├── requirements.txt
├── data/                  # one JSON file per topic
├── static/
│   ├── css/style.css
│   └── js/main.js
└── templates/
    ├── base.html
    ├── index.html         # topic grid
    ├── topic.html         # category cards for a topic
    ├── category.html      # questions accordion
    └── 404.html
```
