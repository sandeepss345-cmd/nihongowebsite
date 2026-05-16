import { motion } from 'framer-motion'
import ThemeToggle from '../components/ThemeToggle'
import type { Lesson } from '../types'
import { lessonDisplayName } from '../utils/lessonDisplay'

interface Props {
  isDark: boolean
  onThemeToggle: () => void
  level: string
  lessons: Lesson[]
  totalXP: number
  onBack: () => void
  onOpen: (id: number) => void
}

export default function LessonMap({ isDark, onThemeToggle, level, lessons, totalXP, onBack, onOpen }: Props) {
  const completed = lessons.filter(l => l.status === 'completed').length
  const progress = lessons.length ? (completed / lessons.length) * 100 : 0

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      style={s.wrap}
    >
      {/* Header */}
      <div style={s.header}>
        <div style={s.headerLeft}>
          <motion.button whileHover={{ x: -3 }} onClick={onBack} className="btn-sweep-sm" style={{ padding: '5px 16px', fontSize: '0.85rem', flexDirection: 'column', gap: '2px' }}>
            <span>← LEVELS</span>
            <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>レベル</span>
          </motion.button>
          <span style={s.levelBadge}>{level.toUpperCase()}</span>
        </div>
        <div style={s.headerRight}>
          <div style={s.xpChip}>⚡ {totalXP} XP</div>
          <ThemeToggle isDark={isDark} onToggle={onThemeToggle} />
        </div>
      </div>

      {/* Progress bar */}
      <div style={s.progressWrap}>
        <div style={s.progressInfo}>
          <span style={s.progressLabel}>Progress</span>
          <span style={s.progressPct}>{Math.round(progress)}%</span>
        </div>
        <div style={s.progressTrack}>
          <motion.div
            style={s.progressFill}
            initial={{ width: 0 }}
            animate={{ width: progress + '%' }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
        <span style={s.progressSub}>{completed}/{lessons.length} lessons completed</span>
      </div>

      {/* Lesson grid */}
      <div style={s.grid}>
        {lessons.map((lesson, i) => {
          const locked = lesson.status === 'locked'
          const completed = lesson.status === 'completed'
          const name = lessonDisplayName(lesson)
          const num = lesson.lessonNumber ?? lesson.id

          return (
            <motion.div
              key={`lesson-${lesson.lessonNumber ?? lesson.id}`}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <motion.button
                whileHover={!locked ? { y: -6, scale: 1.02, boxShadow: 'var(--shadow-float)' } : {}}
                whileTap={!locked ? { scale: 0.98 } : {}}
                onClick={() => !locked && onOpen(lesson.id)}
                style={{
                  ...s.card,
                  opacity: locked ? 0.45 : 1,
                  cursor: locked ? 'not-allowed' : 'pointer',
                  borderColor: completed ? 'rgba(60,114,80,0.3)' : locked ? 'var(--border-subtle)' : 'var(--border-sakura)',
                }}
              >
                {/* Status indicator */}
                <div style={{
                  ...s.statusDot,
                  background: completed ? 'var(--green)' : locked ? 'var(--text-ghost)' : 'var(--sakura)',
                  boxShadow: completed ? '0 0 12px rgba(60,114,80,0.4)' : locked ? 'none' : '0 0 12px var(--sakura-glow)',
                }} />

                <div style={s.cardTitle}>{name}</div>

                <div style={s.cardMeta}>
                  <span style={s.cardNum}>
                    {locked ? '🔒' : completed ? '✓' : `L${String(num).padStart(2, '0')}`}
                  </span>
                  {lesson.topic?.trim() && lesson.topic.trim() !== name ? (
                    <span style={s.cardTopic}>{lesson.topic}</span>
                  ) : null}
                </div>

                {completed && lesson.xp > 0 && (
                  <div style={s.xpEarned}>⚡ {lesson.xp} XP</div>
                )}

                {!locked && !completed && lesson.deadline && (
                  <div style={s.deadline}>
                    ⏰ {new Date(lesson.deadline).toLocaleDateString()}
                  </div>
                )}
              </motion.button>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { minHeight: '100vh', background: 'var(--bg-base)' },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem',
    padding: '1rem 1.5rem',
    background: 'var(--bg-glass)', backdropFilter: 'blur(20px)',
    borderBottom: '1px solid var(--border)',
    position: 'sticky', top: 0, zIndex: 10,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: '1rem' },
  headerRight: { display: 'flex', alignItems: 'center', gap: '0.75rem' },
  backBtn: {
    background: 'none', border: '1px solid var(--border)', borderRadius: '40px',
    color: 'var(--text-light)', padding: '5px 16px', cursor: 'pointer',
    fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.85rem',
  },
  levelBadge: {
    fontFamily: 'Orbitron, sans-serif', fontSize: '0.85rem', fontWeight: 700,
    color: 'var(--sakura)', padding: '3px 12px', borderRadius: '20px',
    border: '1px solid var(--border-sakura)', background: 'var(--sakura-pale)',
  },
  xpChip: {
    fontSize: '0.72rem', fontFamily: 'JetBrains Mono, monospace',
    padding: '4px 12px', borderRadius: '20px',
    background: 'var(--gold-pale)', border: '1px solid var(--border)', color: 'var(--gold)',
  },
  progressWrap: { padding: '1.5rem 2rem', maxWidth: '800px', margin: '0 auto' },
  progressInfo: { display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' },
  progressLabel: { fontSize: '0.7rem', letterSpacing: '3px', color: 'var(--text-light)', textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace' },
  progressPct: { fontFamily: 'Orbitron, sans-serif', fontSize: '0.85rem', fontWeight: 700, color: 'var(--sakura)' },
  progressTrack: { height: '6px', background: 'var(--bg-deep)', borderRadius: '6px', overflow: 'hidden', marginBottom: '0.4rem' },
  progressFill: { height: '100%', background: 'linear-gradient(90deg, var(--sakura), var(--gold))', borderRadius: '6px', boxShadow: '0 0 12px var(--sakura-glow)' },
  progressSub: { fontSize: '0.68rem', color: 'var(--text-light)', fontFamily: 'JetBrains Mono, monospace' },
  grid: {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '1.25rem', padding: '0.5rem 2rem 3rem', maxWidth: '900px', margin: '0 auto',
  },
  card: {
    background: 'var(--bg-card)', border: '1px solid',
    borderRadius: '18px', padding: '1.5rem', position: 'relative',
    width: '100%', textAlign: 'left', fontFamily: 'inherit', color: 'inherit',
    boxShadow: 'var(--shadow-card)', transition: 'all 0.3s',
    display: 'flex', flexDirection: 'column', gap: '0.4rem',
  },
  statusDot: {
    position: 'absolute', top: '1rem', right: '1rem', width: '10px', height: '10px', borderRadius: '50%',
  },
  cardMeta: {
    display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0.5rem 0.75rem',
  },
  cardNum: {
    fontFamily: 'Orbitron, sans-serif', fontSize: '0.78rem', fontWeight: 700,
    color: 'var(--sakura-dark)', letterSpacing: '0.04em',
  },
  cardTitle: {
    fontFamily: 'M PLUS U, sans-serif', fontSize: '1.2rem', fontWeight: 600,
    color: 'var(--text-main)', lineHeight: 1.35, paddingRight: '1rem',
  },
  cardTopic: {
    fontSize: '0.72rem', color: 'var(--text-light)', fontFamily: 'JetBrains Mono, monospace',
    letterSpacing: '1px', flex: '1 1 auto', minWidth: 0,
  },
  xpEarned: {
    fontSize: '0.68rem', fontFamily: 'JetBrains Mono, monospace',
    color: 'var(--gold)', marginTop: '0.3rem',
  },
  deadline: {
    fontSize: '0.65rem', fontFamily: 'JetBrains Mono, monospace',
    color: 'var(--sakura)', marginTop: '0.3rem',
  },
}
