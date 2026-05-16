import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Empty } from './Flashcards'
import type { ReadingItem } from '../types'

interface Props {
  reading: ReadingItem[]
  dark?: boolean
}

export default function ReadingView({ reading, dark }: Props) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [focusMode, setFocusMode] = useState(false)

  if (!reading.length) {
    return (
      <Empty
        msg="No reading passages for this lesson yet. Content can be added in lesson data."
        dark={dark}
      />
    )
  }

  const passages = useMemo(
    () =>
      reading.map((item, i) => {
        const paragraphs = item.paragraphs ?? (item.paragraph ? [item.paragraph] : [])
        return {
          title: item.title?.trim() || `Passage ${i + 1}`,
          paragraphs,
        }
      }),
    [reading]
  )

  const active = passages[Math.min(activeIndex, passages.length - 1)]
  const paragraphCount = active?.paragraphs.length ?? 0

  return (
    <div style={s.wrap}>
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        style={{
          ...s.topBar,
          background: dark
            ? 'linear-gradient(145deg, rgba(23,28,45,0.72), rgba(18,9,19,0.72))'
            : 'linear-gradient(145deg, rgba(248,243,233,0.92), rgba(238,230,214,0.92))',
          border: dark ? '1px solid rgba(255,255,255,0.09)' : '1px solid rgba(166,120,50,0.14)',
        }}
      >
        <div style={s.topLeft}>
          <div style={{ ...s.kicker, color: dark ? 'rgba(255,255,255,0.55)' : 'var(--text-light)' }}>読解 · Reading Studio</div>
          <h2 style={{ ...s.heading, color: dark ? '#f8f3f6' : 'var(--text-main)' }}>{active?.title}</h2>
        </div>
        <div style={s.topRight}>
          <div style={s.stat}>
            <span style={s.statLabel}>Passages</span>
            <span style={{ ...s.statValue, color: dark ? '#ff9ec0' : 'var(--sakura-dark)' }}>{passages.length}</span>
          </div>
          <div style={s.stat}>
            <span style={s.statLabel}>Paragraphs</span>
            <span style={{ ...s.statValue, color: dark ? '#ffd47f' : 'var(--gold)' }}>{paragraphCount}</span>
          </div>
          <button
            onClick={() => setFocusMode(v => !v)}
            className="btn-sweep-sm"
            style={{
              padding: '0.45rem 0.85rem',
              flexDirection: 'column', gap: '2px',
            }}
          >
            <span>{focusMode ? 'FOCUS ON' : 'FOCUS OFF'}</span>
            <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>{focusMode ? '集中する' : '集中をやめる'}</span>
          </button>
        </div>
      </motion.section>

      {passages.length > 1 && (
        <div style={s.passageTabs}>
          {passages.map((p, i) => {
            const activeTab = i === activeIndex
            return (
              <motion.button
                key={i}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveIndex(i)}
                style={{
                  ...s.tabBtn,
                  background: activeTab
                    ? dark
                      ? 'rgba(255,92,138,0.18)'
                      : 'rgba(212,112,138,0.14)'
                    : dark
                      ? 'rgba(255,255,255,0.03)'
                      : 'rgba(255,255,255,0.65)',
                  borderColor: activeTab
                    ? dark
                      ? 'rgba(255,92,138,0.45)'
                      : 'rgba(212,112,138,0.42)'
                    : dark
                      ? 'rgba(255,255,255,0.1)'
                      : 'rgba(0,0,0,0.08)',
                  color: activeTab ? (dark ? '#ff9ec0' : 'var(--sakura-dark)') : dark ? '#f1ebf1' : 'var(--text-mid)',
                }}
              >
                <span style={s.tabNum}>{String(i + 1).padStart(2, '0')}</span>
                <span style={s.tabTitle}>{p.title}</span>
              </motion.button>
            )
          })}
        </div>
      )}

      <div
        style={{
          ...s.readingCard,
          background: dark
            ? 'linear-gradient(160deg, rgba(16,12,23,0.88), rgba(10,18,29,0.84))'
            : 'linear-gradient(160deg, rgba(255,255,255,0.86), rgba(247,241,231,0.88))',
          border: dark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(166,120,50,0.16)',
        }}
      >
        <div style={s.leftRail}>
          <div style={{ ...s.railDot, background: dark ? '#ff8cb5' : '#c44e78' }} />
          <div style={{ ...s.railLine, background: dark ? 'rgba(255,255,255,0.16)' : 'rgba(166,120,50,0.22)' }} />
        </div>

        <AnimatePresence mode="wait">
          <motion.article
            key={activeIndex}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            style={{
              ...s.articleBody,
              maxWidth: focusMode ? '54ch' : '80ch',
            }}
          >
            {active?.paragraphs.map((p, j) => (
              <motion.p
                key={j}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: j * 0.04, duration: 0.22 }}
                style={{
                  ...s.paragraph,
                  color: dark ? 'rgba(245,241,248,0.9)' : 'rgba(26,14,6,0.9)',
                  fontSize: focusMode ? '1.12rem' : '1.03rem',
                }}
              >
                <span style={{ ...s.paragraphIndex, color: dark ? 'rgba(255,255,255,0.4)' : 'rgba(26,14,6,0.38)' }}>
                  {String(j + 1).padStart(2, '0')}
                </span>
                {p}
              </motion.p>
            ))}
          </motion.article>
        </AnimatePresence>
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', gap: '1rem' },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.9rem',
    padding: '1rem 1.15rem',
    borderRadius: '18px',
    backdropFilter: 'blur(12px)',
  },
  topLeft: { display: 'flex', flexDirection: 'column', gap: '0.25rem' },
  kicker: {
    fontFamily: 'JetBrains Mono, monospace',
    fontSize: '0.62rem',
    letterSpacing: '2.5px',
    textTransform: 'uppercase',
  },
  heading: {
    margin: 0,
    fontFamily: 'M PLUS U, sans-serif',
    fontSize: '1.45rem',
    fontWeight: 600,
    lineHeight: 1.2,
  },
  topRight: { display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' },
  stat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    padding: '0.4rem 0.65rem',
    borderRadius: '10px',
    background: 'rgba(0,0,0,0.08)',
    minWidth: '74px',
  },
  statLabel: {
    fontFamily: 'JetBrains Mono, monospace',
    fontSize: '0.56rem',
    letterSpacing: '1.8px',
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.62)',
  },
  statValue: {
    fontFamily: 'Orbitron, sans-serif',
    fontWeight: 700,
    fontSize: '0.86rem',
  },
  focusBtn: {
    border: '1px solid',
    borderRadius: '999px',
    padding: '0.45rem 0.85rem',
    fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif',
    fontSize: '0.78rem',
    cursor: 'pointer',
  },
  passageTabs: { display: 'flex', flexWrap: 'wrap', gap: '0.45rem' },
  tabBtn: {
    border: '1px solid',
    borderRadius: '999px',
    padding: '0.5rem 0.8rem',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
    textAlign: 'left',
  },
  tabNum: {
    fontFamily: 'JetBrains Mono, monospace',
    fontSize: '0.66rem',
    letterSpacing: '1.6px',
    opacity: 0.9,
  },
  tabTitle: {
    fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif',
    fontSize: '0.82rem',
    fontWeight: 500,
  },
  readingCard: {
    borderRadius: '22px',
    padding: '1.1rem 1.05rem',
    display: 'flex',
    gap: '0.95rem',
    backdropFilter: 'blur(14px)',
    boxShadow: '0 16px 42px rgba(0,0,0,0.14)',
  },
  leftRail: { width: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  railDot: { width: '8px', height: '8px', borderRadius: '50%', marginTop: '0.35rem' },
  railLine: { width: '1px', flex: 1, marginTop: '0.45rem' },
  articleBody: { display: 'flex', flexDirection: 'column', gap: '0.85rem', width: '100%', margin: '0 auto' },
  paragraph: {
    margin: 0,
    fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif',
    fontWeight: 300,
    lineHeight: 1.95,
    whiteSpace: 'pre-wrap',
    display: 'grid',
    gridTemplateColumns: '2.3rem 1fr',
    gap: '0.5rem',
    alignItems: 'start',
  },
  paragraphIndex: {
    fontFamily: 'JetBrains Mono, monospace',
    fontSize: '0.68rem',
    letterSpacing: '1.4px',
    lineHeight: 2.2,
    userSelect: 'none',
  },
}
