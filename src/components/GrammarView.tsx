import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { GrammarPoint } from '../types'
import { Empty } from './Flashcards'

interface Props { grammar: GrammarPoint[]; dark?: boolean }

export default function GrammarView({ grammar, dark }: Props) {
  const [gIdx, setGIdx] = useState(0)
  const [exIdx, setExIdx] = useState(0)
  const [showExplanation, setShowExplanation] = useState(true)

  if (!grammar.length) return <Empty msg="No grammar points for this lesson." dark={dark} />

  const g = grammar[gIdx]
  const examples = g.examples || []

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div style={s.title}>文法 · Grammar</div>
        <div style={s.counter}>{gIdx + 1}/{grammar.length}</div>
      </div>

      {/* Grammar point tabs */}
      {grammar.length > 1 && (
        <div style={s.pointTabs}>
          {grammar.map((gp, i) => (
            <motion.button
              key={i}
              whileHover={{ y: -2 }}
              onClick={() => { setGIdx(i); setExIdx(0); setShowExplanation(true) }}
              style={{
                ...s.pointTab,
                background: i === gIdx ? 'var(--sakura-pale)' : 'transparent',
                borderColor: i === gIdx ? 'var(--border-sakura)' : 'var(--border)',
                color: i === gIdx ? 'var(--sakura-dark)' : 'var(--text-light)',
              }}
            >
              {i + 1}. {gp.point.slice(0, 20)}{gp.point.length > 20 ? '...' : ''}
            </motion.button>
          ))}
        </div>
      )}

      {/* Grammar card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={gIdx}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          style={s.card}
        >
          {/* Pattern */}
          <div style={s.pattern}>{g.point}</div>

          {/* Explanation toggle */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={() => setShowExplanation(!showExplanation)}
            style={s.explToggle}
          >
            {showExplanation ? '▲ Hide Explanation' : '▼ Show Explanation'}
          </motion.button>

          <AnimatePresence>
            {showExplanation && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                style={s.explanation}
              >
                {g.explanation}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      {/* Examples carousel */}
      <div style={s.exSection}>
        <div style={s.exHeader}>
          <span style={s.exLabel}>例文 · EXAMPLES</span>
          <span style={s.exCounter}>{exIdx + 1}/{examples.length}</span>
        </div>

        <div style={s.exTrack}>
          <motion.div style={s.exFill} animate={{ width: ((exIdx + 1) / Math.max(1, examples.length) * 100) + '%' }} />
        </div>

        <AnimatePresence mode="wait">
          {examples.length > 0 && (
            <motion.div
              key={exIdx}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              style={s.exCard}
            >
              <div style={s.exNum}>例 {String(exIdx + 1).padStart(2, '0')}</div>
              <div style={s.exText}>{examples[exIdx]}</div>
            </motion.div>
          )}
        </AnimatePresence>

        <div style={s.exControls}>
          <motion.button
            whileHover={{ x: -3 }} whileTap={{ scale: 0.95 }}
            onClick={() => setExIdx(i => Math.max(0, i - 1))}
            style={s.exBtn}
            disabled={exIdx === 0}
          >← Previous</motion.button>

          <motion.button
            whileHover={{ x: 3 }} whileTap={{ scale: 0.95 }}
            onClick={() => setExIdx(i => Math.min(examples.length - 1, i + 1))}
            style={s.exBtnNext}
            disabled={exIdx >= examples.length - 1}
          >Next →</motion.button>
        </div>

        {/* Example dots */}
        <div style={s.exDots}>
          {examples.slice(0, 20).map((_, i) => (
            <motion.div
              key={i}
              onClick={() => setExIdx(i)}
              animate={{
                width: i === exIdx ? 18 : 5,
                background: i === exIdx ? 'var(--sakura-dark)' : 'var(--sakura-pale)',
              }}
              style={s.exDot}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', gap: '1.25rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: 'Cormorant Garamond, serif', fontSize: '1.3rem', fontWeight: 600, color: 'var(--text-main)' },
  counter: { fontFamily: 'Orbitron, sans-serif', fontSize: '0.85rem', fontWeight: 700, color: 'var(--sakura-dark)' },
  pointTabs: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  pointTab: {
    padding: '6px 14px', borderRadius: '20px', border: '1px solid',
    cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: '0.78rem',
    fontWeight: 500, background: 'transparent', transition: 'all 0.2s',
  },
  card: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: '20px', padding: '2rem', boxShadow: 'var(--shadow-card)',
  },
  pattern: {
    fontFamily: 'Noto Serif JP, serif', fontSize: '1.6rem', fontWeight: 600,
    color: 'var(--sakura-dark)', marginBottom: '1rem', lineHeight: 1.4,
    padding: '0.75rem 1rem', background: 'var(--sakura-pale)',
    borderRadius: '12px', border: '1px solid var(--border-sakura)',
  },
  explToggle: {
    background: 'none', border: 'none', color: 'var(--text-light)',
    fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
    padding: '4px 0', marginBottom: '0.5rem',
  },
  explanation: {
    fontSize: '0.95rem', color: 'var(--text-mid)', lineHeight: 1.9,
    fontWeight: 300, overflow: 'hidden',
  },
  exSection: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  exHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  exLabel: {
    fontSize: '0.62rem', letterSpacing: '3px', color: 'var(--gold)',
    textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace',
  },
  exCounter: { fontFamily: 'JetBrains Mono, monospace', fontSize: '0.75rem', color: 'var(--sakura-dark)' },
  exTrack: { height: '3px', background: 'var(--bg-deep)', borderRadius: '3px', overflow: 'hidden' },
  exFill: { height: '100%', background: 'linear-gradient(90deg, var(--sakura), var(--gold))', borderRadius: '3px' },
  exCard: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: '16px', padding: '1.5rem', boxShadow: 'var(--shadow-card)',
  },
  exNum: {
    fontSize: '0.58rem', letterSpacing: '3px', color: 'var(--gold)',
    textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace',
    marginBottom: '0.6rem',
  },
  exText: {
    fontFamily: 'Noto Serif JP, serif', fontSize: '1.05rem',
    color: 'var(--text-main)', lineHeight: 1.8,
  },
  exControls: { display: 'flex', justifyContent: 'space-between', gap: '1rem' },
  exBtn: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    color: 'var(--text-light)', padding: '8px 20px', borderRadius: '40px',
    cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: '0.85rem',
  },
  exBtnNext: {
    background: 'var(--ink)', color: 'var(--bg-card)', border: 'none',
    padding: '8px 24px', borderRadius: '40px', cursor: 'pointer',
    fontFamily: 'DM Sans, sans-serif', fontSize: '0.85rem', fontWeight: 500,
  },
  exDots: { display: 'flex', gap: '3px', justifyContent: 'center', flexWrap: 'wrap' },
  exDot: { height: '5px', borderRadius: '10px', cursor: 'pointer' },
}
