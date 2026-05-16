# -*- coding: utf-8 -*-
"""Build N4 lesson sections from japanesen4quiz.txt.

Updates in src/data/n4_lessons.json:
- listening
- reading
- grammar (with examples/translations from source)
- quiz split into vocabulary / grammar / reading / listening

Preserves existing vocabulary/kanji from the current N4 JSON.
"""
from __future__ import annotations

import json
import os
import re
from typing import Dict, List, Tuple


ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_TXT = os.path.join(ROOT, "japanesen4quiz.txt")
BASE_JSON = os.path.join(ROOT, "src", "data", "n4_lessons.json")
OUT_JSON = BASE_JSON

LESSON_START = 26
LESSON_END = 50


LESSON_HEADER_RE = re.compile(
    r"^\s*(?:[^\w\s]\s*)?LESSON\s+(\d+)\s*[—-]\s*(.+?)\s*$",
    re.MULTILINE,
)


def clean_text(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip()


def split_lesson_chunks(raw: str) -> Dict[int, Tuple[str, str]]:
    matches = list(LESSON_HEADER_RE.finditer(raw))
    out: Dict[int, Tuple[str, str]] = {}
    for i, m in enumerate(matches):
        lesson_id = int(m.group(1))
        header_title = m.group(2).strip()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(raw)
        body = raw[start:end].strip()
        if lesson_id not in out or len(body) > len(out[lesson_id][1]):
            out[lesson_id] = (header_title, body)
    return out


def parse_title_topic(header_title: str, lesson_id: int) -> Tuple[str, str]:
    m = re.match(r"(.+?)\s*\((.+?)\)\s*$", header_title.strip())
    if m:
        topic = m.group(1).strip()
        title = m.group(2).strip()
        return title, topic
    return f"Lesson {lesson_id}", header_title.strip() or f"第{lesson_id}課"


def section_heading_re(name: str) -> re.Pattern:
    return re.compile(rf"^\s*(?:[^\w\s]\s*)?{name}\b.*$", re.IGNORECASE | re.MULTILINE)


def slice_between_headings(block: str, start_name: str, end_name: str) -> str:
    start_re = section_heading_re(start_name)
    end_re = section_heading_re(end_name)
    m1 = start_re.search(block)
    if not m1:
        return ""
    m2 = end_re.search(block, m1.end())
    if not m2:
        return block[m1.end() :].strip()
    return block[m1.end() : m2.start()].strip()


def parse_listening(section: str) -> List[dict]:
    items: List[dict] = []
    if not section:
        return items

    parts = re.split(r"\bQuestion\s+\d+\b", section, flags=re.IGNORECASE)
    for raw_part in parts[1:]:
        part = raw_part.strip()
        if not part:
            continue

        qm = re.search(r"\bQ:\s*(.+)", part)
        if not qm:
            continue

        sentence_block = part[: qm.start()].strip()
        question = clean_text(qm.group(1))
        after_q = part[qm.end() :]
        after_q = re.split(r"\bExplanation:\b", after_q, maxsplit=1, flags=re.IGNORECASE)[0]

        option_lines = [ln.strip() for ln in after_q.splitlines() if ln.strip()]
        options: List[str] = []
        answer = -1
        for ln in option_lines[:4]:
            is_correct = "✅" in ln
            text = ln.replace("✅", "").strip()
            if not text:
                continue
            if is_correct:
                answer = len(options)
            options.append(text)

        if len(options) < 2:
            continue
        while len(options) < 4:
            options.append("")
        if answer < 0:
            answer = 0

        items.append(
            {
                "sentence": sentence_block,
                "question": question,
                "options": options[:4],
                "answer": answer,
            }
        )
    return items


def parse_reading(section: str) -> List[dict]:
    if not section:
        return []

    m = re.search(r"\bPassage:\s*(.+?)(?=\nQ\s*1:|\nQ1:|$)", section, re.IGNORECASE | re.DOTALL)
    if not m:
        return []

    body = m.group(1).strip()
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", body) if p.strip()]
    if not paragraphs:
        return []
    return [{"title": "Passage", "paragraphs": paragraphs}]


def parse_grammar(section: str) -> List[dict]:
    points: List[dict] = []
    if not section:
        return points

    headers = list(re.finditer(r"^[\u2460-\u2469]\s*(.+)$", section, re.MULTILINE))
    for i, h in enumerate(headers):
        start = h.end()
        end = headers[i + 1].start() if i + 1 < len(headers) else len(section)
        chunk = section[start:end].strip()
        point = clean_text(h.group(1))

        structure = ""
        explanation_lines: List[str] = []
        examples: List[str] = []

        for ln in [x.strip() for x in chunk.splitlines() if x.strip()]:
            if ln.lower().startswith("structure:"):
                structure = ln.split(":", 1)[1].strip()
                continue
            if "→" in ln:
                examples.append(ln)
                continue
            if ln.lower().startswith("grammar"):
                continue
            explanation_lines.append(ln)

        explanation = " ".join(explanation_lines).strip()
        points.append(
            {
                "point": point,
                "structure": structure,
                "explanation": explanation,
                "examples": examples,
            }
        )
    return points


def parse_inline_options(text: str) -> Tuple[List[str], int]:
    options: List[str] = []
    answer = -1
    for m in re.finditer(r"([A-D])\)\s*(.*?)(?=(?:\s+[A-D]\)\s)|$)", text, re.DOTALL):
        option_text = re.sub(r"\s+", " ", m.group(2)).strip()
        is_correct = "✅" in option_text
        option_text = option_text.replace("✅", "").strip()
        if is_correct:
            answer = len(options)
        options.append(option_text)
    return options, answer


def parse_quiz_questions(section: str) -> List[dict]:
    questions: List[dict] = []
    q_matches = list(re.finditer(r"Q(\d+)\.\s*(.+)", section))
    for i, qm in enumerate(q_matches):
        q_text = clean_text(qm.group(2))
        start = qm.end()
        end = q_matches[i + 1].start() if i + 1 < len(q_matches) else len(section)
        block = section[start:end].strip()
        combined = f"{q_text} {block}".strip()

        options, answer = parse_inline_options(combined)
        if len(options) < 2:
            continue
        while len(options) < 4:
            options.append("")
        if answer < 0:
            answer = 0

        questions.append({"question": q_text, "options": options[:4], "answer": answer})
    return questions


def parse_quiz(section: str) -> Dict[str, List[dict]]:
    out = {"vocabulary": [], "grammar": [], "reading": [], "listening": []}
    if not section:
        return out

    cat_re = re.compile(r"^\[(Vocabulary|Grammar|Reading|Listening)\s*[—-].*?\]\s*$", re.MULTILINE | re.IGNORECASE)
    headers = list(cat_re.finditer(section))
    for i, h in enumerate(headers):
        key = h.group(1).lower()
        start = h.end()
        end = headers[i + 1].start() if i + 1 < len(headers) else len(section)
        part = section[start:end].strip()
        out[key] = parse_quiz_questions(part)
    return out


def main() -> None:
    with open(SRC_TXT, "r", encoding="utf-8") as f:
        raw = f.read()

    with open(BASE_JSON, "r", encoding="utf-8") as f:
        base = json.load(f)["lessons"]
    base_by_id = {int(x["id"]): x for x in base}

    chunks = split_lesson_chunks(raw)
    lessons: List[dict] = []

    for lesson_id in range(LESSON_START, LESSON_END + 1):
        base_lesson = dict(base_by_id.get(lesson_id, {}))
        header_title, body = chunks.get(lesson_id, ("", ""))
        title, topic = parse_title_topic(header_title, lesson_id)

        listening_section = slice_between_headings(body, "LISTENING", "READING")
        reading_section = slice_between_headings(body, "READING", "GRAMMAR")
        grammar_section = slice_between_headings(body, "GRAMMAR", "QUIZ")
        quiz_section = slice_between_headings(body, "QUIZ", "END_OF_LESSON")

        lesson = {
            "id": lesson_id,
            "lessonNumber": lesson_id,
            "title": title if title else base_lesson.get("title", f"Lesson {lesson_id}"),
            "topic": topic if topic else base_lesson.get("topic", f"第{lesson_id}課"),
            "level": "N4",
            "vocabulary": base_lesson.get("vocabulary", []),
            "kanji": base_lesson.get("kanji", []),
            "grammar": parse_grammar(grammar_section),
            "reading": parse_reading(reading_section),
            "listening": parse_listening(listening_section),
            "quiz": parse_quiz(quiz_section),
        }
        lessons.append(lesson)

    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump({"lessons": lessons}, f, ensure_ascii=False, indent=2)

    print(f"Wrote {len(lessons)} lessons to {OUT_JSON}")
    for lesson in lessons:
        q = lesson.get("quiz", {})
        print(
            f"L{lesson['id']}: "
            f"listening={len(lesson.get('listening', []))}, "
            f"reading={len(lesson.get('reading', []))}, "
            f"grammar={len(lesson.get('grammar', []))}, "
            f"quiz(v/g/r/l)={len(q.get('vocabulary', []))}/"
            f"{len(q.get('grammar', []))}/{len(q.get('reading', []))}/"
            f"{len(q.get('listening', []))}"
        )


if __name__ == "__main__":
    main()
