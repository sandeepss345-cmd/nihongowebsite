import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { QuizQuestion, QuizSections } from '../types'
import { Empty } from './Flashcards'
import { useAppStore } from '../store/appStore'
import IllustratedIcon from './IllustratedIcon'
import type { IllustratedIconName } from './IllustratedIcon'

/* ── Static Assets ── */
const SHRINE_BG_DARK = `data:image/svg+xml;utf8,<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="%23140a1b"/><stop offset="100%" stop-color="%232b132c"/></linearGradient></defs><rect width="800" height="400" fill="url(%23sky)"/><circle cx="400" cy="180" r="100" fill="%23e85d75" opacity="0.15"/><g fill="%23d44059" opacity="0.4"><rect x="340" y="220" width="16" height="140"/><rect x="444" y="220" width="16" height="140"/><path d="M310 240 Q400 220 490 240 L490 220 Q400 200 310 220 Z"/><rect x="320" y="195" width="160" height="15" rx="4"/></g><g fill="%230c0410" opacity="0.7"><path d="M0 400 L180 320 L300 360 L400 300 L500 350 L640 290 L800 380 L800 400 Z"/></g></svg>`
const SHRINE_BG_LIGHT = `data:image/svg+xml;utf8,<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="%23f7edda"/><stop offset="100%" stop-color="%23efe3ce"/></linearGradient></defs><rect width="800" height="400" fill="url(%23sky)"/><circle cx="400" cy="180" r="100" fill="%23d4708a" opacity="0.08"/><g fill="%23d4708a" opacity="0.15"><rect x="340" y="220" width="16" height="140"/><rect x="444" y="220" width="16" height="140"/><path d="M310 240 Q400 220 490 240 L490 220 Q400 200 310 220 Z"/><rect x="320" y="195" width="160" height="15" rx="4"/></g><g fill="%23e4d4ba" opacity="0.5"><path d="M0 400 L180 320 L300 360 L400 300 L500 350 L640 290 L800 380 L800 400 Z"/></g></svg>`

const JP_NUMBERS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十']

const CATEGORY_MAP: Record<keyof QuizSections, { jp: string; icon: IllustratedIconName }> = {
  vocabulary: { jp: '語彙', icon: 'vocab' },
  grammar: { jp: '文法', icon: 'grammar' },
  reading: { jp: '読解', icon: 'reading' },
  listening: { jp: '聴解', icon: 'listening' },
}

const CONFETTI_COLORS = ['#ff5c8a', '#ffd700', '#7dcf9a', '#60b0ff', '#ff8c50', '#c060ff', '#ff4060', '#40ffb0']

/* ── Config ── */
const TIMER_DURATION = 15 // seconds
const AUTO_ADVANCE_MS = 2000
const MAX_HEARTS = 5
const XP_PER_CORRECT = 12

/* ── Types ── */
interface Props {
  quiz: QuizQuestion[] | QuizSections
  level: string
  lessonId: number
  onDone: (xp: number) => void
  dark?: boolean
}

type AnswerResult = 'correct' | 'wrong' | null

const QUIZ_PARTS: { key: keyof QuizSections; label: string }[] = [
  { key: 'vocabulary', label: 'Vocabulary' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'reading', label: 'Reading' },
  { key: 'listening', label: 'Listening' },
]

function normalizeQuiz(quiz: QuizQuestion[] | QuizSections): QuizSections {
  if (Array.isArray(quiz)) {
    return { vocabulary: quiz, grammar: [], reading: [], listening: [] }
  }
  return {
    vocabulary: quiz.vocabulary ?? [],
    grammar: quiz.grammar ?? [],
    reading: quiz.reading ?? [],
    listening: quiz.listening ?? [],
  }
}

/* ── Helper: Rank ── */
function getRank(pct: number): { jp: string; en: string } {
  if (pct >= 100) return { jp: '天才', en: 'Genius' }
  if (pct >= 85) return { jp: '師匠', en: 'Master' }
  if (pct >= 70) return { jp: '弟子', en: 'Disciple' }
  return { jp: '見習い', en: 'Apprentice' }
}

function getStars(pct: number): number {
  if (pct >= 85) return 3
  if (pct >= 70) return 2
  if (pct >= 60) return 1
  return 0
}

function getMultiplier(streak: number): number {
  if (streak >= 10) return 3
  if (streak >= 5) return 2
  if (streak >= 3) return 1.5
  return 1
}

function getTimeBonus(elapsed: number): number {
  if (elapsed <= 3) return 3
  if (elapsed <= 5) return 2
  if (elapsed <= 8) return 1.5
  return 1
}

/* ══════════════════════════════════════════════════════════════
   QUIZ VIEW — Gamified Experience
   ══════════════════════════════════════════════════════════════ */
