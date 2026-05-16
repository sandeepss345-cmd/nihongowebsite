"""
Legacy parser. Regenerate N5 data with:
  python scripts/build_n5_from_txt.py
"""
import re
import json

def parse_n5():
    with open('japanesen5txtforbackend.txt', 'r', encoding='utf-8') as f:
        data = f.read()

    lessons = []
    
    # Split by lessons
    lesson_blocks = re.split(r'LESSON\s+(\d+)\s+─\s+(.+)', data)
    
    for i in range(1, len(lesson_blocks), 3):
        lesson_id = int(lesson_blocks[i])
        title_topic = lesson_blocks[i+1].strip()
        body = lesson_blocks[i+2]
        
        # Parse title and topic
        # Example: 'じこしょうかい (Self-Introduction)'
        m = re.match(r'([^\(]+)\s*\((.+)\)', title_topic)
        if m:
            topic = m.group(1).strip()
            title = m.group(2).strip()
        else:
            topic = title_topic
            title = title_topic
            
        vocabulary = []
        grammar = []
        listening = []
        
        # Extract Vocabulary
        vocab_match = re.search(r'1\. VOCABULARY.+?(?=2\. GRAMMAR POINTS)', body, re.DOTALL)
        if vocab_match:
            vocab_text = vocab_match.group(0)
            # Find the header and slice everything after it
            header_idx = vocab_text.find('Translation')
            if header_idx != -1:
                vocab_text = vocab_text[header_idx + len('Translation'):]
            
            # Use regex to find J -> E -> J -> E sequences
            # J: has hiragana/katakana/kanji
            # E: ascii chars
            
            # This splits the string into alternating J and E blocks
            # We assume anything with a Japanese character or full-width char belongs to J
            # Anything else belongs to E
            blocks = []
            current_block = ""
            current_is_j = None
            
            for char in vocab_text:
                if '\u3040' <= char <= '\u309F' or '\u30A0' <= char <= '\u30FF' or '\u4E00' <= char <= '\u9FAF' or char in '〜・「」『』、。！？':
                    is_j = True
                elif char.isalpha() and ord(char) < 128:
                    is_j = False
                elif char in ' \n\t/().,\'-?!+':
                    is_j = current_is_j if current_is_j is not None else False
                else:
                    is_j = current_is_j
                    
                if current_is_j is None:
                    current_is_j = is_j
                    
                if current_is_j == is_j or char in ' \n\t/().,\'-?!+':
                    current_block += char
                else:
                    if current_block.strip():
                        blocks.append(current_block.strip())
                    current_block = char
                    current_is_j = is_j
                    
            if current_block.strip():
                blocks.append(current_block.strip())
                
            for j in range(0, len(blocks) - 3, 4):
                vocabulary.append({
                    "word": blocks[j],
                    "meaning": blocks[j+1],
                    "example": blocks[j+2],
                    "translation": blocks[j+3]
                })

        # Extract Grammar
        grammar_match = re.search(r'2\. GRAMMAR POINTS.+?(?=3\. IMPORTANT SENTENCES)', body, re.DOTALL)
        if grammar_match:
            g_text = grammar_match.group(0)
            current_point = None
            for line in g_text.split('\n'):
                line = line.strip()
                if not line or 'GRAMMAR POINTS' in line:
                    continue
                
                if line.startswith('Structure:'):
                    if current_point: current_point['structure'] = line.replace('Structure:', '').strip()
                elif line.startswith('Meaning:'):
                    if current_point: current_point['meaning'] = line.replace('Meaning:', '').strip()
                elif '→' in line:
                    if current_point:
                        current_point['examples'].append(re.sub(r'^[①②③④⑤⑥⑦⑧⑨]\s*', '', line).strip())
                elif line and line[0] in '①②③④⑤⑥⑦⑧⑨':
                    if current_point: grammar.append(current_point)
                    current_point = {
                        "point": re.sub(r'^[①②③④⑤⑥⑦⑧⑨]\s*', '', line).strip(),
                        "structure": "",
                        "meaning": "",
                        "examples": []
                    }
                else:
                    if current_point:
                        if line.startswith('…'):
                            current_point['examples'].append(line.strip())
                        elif not current_point['examples']:
                            current_point['meaning'] += " " + line
                            current_point['meaning'] = current_point['meaning'].strip()
            
            if current_point:
                grammar.append(current_point)
                    
        # Extract Listening (Important Sentences)
        sent_match = re.search(r'3\. IMPORTANT SENTENCES.+?(?=(?:LESSON|📌|$))', body, re.DOTALL)
        if sent_match:
            s_text = sent_match.group(0)
            s_text = s_text.replace('Japanese (Kana)English Meaning', '')
            
            # It's also J -> E -> J -> E format, but only 2 columns: Kana and English Meaning
            blocks = []
            current_block = ""
            current_is_j = None
            
            for char in s_text:
                if '\u3040' <= char <= '\u309F' or '\u30A0' <= char <= '\u30FF' or '\u4E00' <= char <= '\u9FAF' or char in '〜・「」『』、。！？…':
                    is_j = True
                elif char.isalpha() and ord(char) < 128:
                    is_j = False
                elif char in ' \n\t/().,\'-?!+':
                    is_j = current_is_j if current_is_j is not None else False
                else:
                    is_j = current_is_j
                    
                if current_is_j is None:
                    current_is_j = is_j
                    
                if current_is_j == is_j or char in ' \n\t/().,\'-?!+':
                    current_block += char
                else:
                    if current_block.strip():
                        blocks.append(current_block.strip())
                    current_block = char
                    current_is_j = is_j
                    
            if current_block.strip():
                blocks.append(current_block.strip())
                
            for j in range(0, len(blocks) - 1, 2):
                listening.append({
                    "sentence": blocks[j],
                    "options": ["", "", blocks[j+1], ""], # Fake options for now
                    "answer": 2
                })
                
        # Fake Quiz
        quiz = []
        for v in vocabulary[:3]:
            quiz.append({
                "type": "vocab",
                "question": f"What is the meaning of {v['word']}?",
                "options": [v['meaning'], "Apple", "Car", "House"],
                "answer": 0
            })
            
        lessons.append({
            "id": lesson_id,
            "title": title,
            "topic": topic,
            "level": "N5",
            "vocabulary": vocabulary,
            "grammar": grammar,
            "listening": listening,
            "kanji": [],
            "quiz": quiz
        })

    with open('src/data/n5_lessons.json', 'w', encoding='utf-8') as out:
        json.dump({"lessons": lessons}, out, ensure_ascii=False, indent=2)
        
    print(f"Parsed {len(lessons)} lessons.")

if __name__ == '__main__':
    parse_n5()
