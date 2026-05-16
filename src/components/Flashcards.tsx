import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toRomaji } from 'wanakana'
import type { VocabItem } from '../types'
import { vocabEmojiFor } from '../utils/vocabEmoji'

const SVG_BGS = [
  `<svg viewBox="0 0 440 260" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g" cx="50%" cy="40%"><stop offset="0%" stop-color="#fdf0f5"/><stop offset="100%" stop-color="#e8dbc4"/></radialGradient></defs><rect width="440" height="260" fill="url(#g)"/><path d="M220 255 L220 120 M220 130 L170 80 M220 125 L270 75 M220 140 L185 105 M220 135 L255 100" stroke="#a67832" stroke-width="3" fill="none" opacity="0.2" stroke-linecap="round"/><circle cx="165" cy="68" r="32" fill="#d4708a" opacity="0.25"/><circle cx="218" cy="52" r="36" fill="#b8506e" opacity="0.2"/><circle cx="272" cy="62" r="30" fill="#d4708a" opacity="0.25"/><circle cx="192" cy="92" r="22" fill="#e89aaf" opacity="0.18"/><circle cx="248" cy="88" r="22" fill="#d4708a" opacity="0.18"/></svg>`,
  `<svg viewBox="0 0 440 260" xmlns="http://www.w3.org/2000/svg"><rect width="440" height="260" fill="#1a0e14"/><rect x="90" y="42" width="260" height="20" fill="#c0392b" opacity="0.5" rx="3"/><rect x="108" y="70" width="224" height="13" fill="#c0392b" opacity="0.35" rx="2"/><rect x="113" y="83" width="16" height="177" fill="#c0392b" opacity="0.35" rx="2"/><rect x="311" y="83" width="16" height="177" fill="#c0392b" opacity="0.35" rx="2"/><path d="M78 42 Q220 8 362 42" stroke="#ff5c8a" stroke-width="1.5" fill="none" opacity="0.5"/></svg>`,
  `<svg viewBox="0 0 440 260" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e8dbc4"/><stop offset="100%" stop-color="#e4d4ba"/></linearGradient></defs><rect width="440" height="260" fill="url(#sky)"/><path d="M220 30 L55 230 L385 230 Z" fill="#3a2214" opacity="0.06"/><path d="M220 30 L188 100 L252 100 Z" fill="white" opacity="0.7"/><path d="M220 30 L55 230 L385 230 Z" stroke="#d4708a" stroke-width="1.5" fill="none" opacity="0.25"/></svg>`,
]

/** Night-mode card art (deep indigo / neon sakura) */
const SVG_BGS_DARK = [
  `<svg viewBox="0 0 440 260" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="dg" cx="50%" cy="35%"><stop offset="0%" stop-color="#1a1535"/><stop offset="55%" stop-color="#0c0818"/><stop offset="100%" stop-color="#060410"/></radialGradient></defs><rect width="440" height="260" fill="url(#dg)"/><path d="M220 255 L220 120 M220 130 L170 80 M220 125 L270 75 M220 140 L185 105 M220 135 L255 100" stroke="#ffc800" stroke-width="2" fill="none" opacity="0.15" stroke-linecap="round"/><circle cx="165" cy="68" r="32" fill="#ff5c8a" opacity="0.2"/><circle cx="218" cy="52" r="36" fill="#ff3070" opacity="0.15"/><circle cx="272" cy="62" r="30" fill="#ff5c8a" opacity="0.18"/><circle cx="192" cy="92" r="22" fill="#ff8ab0" opacity="0.12"/><circle cx="248" cy="88" r="22" fill="#ff5c8a" opacity="0.12"/></svg>`,
  `<svg viewBox="0 0 440 260" xmlns="http://www.w3.org/2000/svg"><rect width="440" height="260" fill="#0a0614"/><rect x="90" y="42" width="260" height="20" fill="#ff3070" opacity="0.35" rx="3"/><rect x="108" y="70" width="224" height="13" fill="#ff3070" opacity="0.22" rx="2"/><rect x="113" y="83" width="16" height="177" fill="#ff3070" opacity="0.22" rx="2"/><rect x="311" y="83" width="16" height="177" fill="#ff3070" opacity="0.22" rx="2"/><path d="M78 42 Q220 8 362 42" stroke="#ffc800" stroke-width="1.5" fill="none" opacity="0.35"/></svg>`,
  `<svg viewBox="0 0 440 260" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="nsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#12102a"/><stop offset="100%" stop-color="#060410"/></linearGradient></defs><rect width="440" height="260" fill="url(#nsk)"/><path d="M220 30 L55 230 L385 230 Z" fill="#1a1530" opacity="0.5"/><path d="M220 30 L188 100 L252 100 Z" fill="#ede0ff" opacity="0.06"/><path d="M220 30 L55 230 L385 230 Z" stroke="#ff5c8a" stroke-width="1.5" fill="none" opacity="0.35"/></svg>`,
]