export default function QuizView({ quiz, level, lessonId, onDone, dark = true }: Props) {
  const sections = normalizeQuiz(quiz)
  const availableParts = QUIZ_PARTS.filter(p => sections[p.key].length > 0)
  const initialPart = availableParts[0]?.key ?? 'vocabulary'

  // Core state
  const [part, setPart] = useState<keyof QuizSections>(initialPart)
  const [qIdx, setQIdx] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [done, setDone] = useState(false)
  const [xpEarned, setXpEarned] = useState(0)

  // Gamification state
  const [streak, setStreak] = useState(0)
  const [maxStreak, setMaxStreak] = useState(0)
  const [hearts, setHearts] = useState(MAX_HEARTS)
  const [heartsEnabled] = useState(false) // Toggle for hearts mode
  const [gameOver, setGameOver] = useState(false)
  const [shake, setShake] = useState(false)
  const [showBurst, setShowBurst] = useState(false)
  const [showWrongFlash, setShowWrongFlash] = useState(false)
  const [floatingXP, setFloatingXP] = useState<{ id: number; amount: number; x: number; y: number } | null>(null)
  const [answers, setAnswers] = useState<AnswerResult[]>([])
  const [totalXPAccumulated, setTotalXPAccumulated] = useState(0)
  const [timeTaken, setTimeTaken] = useState(0)

  // Timer
  const [timerPct, setTimerPct] = useState(100)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef(Date.now())
  const totalTimeRef = useRef(0)
  const floatIdRef = useRef(0)

  // Auto-advance
  const autoAdvanceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // App store
  const { presentation, advancePresentation, setQuizIdx } = useAppStore()

  // Sync quiz index
  useEffect(() => { setQuizIdx(qIdx) }, [qIdx, setQuizIdx])

  const currentQuiz = sections[part] ?? []
  const q = currentQuiz[qIdx]
  const total = currentQuiz.length
  const isCorrect = confirmed && chosen === q?.answer

  // AI guided quiz walkthrough
  const isAIGuiding = presentation.active && presentation.type === 'quiz'
  const currentHint = isAIGuiding ? presentation.items[presentation.currentIndex]?.explanation : null

  useEffect(() => {
    if (!isAIGuiding || !presentation.items.length) return
    const targetQIdx = Number(presentation.items[presentation.currentIndex]?.id)
    if (!isNaN(targetQIdx) && targetQIdx !== qIdx) {
      setQIdx(targetQIdx)
      setChosen(null)
      setConfirmed(false)
    }
  }, [presentation.currentIndex, isAIGuiding])

  useEffect(() => {
    if (!isAIGuiding) return
    const timer = setTimeout(() => advancePresentation(), 8000)
    return () => clearTimeout(timer)
  }, [presentation.currentIndex, isAIGuiding])

  /* ── Timer Logic ── */
  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)

      timerRef.current = null
    }
  }, [])

  const startTimer = useCallback(() => {
    stopTimer()
    startTimeRef.current = Date.now()
    setTimerPct(100)

    timerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000
      const remaining = Math.max(0, 1 - elapsed / TIMER_DURATION)
      setTimerPct(remaining * 100)
      if (remaining <= 0) {
        stopTimer()
        // Time's up — auto-confirm with wrong if nothing chosen, or confirm current
        // We handle this by triggering confirm
      }
    }, 50)
  }, [stopTimer])

  // Start timer on new question
  useEffect(() => {
    if (!confirmed && !done && !gameOver && q) {
      startTimer()
    }
    return () => stopTimer()
  }, [qIdx, part, done, gameOver])

  // Cleanup
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (autoAdvanceRef.current) clearTimeout(autoAdvanceRef.current)
    }
  }, [])

  /* ── Empty Guards ── */
  if (!currentQuiz.length && !availableParts.length) return <Empty msg="No quiz for this lesson." />
  if (!currentQuiz.length) return <Empty msg={`No ${part} quiz for this lesson.`} />
  if (!q) return <Empty msg="Loading question..." />

  /* ── Actions ── */
  function switchPart(nextPart: keyof QuizSections) {
    if (part === nextPart) return
    setPart(nextPart)
    resetQuiz()
  }

  function resetQuiz() {
    setQIdx(0); setChosen(null); setConfirmed(false)
    setDone(false); setXpEarned(0)
    setStreak(0); setMaxStreak(0); setHearts(MAX_HEARTS)
    setGameOver(false); setShake(false); setShowBurst(false)
    setShowWrongFlash(false); setFloatingXP(null)
    setAnswers([]); setTotalXPAccumulated(0)
    setTimeTaken(0); totalTimeRef.current = 0
  }

  function select(oi: number) {
    if (confirmed || gameOver) return
    setChosen(oi)
  }

  function confirm() {
    if (chosen === null || confirmed || gameOver) return
    stopTimer()

    const elapsed = (Date.now() - startTimeRef.current) / 1000
    totalTimeRef.current += elapsed
    setConfirmed(true)

    const correct = chosen === q.answer
    const newAnswers = [...answers]
    newAnswers[qIdx] = correct ? 'correct' : 'wrong'
    setAnswers(newAnswers)

    if (correct) {
      const newStreak = streak + 1
      setStreak(newStreak)
      setMaxStreak(m => Math.max(m, newStreak))

      // Calculate XP with multiplier + time bonus
      const mult = getMultiplier(newStreak)
      const timeBonus = getTimeBonus(elapsed)
      const xp = Math.round(XP_PER_CORRECT * mult * timeBonus)

      setTotalXPAccumulated(t => t + xp)
      setShowBurst(true)
      setTimeout(() => setShowBurst(false), 800)

      // Floating XP
      floatIdRef.current += 1
      setFloatingXP({ id: floatIdRef.current, amount: xp, x: 50, y: 30 })
      setTimeout(() => setFloatingXP(null), 1100)
    } else {
      setStreak(0)
      setShake(true)
      setShowWrongFlash(true)
      setTimeout(() => setShake(false), 500)
      setTimeout(() => setShowWrongFlash(false), 600)

      if (heartsEnabled) {
        const newHearts = hearts - 1
        setHearts(newHearts)
        if (newHearts <= 0) {
          setGameOver(true)
          return
        }
      }
    }

    // Auto-advance
    autoAdvanceRef.current = setTimeout(() => {
      advanceToNext()
    }, AUTO_ADVANCE_MS)
  }

  function advanceToNext() {
    if (autoAdvanceRef.current) {
      clearTimeout(autoAdvanceRef.current)
      autoAdvanceRef.current = null
    }
    if (qIdx + 1 >= total) {
      finishQuiz()
    } else {
      setQIdx(i => i + 1)
      setChosen(null)
      setConfirmed(false)
    }
  }

  async function finishQuiz() {
    const currentScore = answers.filter(a => a === 'correct').length
    let xp = totalXPAccumulated
    try {
      const r = await fetch('/api/quiz/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level, lesson_id: lessonId, score: currentScore, total }),
      })
      const d = await r.json()
      xp = d.xp_earned ?? xp
    } catch {}
    setXpEarned(xp)
    setTimeTaken(Math.round(totalTimeRef.current))
    setDone(true)
    if (currentScore / total >= 0.6) onDone(xp)
  }

  function skipAutoAdvance() {
    if (autoAdvanceRef.current) {
      clearTimeout(autoAdvanceRef.current)
      autoAdvanceRef.current = null
    }
    advanceToNext()
  }

  function retry() {
    resetQuiz()
  }

  const mult = getMultiplier(streak)
  const styles = getStyles(dark)

  /* ══════════════════════ GAME OVER SCREEN ══════════════════════ */
  if (gameOver) {
    return (
      <div style={styles.wrap}>
        <motion.div
          className="quiz-game-over"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          style={styles.resultBox}
        >
          <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>💔</div>
          <h2 style={{ ...styles.resultTitle, color: '#ff4060' }}>ゲームオーバー</h2>
          <p style={{ ...styles.resultMsg, marginBottom: '0.5rem' }}>Game Over — No hearts remaining</p>
          <div style={styles.statsRow}>
            <div style={styles.statBlock}>
              <div style={{ ...styles.statVal, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <IllustratedIcon lucide="BarChart2" size={14} />
                <span>{answers.filter(a => a === 'correct').length}/{total}</span>
              </div>
              <div style={styles.statLabel}>Score</div>
            </div>
            <div style={styles.statDiv} />
            <div style={styles.statBlock}>
              <div style={{ ...styles.statVal, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <IllustratedIcon name="flame" size={14} />
                <span>{maxStreak}</span>
              </div>
              <div style={styles.statLabel}>Best Streak</div>
            </div>
          </div>
          <motion.button whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.96 }}
            onClick={retry} className="btn-sweep-sm" style={{ flexDirection: 'column', gap: '2px', marginTop: '1.5rem' }}>
            <span>TRY AGAIN</span>
            <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>もう一度</span>
          </motion.button>
        </motion.div>
      </div>
    )
  }

  /* ══════════════════════ RESULTS SCREEN ══════════════════════ */
  if (done) {
    const finalCorrect = answers.filter(a => a === 'correct').length
    const finalPct = Math.round((finalCorrect / total) * 100)
    const passed = finalCorrect / total >= 0.6
    const stars = getStars(finalPct)
    const rank = getRank(finalPct)
    const strokeOffset = 283 - (283 * finalPct / 100)

    return (
      <div style={styles.wrap}>
        <div style={styles.title}>試験 · Quiz Results</div>
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 18 }}
          style={styles.resultBox}
        >
          {/* Confetti for pass */}
          {passed && [...Array(20)].map((_, i) => (
            <div key={i}
              className="quiz-confetti-piece"
              style={{
                left: `${3 + (i * 4.5)}%`,
                top: '-5%',
                background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDuration: `${1.2 + Math.random() * 1.5}s`,
                animationDelay: `${i * 0.05}s`,
                borderRadius: i % 3 === 0 ? '50%' : '2px',
                width: i % 2 === 0 ? '8px' : '6px',
                height: i % 2 === 0 ? '8px' : '10px',
              }}
            />
          ))}

          {/* Score Ring */}
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: '1rem' }}>
            <svg width="140" height="140" className="quiz-score-ring">
              <circle cx="70" cy="70" r="45" className="quiz-score-ring-track" />
              <circle cx="70" cy="70" r="45" className="quiz-score-ring-fill"
                style={{ '--target-offset': strokeOffset, strokeDashoffset: strokeOffset } as any}
              />
            </svg>
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5, type: 'spring' }}
              style={{
                position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                transform: 'rotate(0deg)' // counter the svg rotation
              }}
            >
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: '2rem', fontWeight: 700, color: passed ? 'var(--sakura)' : 'var(--text-mid)' }}>
                {finalPct}%
              </span>
            </motion.div>
          </div>

          {/* Stars */}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginBottom: '1rem' }}>
            {[1, 2, 3].map(s => (
              <span key={s}
                className={`quiz-star ${s <= stars ? '' : 'empty'}`}
                style={s <= stars ? { animationDelay: `${0.8 + s * 0.2}s` } : {}}
              ><IllustratedIcon name="star" size={28} active={s <= stars} glow={s <= stars} /></span>
            ))}
          </div>

          {/* Title */}
          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            style={{ ...styles.resultTitle, color: passed ? 'var(--sakura-dark)' : 'var(--text-mid)' }}
          >
            {passed ? '合格！ Passed!' : '不合格 Failed'}
          </motion.h2>

          {/* Rank Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6, type: 'spring' }}
            className="quiz-rank-badge"
            style={{ marginBottom: '1.5rem' }}
          >
            <span className="quiz-rank-jp">{rank.jp}</span>
            <span className="quiz-rank-en">{rank.en}</span>
          </motion.div>

          {/* Stats Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '0.75rem', marginBottom: '1.5rem', width: '100%' }}>
            {[
              { icon: <IllustratedIcon name="target" size={28} glow />, val: `${finalCorrect}/${total}`, label: 'Score', delay: 0.7 },
              { icon: <IllustratedIcon name="flame" size={28} glow />, val: `${maxStreak}`, label: 'Best Streak', delay: 0.8 },
              { icon: <IllustratedIcon name="timer" size={28} glow />, val: `${timeTaken}s`, label: 'Time', delay: 0.9 },
              ...(passed ? [{ icon: <IllustratedIcon name="zap" size={28} glow />, val: `${xpEarned}`, label: 'XP Earned', delay: 1.0 }] : []),
            ].map(stat => (
              <div key={stat.label} className="quiz-stat-card" style={{ animationDelay: `${stat.delay}s` }}>
                <div style={{ fontSize: '1.3rem', marginBottom: '0.3rem' }}>{stat.icon}</div>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-main)' }}>{stat.val}</div>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.55rem', letterSpacing: '2px', color: 'var(--text-light)', textTransform: 'uppercase', marginTop: '0.2rem' }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Message */}
          <p style={styles.resultMsg}>
            {passed
              ? finalPct === 100 ? '完璧！ Perfect score! You are truly a master!' : 'Next lesson unlocked! Keep going.'
              : `Need ${Math.ceil(total * 0.6)}/${total} correct (60%) to pass.`}
          </p>

          {!passed && (
            <motion.button whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.96 }}
              onClick={retry} className="btn-sweep-sm" style={{ flexDirection: 'column', gap: '2px' }}>
              <span>TRY AGAIN</span>
              <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>もう一度</span>
            </motion.button>
          )}
        </motion.div>
      </div>
    )
  }

  /* ══════════════════════ QUIZ SCREEN ══════════════════════ */
  const timerUrgent = timerPct < 25

  return (
    <div style={styles.wrap}>
      {/* Streak edge glow */}
      {streak >= 5 && (
        <div className="quiz-edge-glow" style={{
          background: streak >= 10
            ? 'linear-gradient(135deg, rgba(255,215,0,0.15), transparent 40%, transparent 60%, rgba(255,107,50,0.15))'
            : 'linear-gradient(135deg, rgba(255,92,138,0.1), transparent 40%, transparent 60%, rgba(255,107,50,0.1))',
          borderRadius: '32px',
        }} />
      )}

      {/* Header */}
      <div style={styles.header}>
        <div style={styles.title}>試験 · Quiz</div>
        <div style={styles.meta}>
          {/* Hearts */}
          {heartsEnabled && (
            <div className="quiz-hearts">
              {[...Array(MAX_HEARTS)].map((_, i) => (
                <span key={i} className={`quiz-heart ${i >= hearts ? 'lost' : ''}`}>
                  {i < hearts 
                    ? <IllustratedIcon name="heart" size={18} glow /> 
                    : <IllustratedIcon name="heartCrack" size={18} />}
                </span>
              ))}
            </div>
          )}

          {/* Streak Badge */}
          <AnimatePresence>
            {streak >= 2 && (
              <motion.div
                key={`streak-${streak}`}
                initial={{ scale: 0, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0, opacity: 0 }}
                className={`quiz-streak-badge ${streak >= 10 ? 'mega' : ''}`}
              >
                {streak >= 10 
                  ? <IllustratedIcon name="zap" size={16} /> 
                  : <IllustratedIcon name="flame" size={16} />} 
                <span style={{ marginLeft: '4px' }}>{streak}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Multiplier */}
          <AnimatePresence>
            {mult > 1 && (
              <motion.div
                key={`mult-${mult}`}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className={`quiz-multiplier ${mult >= 3 ? 'x3' : mult >= 2 ? 'x2' : 'x15'}`}
              >
                {mult}×
              </motion.div>
            )}
          </AnimatePresence>

          <div style={styles.qCounter}>{qIdx + 1}/{total}</div>
        </div>
      </div>

      {/* Quiz parts */}
      {availableParts.length > 1 && (
        <div style={styles.partRow}>
          {availableParts.map(p => (
            <motion.button
              key={p.key}
              animate={{ scale: part === p.key ? 1.04 : 1 }}
              whileHover={{ scale: part === p.key ? 1.04 : 1.02, y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => switchPart(p.key)}
              style={{
                ...styles.partBtn,
                ...(part === p.key ? styles.partBtnActive : {}),
              }}
            >
              {p.label}
              <span style={{
                ...styles.partCount,
                ...(part === p.key ? styles.partCountActive : {})
              }}>{sections[p.key].length}</span>
            </motion.button>
          ))}
        </div>
      )}

      {/* Segmented Progress Track */}
      <div className="quiz-seg-track">
        {currentQuiz.map((_, i) => (
          <div key={i} className={`quiz-seg-dot ${
            answers[i] === 'correct' ? 'correct' :
            answers[i] === 'wrong' ? 'wrong' :
            i === qIdx ? 'current' : ''
          }`} />
        ))}
      </div>

      {/* Timer Bar */}
      <div className="quiz-timer-track" style={{ marginTop: '0.5rem' }}>
        <div
          className={`quiz-timer-fill ${timerUrgent ? 'urgent' : ''}`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* Question card */}
      <AnimatePresence mode="wait">
        <motion.div key={`${part}-${qIdx}`}
          initial={{ opacity: 0, scale: 0.85, y: 30, rotateX: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: -20 }}
          transition={{ duration: 0.45, type: 'spring', stiffness: 220, damping: 22 }}
          style={styles.qCard}
        >
          {/* Correct burst overlay */}
          {showBurst && <div className="quiz-correct-burst" />}
          {/* Wrong flash overlay */}
          {showWrongFlash && <div className="quiz-wrong-flash" />}

          {/* Floating XP */}
          <AnimatePresence>
            {floatingXP && (
              <motion.div
                key={floatingXP.id}
                className="quiz-xp-float"
                style={{ top: '20%', right: '10%' }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: -40 }}
                exit={{ opacity: 0 }}
              >
                +{floatingXP.amount} XP
              </motion.div>
            )}
          </AnimatePresence>

          {/* Question meta row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem', position: 'relative', zIndex: 1 }}>
            <span style={styles.qNum}>問{JP_NUMBERS[qIdx] ?? qIdx + 1}</span>
            <span className="quiz-category-badge">
              <IllustratedIcon name={CATEGORY_MAP[part]?.icon} size={14} style={{ marginRight: '4px' }} /> {CATEGORY_MAP[part]?.jp}
            </span>
          </div>

          <div style={styles.qText}>{q.question}</div>

          {/* AI Guide hint overlay */}
          <AnimatePresence>
            {currentHint && (
              <motion.div
                key={`hint-${presentation.currentIndex}`}
                initial={{ opacity: 0, y: -10, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                style={styles.aiHint}
              >
                <span style={styles.aiHintIcon}>
                  <IllustratedIcon name="bot" size={20} />
                </span>
                <span style={styles.aiHintLabel}>AI GUIDE</span>
                <span style={styles.aiHintText}>{currentHint}</span>
                <motion.div
                  style={styles.aiHintProgress}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 8, ease: 'linear' }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Options */}
          <div style={styles.options}>
            {q.options.map((opt, oi) => {
              const isChosen = chosen === oi
              const isCorrectOpt = confirmed && oi === q.answer
              const isWrong = confirmed && isChosen && oi !== q.answer
              const isDimmed = confirmed && !isCorrectOpt && !isWrong

              return (
                <motion.button key={oi}
                  animate={isWrong && shake ? { x: [-10, 10, -8, 8, -4, 4, 0] } : {}}
                  transition={{ duration: 0.4 }}
                  whileHover={!confirmed ? { x: 8, scale: 1.01 } : {}}
                  whileTap={!confirmed ? { scale: 0.98 } : {}}
                  onClick={() => select(oi)}
                  style={{
                    ...styles.opt,
                    ...(isCorrectOpt ? styles.optOk : isWrong ? styles.optBad : isChosen ? styles.optChosen : {}),
                    opacity: isDimmed ? 0.3 : 1,
                    cursor: confirmed ? 'default' : 'pointer',
                  }}
                >
                  <span style={styles.optLetter}>{String.fromCharCode(65 + oi)}</span>
                  <span style={{ flex: 1 }}>{opt}</span>
                  <AnimatePresence>
                    {isCorrectOpt && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1.3 }}
                        transition={{ type: 'spring', stiffness: 300 }} style={styles.checkmark}>✓</motion.span>
                    )}
                    {isWrong && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} style={styles.crossmark}>✗</motion.span>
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
              ...styles.feedback,
              background: isCorrect
                ? (dark ? 'rgba(60,114,80,0.12)' : 'rgba(60,114,80,0.1)')
                : (dark ? 'rgba(192,57,43,0.1)' : 'rgba(192,57,43,0.08)'),
              borderColor: isCorrect
                ? (dark ? 'rgba(60,114,80,0.35)' : 'rgba(60,114,80,0.3)')
                : (dark ? 'rgba(192,57,43,0.3)' : 'rgba(192,57,43,0.25)'),
            }}>
            <span style={{ fontSize: '1.2rem', display: 'flex' }}>
              {isCorrect 
                ? <IllustratedIcon name="check" size={22} /> 
                : <IllustratedIcon name="lightbulb" size={22} />}
            </span>
            <span style={{ color: isCorrect ? (dark ? '#7dcf9a' : '#3c7250') : (dark ? '#ff9999' : '#a63232'), fontWeight: 500, fontSize: '0.9rem' }}>
              {isCorrect
                ? `Correct! +${floatingXP?.amount ?? XP_PER_CORRECT} XP ${mult > 1 ? `(${mult}× combo!)` : ''}`
                : `The answer was: ${q.options[q.answer]}`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Auto-advance bar + Actions */}
      <div style={styles.actions}>
        {confirmed && (
          <div style={{ position: 'relative', marginBottom: '0.25rem' }}>
            <div className="quiz-auto-advance-bar" key={`advance-${qIdx}`} />
          </div>
        )}

        {!confirmed ? (
          <motion.button whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}
            onClick={confirm}
            className="btn-sweep"
            style={{ opacity: chosen === null ? 0.5 : 1, width: '100%', justifyContent: 'center', letterSpacing: '0.5px', flexDirection: 'column', gap: '2px' }}>
            <span>CONFIRM ANSWER</span>
            <span style={{ fontSize: '0.85rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>確認</span>
          </motion.button>
        ) : (
          <motion.button whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}
            onClick={skipAutoAdvance}
            className="btn-sweep"
            style={{ width: '100%', justifyContent: 'center', letterSpacing: '0.5px', flexDirection: 'column', gap: '2px' }}>
            <span>{qIdx + 1 < total ? `NEXT QUESTION ${qIdx + 2}/${total} →` : 'SEE RESULTS'}</span>
            <span style={{ fontSize: '0.85rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>{qIdx + 1 < total ? '次の問題' : '結果を見る'}</span>
          </motion.button>
        )}
      </div>
    </div>
  )
}

/* ══════════════════════ STYLES ══════════════════════ */
function getStyles(dark: boolean): Record<string, React.CSSProperties> {
  const bg = dark ? SHRINE_BG_DARK : SHRINE_BG_LIGHT
  return {
    wrap: {
      display: 'flex', flexDirection: 'column', gap: '1rem',
      background: dark
        ? `url('${bg}') center/cover no-repeat`
        : `url('${bg}') center/cover no-repeat`,
      padding: '2.5rem', borderRadius: '32px', position: 'relative', overflow: 'hidden',
      boxShadow: dark ? 'inset 0 0 100px rgba(0,0,0,0.4)' : 'inset 0 0 80px rgba(166,120,50,0.06)',
    },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 2, flexWrap: 'wrap', gap: '0.5rem' },
    title: { fontFamily: 'Inter, sans-serif', fontSize: '1.3rem', fontWeight: 600, color: dark ? 'white' : '#2f1f14' },
    meta: { display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' },
    partRow: { display: 'flex', flexWrap: 'wrap', gap: '0.8rem', position: 'relative', zIndex: 2, marginBottom: '1.25rem' },
    partBtn: {
      display: 'inline-flex', alignItems: 'center', gap: '0.6rem',
      padding: '10px 16px', borderRadius: '999px', minHeight: '38px',
      border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(166,120,50,0.2)',
      background: dark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.6)',
      color: dark ? 'rgba(255,255,255,0.85)' : '#52371e',
      fontFamily: 'Inter, "Noto Serif JP", sans-serif',
      fontSize: '14px', fontWeight: 500,
      cursor: 'pointer', backdropFilter: 'blur(10px)',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      boxShadow: dark ? '0 4px 12px rgba(0,0,0,0.1)' : '0 4px 12px rgba(166,120,50,0.08)',
    },
    partBtnActive: {
      background: dark
        ? 'linear-gradient(135deg, rgba(255,92,138,0.15) 0%, rgba(255,92,138,0.05) 100%)'
        : 'linear-gradient(135deg, rgba(212,112,138,0.15) 0%, rgba(212,112,138,0.05) 100%)',
      border: dark ? '1px solid rgba(255,92,138,0.4)' : '1px solid rgba(212,112,138,0.4)',
      color: 'var(--sakura)',
      boxShadow: dark
        ? '0 4px 16px rgba(255,92,138,0.2), inset 0 0 12px rgba(255,92,138,0.1)'
        : '0 4px 16px rgba(212,112,138,0.15), inset 0 0 12px rgba(212,112,138,0.06)',
    },
    partCount: {
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      background: dark ? 'rgba(255,255,255,0.1)' : 'rgba(166,120,50,0.1)',
      borderRadius: '12px', padding: '2px 8px',
      fontFamily: 'JetBrains Mono, monospace', fontSize: '11px', fontWeight: 600,
      color: dark ? 'rgba(255,255,255,0.85)' : '#52371e', marginLeft: '4px',
      transition: 'all 0.3s ease',
    },
    partCountActive: {
      background: dark ? 'rgba(255,92,138,0.2)' : 'rgba(212,112,138,0.15)',
      color: 'var(--sakura)',
    },
    qCounter: { fontFamily: 'Inter, sans-serif', fontSize: '0.85rem', fontWeight: 700, color: 'var(--sakura)' },
    qCard: {
      background: dark ? 'rgba(26,14,20,0.65)' : 'rgba(255,255,255,0.75)',
      backdropFilter: 'blur(16px)',
      border: dark ? '1px solid rgba(255,92,138,0.2)' : '1px solid rgba(212,112,138,0.2)',
      borderRadius: '22px',
      padding: '2.5rem',
      boxShadow: dark ? '0 20px 40px rgba(0,0,0,0.5)' : '0 20px 40px rgba(166,120,50,0.12)',
      position: 'relative', overflow: 'hidden', zIndex: 2,
    },
    qNum: { fontSize: '0.7rem', letterSpacing: '2px', color: 'var(--sakura)', fontFamily: '"Noto Serif JP", serif', fontWeight: 600, position: 'relative', zIndex: 1 },
    qText: { fontFamily: 'Inter, sans-serif', fontSize: '1.25rem', fontWeight: 600, color: dark ? '#f8f4f6' : '#2f1f14', marginBottom: '1.5rem', lineHeight: 1.55, position: 'relative', zIndex: 1 },
    options: { display: 'flex', flexDirection: 'column', gap: '0.6rem', position: 'relative', zIndex: 1 },
    opt: {
      display: 'flex', alignItems: 'center', gap: '0.875rem',
      background: dark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.65)',
      border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(166,120,50,0.15)',
      borderRadius: '14px',
      padding: '0.85rem 1.2rem', color: dark ? '#eae0e4' : '#3a2214',
      fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.92rem', textAlign: 'left',
      transition: 'all 0.2s', boxShadow: dark ? '0 2px 8px rgba(0,0,0,0.03)' : '0 2px 8px rgba(166,120,50,0.06)',
    },
    optChosen: {
      background: dark ? 'rgba(255,92,138,0.15)' : 'rgba(212,112,138,0.1)',
      border: dark ? '1px solid rgba(255,92,138,0.5)' : '1px solid rgba(212,112,138,0.5)',
      color: 'var(--sakura)',
    },
    optOk: {
      background: dark ? 'rgba(60,114,80,0.2)' : 'rgba(60,114,80,0.1)',
      border: dark ? '1px solid rgba(60,114,80,0.6)' : '1px solid rgba(60,114,80,0.4)',
      color: dark ? '#7dcf9a' : '#3c7250',
      boxShadow: dark ? '0 0 20px rgba(60,114,80,0.2)' : '0 0 15px rgba(60,114,80,0.1)',
    },
    optBad: {
      background: dark ? 'rgba(166,50,50,0.15)' : 'rgba(166,50,50,0.08)',
      border: dark ? '1px solid rgba(166,50,50,0.5)' : '1px solid rgba(166,50,50,0.35)',
      color: dark ? '#ff9999' : '#a63232',
    },
    optLetter: { fontFamily: 'Inter, sans-serif', fontSize: '1.1rem', fontWeight: 600, color: dark ? 'rgba(255,255,255,0.4)' : 'rgba(26,14,6,0.35)', minWidth: '22px' },
    checkmark: { fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontWeight: 700, color: dark ? 'var(--green)' : '#3c7250', fontSize: '1.2rem' },
    crossmark: { fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontWeight: 700, color: dark ? '#ff9999' : '#a63232', fontSize: '1.2rem' },
    feedback: { display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1.25rem', borderRadius: '14px', border: '1px solid' },
    actions: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
    resultBox: { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '24px', padding: '2.5rem', textAlign: 'center', position: 'relative', overflow: 'hidden', boxShadow: 'var(--shadow-float)' },
    resultTitle: { fontFamily: 'Inter, sans-serif', fontSize: '2.2rem', fontWeight: 600, marginBottom: '1rem' },
    resultMsg: { fontSize: '0.88rem', color: 'var(--text-mid)', marginBottom: '1.5rem', lineHeight: 1.7 },
    statsRow: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1.5rem', padding: '0.875rem 1.5rem', background: 'var(--bg-base)', borderRadius: '40px', border: '1px solid var(--border)', marginBottom: '1.25rem', flexWrap: 'wrap' },
    statBlock: { textAlign: 'center' },
    statVal: { fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '2px' },
    statLabel: { fontSize: '0.55rem', letterSpacing: '2px', color: 'var(--text-light)', textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace' },
    statDiv: { width: '1px', height: '30px', background: 'var(--border)' },
    aiHint: {
      position: 'relative', zIndex: 2,
      display: 'flex', flexDirection: 'column' as const, gap: '0.35rem',
      background: dark
        ? 'linear-gradient(135deg, rgba(100,60,140,0.28), rgba(255,92,138,0.14))'
        : 'linear-gradient(135deg, rgba(100,60,140,0.1), rgba(212,112,138,0.08))',
      border: dark ? '1px solid rgba(180,120,255,0.35)' : '1px solid rgba(140,90,200,0.25)',
      borderRadius: '14px', padding: '0.9rem 1.1rem', marginBottom: '1rem',
      backdropFilter: 'blur(10px)', overflow: 'hidden',
      boxShadow: dark ? '0 4px 24px rgba(130,60,200,0.18)' : '0 4px 24px rgba(130,60,200,0.08)',
    },
    aiHintIcon: { fontSize: '1.2rem', lineHeight: 1 },
    aiHintLabel: {
      fontFamily: 'JetBrains Mono, monospace', fontSize: '0.56rem', letterSpacing: '2.5px',
      textTransform: 'uppercase' as const, color: dark ? 'rgba(200,160,255,0.85)' : 'rgba(100,60,160,0.8)', fontWeight: 700,
    },
    aiHintText: {
      fontFamily: 'Inter, sans-serif', fontSize: '0.88rem',
      color: dark ? 'rgba(245,235,255,0.92)' : 'rgba(40,20,60,0.9)',
      lineHeight: 1.55, fontWeight: 400,
    },
    aiHintProgress: {
      position: 'absolute' as const, bottom: 0, left: 0, height: '2px',
      width: '100%', transformOrigin: 'left',
      background: 'linear-gradient(90deg, rgba(180,120,255,0.8), rgba(255,92,138,0.6))',
      borderRadius: '0 0 14px 14px',
    },
  }
}
