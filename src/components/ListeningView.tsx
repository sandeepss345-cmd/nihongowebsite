import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AudioSphere from '../three/AudioSphere'
import { Empty } from './Flashcards'

interface Props { lines: string[] | any[] }
type Speaker = 'A' | 'B' | null
type SegmentLang = 'ja' | 'en'

interface SpeechSegment {
  speaker: Speaker
  text: string
  lang: SegmentLang
}

const JA_RE = /[\u3040-\u30ff\u3400-\u9fff]/
const LETTER_KATAKANA: Record<string, string> = {
  A: 'エー', B: 'ビー', C: 'シー', D: 'ディー', E: 'イー', F: 'エフ', G: 'ジー', H: 'エイチ',
  I: 'アイ', J: 'ジェー', K: 'ケー', L: 'エル', M: 'エム', N: 'エヌ', O: 'オー', P: 'ピー',
  Q: 'キュー', R: 'アール', S: 'エス', T: 'ティー', U: 'ユー', V: 'ブイ', W: 'ダブリュー',
  X: 'エックス', Y: 'ワイ', Z: 'ゼット',
}

function inferGender(v: SpeechSynthesisVoice): 'male' | 'female' | 'unknown' {
  const s = `${v.name} ${v.voiceURI}`.toLowerCase()
  const maleHints = [
    'male', 'man', 'david', 'guy', 'mark', 'james', 'daniel', 'george', 'masculine',
    'takumi', 'ichiro', 'kazu', 'hide', 'masato'
  ]
  const femaleHints = [
    'female', 'woman', 'zira', 'hazel', 'susan', 'aria', 'emma', 'sophia', 'feminine',
    'haruka', 'nanami', 'sakura', 'yui', 'hana'
  ]
  if (maleHints.some(h => s.includes(h))) return 'male'
  if (femaleHints.some(h => s.includes(h))) return 'female'
  return 'unknown'
}

function pickRoleVoice(
  voices: SpeechSynthesisVoice[],
  langPrefix: string,
  preferredGender: 'male' | 'female',
  avoid?: SpeechSynthesisVoice | null
): SpeechSynthesisVoice | null {
  const pool = voices.filter(v => v.voiceURI !== avoid?.voiceURI)
  const langPool = pool.filter(v => v.lang.toLowerCase().startsWith(langPrefix))
  const langGender = langPool.find(v => inferGender(v) === preferredGender)
  if (langGender) return langGender
  const anyGender = pool.find(v => inferGender(v) === preferredGender)
  if (anyGender) return anyGender
  if (langPool.length) return langPool[0]
  return pool[0] ?? null
}

function acronymToKatakana(token: string): string {
  if (!/^[A-Za-z]{2,}$/.test(token)) return token
  return token
    .toUpperCase()
    .split('')
    .map(ch => LETTER_KATAKANA[ch] ?? ch)
    .join('')
}

function normalizeJapaneseLine(line: string): string {
  return line.replace(/\b[A-Za-z]{2,}\b/g, m => acronymToKatakana(m))
}

function splitByLanguage(text: string): { text: string; lang: SegmentLang }[] {
  const chunks: { text: string; lang: SegmentLang }[] = []
  let buf = ''
  let cur: SegmentLang = 'ja'
  const getLang = (ch: string): SegmentLang | null => {
    if (/[\u3040-\u30ff\u3400-\u9fff]/.test(ch)) return 'ja'
    if (/[A-Za-z]/.test(ch)) return 'en'
    return null
  }

  for (const ch of text) {
    const l = getLang(ch)
    if (!l) {
      buf += ch
      continue
    }
    if (!buf) {
      cur = l
      buf = ch
      continue
    }
    if (l === cur) {
      buf += ch
      continue
    }
    chunks.push({ text: buf.trim(), lang: cur })
    buf = ch
    cur = l
  }
  if (buf.trim()) chunks.push({ text: buf.trim(), lang: cur })
  return chunks.filter(c => c.text.length > 0)
}

