# -*- coding: utf-8 -*-
"""Build src/data/n5_lessons.json from japanesen5txtforbackend.txt (25 lessons)."""
import json
import re
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TXT = os.path.join(ROOT, "japanesen5txtforbackend.txt")
OUT = os.path.join(ROOT, "src", "data", "n5_lessons.json")

# Titles for lessons whose header is only "みんなの にほんご" (short English + topic kana)
MINNA_TITLES = {
    13: ("What do you want most?", "ほしい・たい"),
    14: ("Please help me", "て-form · ください"),
    15: ("May I ~?", "てもいい・てはいけない"),
    16: ("Get on and get off", "のります・おります"),
    17: ("Please don't forget", "ないでください"),
    18: ("I can do ~", "ことができます"),
    19: ("Have you ever ~?", "たことがあります"),
    20: ("Informal speech", "普通形"),
    21: ("I think that ~", "とおもいます"),
    22: ("Describing with plain form", "名詞修飾"),
    23: ("When ~ / If you press", "とき・と"),
    24: ("Give and receive", "くれます・あげます"),
    25: ("If ~ then ~", "たら・ても"),
}


def tokenize_blocks(vocab_text: str) -> list:
    """Split alternating Japanese / English segments (from Minna paste format)."""
    blocks = []
    current_block = ""
    current_is_j = None
    for char in vocab_text:
        if "\u3040" <= char <= "\u309F" or "\u30A0" <= char <= "\u30FF" or "\u4E00" <= char <= "\u9FAF" or char in "〜・「」『』、。！？":
            is_j = True
        elif char.isalpha() and ord(char) < 128:
            is_j = False
        elif char in " \n\t/().,\'-?!+":
            is_j = current_is_j if current_is_j is not None else False
        else:
            is_j = current_is_j
        if current_is_j is None:
            current_is_j = is_j
        if current_is_j == is_j or char in " \n\t/().,\'-?!+":
            current_block += char
        else:
            if current_block.strip():
                blocks.append(current_block.strip())
            current_block = char
            current_is_j = is_j
    if current_block.strip():
        blocks.append(current_block.strip())
    return blocks


def blocks_to_vocab(blocks: list) -> list:
    vocab = []
    for j in range(0, len(blocks) - 3, 4):
        vocab.append({
            "word": blocks[j],
            "meaning": blocks[j + 1],
            "example": blocks[j + 2],
            "translation": blocks[j + 3],
        })
    return vocab


def extract_vocab_body(section: str) -> str:
    """Text after Translation / Example column header until grammar section."""
    m = re.search(
        r"1\.\s*[^\n]*VOCABULARY[^\n]*\n(.+?)(?=\n2\.\s)",
        section,
        re.DOTALL | re.IGNORECASE,
    )
    if not m:
        return ""
    block = m.group(1)
    for marker in ("Translation", "SentenceTranslation", "ExampleTranslation"):
        idx = block.find(marker)
        if idx != -1:
            return block[idx + len(marker) :]
    return block


def parse_grammar(section: str) -> list:
    g_text = re.search(
        r"2\.\s*[^\n]*GRAMMAR[^\n]*\n(.+?)(?=\n3\.\s*[^\n]*IMPORTANT|\n3\.\s*[^\n]*💬|$)",
        section,
        re.DOTALL | re.IGNORECASE,
    )
    if not g_text:
        return []
    text = g_text.group(1)
    points = []
    current = None
    for line in text.split("\n"):
        line = line.strip()
        if not line:
            continue
        # Example sentences (not a new grammar heading)
        if "→" in line and current:
            current["examples"].append(re.sub(r"^[①②③④⑤⑥⑦⑧⑨]\s*", "", line).strip())
            continue
        if line.startswith("…") and current:
            current["examples"].append(line.strip())
            continue
        if re.match(r"^[①②③④⑤⑥⑦⑧⑨]", line):
            if current and current.get("point"):
                points.append(current)
            current = {
                "point": re.sub(r"^[①②③④⑤⑥⑦⑧⑨]\s*", "", line).strip(),
                "structure": "",
                "meaning": "",
                "examples": [],
            }
        elif line.startswith("Structure:") and current:
            current["structure"] = line.replace("Structure:", "").strip()
        elif line.startswith("Meaning:") and current:
            current["meaning"] = line.replace("Meaning:", "").strip()
    if current and current.get("point"):
        points.append(current)
    return points


