import { useState, useEffect, useCallback, useRef, memo, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ThemeToggle from '../components/ThemeToggle'
import type { Lesson } from '../types'
import { lessonDisplayName } from '../utils/lessonDisplay'
import IllustratedIcon from '../components/IllustratedIcon'

interface Props {
  isDark: boolean
  onThemeToggle: () => void
  level: string
  lessons: Lesson[]
  totalXP: number
  onBack: () => void
  onOpen: (id: number) => void
  petalsOn: boolean
}

export default function LessonMap({ isDark, onThemeToggle, level, lessons, totalXP, onBack, onOpen, petalsOn }: Props) {
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let timeoutId: number

    const handleScroll = () => {
      if (container) {
        container.classList.add('is-scrolling')
      }
      clearTimeout(timeoutId)
      timeoutId = window.setTimeout(() => {
        if (container) {
          container.classList.remove('is-scrolling')
        }
      }, 150)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      clearTimeout(timeoutId)
    }
  }, [])

  const completedCount = lessons.filter(l => l.status === 'completed').length
  const progress = lessons.length ? (completedCount / lessons.length) * 100 : 0

  const handleSelect = useCallback((id: number) => {
    setSelectedId(id)
    setTimeout(() => {
      onOpen(id)
    }, 550)
  }, [onOpen])

  // Find current active lesson
  const currentActiveLesson = lessons.find(l => l.status === 'unlocked')
    || lessons.find(l => l.status === 'locked')
    || lessons[lessons.length - 1]
    || null

  const currentVocabCount = currentActiveLesson?.vocabulary?.length || 0
  const currentKanjiCount = currentActiveLesson?.kanji?.length || 0
  const currentGrammarCount = currentActiveLesson?.grammar?.length || 0
  const currentEstTime = Math.round(currentVocabCount * 1.2 + currentKanjiCount * 2 + currentGrammarCount * 3 + 5)
  const currentXpReward = currentVocabCount * 5 + currentKanjiCount * 10 + currentGrammarCount * 15

  // Roadmap layout
  const rowHeight = 175
  const containerHeight = lessons.length * rowHeight + 140

  // Node positions
  const nodes = useMemo(() => lessons.map((lesson, i) => {
    const isEven = i % 2 === 0
    const offset = isMobile ? 0 : 160
    const x = isEven ? 430 - offset : 430 + offset
    const y = i * rowHeight + 120
    return { lesson, x, y }
  }), [lessons, isMobile, rowHeight])

  // SVG path
  let pathD = ''
  if (nodes.length > 0) {
    pathD = `M ${nodes[0].x} ${nodes[0].y}`
    for (let i = 1; i < nodes.length; i++) {
      const p = nodes[i - 1]
      const c = nodes[i]
      if (isMobile) {
        pathD += ` L ${c.x} ${c.y}`
      } else {
        const midY = (p.y + c.y) / 2
        pathD += ` C ${p.x} ${midY} ${c.x} ${midY} ${c.x} ${c.y}`
      }
    }
  }

  return (
    <motion.div
      ref={containerRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="lessonmap-v2"
    >
      {/* Floating sakura petals */}
      {petalsOn && Array.from({ length: 10 }).map((_, i) => (
        <div key={`petal-${i}`} className="sakura-petal-v2" />
      ))}

      {/* Atmospheric fog */}
      <div className="v2-fog-top" />
      <div className="v2-fog-bottom" />

      {/* Cinematic overlay during selection */}
      <AnimatePresence>
        {selectedId !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: 'fixed',
              inset: 0,
              background: '#000',
              zIndex: 30,
              pointerEvents: 'none',
            }}
          />
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="v2-header">
        <div className="v2-header-left">
          <motion.button
            whileHover={{ x: -4 }}
            whileTap={{ scale: 0.96 }}
            onClick={onBack}
            className="btn-sweep-sm"
            style={{
              padding: '6px 16px',
              fontFamily: "'Inter, sans-serif'",
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '1.5px',
              display: 'flex',
              flexDirection: 'column',
              gap: '1px',
              alignItems: 'center',
            }}
          >
            <span>← LEVELS</span>
            <span style={{ fontSize: '0.6rem', opacity: 0.6, letterSpacing: '1px', fontWeight: 400, fontFamily: "'Noto Serif JP', serif" }}>レベル</span>
          </motion.button>
          <span className="v2-level-badge">{level.toUpperCase()}</span>
        </div>
        <div className="v2-header-right">
          <div className="v2-xp-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <IllustratedIcon name="xp" size={14} />
            <span>{totalXP} XP</span>
          </div>
          <ThemeToggle isDark={isDark} onToggle={onThemeToggle} />
        </div>
      </div>

      {/* Progress bar */}
      <div className="v2-progress-wrap">
        <div className="v2-progress-info">
          <span className="v2-progress-label">Mission Progress · 進捗状況</span>
          <span className="v2-progress-pct">{Math.round(progress)}%</span>
        </div>
        <div className="v2-progress-track">
          <motion.div
            className="v2-progress-fill"
            initial={{ width: 0 }}
            animate={{ width: progress + '%' }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <span className="v2-progress-sub">{completedCount}/{lessons.length} missions completed · {lessons.length - completedCount} remaining</span>
      </div>

      {/* Hero Continue Card */}
      {currentActiveLesson && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="v2-hero-container"
        >
          <div className="v2-hero-card">
            <div className="v2-hero-content">
              <div className="v2-hero-badge-row">
                <span className="v2-hero-continue-badge">CONTINUE MISSION</span>
                <span className="v2-hero-lesson-num">
                  LESSON {String(currentActiveLesson.lessonNumber ?? currentActiveLesson.id).padStart(2, '0')}
                </span>
              </div>

              <h2 className="v2-hero-title">
                {currentActiveLesson.topic}
              </h2>

              <div className="v2-hero-topic">
                {lessonDisplayName(currentActiveLesson)}
              </div>

              <div className="v2-hero-stats">
                <div className="v2-hero-stat" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IllustratedIcon name="vocab" size={18} />
                  <span className="v2-hero-stat-label">Vocab</span>
                  <strong className="v2-hero-stat-val">{currentVocabCount}</strong>
                </div>
                <div className="v2-hero-stat" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IllustratedIcon name="kanji" size={18} />
                  <span className="v2-hero-stat-label">Kanji</span>
                  <strong className="v2-hero-stat-val">{currentKanjiCount}</strong>
                </div>
                <div className="v2-hero-stat" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <IllustratedIcon name="grammar" size={18} />
                  <span className="v2-hero-stat-label">Grammar</span>
                  <strong className="v2-hero-stat-val">{currentGrammarCount}</strong>
                </div>
              </div>
            </div>

            <div className="v2-hero-action">
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => handleSelect(currentActiveLesson.id)}
                className="btn-sweep"
                style={{ width: '100%', maxWidth: '240px', padding: '0.85rem 1.8rem', fontSize: '0.95rem' }}
              >
                START MISSION
              </motion.button>
              <div className="v2-hero-meta" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <IllustratedIcon name="timer" size={14} />
                <span>{currentEstTime} mins</span>
                <span style={{ opacity: 0.3 }}>|</span>
                <IllustratedIcon name="xp" size={14} />
                <span className="v2-hero-xp">+{currentXpReward} XP</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Roadmap */}
      <div className="v2-roadmap" style={{ height: `${containerHeight}px` }}>
        {/* SVG Road Path */}
        {lessons.length > 0 && (
          <svg
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }}
            viewBox={`0 0 860 ${containerHeight}`}
            width="100%"
            height="100%"
          >
            <defs>
              <linearGradient id="v2-road-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="var(--sakura)" />
                <stop offset="50%" stopColor="var(--sakura-dark)" />
                <stop offset="100%" stopColor="var(--gold)" />
              </linearGradient>
            </defs>

            {/* Background road */}
            <path d={pathD} className="v2-road-bg" />

            {/* Main animated road */}
            <path
              d={pathD}
              className="v2-road-main"
              stroke="url(#v2-road-grad)"
            />
          </svg>
        )}

        {/* Node dots on the path */}
        {nodes.map(({ lesson, x, y }) => {
          const completed = lesson.status === 'completed'
          const locked = lesson.status === 'locked'
          const isActive = !locked && !completed
          return (
            <div
              key={`dot-${lesson.id}`}
              className={`v2-node-dot ${completed ? 'v2-node-dot--completed' : isActive ? 'v2-node-dot--active' : 'v2-node-dot--locked'}`}
              style={{
                left: `${(x / 860) * 100}%`,
                top: `${y}px`,
              }}
            />
          )
        })}

        {/* Lesson Cards */}
        {nodes.map(({ lesson, y }, i) => (
          <MissionCard
            key={`card-${lesson.id}`}
            lesson={lesson}
            index={i}
            isMobile={isMobile}
            y={y}
            level={level}
            selectedId={selectedId}
            onSelect={handleSelect}
          />
        ))}
      </div>
    </motion.div>
  )
}