function buildPlaybackSegments(raw: string, qNum: number): SpeechSegment[] {
  const out: SpeechSegment[] = []
  out.push({ speaker: null, lang: 'ja', text: '音声をよく聞いて、下の質問に答えてください。' })
  out.push({ speaker: null, lang: 'ja', text: `第${qNum}問です。` })

  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  let situation = ''

  for (const line of lines) {
    const sm = line.match(/^\((?:Situation|Scene)\s*:\s*(.+)\)$/i)
    if (sm) {
      situation = sm[1].trim()
      continue
    }
    const m = line.match(/^([AB])\s*:\s*(.+)$/i)
    const speaker: Speaker = m ? (m[1].toUpperCase() as Speaker) : null
    let content = m ? m[2].trim() : line
    if (JA_RE.test(content)) content = normalizeJapaneseLine(content)
    const chunks = splitByLanguage(content)
    if (!chunks.length) {
      out.push({ speaker, text: content, lang: JA_RE.test(content) ? 'ja' : 'en' })
      continue
    }
    for (const c of chunks) out.push({ speaker, text: c.text, lang: c.lang })
  }
  if (situation) {
    out.splice(2, 0, { speaker: null, lang: 'en', text: situation })
  }
  return out
}

export default function ListeningView({ lines }: Props) {
  const [speed, setSpeed] = useState(1)
  const [step, setStep] = useState<'listen' | 'answer' | 'result'>('listen')
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [chosen, setChosen] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [played, setPlayed] = useState(false)

  if (!lines.length) return <Empty msg="No listening content for this lesson." dark />

  const items = lines.map((l: any, i: number) => {
    if (typeof l === 'string') {
      return {
        sentence: l,
        question: `What did you hear in sentence ${i + 1}?`,
        options: [l, `Wrong option A`, `Wrong option B`, `Wrong option C`],
        answer: 0,
      }
    }
    return l
  })

  const item = items[idx]
  const total = items.length
  const pct = (idx / total) * 100
  const isDone = idx >= total

  function speak() {
    if (!window.speechSynthesis) return
    const synth = window.speechSynthesis
    synth.cancel()
    setPlayed(true)

    const rawSentence = String(item.sentence ?? '')
    const segments = buildPlaybackSegments(rawSentence, idx + 1)
    if (!segments.length) return

    const voices = synth.getVoices()
    const jaMale = pickRoleVoice(voices, 'ja', 'male')
    const jaFemale = pickRoleVoice(voices, 'ja', 'female', jaMale)
    const enMale = pickRoleVoice(voices, 'en', 'male')
    const enFemale = pickRoleVoice(voices, 'en', 'female', enMale)
    const jaDefault = pickRoleVoice(voices, 'ja', 'male') ?? voices[0] ?? null
    const enDefault = pickRoleVoice(voices, 'en', 'female') ?? voices[0] ?? null

    let iSeg = 0
    const speakNext = () => {
      if (iSeg >= segments.length) {
        setPlaying(false)
        return
      }
      const seg = segments[iSeg++]
      const u = new SpeechSynthesisUtterance(seg.text)
      u.rate = speed
      if (seg.lang === 'en') {
        const chosen = (
          seg.speaker === 'A' ? (enMale ?? enDefault) :
            seg.speaker === 'B' ? (enFemale ?? enDefault) :
              enDefault
        ) ?? undefined
        u.lang = chosen?.lang || 'en-US'
        u.voice = chosen
        u.pitch = 1
      } else {
        const chosen = (
          seg.speaker === 'A' ? (jaMale ?? jaDefault) :
            seg.speaker === 'B' ? (jaFemale ?? jaDefault) :
              jaDefault
        ) ?? undefined
        u.lang = chosen?.lang || 'ja-JP'
        u.voice = chosen
        u.pitch = 1
      }
      u.onstart = () => setPlaying(true)
      u.onend = speakNext
      u.onerror = speakNext
      synth.speak(u)
    }
    speakNext()
  }

  function selectAnswer(oi: number) {
    if (step !== 'answer') return
    setChosen(oi)
    if (oi === item.answer) setScore(s => s + 1)
    setTimeout(() => setStep('result'), 600)
  }

  function next() {
    setIdx(i => i + 1)
    setStep('listen')
    setChosen(null)
    setPlayed(false)
    setPlaying(false)
    window.speechSynthesis?.cancel()
  }

  function restart() {
    setIdx(0); setScore(0); setStep('listen')
    setChosen(null); setPlayed(false); setPlaying(false)
  }

  if (isDone) {
    const passed = score / total >= 0.7
    return (
      <div style={{ ...ls.wrap, position: 'relative', zIndex: 1 }}>
        <div style={ls.title}>聴解 · Listening Results</div>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180 }}
          style={{ ...ls.scoreBox, position: 'relative', zIndex: 2 }}
        >
          <div style={ls.scoreEmoji}>{passed ? '🎌' : '🌸'}</div>
          <h2 style={{ ...ls.scoreTitle, color: passed ? 'var(--sakura)' : 'var(--gold)' }}>
            {passed ? '素晴らしい！ Excellent!' : 'よく頑張りました！ Good effort!'}
          </h2>
          <div style={ls.scoreRow}>
            <span style={ls.scoreNum}>{score}</span>
            <span style={ls.scoreSep}>/</span>
            <span style={ls.scoreTotal}>{total}</span>
          </div>
          <p style={ls.scoreMsg}>You answered {score} out of {total} listening questions correctly.</p>
          <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            onClick={restart} className="btn-sweep-sm" style={{ flexDirection: 'column', gap: '2px' }}>
            <span>↺ TRY AGAIN</span>
            <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>もう一度</span>
          </motion.button>
        </motion.div>
      </div>
    )
  }

  return (
    <div style={{ ...ls.wrap, position: 'relative' }}>


      <div style={{ position: 'relative', zIndex: 2, ...ls.header }}>
        <div style={ls.title}>聴解 · Listening</div>
        <div style={ls.progress}>
          <motion.div style={ls.progressFill} animate={{ width: pct + '%' }} />
          <span style={ls.progressText}>{idx + 1}/{total}</span>
        </div>
      </div>

      {/* 3D Sphere */}
      <motion.div
        animate={{ opacity: playing ? 1 : 0.35, scale: playing ? 1 : 0.85 }}
        transition={{ duration: 0.6 }}
        style={{ ...ls.sphereWrap, position: 'relative', zIndex: 2 }}
      >
        <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%' }}>
          <AudioSphere active={playing} />
        </div>
        <AnimatePresence>
          {playing && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
              style={ls.nowPlaying}>
              <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.7, repeat: Infinity }}>🎵</motion.span>
              <span>Playing...</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Speed control */}
      <div style={{ ...ls.speedBar, position: 'relative', zIndex: 2 }}>
        <span style={ls.speedLabel}>速度 Speed</span>
        <span>🐢</span>
        <input type="range" min="0.5" max="2" step="0.1" value={speed}
          onChange={e => setSpeed(parseFloat(e.target.value))} style={ls.slider} />
        <span>🐇</span>
        <span style={ls.speedVal}>{speed.toFixed(1)}x</span>
      </div>

      {/* Main content */}
      <div style={{ position: 'relative', zIndex: 2 }}>
        <AnimatePresence mode="wait">
          {step === 'listen' && (
            <motion.div key="listen" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }} style={ls.listenCard}>
              <div style={ls.listenNum}>SENTENCE {String(idx + 1).padStart(2, '0')}</div>
              <div style={ls.listenInstruction}>Listen carefully, then answer the question below.</div>
              <div style={ls.sentenceBox}>
                {played ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={ls.sentence}>
                    {item.sentence}
                  </motion.div>
                ) : (
                  <div style={ls.sentenceMask}>Press Play to hear the sentence</div>
                )}
              </div>
              <div style={ls.listenActions}>
                <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.9 }}
                  onClick={speak}
                  className={playing ? 'btn-sweep-sm' : 'btn-sweep-ghost'}
                  style={{ minWidth: '120px', flexDirection: 'column', gap: '2px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {playing
                      ? <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.6, repeat: Infinity }}>🔊 PLAYING...</motion.span>
                      : '▶ PLAY'}
                  </div>
                  <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>再生</span>
                </motion.button>
                {played && !playing && (
                  <motion.button initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                    whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    onClick={() => setStep('answer')}
                    className="btn-sweep-sm"
                    style={{ flexDirection: 'column', gap: '2px' }}
                  >
                    <span>ANSWER THE QUESTION →</span>
                    <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>質問に答える</span>
                  </motion.button>
                )}
              </div>
            </motion.div>
          )}

          {step === 'answer' && (
            <motion.div key="answer" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.3 }} style={ls.answerCard}>
              <div style={ls.qLabel}>QUESTION</div>
              <div style={ls.question}>{item.question}</div>
              <div style={ls.options}>
                {item.options.map((opt: string, oi: number) => (
                  <motion.button key={oi} whileHover={{ x: 6 }} whileTap={{ scale: 0.98 }}
                    onClick={() => selectAnswer(oi)}
                    style={{
                      ...ls.option,
                      ...(chosen === oi ? (oi === item.answer ? ls.optOk : ls.optBad) : {}),
                    }}>
                    <span style={ls.optLetter}>{String.fromCharCode(65 + oi)}</span>
                    <span>{opt}</span>
                    {chosen === oi && oi === item.answer && <span style={{ marginLeft: 'auto' }}>✓</span>}
                    {chosen === oi && oi !== item.answer && <span style={{ marginLeft: 'auto' }}>✗</span>}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 'result' && (
            <motion.div key="result" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.35, type: 'spring', stiffness: 200 }} style={ls.resultCard}>
              <div style={ls.resultEmoji}>{chosen === item.answer ? '✓' : '✗'}</div>
              <div style={{ ...ls.resultLabel, color: chosen === item.answer ? 'var(--green)' : 'var(--red)' }}>
                {chosen === item.answer ? '正解！ Correct!' : '不正解 Incorrect'}
              </div>
              <div style={ls.correctAnswer}>
                <span style={ls.correctLabel}>Correct answer:</span>
                <span style={ls.correctText}>{item.options[item.answer]}</span>
              </div>
              <div style={ls.listenSentence}>{item.sentence}</div>
              <motion.button whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.96 }}
                onClick={next} className="btn-sweep-sm" style={{ width: '100%', justifyContent: 'center', flexDirection: 'column', gap: '2px' }}>
                <span>{idx + 1 < total ? `NEXT SENTENCE ${idx + 2}/${total} →` : 'SEE RESULTS 🎌'}</span>
                <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>{idx + 1 < total ? '次の文' : '結果を見る'}</span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