const BG_URLS = SVG_BGS.map(s => `data:image/svg+xml;base64,${btoa(s)}`)
const BG_URLS_DARK = SVG_BGS_DARK.map(s => `data:image/svg+xml;base64,${btoa(s)}`)

interface Props { vocab: VocabItem[]; dark?: boolean }

export default function Flashcards({ vocab, dark = false }: Props) {
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [dir, setDir] = useState(1)
  const [glitch, setGlitch] = useState(false)

  if (!vocab.length) return <Empty msg="No vocabulary for this lesson." dark={dark} />

  const item = vocab[idx]
  const cardEmoji = vocabEmojiFor(item)
  const pct = ((idx + 1) / vocab.length) * 100
  const bgUrls = dark ? BG_URLS_DARK : BG_URLS
  const bgUrl = bgUrls[idx % bgUrls.length]

  const go = useCallback((d: number) => {
    setDir(d)
    setFlipped(false)
    setTimeout(() => setIdx(i => (i + d + vocab.length) % vocab.length), 80)
  }, [vocab.length])

  function handleFlip() {
    if (!flipped) {
      setGlitch(true)
      setTimeout(() => { setGlitch(false); setFlipped(true) }, 200)
    } else {
      setFlipped(false)
    }
  }

  // Keyboard navigation
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === ' ') { e.preventDefault(); handleFlip() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, flipped])

  const wrapStyle = dark
    ? { ...s.wrap, background: 'radial-gradient(circle at top right, rgba(255,92,138,0.08), transparent 55%), radial-gradient(circle at bottom left, rgba(255,200,0,0.05), transparent 50%)', boxShadow: 'inset 0 0 80px rgba(0,0,0,0.35)' }
    : s.wrap

  const frontOverlayBg = dark ? 'rgba(10, 8, 22, 0.78)' : 'rgba(255,255,255,0.75)'
  const backOverlayBg = dark ? 'rgba(6, 4, 16, 0.94)' : 'rgba(239,227,206,0.96)'
  const cardFaceExtra = dark
    ? { boxShadow: '0 28px 80px rgba(0,0,0,0.55)', border: '1px solid rgba(255, 92, 138, 0.22)' }
    : {}

  return (
    <div style={wrapStyle}>
      <div style={s.header}>
        <div>
          <div style={s.title}>語彙 · Vocabulary</div>
          <div style={s.sub}>Tap the card to reveal meaning</div>
        </div>
        <div style={s.counter}>
          <span style={s.cNum}>{idx + 1}</span>
          <span style={s.cOf}>/{vocab.length}</span>
        </div>
      </div>

      {/* Progress */}
      <div style={s.track}>
        <motion.div style={s.fill} animate={{ width: pct + '%' }} transition={{ duration: 0.35 }} />
      </div>

      {/* 3D Card */}
      <div style={s.cardOuter} className="perspective-1000">
        <AnimatePresence mode="wait">
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: dir * 70 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -dir * 70 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: '100%', perspective: '1200px' }}
          >
            <motion.div
              onClick={handleFlip}
              animate={{ 
                rotateY: flipped ? 180 : 0, 
                rotateX: flipped ? -5 : 0,
                scale: flipped ? 1.08 : 1, y: flipped ? -15 : 0 
              }}
              transition={{ duration: 0.7, type: 'spring', stiffness: 160, damping: 14 }}
              style={{
                width: '100%', minHeight: '320px', position: 'relative',
                transformStyle: 'preserve-3d', cursor: 'pointer',
              }}
            >
              {/* Front face */}
              <motion.div
                whileHover={{
                  scale: 1.02,
                  y: -6,
                  boxShadow: dark ? '0 30px 60px rgba(255,92,138,0.35)' : '0 30px 60px rgba(255,92,138,0.25)',
                }}
                whileTap={{ scale: 0.99 }}
                style={{
                  ...s.cardFace,
                  ...cardFaceExtra,
                  backgroundImage: `url("${bgUrl}")`,
                  backgroundSize: 'cover', backgroundPosition: 'center',
                  backfaceVisibility: 'hidden',
                  position: 'absolute', inset: 0,
                }}
              >
                <div style={{ ...s.overlay, background: frontOverlayBg }} />

                {/* Glitch effect on flip */}
                {glitch && <>
                  <div style={s.glitch1} />
                  <div style={s.glitch2} />
                  <div style={s.scanPass} />
                </>}

                {/* Scan line */}
                <motion.div
                  style={s.scanLine}
                  animate={{ y: ['-100%', '250%'] }}
                  transition={{ duration: 4, repeat: Infinity, repeatDelay: 3, ease: 'linear' }}
                />

                <div style={s.cardBody}>
                  <motion.div
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.05, type: 'spring', stiffness: 200 }}
                    style={s.emoji}
                  >
                    {cardEmoji}
                  </motion.div>
                  <div style={s.word}>{item.word}</div>
                  {item.reading && <div style={s.reading}>{item.reading}</div>}
                  <button
                    className="btn-sweep-sm"
                    onClick={e => { e.stopPropagation(); speakJP(item.word) }}
                    style={{ fontSize: '0.78rem', padding: '0.4rem 1.2rem', marginBottom: '0.5rem', flexDirection: 'column', gap: '2px' }}
                  >
                    <span>🔊 SPEAK</span>
                    <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>発音</span>
                  </button>
                  <div style={s.hint}>
                    <span style={s.dotSmall} />tap to reveal<span style={s.dotSmall} />
                  </div>
                </div>

                <div style={dark ? { ...s.cTL, borderTopColor: 'rgba(255,200,0,0.25)', borderLeftColor: 'rgba(255,200,0,0.25)' } : s.cTL} />
                <div style={dark ? { ...s.cBR, borderBottomColor: 'rgba(255,200,0,0.25)', borderRightColor: 'rgba(255,200,0,0.25)' } : s.cBR} />
              </motion.div>

              {/* Back face */}
              <motion.div
                style={{
                  ...s.cardFace,
                  ...cardFaceExtra,
                  background: 'linear-gradient(135deg, var(--bg-card), var(--bg-card2))',
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  position: 'absolute', inset: 0,
                }}
              >
                <div style={{ ...s.overlay, background: backOverlayBg }} />

                <div style={{ ...s.cardBody, gap: '0.55rem', padding: '1.6rem 2rem' }}>

                  {/* Word + romaji */}
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05, duration: 0.35 }}
                    style={s.wordBack}
                  >{item.word}</motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    style={s.romajiTag}
                  >{toRomaji(item.word)}</motion.div>

                  {/* Divider */}
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.15, duration: 0.4 }}
                    style={s.divider}
                  />

                  {/* Meaning */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.85, filter: 'blur(8px)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    transition={{ delay: 0.18, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    style={s.meaning}
                  >{item.meaning}</motion.div>

                  {/* Example sentence */}
                  {item.example && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.27, duration: 0.4 }}
                      style={dark ? { ...s.exampleBox, background: 'var(--sakura-pale)', border: '1px solid var(--border-sakura)' } : s.exampleBox}
                    >
                      <div style={s.exampleLabel}>例文 · Example</div>
                      <div style={s.exampleText}>{item.example}</div>
                      {item.translation && (
                        <div style={s.exampleTrans}>{item.translation}</div>
                      )}
                    </motion.div>
                  )}

                  {/* Emoji + verified badge */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.38 }}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}
                  >
                    <span style={s.emojiSmall}>{cardEmoji}</span>
                    <span style={s.techLine}>✓ VERIFIED</span>
                  </motion.div>

                </div>

                <div style={dark ? { ...s.cTL, borderTopColor: 'rgba(255,200,0,0.25)', borderLeftColor: 'rgba(255,200,0,0.25)' } : s.cTL} />
                <div style={dark ? { ...s.cBR, borderBottomColor: 'rgba(255,200,0,0.25)', borderRightColor: 'rgba(255,200,0,0.25)' } : s.cBR} />
              </motion.div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Controls */}
      <div style={s.controls}>
        <motion.button whileHover={{ x: -4 }} whileTap={{ scale: 0.95 }} onClick={() => go(-1)} className="btn-sweep-sm" style={{ flexDirection: 'column', gap: '2px' }}>
          <span>← PREVIOUS</span>
          <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>前</span>
        </motion.button>
        <motion.button whileHover={{ scale: 1.07 }} whileTap={{ scale: 0.93 }} onClick={handleFlip} className="btn-sweep-sm" style={{ padding: '0.7rem 2rem', flexDirection: 'column', gap: '2px' }}>
          <span>{flipped ? '↩ HIDE' : '↩ FLIP'}</span>
          <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>{flipped ? '隠す' : '反転'}</span>
        </motion.button>
        <motion.button whileHover={{ x: 4 }} whileTap={{ scale: 0.95 }} onClick={() => go(1)} className="btn-sweep-sm" style={{ flexDirection: 'column', gap: '2px' }}>
          <span>NEXT →</span>
          <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>次</span>
        </motion.button>
      </div>

      {/* Dots */}
      <div style={s.dots}>
        {vocab.slice(0, 30).map((_, i) => (
          <motion.div
            key={i}
            onClick={() => { setDir(i > idx ? 1 : -1); setIdx(i); setFlipped(false) }}
            animate={{ width: i === idx ? 22 : 6, background: i === idx ? 'var(--sakura-dark)' : 'var(--sakura-pale)' }}
            style={s.dot2}
          />
        ))}
      </div>
      <p style={s.keyHint}>← → arrow keys · space to flip</p>
    </div>
  )
}