function indexToLeftOffset(idx: number): string {
  return idx % 2 === 0 ? '28%' : '72%'
}

/* ───────────────────────────────────────────
   Mission Card — Premium Futuristic Panel
   ─────────────────────────────────────────── */
interface MissionCardProps {
  lesson: Lesson
  index: number
  isMobile: boolean
  y: number
  level: string
  selectedId: number | null
  onSelect: (id: number) => void
}

const MissionCard = memo(function MissionCard({ lesson, index, isMobile, y, level, selectedId, onSelect }: MissionCardProps) {
  const [hovered, setHovered] = useState(false)
  const cardRef = useRef<HTMLButtonElement>(null)
  const locked = lesson.status === 'locked'
  const completed = lesson.status === 'completed'
  const isActive = !locked && !completed
  const name = lessonDisplayName(lesson)
  const num = lesson.lessonNumber ?? lesson.id

  const vocabCount = lesson.vocabulary?.length || 0
  const kanjiCount = lesson.kanji?.length || 0
  const grammarCount = lesson.grammar?.length || 0
  const estTime = Math.round(vocabCount * 1.2 + kanjiCount * 2 + grammarCount * 3 + 5)
  const xpReward = vocabCount * 5 + kanjiCount * 10 + grammarCount * 15

  // Completion percentage
  const completionPct = completed ? 100 : isActive ? 0 : 0

  // 3D tilt
  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (locked || isMobile || !cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const mouseX = e.clientX - rect.left - rect.width / 2
    const mouseY = e.clientY - rect.top - rect.height / 2
    const rY = (mouseX / (rect.width / 2)) * 6
    const rX = -(mouseY / (rect.height / 2)) * 6
    cardRef.current.style.setProperty('--rx', `${rX}deg`)
    cardRef.current.style.setProperty('--ry', `${rY}deg`)
  }

  const handleMouseLeave = () => {
    setHovered(false)
    if (cardRef.current) {
      cardRef.current.style.setProperty('--rx', '0deg')
      cardRef.current.style.setProperty('--ry', '0deg')
    }
  }

  // Status label and class
  const statusLabel = completed ? 'MASTERED' : isActive ? 'STUDYING' : 'LOCKED'
  const statusClass = completed ? 'v2-status-pill--mastered' : isActive ? 'v2-status-pill--studying' : 'v2-status-pill--locked'

  // Scale logic
  const baseScale = isActive ? 1.08 : 1
  const hoverScale = isActive ? 1.12 : 1.04
  const currentScale = selectedId === null
    ? (hovered ? hoverScale : baseScale)
    : selectedId === lesson.id ? 1.15 : 0.92

  // Progress ring calculation
  const radius = 11
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (completionPct / 100) * circumference

  // Card state class
  const stateClass = completed ? 'v2-card-wrapper--completed' : isActive ? 'v2-card-wrapper--active' : locked ? 'v2-card-wrapper--locked' : ''

  return (
    <div
      className={`v2-card-wrapper ${stateClass}`}
      style={{
        left: isMobile ? '50%' : indexToLeftOffset(index),
        top: y,
        width: isMobile ? '300px' : '350px',
        zIndex: selectedId === lesson.id ? 31 : hovered ? 10 : 2,
        opacity: selectedId !== null && selectedId !== lesson.id ? 0.08 : 1,
        transform: `translate(-50%, -50%) scale(${currentScale})`,
      }}
    >
      <motion.button
        ref={cardRef}
        onMouseEnter={() => !locked && setHovered(true)}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        onClick={() => !locked && selectedId === null && onSelect(lesson.id)}
        disabled={locked}
        className="v2-mission-card"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: index * 0.06 }}
      >
        <div className="v2-card-glass">
          <div className="v2-card-inner">
            {/* Atmospheric glow for active */}
            {isActive && <div className="v2-card-atmosphere" />}

            {/* Sweep glare */}
            {!locked && <div className="v2-card-glare" />}

            {/* Completed decorations */}
            {completed && <div className="v2-gold-ribbon" />}
            {completed && (
              <div className="v2-hanko">
                <span>CLEAR</span>
                <span>修了済</span>
              </div>
            )}

            {/* Lock overlay */}
            {locked && (
              <div className="v2-lock-overlay">
                <div className="v2-lock-icon" style={{ display: 'inline-flex' }}>
                  <IllustratedIcon name="lock" size={28} />
                </div>
              </div>
            )}

            {/* Header row */}
            <div className="v2-card-header">
              <div className="v2-card-header-left">
                <span className="v2-lesson-num">第 {String(num).padStart(2, '0')} 課</span>
                <span className={`v2-status-pill ${statusClass}`}>{statusLabel}</span>
                {level && <span className="v2-jlpt-badge">{level.toUpperCase()}</span>}
              </div>
              {isActive && (
                <div className="v2-active-indicator">
                  <span className="v2-active-dot" />
                  <span className="v2-active-text">ACTIVE</span>
                </div>
              )}
              {completed && (
                <div className="v2-progress-ring">
                  <svg viewBox="0 0 28 28">
                    <circle cx="14" cy="14" r={radius} className="v2-progress-ring-track" />
                    <circle
                      cx="14" cy="14" r={radius}
                      className="v2-progress-ring-fill"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                </div>
              )}
            </div>

            {/* Body: Japanese topic + English name */}
            <div className="v2-card-body">
              <div className="v2-topic-jp">{lesson.topic}</div>
              <div className="v2-title-en">{name}</div>
            </div>

            {/* HUD divider */}
            <div className="v2-card-divider" />

            {/* Footer stats */}
            <div className="v2-card-footer">
              <div className="v2-stats-row" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span title="Vocabulary" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <IllustratedIcon name="vocab" size={14} />
                  <strong>{vocabCount}</strong>
                </span>
                <span title="Kanji" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <IllustratedIcon name="kanji" size={14} />
                  <strong>{kanjiCount}</strong>
                </span>
                <span title="Grammar" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <IllustratedIcon name="grammar" size={14} />
                  <strong>{grammarCount}</strong>
                </span>
              </div>
              <span className="v2-xp-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <IllustratedIcon name="xp" size={12} />
                <span>+{xpReward} XP</span>
              </span>
            </div>

            {/* Hover drawer */}
            <motion.div
              initial={false}
              animate={hovered && !locked ? { height: 'auto', opacity: 1, marginTop: 12 } : { height: 0, opacity: 0, marginTop: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="v2-drawer"
            >
              <div style={{ borderTop: '1px solid rgba(199, 98, 125, 0.1)', paddingTop: '10px' }}>
                <div className="v2-drawer-row">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <IllustratedIcon name="timer" size={12} />
                    <span>Est. Time: <strong>{estTime} mins</strong></span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <IllustratedIcon name="chart" lucide="TrendingUp" size={12} />
                    Progress: <strong>{completed ? '100%' : isActive ? '0%' : 'Locked'}</strong>
                  </span>
                </div>
                <div className="v2-drawer-track">
                  <div className="v2-drawer-fill" style={{ width: completed ? '100%' : '0%' }} />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.button>
    </div>
  )
})
