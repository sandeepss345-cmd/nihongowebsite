from flask import Flask, jsonify, request, send_file, send_from_directory
from flask_cors import CORS
import json
import sqlite3
import os
from datetime import datetime, timedelta

# In production, serve the built React frontend from dist/
DIST_DIR = os.path.join(os.path.dirname(__file__), '..', 'dist')

app = Flask(__name__, static_folder=DIST_DIR, static_url_path='')
CORS(app)

DB_PATH = os.path.join(os.path.dirname(__file__), 'database.db')
DATA_DIR = os.path.join(os.path.dirname(__file__), '..', 'src', 'data')
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), 'uploads')

os.makedirs(UPLOAD_DIR, exist_ok=True)

# ── Database setup ──
def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        level TEXT NOT NULL,
        lesson_id INTEGER NOT NULL,
        status TEXT DEFAULT 'locked',
        score INTEGER DEFAULT 0,
        attempts INTEGER DEFAULT 0,
        unlocked_at TEXT,
        deadline TEXT,
        completed_at TEXT,
        xp INTEGER DEFAULT 0
    )''')
    c.execute('''CREATE TABLE IF NOT EXISTS user (
        id INTEGER PRIMARY KEY,
        name TEXT DEFAULT 'Learner',
        total_xp INTEGER DEFAULT 0,
        streak INTEGER DEFAULT 0,
        last_active TEXT
    )''')
    c.execute('''CREATE TABLE IF NOT EXISTS todo (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        level TEXT,
        lesson_id INTEGER,
        task TEXT,
        due_date TEXT,
        done INTEGER DEFAULT 0,
        penalty INTEGER DEFAULT 0
    )''')
    c.execute("INSERT OR IGNORE INTO user (id, name) VALUES (1, 'Learner')")
    conn.commit()
    conn.close()

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

# ── Load lesson data ──
def load_lessons(level):
    path = os.path.join(DATA_DIR, f'{level}_lessons.json')
    if not os.path.exists(path):
        return []
    with open(path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    return data['lessons']

# ── Initialize progress ──
def init_progress(level):
    lessons = load_lessons(level)
    conn = get_db()
    c = conn.cursor()
    for i, lesson in enumerate(lessons):
        existing = c.execute(
            "SELECT id FROM progress WHERE level=? AND lesson_id=?",
            (level, lesson['id'])
        ).fetchone()
        if not existing:
            status = 'unlocked' if i == 0 else 'locked'
            deadline = (datetime.now() + timedelta(days=2)).isoformat() if i == 0 else None
            c.execute(
                "INSERT INTO progress (level, lesson_id, status, unlocked_at, deadline) VALUES (?,?,?,?,?)",
                (level, lesson['id'], status, datetime.now().isoformat(), deadline)
            )
    conn.commit()
    conn.close()

# ── Routes ──
@app.route('/api/lessons/<level>')
def get_lessons(level):
    init_progress(level)
    lessons = load_lessons(level)
    conn = get_db()
    progress = conn.execute("SELECT * FROM progress WHERE level=?", (level,)).fetchall()
    conn.close()
    progress_map = {p['lesson_id']: dict(p) for p in progress}
    result = []
    for lesson in lessons:
        p = progress_map.get(lesson['id'], {'status': 'locked', 'score': 0, 'xp': 0})
        result.append({
            'id': lesson['id'],
            'lessonNumber': lesson.get('lessonNumber', lesson['id']),
            'title': lesson.get('title') or '',
            'topic': lesson.get('topic', ''),
            'status': p.get('status', 'locked'),
            'score': p.get('score', 0),
            'xp': p.get('xp', 0),
            'deadline': p.get('deadline'),
        })
    return jsonify(result)

@app.route('/api/lesson/<level>/<int:lesson_id>')
def get_lesson(level, lesson_id):
    lessons = load_lessons(level)
    lesson = next((l for l in lessons if l['id'] == lesson_id), None)
    if not lesson:
        return jsonify({'error': 'Lesson not found'}), 404
    conn = get_db()
    p = conn.execute(
        "SELECT * FROM progress WHERE level=? AND lesson_id=?",
        (level, lesson_id)
    ).fetchone()
    conn.close()
    lesson['status'] = p['status'] if p else 'locked'
    lesson['score'] = p['score'] if p else 0
    lesson['xp'] = p['xp'] if p else 0
    lesson['deadline'] = p['deadline'] if p else None
    return jsonify(lesson)

@app.route('/api/quiz/submit', methods=['POST'])
def submit_quiz():
    data = request.json
    level = data['level']
    lesson_id = data['lesson_id']
    score = data['score']
    total = data['total']
    passed = score / total >= 0.6
    xp_earned = score * 12

    conn = get_db()
    c = conn.cursor()
    p = c.execute(
        "SELECT * FROM progress WHERE level=? AND lesson_id=?",
        (level, lesson_id)
    ).fetchone()

    # Check deadline penalty
    penalty = False
    if p and p['deadline']:
        try:
            deadline = datetime.fromisoformat(p['deadline'])
            if datetime.now() > deadline:
                penalty = True
                xp_earned = max(0, xp_earned - 20)
        except:
            pass

    if passed:
        c.execute("""
            UPDATE progress SET status='completed', score=?, xp=?,
            completed_at=?, attempts=attempts+1
            WHERE level=? AND lesson_id=?
        """, (score, xp_earned, datetime.now().isoformat(), level, lesson_id))

        # Unlock next lesson
        lessons = load_lessons(level)
        current_idx = next((i for i, l in enumerate(lessons) if l['id'] == lesson_id), None)
        if current_idx is not None and current_idx + 1 < len(lessons):
            next_lesson = lessons[current_idx + 1]
            deadline = (datetime.now() + timedelta(days=2)).isoformat()
            existing = c.execute(
                "SELECT id FROM progress WHERE level=? AND lesson_id=?",
                (level, next_lesson['id'])
            ).fetchone()
            if existing:
                c.execute("""
                    UPDATE progress SET status='unlocked', unlocked_at=?, deadline=?
                    WHERE level=? AND lesson_id=?
                """, (datetime.now().isoformat(), deadline, level, next_lesson['id']))
            else:
                c.execute("""
                    INSERT INTO progress (level, lesson_id, status, unlocked_at, deadline, xp)
                    VALUES (?,?,?,?,?,0)
                """, (level, next_lesson['id'], 'unlocked', datetime.now().isoformat(), deadline))

        c.execute("UPDATE user SET total_xp=total_xp+?, last_active=? WHERE id=1",
                  (xp_earned, datetime.now().isoformat()))
    else:
        c.execute("""
            UPDATE progress SET attempts=attempts+1 WHERE level=? AND lesson_id=?
        """, (level, lesson_id))

    conn.commit()
    user = c.execute("SELECT * FROM user WHERE id=1").fetchone()
    conn.close()

    return jsonify({
        'passed': passed,
        'xp_earned': xp_earned,
        'penalty': penalty,
        'total_xp': user['total_xp'] if user else 0,
        'message': '🎉 Lesson Complete! Next lesson unlocked!' if passed else '😤 Need 60% to pass. Try again!'
    })

@app.route('/api/user')
def get_user():
    init_db()
    conn = get_db()
    user = conn.execute("SELECT * FROM user WHERE id=1").fetchone()
    conn.close()
    return jsonify(dict(user) if user else {})

@app.route('/api/pdf/<level>')
def serve_pdf(level):
    path = os.path.join(UPLOAD_DIR, f'{level}_textbook.pdf')
    if os.path.exists(path):
        return send_file(path, mimetype='application/pdf')
    return jsonify({'error': 'PDF not found'}), 404

@app.route('/api/pdf/upload', methods=['POST'])
def upload_pdf():
    if 'pdf' not in request.files:
        return jsonify({'error': 'No file'}), 400
    file = request.files['pdf']
    level = request.form.get('level', 'n5')
    path = os.path.join(UPLOAD_DIR, f'{level}_textbook.pdf')
    file.save(path)
    return jsonify({'success': True})

# ── Serve React frontend ──
@app.route('/')
def serve_index():
    return send_from_directory(DIST_DIR, 'index.html')

@app.errorhandler(404)
def fallback(e):
    """Catch-all: serve index.html so React Router handles client-side routes."""
    return send_from_directory(DIST_DIR, 'index.html')

# Initialize DB at module level (needed for gunicorn which doesn't run __main__)
init_db()

if __name__ == '__main__':
    app.run(debug=True, port=5000)