def parse_listening(section: str) -> list:
    m = re.search(
        r"3\.\s*[^\n]*IMPORTANT[^\n]*\n(.+?)(?=\n📘|\nLESSON|\n✅|Type \"continue\"|$)",
        section,
        re.DOTALL | re.IGNORECASE,
    )
    if not m:
        return []
    s_text = m.group(1)
    s_text = re.sub(
        r"Japanese \(Kana\)English Meaning|Japanese \(Kana\)English",
        "",
        s_text,
    )
    blocks = tokenize_blocks(s_text)
    listening = []
    for j in range(0, len(blocks) - 1, 2):
        ja, en = blocks[j], blocks[j + 1]
        if len(ja) < 2 or ja.startswith("Type"):
            continue
        listening.append({
            "sentence": ja,
            "options": ["", "", en, ""],
            "answer": 2,
        })
    return listening


def split_lesson_sections(raw: str) -> dict:
    """lesson_id -> (header_title_part, body) keeping longest body per id."""
    pat = re.compile(
        r"(?:^|\n)(?:📘\s*)?LESSON\s+(\d+)(?:\s*[─—]\s*([^\n]*))?",
        re.MULTILINE,
    )
    matches = list(pat.finditer(raw))
    by_id = {}
    for i, m in enumerate(matches):
        lid = int(m.group(1))
        hdr = (m.group(2) or "").strip()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(raw)
        body = raw[start:end]
        if lid not in by_id or len(body) > len(by_id[lid][1]):
            by_id[lid] = (hdr, body)
    return by_id


def title_topic_from_header(lesson_id: int, header: str) -> tuple:
    header = header.strip()
    if not header:
        return MINNA_TITLES.get(lesson_id, (f"Lesson {lesson_id}", f"第{lesson_id}課"))
    m = re.match(r"([^\(]+)\s*\((.+)\)\s*$", header)
    if m:
        return m.group(2).strip(), m.group(1).strip()
    if "みんなの" in header or lesson_id >= 13:
        return MINNA_TITLES.get(lesson_id, ("Minna no Nihongo", header))
    return (header, header)


def build_lesson(lesson_id: int, header: str, body: str) -> dict:
    title, topic = title_topic_from_header(lesson_id, header)
    if lesson_id in MINNA_TITLES and (not header or "みんなの" in header):
        title, topic = MINNA_TITLES[lesson_id]

    vb = extract_vocab_body(body)
    vocabulary = blocks_to_vocab(tokenize_blocks(vb)) if vb else []
    grammar = parse_grammar(body)
    listening = parse_listening(body)

    quiz = []
    for v in vocabulary[:5]:
        quiz.append({
            "type": "vocab",
            "question": f"What is the meaning of {v['word']}?",
            "options": [v["meaning"], "Apple", "Car", "House"],
            "answer": 0,
        })

    return {
        "id": lesson_id,
        "lessonNumber": lesson_id,
        "title": title,
        "topic": topic,
        "level": "N5",
        "vocabulary": vocabulary,
        "grammar": grammar,
        "listening": listening,
        "kanji": [],
        "quiz": quiz,
    }


def main():
    with open(TXT, "r", encoding="utf-8") as f:
        raw = f.read()

    by_id = split_lesson_sections(raw)
    lessons = []
    for n in range(1, 26):
        if n not in by_id:
            lessons.append({
                "id": n,
                "lessonNumber": n,
                "title": MINNA_TITLES.get(n, (f"Lesson {n}", ""))[0],
                "topic": MINNA_TITLES.get(n, ("", f"第{n}課"))[1] or f"第{n}課",
                "level": "N5",
                "vocabulary": [],
                "grammar": [],
                "listening": [],
                "kanji": [],
                "quiz": [],
            })
            continue
        hdr, body = by_id[n]
        lessons.append(build_lesson(n, hdr, body))

    lessons.sort(key=lambda x: x["id"])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"lessons": lessons}, f, ensure_ascii=False, indent=2)
    print(f"Wrote {len(lessons)} lessons to {OUT}")
    for L in lessons:
        print(f"  L{L['id']}: {len(L['vocabulary'])} vocab, {len(L['grammar'])} grammar")


if __name__ == "__main__":
    main()
