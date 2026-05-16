import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { KanjiItem } from '../types'
import { Empty } from './Flashcards'

interface Props {
  kanji: KanjiItem[]
  dark: boolean
}

export default function KanjiView({ kanji, dark }: Props) {
  const [idx, setIdx] = useState(0)
  const [showDetail, setShowDetail] = useState(true)

  useEffect(() => {
    setIdx(0)
    setShowDetail(true)
  }, [kanji])

  const item = kanji[idx]
  const styles = useMemo(() => createStyles(dark), [dark])

  function speak(text: string) {
    if (!window.speechSynthesis || !text) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'ja-JP'
    utterance.rate = 0.82
    const voice = window.speechSynthesis.getVoices().find((candidate) => candidate.lang.startsWith('ja'))
    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  }

  function speakCurrent() {
    if (!item) return
    const speechText = [item.onyomi, item.kunyomi].filter(Boolean).join('、') || item.reading
    speak(speechText)
  }

  useEffect(() => {
    if (!item) return
    const timer = window.setTimeout(() => speakCurrent(), 250)
    return () => window.clearTimeout(timer)
  }, [idx, item?.kanji])

  if (!kanji.length) return <Empty msg="No kanji for this lesson." dark={dark} />
  if (!item) return null

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      transition={{ duration: 0.5 }}
      style={styles.wrap}
    >
      <div style={styles.header}>
        <div style={styles.title}>漢字 · Kanji</div>
        <div style={styles.counter}>{idx + 1}/{kanji.length}</div>
      </div>

      <div style={styles.track}>
        <motion.div
          style={styles.fill}
          animate={{ width: `${((idx + 1) / kanji.length) * 100}%` }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={item.kanji}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -14, scale: 0.97 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          style={styles.mainCard}
        >
          <div style={styles.kanjiChar}>{item.kanji}</div>
          <div style={styles.reading}>{item.reading}</div>
          <div style={styles.meaning}>{item.meaning}</div>
          <div style={styles.emoji}>{item.emoji}</div>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {showDetail && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -10 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -10 }}
            transition={{ duration: 0.26 }}
            style={styles.detailPanel}
          >
            <div style={styles.readingsGrid}>
              <div style={styles.readingBox}>
                <div style={styles.readingLabel}>音読み · ON&apos;YOMI</div>
                <div style={{ ...styles.readingValue, color: styles.onColor }}>{item.onyomi || '—'}</div>
              </div>
              <div style={styles.readingBox}>
                <div style={styles.readingLabel}>訓読み · KUN&apos;YOMI</div>
                <div style={{ ...styles.readingValue, color: styles.kunColor }}>{item.kunyomi || '—'}</div>
              </div>
            </div>

            {item.examples && item.examples.length > 0 && (
              <div style={styles.examplesWrap}>
                <div style={styles.examplesLabel}>例 · EXAMPLES</div>
                {item.examples.map((example, exampleIndex) => (
                  <motion.div
                    key={`${item.kanji}-${exampleIndex}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: exampleIndex * 0.06 }}
                    style={styles.example}
                  >
                    <span style={styles.exampleBullet}>◆</span>
                    <span>{example}</span>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div style={styles.controls}>
        <motion.button
          whileHover={{ x: -3 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => { setIdx((current) => Math.max(0, current - 1)); setShowDetail(true) }}
          className="btn-sweep-sm"
          disabled={idx === 0}
          style={{ flexDirection: 'column', gap: '2px' }}
        >
          <span>← PREVIOUS</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>前</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={speakCurrent}
          className="btn-sweep-sm"
          style={{ flexDirection: 'column', gap: '2px' }}
        >
          <span>🔊 SPEAK</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>発音</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setShowDetail((current) => !current)}
          className="btn-sweep-sm"
          style={{ flexDirection: 'column', gap: '2px' }}
        >
          <span>{showDetail ? '▲ HIDE' : '▼ DETAILS'}</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>{showDetail ? '隠す' : '詳細'}</span>
        </motion.button>

        <motion.button
          whileHover={{ x: 3 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => { setIdx((current) => Math.min(kanji.length - 1, current + 1)); setShowDetail(true) }}
          className="btn-sweep-sm"
          disabled={idx === kanji.length - 1}
          style={{ flexDirection: 'column', gap: '2px' }}
        >
          <span>NEXT →</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>次</span>
        </motion.button>
      </div>

      <div style={styles.gridWrap}>
        {kanji.map((entry, entryIndex) => {
          const active = entryIndex === idx
          return (
            <motion.button
              key={`${entry.kanji}-${entryIndex}`}
              whileHover={{ y: -3, scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => { setIdx(entryIndex); setShowDetail(true) }}
              style={{
                ...styles.gridItem,
                ...(active ? styles.gridItemActive : null),
              }}
            >
              {entry.kanji}
            </motion.button>
          )
        })}
      </div>
    </motion.div>
  )
}

function createStyles(dark: boolean) {
  const cardBg = dark ? 'rgba(34, 22, 29, 0.9)' : 'rgba(249, 245, 239, 0.97)'
  const detailBg = dark ? 'rgba(33, 20, 28, 0.92)' : 'rgba(248, 244, 238, 0.98)'
  const panelBorder = dark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(188, 153, 113, 0.2)'
  const mutedText = dark ? 'rgba(255,255,255,0.68)' : 'rgba(96, 72, 46, 0.8)'
  const faintText = dark ? 'rgba(255,255,255,0.4)' : 'rgba(136, 107, 76, 0.86)'
  const tileBg = dark ? 'rgba(255,255,255,0.03)' : 'linear-gradient(180deg, rgba(252,249,244,0.98), rgba(246,240,232,0.98))'

  return {
    onColor: dark ? '#ff9ab8' : '#dc8ba3',
    kunColor: dark ? '#ffacc4' : '#d4859a',
    wrap: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '1.1rem',
      color: dark ? '#fff8ff' : 'var(--text-main)',
    } as const,
    header: {
      width: '100%',
      maxWidth: '1000px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '1rem',
    } as const,
    title: {
      fontFamily: 'M PLUS U, sans-serif',
      fontSize: '1.55rem',
      fontWeight: 700,
      color: dark ? '#fff7fb' : '#2f1f14',
    } as const,
    counter: {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: '0.95rem',
      fontWeight: 700,
      color: dark ? 'var(--sakura)' : '#d4708a',
    } as const,
    track: {
      width: '100%',
      maxWidth: '1000px',
      height: '4px',
      borderRadius: '999px',
      background: dark ? 'rgba(255,255,255,0.08)' : 'rgba(120, 90, 56, 0.12)',
      overflow: 'hidden',
    } as const,
    fill: {
      height: '100%',
      borderRadius: '999px',
      background: 'linear-gradient(90deg, var(--sakura), var(--gold))',
    } as const,
    mainCard: {
      width: '100%',
      maxWidth: '480px',
      minHeight: '340px',
      position: 'relative',
      overflow: 'hidden',
      borderRadius: '24px',
      border: panelBorder,
      background: cardBg,
      boxShadow: dark ? '0 28px 80px rgba(0,0,0,0.45)' : '0 26px 70px rgba(218, 194, 152, 0.38)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1.8rem 1.6rem',
      textAlign: 'center',
    } as const,
    kanjiChar: {
      position: 'relative',
      zIndex: 1,
      fontFamily: 'Noto Serif JP, Shippori Mincho, Yu Mincho, Hiragino Mincho ProN, Zen Old Mincho, serif',
      fontSize: '8.25rem',
      lineHeight: 1,
      // Use an extra-light weight for thin, elegant strokes
      fontWeight: 200,
      letterSpacing: '-0.08em',
      color: dark ? '#ffffff' : '#22140b',
      textShadow: dark
        ? '0 0 30px rgba(255,255,255,0.08), 0 0 50px rgba(255,92,138,0.12)'
        : '0 0 18px rgba(160, 125, 76, 0.08)',
      marginBottom: '0.8rem',
    } as const,
    reading: {
      position: 'relative',
      zIndex: 1,
      fontFamily: 'Shippori Mincho, Yu Mincho, Hiragino Mincho ProN, Zen Old Mincho, M PLUS U, "Noto Serif JP", sans-serif',
      fontSize: '1.15rem',
      fontWeight: 400,
      letterSpacing: '0.06em',
      color: dark ? 'rgba(255,255,255,0.72)' : '#85705d',
      marginBottom: '0.5rem',
    } as const,
    meaning: {
      position: 'relative',
      zIndex: 1,
      fontFamily: 'M PLUS U, sans-serif',
      fontSize: '1.4rem',
      fontWeight: 600,
      color: dark ? '#f7ecef' : '#332015',
      marginBottom: '0.9rem',
    } as const,
    emoji: {
      position: 'relative',
      zIndex: 1,
      fontSize: '1.3rem',
    } as const,
    detailPanel: {
      width: '100%',
      maxWidth: '480px',
      background: detailBg,
      border: panelBorder,
      borderRadius: '22px',
      padding: '1.5rem',
      overflow: 'hidden',
      boxShadow: dark ? '0 20px 50px rgba(0,0,0,0.28)' : '0 18px 50px rgba(205, 178, 131, 0.26)',
    } as const,
    readingsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: '1rem',
      marginBottom: '1.5rem',
    } as const,
    readingBox: {
      minHeight: '110px',
      borderRadius: '18px',
      border: dark ? '1px dashed rgba(255,255,255,0.12)' : '1px dashed rgba(206, 171, 128, 0.7)',
      background: tileBg,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.7rem',
      padding: '0.9rem',
      textAlign: 'center',
      boxShadow: dark ? 'none' : '0 12px 22px rgba(225, 206, 176, 0.22)',
    } as const,
    readingLabel: {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: '0.84rem',
      fontWeight: 700,
      letterSpacing: '1.2px',
      color: dark ? faintText : '#99754e',
      lineHeight: 1.5,
      textTransform: 'uppercase',
    } as const,
    readingValue: {
      fontFamily: 'Shippori Mincho, Yu Mincho, Hiragino Mincho ProN, Zen Old Mincho, M PLUS U, "Noto Serif JP", sans-serif',
      fontSize: '1.75rem',
      fontWeight: 300,
      letterSpacing: '0.05em',
      lineHeight: 1.15,
    } as const,
    examplesWrap: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.95rem',
    } as const,
    examplesLabel: {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: '0.95rem',
      fontWeight: 700,
      letterSpacing: '1.4px',
      color: dark ? 'var(--gold)' : '#c9921f',
      marginBottom: '0.35rem',
    } as const,
    example: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '0.65rem',
      color: dark ? mutedText : '#7d6650',
      fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif',
      fontSize: '1.16rem',
      fontWeight: 300,
      lineHeight: 1.82,
    } as const,
    exampleBullet: {
      color: dark ? 'var(--gold)' : '#b6841d',
      fontSize: '0.96rem',
      lineHeight: '1.9rem',
      flexShrink: 0,
    } as const,
    controls: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '0.85rem',
    } as const,
    navLabel: {
      fontSize: '0.58rem', letterSpacing: '1.5px',
      color: dark ? 'rgba(255,255,255,0.4)' : 'var(--text-light)',
      fontFamily: 'JetBrains Mono, monospace',
      textTransform: 'uppercase' as const,
    } as const,
    audioBtn: {
      minWidth: '92px',
      padding: '0.7rem 1.15rem',
      borderRadius: '999px',
      border: dark ? '1px solid rgba(255,92,138,0.28)' : '1px solid rgba(212,112,138,0.24)',
      background: dark ? 'rgba(255,92,138,0.16)' : 'rgba(212,112,138,0.12)',
      color: 'var(--sakura)',
      cursor: 'pointer',
      fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif',
      fontSize: '0.92rem',
      fontWeight: 600,
    } as const,
    detailBtn: {
      minWidth: '98px',
      padding: '0.7rem 1.15rem',
      borderRadius: '999px',
      border: dark ? '1px solid rgba(255,200,0,0.22)' : '1px solid rgba(166,120,50,0.2)',
      background: dark ? 'rgba(255,200,0,0.12)' : 'rgba(166,120,50,0.1)',
      color: 'var(--gold)',
      cursor: 'pointer',
      fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif',
      fontSize: '0.92rem',
      fontWeight: 600,
    } as const,
    gridWrap: {
      width: '100%',
      maxWidth: '860px',
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '0.65rem',
    } as const,
    gridItem: {
      width: '42px',
      height: '42px',
      borderRadius: '12px',
      border: dark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(191, 160, 118, 0.2)',
      background: tileBg,
      color: dark ? 'rgba(255,255,255,0.68)' : 'rgba(58,34,20,0.75)',
      fontFamily: 'Shippori Mincho, Yu Mincho, Hiragino Mincho ProN, Zen Old Mincho, M PLUS U, "Noto Serif JP", sans-serif',
      fontSize: '1.35rem',
      fontWeight: 400,
      lineHeight: 1,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: 'none',
    } as const,
    gridItemActive: {
      background: dark ? 'rgba(255,92,138,0.16)' : 'rgba(212,112,138,0.14)',
      border: dark ? '1px solid rgba(255,92,138,0.34)' : '1px solid rgba(212,112,138,0.3)',
      color: 'var(--sakura)',
      boxShadow: dark ? '0 0 18px rgba(255,92,138,0.15)' : '0 0 16px rgba(212,112,138,0.12)',
    } as const,
  }
}
