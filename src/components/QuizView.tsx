import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { QuizQuestion, QuizSections } from '../types'
import { Empty } from './Flashcards'

const SHRINE_BG = `data:image/svg+xml;utf8,<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="%23140a1b"/><stop offset="100%" stop-color="%232b132c"/></linearGradient></defs><rect width="800" height="400" fill="url(%23sky)"/><circle cx="400" cy="180" r="100" fill="%23e85d75" opacity="0.15"/><g fill="%23d44059" opacity="0.4"><rect x="340" y="220" width="16" height="140"/><rect x="444" y="220" width="16" height="140"/><path d="M310 240 Q400 220 490 240 L490 220 Q400 200 310 220 Z"/><rect x="320" y="195" width="160" height="15" rx="4"/></g><g fill="%230c0410" opacity="0.7"><path d="M0 400 L180 320 L300 360 L400 300 L500 350 L640 290 L800 380 L800 400 Z"/></g></svg>`;

interface Props {
  quiz: QuizQuestion[] | QuizSections
  level: string
  lessonId: number
  onDone: (xp: number) => void
}

const QUIZ_PARTS: { key: keyof QuizSections; label: string }[] = [
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'reading', label: 'Reading' },
  { key: 'listening', label: 'Listening' },
]

function normalizeQuiz(quiz: QuizQuestion[] | QuizSections): QuizSections {
  if (Array.isArray(quiz)) {
    return {
      vocabulary: quiz,
      grammar: [],
      reading: [],
      listening: [],
    }
  }
  return {
    vocabulary: quiz.vocabulary ?? [],
    grammar: quiz.grammar ?? [],
    reading: quiz.reading ?? [],
    listening: quiz.listening ?? [],
  }
}