const ls: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' },
  title: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.3rem', fontWeight: 600, color: 'white' },
  progress: { position: 'relative', width: '160px', height: '26px', background: 'rgba(255,255,255,0.06)', borderRadius: '20px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  progressFill: { position: 'absolute', left: 0, top: 0, bottom: 0, background: 'linear-gradient(90deg, var(--sakura), var(--gold))', borderRadius: '20px' },
  progressText: { position: 'relative', fontSize: '0.72rem', color: 'rgba(255,255,255,0.7)', fontFamily: 'JetBrains Mono, monospace' },
  sphereWrap: { width: '100%', height: '240px', position: 'relative', borderRadius: '20px', overflow: 'hidden', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,92,138,0.12)', boxShadow: '0 10px 40px rgba(0,0,0,0.3)' },
  nowPlaying: { position: 'absolute', bottom: '1rem', left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgba(255,255,255,0.7)', fontSize: '0.78rem', background: 'rgba(0,0,0,0.4)', padding: '5px 16px', borderRadius: '20px', backdropFilter: 'blur(10px)', whiteSpace: 'nowrap' },
  speedBar: { display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,92,138,0.12)', borderRadius: '12px', padding: '0.75rem 1.25rem' },
  speedLabel: { fontSize: '0.6rem', letterSpacing: '2px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'nowrap' },
  slider: { flex: 1, cursor: 'pointer' },
  speedVal: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', color: 'var(--sakura)', fontWeight: 600, fontSize: '0.85rem', minWidth: '35px' },
  listenCard: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,92,138,0.12)', borderRadius: '16px', padding: '1.75rem' },
  listenNum: { fontSize: '0.58rem', letterSpacing: '3px', color: 'var(--gold)', textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace', marginBottom: '0.5rem' },
  listenInstruction: { fontSize: '0.88rem', color: 'rgba(255,255,255,0.45)', marginBottom: '1.25rem', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif' },
  sentenceBox: { background: 'rgba(0,0,0,0.2)', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem', minHeight: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.05)' },
  sentence: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '1.1rem', color: 'rgba(255,255,255,0.9)', textAlign: 'center', lineHeight: 1.6 },
  sentenceMask: { fontFamily: 'JetBrains Mono, monospace', fontSize: '0.78rem', color: 'rgba(255,255,255,0.18)', letterSpacing: '2px' },
  listenActions: { display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' },
  playBtn: { background: 'rgba(255,92,138,0.12)', border: '1px solid rgba(255,92,138,0.25)', color: 'var(--sakura)', padding: '12px 28px', borderRadius: '40px', cursor: 'pointer', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.95rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' },
  playBtnActive: { background: 'rgba(255,92,138,0.2)', boxShadow: '0 0 25px rgba(255,92,138,0.35)' },
  nextStepBtn: { background: 'var(--sakura)', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '40px', cursor: 'pointer', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.95rem', fontWeight: 500, boxShadow: '0 4px 20px rgba(255,92,138,0.35)' },
  answerCard: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,92,138,0.12)', borderRadius: '16px', padding: '1.75rem' },
  qLabel: { fontSize: '0.58rem', letterSpacing: '3px', color: 'var(--gold)', textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace', marginBottom: '0.5rem' },
  question: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.2rem', fontWeight: 600, color: 'rgba(255,255,255,0.9)', marginBottom: '1.25rem', lineHeight: 1.5 },
  options: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  option: { display: 'flex', alignItems: 'center', gap: '0.75rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', padding: '0.75rem 1rem', cursor: 'pointer', color: 'rgba(255,255,255,0.8)', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.92rem', textAlign: 'left', transition: 'all 0.2s' },
  optOk: { background: 'rgba(60,114,80,0.15)', border: '1px solid rgba(60,114,80,0.4)', color: '#7dcf9a' },
  optBad: { background: 'rgba(192,57,43,0.12)', border: '1px solid rgba(192,57,43,0.35)', color: '#ff7070' },
  optLetter: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1rem', fontWeight: 600, color: 'rgba(255,255,255,0.25)', minWidth: '20px' },
  resultCard: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,92,138,0.15)', borderRadius: '16px', padding: '2rem', textAlign: 'center' },
  resultEmoji: { fontSize: '3rem', marginBottom: '0.5rem' },
  resultLabel: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.6rem', fontWeight: 600, marginBottom: '1.25rem' },
  correctAnswer: { display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '1rem', padding: '0.875rem', background: 'rgba(255,255,255,0.04)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' },
  correctLabel: { fontSize: '0.58rem', letterSpacing: '2px', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace' },
  correctText: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '1rem', color: 'rgba(255,255,255,0.85)' },
  listenSentence: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.95rem', color: 'rgba(255,255,255,0.45)', marginBottom: '1.5rem', lineHeight: 1.6 },
  nextBtn: { background: 'var(--sakura)', color: 'white', border: 'none', padding: '12px 28px', borderRadius: '40px', cursor: 'pointer', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.95rem', fontWeight: 500, boxShadow: '0 4px 20px rgba(255,92,138,0.35)' },
  scoreBox: { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,92,138,0.15)', borderRadius: '20px', padding: '3rem 2rem', textAlign: 'center' },
  scoreEmoji: { fontSize: '4rem', marginBottom: '0.75rem' },
  scoreTitle: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.8rem', fontWeight: 600, marginBottom: '1.25rem' },
  scoreRow: { display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: '4px', marginBottom: '1rem' },
  scoreNum: { fontFamily: 'M PLUS U, sans-serif', fontSize: '4rem', fontWeight: 300, color: 'var(--sakura)', lineHeight: 1 },
  scoreSep: { fontFamily: 'M PLUS U, sans-serif', fontSize: '2rem', color: 'rgba(255,255,255,0.25)' },
  scoreTotal: { fontFamily: 'M PLUS U, sans-serif', fontSize: '2rem', color: 'rgba(255,255,255,0.25)' },
  scoreMsg: { fontSize: '0.88rem', color: 'rgba(255,255,255,0.4)', marginBottom: '1.5rem', lineHeight: 1.6 },
  retryBtn: { background: 'rgba(255,92,138,0.12)', border: '1px solid rgba(255,92,138,0.3)', color: 'var(--sakura)', padding: '10px 28px', borderRadius: '40px', cursor: 'pointer', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.9rem', fontWeight: 500 },
}
