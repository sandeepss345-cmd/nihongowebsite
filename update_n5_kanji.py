import json
import re

text_file = "N5_kanji_data_1.txt"
json_file = "src/data/n5_lessons.json"

with open(text_file, 'r', encoding='utf-8') as f:
    lines = f.readlines()

kanji_by_lesson = {}
current_lesson = None

kanji_emoji_map = {
    "一": "1️⃣", "二": "2️⃣", "三": "3️⃣", "四": "4️⃣", "五": "5️⃣", "六": "6️⃣", "七": "7️⃣", "八": "8️⃣", "九": "9️⃣", "十": "🔟",
    "百": "💯", "千": "💰", "万": "💵",
    "日": "☀️", "月": "🌙", "火": "🔥", "水": "💧", "木": "🌲", "金": "💰", "土": "🌍",
    "年": "📅", "時": "🕒", "間": "⏳", "分": "⏱️", "半": "🌗",
    "人": "🧍", "女": "👩", "男": "👨", "子": "👶", "友": "🤝", "名": "📛", "何": "❓",
    "山": "⛰️", "川": "🏞️", "花": "🌸", "空": "☁️", "雨": "🌧️", "石": "🪨",
    "上": "⬆️", "下": "⬇️", "中": "🀄", "外": "🚪", "右": "➡️", "左": "⬅️", "東": "🧭", "西": "🧭", "南": "🧭", "北": "🧭",
    "学": "🏫", "校": "🎒", "先": "👨‍🏫", "生": "🌱", "書": "✍️", "読": "📖", "語": "🗣️", "文": "📝", "字": "🔤", "国": "🎌",
    "本": "📚", "店": "🏪", "車": "🚗", "電": "⚡", "駅": "🚉", "口": "👄", "入": "🚪", "出": "🚶",
    "目": "👁️", "耳": "👂", "手": "✋", "足": "🦶", "頭": "🗣️", "気": "💨",
    "食": "🍽️", "飲": "🥤", "肉": "🍖", "魚": "🐟", "米": "🍚", "茶": "🍵", "酒": "🍶",
    "見": "👀", "聞": "👂", "話": "🗣️", "来": "🚶", "行": "🚶", "帰": "🏠", "会": "🤝", "立": "🧍", "起": "🛏️", "寝": "😴", "買": "🛒", "売": "🏪",
    "大": "🐘", "小": "🐜", "高": "🦒", "長": "📏", "新": "✨", "古": "🏛️", "白": "⚪", "安": "🏷️", "多": "📚", "少": "🤏", "暑": "🥵", "寒": "🥶", "暖": "♨️", "冷": "❄️",
    "父": "👨", "母": "👩", "兄": "👦", "姉": "👧", "弟": "👦", "妹": "👧",
    "円": "💴", "冊": "📚", "枚": "📄", "台": "🖥️", "匹": "🐈",
    "社": "🏢", "員": "👔", "仕": "💼", "事": "📋", "銀": "🏦",
    "道": "🛣️", "前": "🚶", "後": "🚶", "今": "⏳", "毎": "📅"
}

i = 0
while i < len(lines):
    line = lines[i].strip()
    if line.startswith("LESSON"):
        m = re.search(r"LESSON (\d+)", line)
        if m:
            current_lesson = int(m.group(1))
            if current_lesson not in kanji_by_lesson:
                kanji_by_lesson[current_lesson] = []
    elif re.match(r"^\d{3}\s*\|", line):
        parts = [p.strip() for p in line.split("|")]
        kid = int(parts[0])
        kanji = parts[1]
        meaning = parts[2]
        onyomi = parts[3]
        kunyomi = parts[4]
        
        reading = f"{onyomi} / {kunyomi}"
        if onyomi == "—":
            reading = kunyomi
        elif kunyomi == "—":
            reading = onyomi
            
        examples = []
        i += 1
        while i < len(lines) and lines[i].startswith(" ") and lines[i].strip() != "":
            ex_line = lines[i].strip()
            if ex_line.startswith("Example"):
                if ":" in ex_line:
                    ex = ex_line.split(":", 1)[1].strip()
                    examples.append(ex)
            i += 1
            
        emoji_char = kanji_emoji_map.get(kanji, "📝")
            
        kanji_obj = {
            "id": kid,
            "kanji": kanji,
            "meaning": meaning,
            "reading": reading,
            "onyomi": onyomi,
            "kunyomi": kunyomi,
            "emoji": emoji_char,
            "examples": examples
        }
        kanji_by_lesson[current_lesson].append(kanji_obj)
        continue
    i += 1

with open(json_file, 'r', encoding='utf-8') as f:
    data = json.load(f)

for lesson in data.get("lessons", []):
    lnum = lesson.get("lessonNumber")
    if lnum in kanji_by_lesson:
        lesson["kanji"] = kanji_by_lesson[lnum]
        
with open(json_file, 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

print("N5 kanji updated successfully.")
