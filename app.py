"""
Interview Prep — a Flask app serving categorized interview questions.

Run locally:
    pip install -r requirements.txt
    python app.py

Then open http://127.0.0.1:5000
"""
import json
import os
from pathlib import Path
from flask import Flask, render_template, abort, jsonify

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"

app = Flask(__name__)

# ---------------------------------------------------------------------------
# Topic registry. Order here = order on the homepage.
# slug must match the filename in /data (e.g. "python.json").
# ---------------------------------------------------------------------------
TOPICS = [
    {"slug": "python",            "title": "Python",                "icon": "Py",  "blurb": "Core language, idioms, internals."},
    {"slug": "fastapi",           "title": "FastAPI",              "icon": "FA",  "blurb": "Async APIs, Pydantic, DI, OpenAPI."},
    {"slug": "docker",            "title": "Docker",               "icon": "DK",  "blurb": "Images, containers, networking, compose."},
    {"slug": "sql",               "title": "SQL",                   "icon": "SQ",  "blurb": "Joins, windows, query plans."},
    {"slug": "data-analytics",    "title": "Data & Analytics",      "icon": "DA",  "blurb": "Stats, metrics, storytelling."},
    {"slug": "powerbi-tableau",   "title": "Power BI / Tableau",    "icon": "BI",  "blurb": "DAX, LOD, modeling, dashboards."},
    {"slug": "linux",             "title": "Linux",                 "icon": "LX",  "blurb": "Shell, processes, networking."},
    {"slug": "cloud",             "title": "Cloud (AWS / Azure / GCP)", "icon": "C3",  "blurb": "Compute, storage, IAM, services."},
    {"slug": "ai-ml",             "title": "AI / ML / CV / RL / NLP", "icon": "AI",  "blurb": "Models, training, evaluation."},
    {"slug": "etl-dwh",           "title": "ETL & Data Warehousing", "icon": "ET",  "blurb": "Pipelines, modeling, SCDs."},
    {"slug": "git",               "title": "Git",                   "icon": "Gt",  "blurb": "Branching, rebasing, recovery."},
    {"slug": "documentation",     "title": "Documentation",         "icon": "Dx",  "blurb": "Docstrings, READMEs, scenarios."},
    {"slug": "dbt",               "title": "dbt",                   "icon": "db",  "blurb": "Models, tests, macros, lineage."},
    {"slug": "snowflake",         "title": "Snowflake",             "icon": "SF",  "blurb": "Warehouses, micro-partitions, RBAC."},
    {"slug": "java",              "title": "Java",                 "icon": "JV",  "blurb": "JVM, collections, concurrency."},
    {"slug": "go",                "title": "Go",                   "icon": "Go",  "blurb": "Goroutines, channels, tooling."},
    {"slug": "javascript",        "title": "JavaScript",            "icon": "JS",  "blurb": "ES, async, closures, this."},
    {"slug": "react",             "title": "React",                 "icon": "Rc",  "blurb": "Hooks, rendering, state."},
    {"slug": "mern",              "title": "MERN Stack",            "icon": "MR",  "blurb": "Mongo, Express, React, Node."},
    {"slug": "cpp",               "title": "C++",                   "icon": "C+",  "blurb": "Memory, templates, modern C++."},
    {"slug": "oop",               "title": "OOP",                   "icon": "OO",  "blurb": "Principles, patterns, design."},
    {"slug": "programming",       "title": "Programming Puzzles",   "icon": "Pr",  "blurb": "Algorithms, DS, on-the-spot."},
]

CATEGORIES = [
    {"slug": "beginner",        "title": "Beginner",        "blurb": "Foundational concepts and warm-ups."},
    {"slug": "average",         "title": "Intermediate",    "blurb": "Day-to-day working knowledge."},
    {"slug": "advanced",        "title": "Advanced",        "blurb": "Deep internals and edge cases."},
    {"slug": "non_technical",   "title": "Non-Technical",   "blurb": "Behavioral, scenarios, soft skills."},
    {"slug": "on_the_spot",     "title": "On-The-Spot",     "blurb": "Solve it now — code + reasoning."},
    {"slug": "buggy_examples",  "title": "Buggy Examples",  "blurb": "Find and fix errors in code."},
]

TOPIC_BY_SLUG = {t["slug"]: t for t in TOPICS}
CATEGORY_BY_SLUG = {c["slug"]: c for c in CATEGORIES}


def load_topic_data(slug: str):
    path = DATA_DIR / f"{slug}.json"
    if not path.exists():
        return None
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


@app.route("/")
def index():
    # Annotate each topic with whether its data file exists yet so the
    # homepage can show "coming soon" cards instead of dead links.
    topics_with_status = []
    for t in TOPICS:
        ready = (DATA_DIR / f"{t['slug']}.json").exists()
        topics_with_status.append({**t, "ready": ready})
    return render_template("index.html", topics=topics_with_status)


@app.route("/topic/<slug>")
def topic(slug):
    if slug not in TOPIC_BY_SLUG:
        abort(404)
    data = load_topic_data(slug)
    if data is None:
        abort(404)
    
    # Show buggy_examples only for Python topic
    categories_to_show = CATEGORIES if slug == "python" else [c for c in CATEGORIES if c["slug"] != "buggy_examples"]
    
    counts = {c["slug"]: len(data.get("categories", {}).get(c["slug"], [])) for c in categories_to_show}
    return render_template(
        "topic.html",
        topic=TOPIC_BY_SLUG[slug],
        categories=categories_to_show,
        counts=counts,
    )


@app.route("/topic/<slug>/<category>")
def category(slug, category):
    if slug not in TOPIC_BY_SLUG or category not in CATEGORY_BY_SLUG:
        abort(404)
    
    # Block buggy_examples access for non-Python topics
    if category == "buggy_examples" and slug != "python":
        abort(404)
    
    data = load_topic_data(slug)
    if data is None:
        abort(404)
    questions = data.get("categories", {}).get(category, [])
    
    # Show buggy_examples only for Python topic
    categories_to_show = CATEGORIES if slug == "python" else [c for c in CATEGORIES if c["slug"] != "buggy_examples"]
    
    return render_template(
        "category.html",
        topic=TOPIC_BY_SLUG[slug],
        category=CATEGORY_BY_SLUG[category],
        questions=questions,
        all_categories=categories_to_show,
    )


@app.route("/playground")
def playground():
    return render_template("playground.html")


@app.errorhandler(404)
def not_found(e):
    return render_template("404.html"), 404


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
