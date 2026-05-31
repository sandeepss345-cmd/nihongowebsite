import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { KanjiItem } from '../types'
import { Empty } from './Flashcards'
import { useAppStore } from '../store/appStore'

interface Props {
  kanji: KanjiItem[]
  dark: boolean
}

export default function KanjiView({ kanji, dark }: Props) {
  const [idx, setIdx] = useState(0)
  const [showDetail, setShowDetail] = useState(false)
  const { presentation, advancePresentation, setKanjiIdx } = useAppStore()

  useEffect(() => {
    setKanjiIdx(idx)
  }, [idx, setKanjiIdx])

  useEffect(() => {
    setIdx(0)
    setShowDetail(false)
  }, [kanji])

  // Presentation Auto-Play
  useEffect(() => {
    if (!presentation.active || presentation.type !== 'kanji' || !presentation.items.length) return;
    
    const currentItem = presentation.items[presentation.currentIndex];
    if (!currentItem) return;

    const matchIdx = kanji.findIndex(k => k.kanji === currentItem.id || k.reading.includes(String(currentItem.id)));
    
    if (matchIdx !== -1) {
      setIdx(matchIdx);
    } else {
      setIdx(presentation.currentIndex % kanji.length);
    }
    setShowDetail(false);

    const detailTimer = setTimeout(() => {
      setShowDetail(true);
    }, 1500);

    const nextTimer = setTimeout(() => {
      advancePresentation();
    }, 6000);

    return () => {
      clearTimeout(detailTimer);
      clearTimeout(nextTimer);
    };
  }, [presentation.active, presentation.type, presentation.currentIndex, kanji, advancePresentation]);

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
          initial={{ opacity: 0, y: 30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: 'spring', damping: 20, stiffness: 100 }}
          style={{ ...styles.mainCard, cursor: 'pointer' }}
          onClick={() => setShowDetail(prev => !prev)}
          whileHover={{ scale: 1.02, y: -4, boxShadow: dark ? '0 30px 90px rgba(255,92,138,0.15)' : '0 30px 80px rgba(212,112,138,0.15)' }}
          whileTap={{ scale: 0.98 }}
        >
          <motion.div 
            initial={{ scale: 0.5, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', bounce: 0.5, delay: 0.1 }}
            style={styles.kanjiChar}
          >
            {item.kanji}
          </motion.div>
          <AnimatePresence>
            {showDetail && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }} 
                animate={{ opacity: 1, height: 'auto' }} 
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ padding: '0.5rem 0' }}>
                  <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1, type: 'spring', stiffness: 120 }} style={styles.reading}>{item.reading}</motion.div>
                  <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, type: 'spring', stiffness: 120 }} style={styles.meaning}>{item.meaning}</motion.div>
                  <motion.div initial={{ y: 20, opacity: 0, scale: 0.8 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 120 }} style={styles.emoji}>{item.emoji}</motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            style={{ fontSize: '0.65rem', marginTop: '1rem', letterSpacing: '1px', textTransform: 'uppercase' }}
          >
            {showDetail ? 'Tap to hide details' : 'Tap to show details'}
          </motion.div>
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
              <motion.div 
                whileHover={{ scale: 1.02, y: -2 }}
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15, type: 'spring' }}
                style={{ 
                  ...styles.readingBox, 
                  background: dark ? 'linear-gradient(145deg, rgba(50, 15, 25, 0.75), rgba(20, 10, 15, 0.85))' : 'linear-gradient(145deg, rgba(255, 240, 245, 0.8), rgba(250, 230, 235, 0.9))', 
                  border: dark ? '1px solid rgba(255, 154, 181, 0.3)' : '1px solid rgba(255, 154, 181, 0.4)',
                  borderTop: dark ? '2px solid rgba(255, 154, 181, 0.6)' : '2px solid rgba(255, 154, 181, 0.7)',
                  boxShadow: dark ? 'inset 0 2px 15px rgba(255, 154, 181, 0.15), 0 0 25px rgba(255, 154, 181, 0.15)' : 'inset 0 2px 15px rgba(255, 154, 181, 0.2), 0 10px 25px rgba(255, 154, 181, 0.15)'
                }}
              >
                <div style={styles.readingLabel}>
                  <span style={{ fontWeight: 500, color: dark ? '#f2e8ec' : '#6b4b57' }}>音読み</span>
                  <span style={{ color: dark ? '#b3a4aa' : '#947a84' }}>・</span>
                  <span style={{ fontWeight: 700, letterSpacing: '0.18em', color: dark ? '#b3a4aa' : '#947a84', fontSize: '0.75rem', textTransform: 'uppercase' }}>ON&apos;YOMI</span>
                </div>
                <div style={{ ...styles.readingValue, color: dark ? '#ff9ab5' : '#d45b7a', textShadow: dark ? '0 0 20px rgba(255, 154, 181, 0.4)' : 'none' }}>
                  {item.onyomi || '—'}
                </div>
              </motion.div>

              <motion.div 
                whileHover={{ scale: 1.02, y: -2 }}
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25, type: 'spring' }}
                style={{ 
                  ...styles.readingBox, 
                  background: dark ? 'linear-gradient(145deg, rgba(40, 30, 15, 0.75), rgba(20, 15, 10, 0.85))' : 'linear-gradient(145deg, rgba(255, 250, 235, 0.8), rgba(245, 235, 210, 0.9))', 
                  border: dark ? '1px solid rgba(240, 194, 91, 0.3)' : '1px solid rgba(200, 150, 50, 0.4)',
                  borderTop: dark ? '2px solid rgba(240, 194, 91, 0.6)' : '2px solid rgba(200, 150, 50, 0.7)',
                  boxShadow: dark ? 'inset 0 2px 15px rgba(240, 194, 91, 0.12), 0 0 25px rgba(240, 194, 91, 0.12)' : 'inset 0 2px 15px rgba(240, 194, 91, 0.2), 0 10px 25px rgba(240, 194, 91, 0.15)'
                }}
              >
                <div style={styles.readingLabel}>
                  <span style={{ fontWeight: 500, color: dark ? '#f2e8ec' : '#6b5d43' }}>訓読み</span>
                  <span style={{ color: dark ? '#b3a4aa' : '#918062' }}>・</span>
                  <span style={{ fontWeight: 700, letterSpacing: '0.18em', color: dark ? '#b3a4aa' : '#918062', fontSize: '0.75rem', textTransform: 'uppercase' }}>KUN&apos;YOMI</span>
                </div>
                <div style={{ ...styles.readingValue, color: dark ? '#f0c25b' : '#b38217', textShadow: dark ? '0 0 20px rgba(240, 194, 91, 0.4)' : 'none' }}>
                  {item.kunyomi || '—'}
                </div>
              </motion.div>
            </div>

            {item.examples && item.examples.length > 0 && (
              <div style={styles.examplesWrap}>
                <div style={styles.examplesLabel}>例 · EXAMPLES</div>
                {item.examples.map((example, exampleIndex) => (
                  <motion.div
                    key={`${item.kanji}-${exampleIndex}`}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + exampleIndex * 0.1, type: 'spring' }}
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
          onClick={() => { setIdx((current) => Math.max(0, current - 1)); setShowDetail(false) }}
          style={styles.navBtn}
          disabled={idx === 0}
        >
          ‹ 前
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={speakCurrent}
          style={styles.speakBtn}
        >
          🔊 発音
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => setShowDetail((current) => !current)}
          style={styles.hideBtn}
        >
          {showDetail ? '▲ Hide' : '▼ Details'}
        </motion.button>

        <motion.button
          whileHover={{ x: 3 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => { setIdx((current) => Math.min(kanji.length - 1, current + 1)); setShowDetail(false) }}
          style={styles.navBtn}
          disabled={idx === kanji.length - 1}
        >
          次 ›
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
              onClick={() => { setIdx(entryIndex); setShowDetail(false) }}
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
  const cardBg = dark ? 'rgba(34, 22, 29, 0.9)' : 'var(--bg-card)'
  const detailBg = dark ? 'rgba(33, 20, 28, 0.92)' : 'var(--bg-card2)'
  const panelBorder = dark ? '1px solid rgba(255,255,255,0.08)' : '1px solid var(--border)'
  const mutedText = dark ? 'rgba(255,255,255,0.68)' : 'rgba(96, 72, 46, 0.8)'


  return {
    onColor: dark ? 'var(--sakura-light)' : 'var(--sakura-dark)',
    kunColor: dark ? 'var(--gold-light)' : 'var(--gold)',
    onBg: dark ? 'rgba(255,92,138,0.03)' : 'rgba(212,112,138,0.03)',
    onBorder: dark ? '1px solid rgba(255,92,138,0.3)' : '1px solid rgba(212,112,138,0.35)',
    kunBg: dark ? 'rgba(255,200,0,0.03)' : 'rgba(166,120,50,0.03)',
    kunBorder: dark ? '1px solid rgba(255,200,0,0.3)' : '1px solid rgba(166,120,50,0.35)',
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
      fontFamily: 'Inter, sans-serif',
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
      fontFamily: 'Shippori Mincho, Yu Mincho, Hiragino Mincho ProN, Zen Old Mincho, Inter, "Noto Serif JP", sans-serif',
      fontSize: '1.15rem',
      fontWeight: 400,
      letterSpacing: '0.06em',
      color: dark ? 'rgba(255,255,255,0.72)' : '#85705d',
      marginBottom: '0.5rem',
    } as const,
    meaning: {
      position: 'relative',
      zIndex: 1,
      fontFamily: 'Inter, sans-serif',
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
      minHeight: '140px',
      borderRadius: '24px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1rem',
      padding: '1.4rem',
      textAlign: 'center',
      backdropFilter: 'blur(16px)',
      position: 'relative',
      overflow: 'hidden',
    } as const,
    readingLabel: {
      fontFamily: '"Noto Sans JP", "Zen Kaku Gothic New", "Inter", sans-serif',
      fontSize: '0.85rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.15rem',
    } as const,
    readingValue: {
      fontFamily: '"Noto Sans JP", "Zen Kaku Gothic New", "Shippori Mincho", "Hiragino Mincho ProN", serif',
      fontSize: '2.2rem', // ~35px
      fontWeight: 200,
      letterSpacing: '0.04em',
      lineHeight: 1.3,
      wordBreak: 'break-word',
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
      fontFamily: 'Inter, "Noto Serif JP", sans-serif',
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
    navBtn: {
      padding: '0.55rem 1.4rem',
      borderRadius: '999px',
      border: dark ? '1px solid rgba(255,92,138,0.2)' : '1px solid rgba(212,112,138,0.3)',
      background: dark ? 'rgba(255,92,138,0.05)' : 'rgba(212,112,138,0.05)',
      color: 'var(--sakura)',
      fontFamily: 'Inter, "Noto Serif JP", sans-serif',
      fontSize: '0.9rem',
      fontWeight: 400,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '0.4rem',
    } as const,
    speakBtn: {
      padding: '0.55rem 1.4rem',
      borderRadius: '999px',
      border: '1px solid rgba(255,92,138,0.3)',
      background: dark ? 'rgba(255,92,138,0.15)' : 'rgba(212,112,138,0.15)',
      color: 'var(--sakura)',
      fontFamily: 'Inter, "Noto Serif JP", sans-serif',
      fontSize: '0.9rem',
      fontWeight: 400,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '0.4rem',
    } as const,
    hideBtn: {
      padding: '0.55rem 1.4rem',
      borderRadius: '999px',
      border: dark ? '1px solid rgba(255,200,0,0.3)' : '1px solid rgba(166,120,50,0.4)',
      background: dark ? 'rgba(255,200,0,0.08)' : 'rgba(166,120,50,0.08)',
      color: 'var(--gold)',
      fontFamily: 'Inter, "Noto Serif JP", sans-serif',
      fontSize: '0.9rem',
      fontWeight: 500,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '0.4rem',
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
      width: '44px',
      height: '44px',
      borderRadius: '8px',
      border: dark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(191, 160, 118, 0.2)',
      background: 'transparent',
      color: dark ? 'rgba(255,255,255,0.68)' : 'rgba(58,34,20,0.75)',
      fontFamily: 'Shippori Mincho, Yu Mincho, Hiragino Mincho ProN, Zen Old Mincho, Inter, "Noto Serif JP", sans-serif',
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
