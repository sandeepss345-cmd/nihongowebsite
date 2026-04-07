import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { KanjiItem } from '../types'
import { Empty } from './Flashcards'

interface Props { kanji: KanjiItem[] }

export default function KanjiView({ kanji }: Props) {
  const [idx, setIdx] = useState(0)
  const [showDetail, setShowDetail] = useState(false)

  if (!kanji.length) return <Empty msg="No kanji for this lesson." dark />

  const item = kanji[idx]

  function speak(text: string) {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ja-JP'
    u.rate = 0.8
    const v = window.speechSynthesis.getVoices().find(v => v.lang.startsWith('ja'))
    if (v) u.voice = v
    window.speechSynthesis.speak(u)
  }

  // Auto-play audio when Kanji changes
  React.useEffect(() => {
    // slight delay for UI settle
    const t = setTimeout(() => speak(item.reading), 300)
    return () => clearTimeout(t)
  }, [idx, item.reading])

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div style={s.title}>漢字 · Kanji</div>
        <div style={s.counter}>{idx + 1}/{kanji.length}</div>
      </div>

      {/* Progress */}
      <div style={s.track}>
        <motion.div style={s.fill} animate={{ width: ((idx + 1) / kanji.length * 100) + '%' }} />
      </div>

      {/* Main kanji card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={idx}
          initial={{ opacity: 0, scale: 0.9, rotateY: -15 }}
          animate={{ opacity: 1, scale: 1, rotateY: 0 }}
          exit={{ opacity: 0, scale: 0.9, rotateY: 15 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          style={s.card}
          onClick={() => setShowDetail(!showDetail)}
        >
          {/* Ink spread effect */}
          <motion.div
            initial={{ clipPath: 'circle(0% at 50% 50%)' }}
            animate={{ clipPath: 'circle(100% at 50% 50%)' }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            style={s.inkBg}
          />

          <div style={s.cardContent}>
            {/* Big kanji with stroke animation */}
            <motion.div
              style={{ ...s.bigKanjiHover, ...s.bigKanji }}
              initial={{ clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)', opacity: 0, filter: 'blur(8px)' }}
              animate={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', opacity: 1, filter: 'blur(0px)' }}
              transition={{ delay: 0.1, duration: 1.2, ease: 'easeOut' }}
              whileHover={{ scale: 1.1, filter: 'brightness(1.5)' }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => { e.stopPropagation(); speak(item.reading); }}
            >
              {item.kanji}
            </motion.div>

            {/* Reading */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              style={s.reading}
            >
              {item.reading}
            </motion.div>

            {/* Meaning */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              style={s.meaning}
            >
              {item.meaning}
            </motion.div>

            {/* Emoji */}
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 0.4, scale: 1 }}
              transition={{ delay: 0.6, type: 'spring' }}
              style={s.emoji}
            >
              {item.emoji}
            </motion.div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Detail panel */}
      <AnimatePresence>
        {showDetail && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -10 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            style={s.detailPanel}
          >
            {/* Onyomi / Kunyomi */}
            <div style={s.readingsGrid}>
              <div style={s.readingBox}>
                <div style={s.readingLabel}>音読み · ON'YOMI</div>
                <div style={s.readingValue}>{item.onyomi || item.reading}</div>
              </div>
              <div style={s.readingBox}>
                <div style={s.readingLabel}>訓読み · KUN'YOMI</div>
                <div style={s.readingValue}>{item.kunyomi || '—'}</div>
              </div>
            </div>

            {/* Examples */}
            {item.examples && item.examples.length > 0 && (
              <div style={s.examplesWrap}>
                <div style={s.examplesLabel}>例 · EXAMPLES</div>
                {item.examples.map((ex, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    style={s.example}
                  >{ex}</motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Controls */}
      <div style={s.controls}>
        <motion.button
          whileHover={{ x: -4 }} whileTap={{ scale: 0.95 }}
          onClick={() => { setIdx(i => Math.max(0, i - 1)); setShowDetail(false) }}
          style={s.navBtn}
          disabled={idx === 0}
        >← 前</motion.button>

        <motion.button
          whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
          onClick={() => speak(item.reading)}
          style={s.speakBtn}
        >🔊 発音</motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => setShowDetail(!showDetail)}
          style={s.detailBtn}
        >{showDetail ? '▲ Hide' : '▼ Details'}</motion.button>

        <motion.button
          whileHover={{ x: 4 }} whileTap={{ scale: 0.95 }}
          onClick={() => { setIdx(i => Math.min(kanji.length - 1, i + 1)); setShowDetail(false) }}
          style={s.navBtn}
          disabled={idx === kanji.length - 1}
        >次 →</motion.button>
      </div>

      {/* Kanji grid */}
      <div style={s.gridWrap}>
        {kanji.map((k, i) => (
          <motion.button
            key={i}
            whileHover={{ scale: 1.1, y: -3 }}
            onClick={() => { setIdx(i); setShowDetail(false) }}
            style={{
              ...s.gridItem,
              background: i === idx ? 'rgba(255,92,138,0.15)' : 'rgba(255,255,255,0.05)',
              borderColor: i === idx ? 'rgba(255,92,138,0.4)' : 'rgba(255,255,255,0.08)',
              color: i === idx ? 'var(--sakura)' : 'rgba(255,255,255,0.6)',
            }}
          >
            {k.kanji}
          </motion.button>
        ))}
      </div>
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  title: { fontFamily: 'Cormorant Garamond, serif', fontSize: '1.3rem', fontWeight: 600, color: 'white' },
  counter: { fontFamily: 'Orbitron, sans-serif', fontSize: '0.85rem', fontWeight: 700, color: 'var(--sakura)' },
  track: { width: '100%', height: '3px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', overflow: 'hidden' },
  fill: { height: '100%', background: 'linear-gradient(90deg, var(--sakura), var(--gold))', borderRadius: '4px' },
  card: {
    width: '100%', maxWidth: '420px', minHeight: '300px',
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,92,138,0.15)',
    borderRadius: '24px', cursor: 'pointer', position: 'relative', overflow: 'hidden',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
  },
  inkBg: {
    position: 'absolute', inset: 0,
    background: 'radial-gradient(circle at 50% 50%, rgba(255,92,138,0.06), transparent 70%)',
  },
  cardContent: {
    position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: '0.75rem', padding: '2.5rem',
  },
  bigKanjiHover: { cursor: 'pointer' },
  bigKanji: {
    fontFamily: 'Noto Serif JP, serif', fontSize: '7rem', fontWeight: 900,
    color: 'white', lineHeight: 1,
    textShadow: '0 0 40px rgba(255,92,138,0.3), 0 0 80px rgba(255,200,0,0.15)',
  },
  reading: {
    fontFamily: 'Noto Serif JP, serif', fontSize: '1.2rem', color: 'rgba(255,255,255,0.7)',
  },
  meaning: {
    fontFamily: 'Cormorant Garamond, serif', fontSize: '1.4rem', fontWeight: 600,
    color: 'rgba(255,255,255,0.9)', textAlign: 'center',
  },
  emoji: { fontSize: '2rem' },
  detailPanel: {
    width: '100%', maxWidth: '420px',
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '16px', padding: '1.5rem', overflow: 'hidden',
  },
  readingsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' },
  readingBox: {
    background: 'rgba(255,255,255,0.04)', borderRadius: '12px', padding: '1rem', textAlign: 'center',
    border: '1px solid rgba(255,255,255,0.06)',
  },
  readingLabel: {
    fontSize: '0.55rem', letterSpacing: '2px', color: 'rgba(255,255,255,0.3)',
    textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace', marginBottom: '0.4rem',
  },
  readingValue: {
    fontFamily: 'Noto Serif JP, serif', fontSize: '1.1rem', color: 'rgba(255,255,255,0.85)',
  },
  examplesWrap: { display: 'flex', flexDirection: 'column', gap: '0.4rem' },
  examplesLabel: {
    fontSize: '0.55rem', letterSpacing: '2px', color: 'var(--gold)',
    textTransform: 'uppercase' as const, fontFamily: 'JetBrains Mono, monospace', marginBottom: '0.3rem',
  },
  example: {
    fontSize: '0.88rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.6,
    padding: '4px 0', fontFamily: 'Noto Serif JP, serif',
  },
  controls: { display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  navBtn: {
    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
    color: 'var(--sakura)', padding: '8px 20px', borderRadius: '40px', cursor: 'pointer',
    fontFamily: 'DM Sans, sans-serif', fontSize: '0.85rem', fontWeight: 500,
  },
  speakBtn: {
    background: 'rgba(255,92,138,0.15)', border: '1px solid rgba(255,92,138,0.3)',
    color: 'var(--sakura)', padding: '8px 20px', borderRadius: '40px', cursor: 'pointer',
    fontFamily: 'DM Sans, sans-serif', fontSize: '0.85rem', fontWeight: 500,
  },
  detailBtn: {
    background: 'rgba(255,200,0,0.1)', border: '1px solid rgba(255,200,0,0.2)',
    color: 'var(--gold)', padding: '8px 20px', borderRadius: '40px', cursor: 'pointer',
    fontFamily: 'DM Sans, sans-serif', fontSize: '0.85rem', fontWeight: 500,
  },
  gridWrap: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' },
  gridItem: {
    width: '50px', height: '50px', borderRadius: '12px', border: '1px solid',
    fontFamily: 'Noto Serif JP, serif', fontSize: '1.4rem', fontWeight: 700,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', transition: 'all 0.2s',
  },
}