function speakJP(text: string) {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ja-JP'
  u.rate = 0.85
  const voices = window.speechSynthesis.getVoices()
  const jaVoice = voices.find(v => v.lang.startsWith('ja'))
  if (jaVoice) u.voice = jaVoice
  window.speechSynthesis.speak(u)
}

export function Empty({ msg, dark }: { msg: string; dark?: boolean }) {
  return (
    <div style={{
      color: dark ? 'rgba(255,255,255,0.3)' : 'var(--text-light)',
      padding: '3rem', textAlign: 'center', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif',
    }}>{msg}</div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { 
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', 
    background: 'radial-gradient(circle at top right, rgba(255,92,138,0.05), transparent 60%), radial-gradient(circle at bottom left, rgba(255,200,0,0.05), transparent 60%)',
    padding: '2.5rem', borderRadius: '32px', position: 'relative', overflow: 'hidden',
    boxShadow: 'inset 0 0 100px rgba(0,0,0,0.03)',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' },
  title: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.3rem', fontWeight: 600, color: 'var(--text-main)' },
  sub: { fontSize: '0.72rem', color: 'var(--text-light)', letterSpacing: '1px' },
  counter: { display: 'flex', alignItems: 'baseline', gap: '2px' },
  cNum: { fontFamily: 'M PLUS U, sans-serif', fontSize: '2rem', fontWeight: 600, color: 'var(--sakura-dark)' },
  cOf: { fontSize: '1rem', color: 'var(--text-light)' },
  track: { width: '100%', height: '3px', background: 'var(--bg-deep)', borderRadius: '4px', overflow: 'hidden' },
  fill: { height: '100%', background: 'linear-gradient(90deg, var(--sakura), var(--gold))', borderRadius: '4px', boxShadow: '0 0 12px var(--sakura-glow)' },
  cardOuter: { width: '100%', maxWidth: '480px' },
  cardFace: {
    width: '100%', height: '100%', borderRadius: '22px', 
    boxShadow: '0 28px 80px rgba(26,14,6,0.14)',
    border: '1px solid rgba(212,112,138,0.18)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  overlay: { position: 'absolute', inset: 0, transition: 'background 0.3s' },
  glitch1: {
    position: 'absolute', inset: 0, zIndex: 5,
    background: 'rgba(212,112,138,0.12)',
    animation: 'glitch-clip 0.2s steps(1) infinite',
    pointerEvents: 'none',
  },
  glitch2: {
    position: 'absolute', inset: 0, zIndex: 5,
    background: 'rgba(166,120,50,0.08)',
    animation: 'glitch-clip 0.14s steps(1) infinite reverse',
    pointerEvents: 'none',
  },
  scanPass: {
    position: 'absolute', left: 0, right: 0, height: '100%',
    background: 'linear-gradient(transparent 40%, rgba(212,112,138,0.06) 50%, transparent 60%)',
    animation: 'scan-line 0.2s linear',
    pointerEvents: 'none', zIndex: 4,
  },
  scanLine: {
    position: 'absolute', left: 0, right: 0, height: '60px',
    background: 'linear-gradient(transparent, rgba(212,112,138,0.04), transparent)',
    pointerEvents: 'none', zIndex: 1,
  },
  cardBody: {
    position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: '0.8rem', padding: '2.5rem',
  },
  emoji: { fontSize: '3.8rem', lineHeight: 1, filter: 'drop-shadow(0 4px 15px rgba(212,112,138,0.5))' },
  word: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '2.4rem', fontWeight: 300, color: 'var(--text-main)', textAlign: 'center' },
  reading: { fontFamily: 'JetBrains Mono, monospace', fontSize: '0.85rem', color: 'var(--text-light)' },
  hint: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.68rem', color: 'var(--text-light)', letterSpacing: '2px' },
  dotSmall: { width: '4px', height: '4px', borderRadius: '50%', background: 'var(--sakura)', display: 'inline-block' },
  meaning: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.9rem', fontWeight: 600, color: 'var(--text-main)', textAlign: 'center', lineHeight: 1.2 },
  wordBack: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-main)', textAlign: 'center' },
  romajiTag: { fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem', color: 'var(--sakura-dark)', letterSpacing: '2px', textAlign: 'center' as const, opacity: 0.85 },
  divider: { width: '50px', height: '1.5px', background: 'linear-gradient(90deg, transparent, var(--sakura), transparent)', margin: '0 auto', transformOrigin: 'left' },
  exampleBox: {
    background: 'rgba(212,112,138,0.08)', border: '1px solid rgba(212,112,138,0.2)',
    borderRadius: '12px', padding: '0.7rem 1rem', width: '100%', textAlign: 'center' as const,
  },
  exampleLabel: { fontFamily: 'JetBrains Mono, monospace', fontSize: '0.52rem', letterSpacing: '2.5px', color: 'var(--sakura-dark)', marginBottom: '0.35rem', opacity: 0.7 },
  exampleText: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.9rem', fontWeight: 300, color: 'var(--text-main)', lineHeight: 1.6, marginBottom: '0.25rem' },
  exampleTrans: { fontFamily: 'M PLUS U, sans-serif', fontSize: '0.85rem', fontWeight: 400, color: 'var(--text-mid)', fontStyle: 'italic' as const },
  emojiSmall: { fontSize: '1.3rem' },
  techLine: { fontFamily: 'JetBrains Mono, monospace', fontSize: '0.55rem', color: 'var(--gold)', letterSpacing: '2px', opacity: 0.7 },
  cTL: { position: 'absolute', top: 14, left: 14, width: 20, height: 20, borderTop: '1.5px solid rgba(166,120,50,0.35)', borderLeft: '1.5px solid rgba(166,120,50,0.35)' },
  cBR: { position: 'absolute', bottom: 14, right: 14, width: 20, height: 20, borderBottom: '1.5px solid rgba(166,120,50,0.35)', borderRight: '1.5px solid rgba(166,120,50,0.35)' },
  controls: { display: 'flex', gap: '1rem', alignItems: 'center' },
  navLabel: { fontSize: '0.6rem', color: 'var(--text-light)', letterSpacing: '1.5px', fontFamily: 'JetBrains Mono, monospace', textTransform: 'uppercase' as const },
  dots: { display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '340px' },
  dot2: { height: '6px', borderRadius: '10px', cursor: 'pointer' },
  keyHint: { fontSize: '0.6rem', color: 'var(--text-light)', fontFamily: 'JetBrains Mono, monospace', textAlign: 'center' },
}