export default function QuizView({ quiz, level, lessonId, onDone }: Props) {
  const sections = normalizeQuiz(quiz)
  const availableParts = QUIZ_PARTS.filter(p => sections[p.key].length > 0)
  const initialPart = availableParts[0]?.key ?? 'vocabulary'
  const [part, setPart] = useState<keyof QuizSections>(initialPart)
  const [qIdx, setQIdx] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const [xpEarned, setXpEarned] = useState(0)
  const [shake, setShake] = useState(false)
  const [streak, setStreak] = useState(0)
  const [maxStreak, setMaxStreak] = useState(0)
  const [showBurst, setShowBurst] = useState(false)

  const currentQuiz = sections[part] ?? []
  if (!currentQuiz.length && !availableParts.length) return <Empty msg="No quiz for this lesson." />
  if (!currentQuiz.length) return <Empty msg={`No ${part} quiz for this lesson.`} />

  const q = currentQuiz[qIdx]
  const total = currentQuiz.length
  const pct = (qIdx / total) * 100
  const correct = confirmed && chosen === q.answer

  function switchPart(nextPart: keyof QuizSections) {
    if (part === nextPart) return
    setPart(nextPart)
    setQIdx(0)
    setChosen(null)
    setConfirmed(false)
    setScore(0)
    setDone(false)
    setXpEarned(0)
    setStreak(0)
    setMaxStreak(0)
    setShowBurst(false)
  }

  function select(oi: number) {
    if (confirmed) return
    setChosen(oi)
  }

  function confirm() {
    if (chosen === null || confirmed) return
    setConfirmed(true)
    const isCorrect = chosen === q.answer
    if (isCorrect) {
      setScore(s => s + 1)
      setStreak(s => { const n = s + 1; setMaxStreak(m => Math.max(m, n)); return n })
      setShowBurst(true)
      setTimeout(() => setShowBurst(false), 800)
    } else {
      setShake(true)
      setStreak(0)
      setTimeout(() => setShake(false), 500)
    }
  }

  async function next() {
    if (qIdx + 1 >= total) {
      const finalScore = score
      let xp = finalScore * 12
      try {
        const r = await fetch('/api/quiz/submit', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ level, lesson_id: lessonId, score: finalScore, total }),
        })
        const d = await r.json()
        xp = d.xp_earned ?? xp
      } catch {}
      setXpEarned(xp)
      setDone(true)
      if (finalScore / total >= 0.6) onDone(xp)
    } else {
      setQIdx(i => i + 1)
      setChosen(null)
      setConfirmed(false)
    }
  }

  function retry() {
    setQIdx(0); setChosen(null); setConfirmed(false)
    setScore(0); setDone(false); setXpEarned(0)
    setStreak(0); setMaxStreak(0)
  }

  // Done screen
  if (done) {
    const finalScore = score
    const passed = finalScore / total >= 0.6
    return (
      <div style={s.wrap}>
        <div style={s.title}>試験 · Quiz Results</div>
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 18 }}
          style={s.resultBox}
        >
          {/* Celebration particles */}
          {passed && [...Array(16)].map((_, i) => (
            <motion.div key={i}
              style={{ ...s.confetti, left: `${5 + i * 6}%`, background: i % 2 === 0 ? 'var(--sakura)' : 'var(--gold)' }}
              initial={{ y: 0, opacity: 1, scale: 1 }}
              animate={{ y: -120, opacity: 0, scale: 0.3, x: (i % 2 === 0 ? 30 : -30), rotate: 360 }}
              transition={{ duration: 1.5, delay: i * 0.06, ease: 'easeOut' }}
            />
          ))}

          <motion.div style={s.resultEmoji}
            animate={passed ? { rotate: [0, -12, 12, -12, 12, 0], scale: [1, 1.4, 1] } : { scale: [1, 0.9, 1] }}
            transition={{ duration: 0.8 }}>
            {passed ? '🌸' : '🍂'}
          </motion.div>

          <h2 style={{ ...s.resultTitle, color: passed ? 'var(--sakura-dark)' : 'var(--text-mid)' }}>
            {passed ? '合格！ Passed!' : '不合格 Failed'}
          </h2>

          <div style={s.scoreCircle}>
            <motion.span style={s.scoreNum}
              initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3, type: 'spring' }}>
              {finalScore}
            </motion.span>
            <span style={s.scoreSep}>/</span>
            <span style={s.scoreTotal}>{total}</span>
          </div>

          <div style={s.statsRow}>
            <div style={s.statBlock}>
              <div style={s.statVal}>🔥 {maxStreak}</div>
              <div style={s.statLabel}>Max Streak</div>
            </div>
            <div style={s.statDiv} />
            <div style={s.statBlock}>
              <div style={s.statVal}>📊 {Math.round(finalScore / total * 100)}%</div>
              <div style={s.statLabel}>Accuracy</div>
            </div>
            {passed && <>
              <div style={s.statDiv} />
              <div style={s.statBlock}>
                <div style={{ ...s.statVal, color: 'var(--gold)' }}>⚡ {xpEarned}</div>
                <div style={s.statLabel}>XP Earned</div>
              </div>
            </>}
          </div>

          <p style={s.resultMsg}>
            {passed
              ? '🔓 Next lesson unlocked! Keep going 🌸'
              : `Need ${Math.ceil(total * 0.6)}/${total} correct (60%) to pass.`}
          </p>

          {!passed && (
            <motion.button whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.96 }}
              onClick={retry} className="btn-sweep-sm" style={{ flexDirection: 'column', gap: '2px' }}>
              <span>TRY AGAIN</span>
              <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>もう一度</span>
            </motion.button>
          )}
        </motion.div>
      </div>
    )
  }

  return (
    <div style={s.wrap}>
      {/* Header */}
      <div style={s.header}>
        <div style={s.title}>試験 · Quiz</div>
        <div style={s.meta}>
          {streak >= 2 && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} style={s.streakBadge}>
              🔥 {streak}
            </motion.div>
          )}
          <div style={s.qCounter}>{qIdx + 1}/{total}</div>
        </div>
      </div>

      {/* Quiz parts */}
      {availableParts.length > 1 && (
        <div style={s.partRow}>
          {availableParts.map(p => (
            <motion.button
              key={p.key}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => switchPart(p.key)}
              style={{
                ...s.partBtn,
                ...(part === p.key ? s.partBtnActive : {}),
              }}
            >
              {p.label}
              <span style={s.partCount}>{sections[p.key].length}</span>
            </motion.button>
          ))}
        </div>
      )}

      {/* Progress */}
      <div style={s.track}>
        <motion.div style={s.trackFill} animate={{ width: pct + '%' }} transition={{ duration: 0.4 }} />
      </div>

      {/* Question card */}
      <AnimatePresence mode="wait">
        <motion.div key={qIdx}
          initial={{ opacity: 0, scale: 0.8, y: 30, rotateX: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -20 }}
          transition={{ duration: 0.5, type: 'spring', stiffness: 200, damping: 20 }}
          style={s.qCard}
        >
          {/* Burst effect */}
          {showBurst && (
            <motion.div
              style={s.burstOverlay}
              initial={{ opacity: 0.5, scale: 0.5 }}
              animate={{ opacity: 0, scale: 2 }}
              transition={{ duration: 0.6 }}
            />
          )}

          <div style={s.qNum}>問 {String(qIdx + 1).padStart(2, '0')}</div>
          <div style={s.qText}>{q.question}</div>

          <div style={s.options}>
            {q.options.map((opt, oi) => {
              const isChosen = chosen === oi
              const isCorrect = confirmed && oi === q.answer
              const isWrong = confirmed && isChosen && oi !== q.answer
              const isDimmed = confirmed && !isCorrect && !isWrong

              return (
                <motion.button key={oi}
                  animate={isWrong && shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
                  transition={{ duration: 0.4 }}
                  whileHover={!confirmed ? { x: 8, scale: 1.01 } : {}}
                  whileTap={!confirmed ? { scale: 0.98 } : {}}
                  onClick={() => select(oi)}
                  style={{
                    ...s.opt,
                    ...(isCorrect ? s.optOk : isWrong ? s.optBad : isChosen ? s.optChosen : {}),
                    opacity: isDimmed ? 0.3 : 1,
                    cursor: confirmed ? 'default' : 'pointer',
                  }}
                >
                  <span style={s.optLetter}>{String.fromCharCode(65 + oi)}</span>
                  <span style={{ flex: 1 }}>{opt}</span>
                  <AnimatePresence>
                    {isCorrect && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1.3 }}
                        transition={{ type: 'spring', stiffness: 300 }} style={s.checkmark}>✓</motion.span>
                    )}
                    {isWrong && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} style={s.crossmark}>✗</motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              )
            })}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Feedback */}
      <AnimatePresence>
        {confirmed && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            style={{
              ...s.feedback,
              background: correct ? 'rgba(60,114,80,0.12)' : 'rgba(192,57,43,0.1)',
              borderColor: correct ? 'rgba(60,114,80,0.35)' : 'rgba(192,57,43,0.3)',
            }}>
            <span style={{ fontSize: '1.2rem' }}>{correct ? '🎌' : '💡'}</span>
            <span style={{ color: correct ? '#7dcf9a' : '#ff9999', fontWeight: 500, fontSize: '0.9rem' }}>
              {correct ? `Correct! +12 XP` : `The answer was: ${q.options[q.answer]}`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action */}
      <div style={s.actions}>
        {!confirmed ? (
          <motion.button whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}
            onClick={confirm}
            className="btn-sweep"
            style={{ opacity: chosen === null ? 0.5 : 1, width: '100%', justifyContent: 'center', letterSpacing: '0.5px', flexDirection: 'column', gap: '2px' }}>
            <span>CONFIRM ANSWER</span>
            <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>確認</span>
          </motion.button>
        ) : (
          <motion.button whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}
            onClick={next}
            className="btn-sweep"
            style={{ width: '100%', justifyContent: 'center', letterSpacing: '0.5px', flexDirection: 'column', gap: '2px' }}>
            <span>{qIdx + 1 < total ? `NEXT QUESTION ${qIdx + 2}/${total} →` : 'SEE RESULTS 🌸'}</span>
            <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>{qIdx + 1 < total ? '次の問題' : '結果を見る'}</span>
          </motion.button>
        )}
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { 
    display: 'flex', flexDirection: 'column', gap: '1rem',
    background: `url('${SHRINE_BG}') center/cover no-repeat`,
    padding: '2.5rem', borderRadius: '32px', position: 'relative', overflow: 'hidden',
    boxShadow: 'inset 0 0 100px rgba(0,0,0,0.4)',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2 },
  title: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.3rem', fontWeight: 600, color: 'white' },
  meta: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  partRow: { display: 'flex', flexWrap: 'wrap', gap: '0.5rem', position: 'relative', zIndex: 2 },
  partBtn: {
    display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
    padding: '0.45rem 0.85rem', borderRadius: '999px',
    border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(255,255,255,0.04)',
    color: '#f0e8ec', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.78rem',
    cursor: 'pointer',
  },
  partBtnActive: {
    background: 'rgba(255,92,138,0.2)',
    border: '1px solid rgba(255,92,138,0.5)',
    color: 'var(--sakura)',
  },
  partCount: {
    fontFamily: 'JetBrains Mono, monospace', fontSize: '0.68rem',
    color: 'rgba(255,255,255,0.75)',
  },
  streakBadge: { background: 'rgba(255,107,50,0.12)', border: '1px solid rgba(255,107,50,0.3)', color: '#ff8c50', padding: '3px 10px', borderRadius: '20px', fontSize: '0.78rem', fontFamily: 'JetBrains Mono, monospace', fontWeight: 600 },
  qCounter: { fontFamily: 'Orbitron, sans-serif', fontSize: '0.85rem', fontWeight: 700, color: 'var(--sakura)' },
  track: { height: '5px', background: 'rgba(255,255,255,0.08)', borderRadius: '5px', overflow: 'hidden', position: 'relative', zIndex: 2 },
  trackFill: { height: '100%', background: 'linear-gradient(90deg, var(--sakura), var(--gold))', borderRadius: '5px', boxShadow: '0 0 12px var(--sakura-glow)' },
  qCard: { 
    background: 'rgba(26,14,20,0.65)', backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255,92,138,0.2)', borderRadius: '22px', 
    padding: '2.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.5)', 
    position: 'relative', overflow: 'hidden', zIndex: 2 
  },
  burstOverlay: { position: 'absolute', inset: 0, background: 'radial-gradient(circle at center, rgba(60,114,80,0.3), transparent 70%)', pointerEvents: 'none', zIndex: 0 },
  qNum: { fontSize: '0.58rem', letterSpacing: '3px', color: 'var(--sakura)', textTransform: 'uppercase' as const, marginBottom: '0.6rem', fontFamily: 'JetBrains Mono, monospace', position: 'relative', zIndex: 1 },
  qText: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.25rem', fontWeight: 600, color: '#f8f4f6', marginBottom: '1.5rem', lineHeight: 1.55, position: 'relative', zIndex: 1 },
  options: { display: 'flex', flexDirection: 'column', gap: '0.6rem', position: 'relative', zIndex: 1 },
  opt: {
    display: 'flex', alignItems: 'center', gap: '0.875rem',
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px',
    padding: '0.85rem 1.2rem', color: '#eae0e4',
    fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.92rem', textAlign: 'left',
    transition: 'all 0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
  },
  optChosen: { background: 'rgba(255,92,138,0.15)', border: '1px solid rgba(255,92,138,0.5)', color: 'var(--sakura)' },
  optOk: { background: 'rgba(60,114,80,0.2)', border: '1px solid rgba(60,114,80,0.6)', color: '#7dcf9a', boxShadow: '0 0 20px rgba(60,114,80,0.2)' },
  optBad: { background: 'rgba(166,50,50,0.15)', border: '1px solid rgba(166,50,50,0.5)', color: '#ff9999' },
  optLetter: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.1rem', fontWeight: 600, color: 'rgba(255,255,255,0.4)', minWidth: '22px' },
  checkmark: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontWeight: 700, color: 'var(--green)', fontSize: '1.2rem' },
  crossmark: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontWeight: 700, color: '#ff9999', fontSize: '1.2rem' },
  feedback: { display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1.25rem', borderRadius: '14px', border: '1px solid' },
  actions: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  confirmBtn: { width: '100%', padding: '1.15rem', background: '#e8dbdf', color: '#1a0e14', border: 'none', borderRadius: '16px', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '1rem', fontWeight: 600, cursor: 'pointer', boxShadow: '0 8px 30px rgba(26,14,6,0.25)', letterSpacing: '0.5px', transition: 'opacity 0.2s' },
  nextBtn: { width: '100%', padding: '1.15rem', background: 'linear-gradient(135deg, var(--sakura), var(--sakura-dark))', color: 'white', border: 'none', borderRadius: '16px', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '1rem', fontWeight: 500, cursor: 'pointer', boxShadow: '0 8px 30px rgba(212,112,138,0.3)', letterSpacing: '0.5px' },
  resultBox: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '24px', padding: '2.5rem', textAlign: 'center', position: 'relative', overflow: 'hidden', boxShadow: 'var(--shadow-float)' },
  confetti: { position: 'absolute', top: '8%', width: '8px', height: '8px', borderRadius: '50%', pointerEvents: 'none' },
  resultEmoji: { fontSize: '4.5rem', display: 'block', marginBottom: '0.75rem' },
  resultTitle: { fontFamily: 'M PLUS U, sans-serif', fontSize: '2.2rem', fontWeight: 600, marginBottom: '1.25rem' },
  scoreCircle: { display: 'inline-flex', alignItems: 'baseline', gap: '4px', padding: '0.5rem 2rem', background: 'var(--bg-base)', borderRadius: '50px', border: '1px solid var(--border)', marginBottom: '1.5rem' },
  scoreNum: { fontFamily: 'M PLUS U, sans-serif', fontSize: '4rem', fontWeight: 300, color: 'var(--sakura-dark)', lineHeight: 1 },
  scoreSep: { fontFamily: 'M PLUS U, sans-serif', fontSize: '2rem', color: 'var(--text-light)' },
  scoreTotal: { fontFamily: 'M PLUS U, sans-serif', fontSize: '2rem', color: 'var(--text-light)' },
  statsRow: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.5rem', padding: '0.875rem 1.5rem', background: 'var(--bg-base)', borderRadius: '40px', border: '1px solid var(--border)', marginBottom: '1.25rem', flexWrap: 'wrap' },
  statBlock: { textAlign: 'center' },
  statVal: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '2px' },
  statLabel: { fontSize: '0.55rem', letterSpacing: '2px', color: 'var(--text-light)', textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace' },
  statDiv: { width: '1px', height: '30px', background: 'var(--border)' },
  resultMsg: { fontSize: '0.88rem', color: 'var(--text-mid)', marginBottom: '1.5rem', lineHeight: 1.7 },
  retryBtn: { padding: '10px 30px', background: 'var(--bg-base)', border: '1px solid var(--border-sakura)', color: 'var(--sakura-dark)', borderRadius: '40px', cursor: 'pointer', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.9rem', fontWeight: 500 },
}
