import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toRomaji } from 'wanakana'
import type { VocabItem } from '../types'
import { vocabIconFor } from '../utils/vocabIcon'
import IllustratedIcon from './IllustratedIcon'
import { useAppStore } from '../store/appStore'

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
  const [particles, setParticles] = useState<{ id: number; vx: number; vy: number; size: number; color: string }[]>([])
  
  const { highlightedItemId, setHighlightedItemId, presentation, advancePresentation, setVocabIdx } = useAppStore()
  const cardRef = useRef<HTMLDivElement>(null)

  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    setIsMobile(window.innerWidth < 768)
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    setVocabIdx(idx)
  }, [idx, setVocabIdx])

  // Presentation Auto-Play
  useEffect(() => {
    if (!presentation.active || presentation.type !== 'vocab' || !presentation.items.length) return;
    
    const currentItem = presentation.items[presentation.currentIndex];
    if (!currentItem) return;

    const currentIdStr = String(currentItem.id).toLowerCase();
    const exactMatch = vocab.findIndex(v => v.word === currentIdStr);
    const fuzzyMatch = vocab.findIndex(v => 
      v.word.includes(currentIdStr) || 
      (v.reading && v.reading.toLowerCase().includes(currentIdStr)) ||
      (v.meaning && v.meaning.toLowerCase().includes(currentIdStr))
    );
    const matchIdx = exactMatch !== -1 ? exactMatch : fuzzyMatch;

    if (matchIdx !== -1) {
      setDir(1);
      setIdx(matchIdx);
    } else {
      setDir(1);
      setIdx(presentation.currentIndex % vocab.length);
    }
    setFlipped(false);

    const flipTimer = setTimeout(() => {
      setGlitch(true);
      setTimeout(() => { setGlitch(false); setFlipped(true); }, 200);
    }, 1500);

    const nextTimer = setTimeout(() => {
      advancePresentation();
    }, 6000);

    return () => {
      clearTimeout(flipTimer);
      clearTimeout(nextTimer);
    };
  }, [presentation.active, presentation.type, presentation.currentIndex, vocab, advancePresentation]);

  // Jump to highlighted item
  useEffect(() => {
    if (highlightedItemId && typeof highlightedItemId === 'string') {
      const matchIdx = vocab.findIndex(v => v.word === highlightedItemId || v.word.includes(highlightedItemId) || (v.reading && v.reading.includes(highlightedItemId)))
      if (matchIdx !== -1 && matchIdx !== idx) {
        setDir(matchIdx > idx ? 1 : -1)
        setIdx(matchIdx)
        setFlipped(false)
        setHighlightedItemId(null)
      }
    }
  }, [highlightedItemId, vocab, idx, setHighlightedItemId])

  if (!vocab.length) return <Empty msg="No vocabulary for this lesson." dark={dark} />

  const item = vocab[idx]
  const pct = ((idx + 1) / vocab.length) * 100
  const bgUrls = dark ? BG_URLS_DARK : BG_URLS
  const bgUrl = bgUrls[idx % bgUrls.length]

  const spawnParticles = useCallback(() => {
    const count = isMobile ? 8 : 15
    const colors = ['#ff5c8a', '#ff9ab5', '#ffd47f', '#ffffff']
    const newParticles = Array.from({ length: count }).map((_, i) => {
      const angle = Math.random() * Math.PI * 2
      const speed = 3 + Math.random() * 4
      return {
        id: Math.random() + i,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)]
      }
    })
    setParticles(newParticles)
    setTimeout(() => setParticles([]), 800)
  }, [isMobile])

  const go = useCallback((d: number) => {
    setDir(d)
    setFlipped(false)
    setTimeout(() => setIdx(i => (i + d + vocab.length) % vocab.length), 80)
  }, [vocab.length])

  function handleFlip() {
    spawnParticles()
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

  // 3D Parallax Tilt
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || isMobile) return
    const rect = cardRef.current.getBoundingClientRect()
    const mouseX = e.clientX - rect.left - rect.width / 2
    const mouseY = e.clientY - rect.top - rect.height / 2
    const rY = (mouseX / (rect.width / 2)) * 10
    const rX = -(mouseY / (rect.height / 2)) * 10
    cardRef.current.style.setProperty('--rx', `${rX}deg`)
    cardRef.current.style.setProperty('--ry', `${rY}deg`)
  }

  const handleMouseLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.setProperty('--rx', '0deg')
      cardRef.current.style.setProperty('--ry', '0deg')
    }
  }

  const wrapStyle = dark
    ? { ...s.wrap, background: 'radial-gradient(circle at top right, rgba(255,92,138,0.12), transparent 55%), radial-gradient(circle at bottom left, rgba(255,200,0,0.06), transparent 50%)', boxShadow: 'inset 0 0 100px rgba(0,0,0,0.45)' }
    : s.wrap

  const frontOverlayBg = dark ? 'rgba(10, 8, 22, 0.72)' : 'rgba(239, 227, 206, 0.82)'
  const backOverlayBg = dark ? 'rgba(6, 4, 16, 0.90)' : 'rgba(239,227,206,0.92)'
  const cardFaceExtra = dark
    ? { boxShadow: '0 30px 90px rgba(0,0,0,0.65)', border: '1px solid rgba(255, 92, 138, 0.28)' }
    : {}

  return (
    <div style={wrapStyle}>
      {/* Visual Depth Ambient Glow Elements */}
      <div style={{ position: 'absolute', top: '-15%', right: '-15%', width: '320px', height: '320px', background: 'radial-gradient(circle, rgba(255,92,138,0.14) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none', zIndex: 0 }} />
      <div style={{ position: 'absolute', bottom: '-15%', left: '-15%', width: '320px', height: '320px', background: 'radial-gradient(circle, rgba(255,200,0,0.08) 0%, transparent 70%)', filter: 'blur(60px)', pointerEvents: 'none', zIndex: 0 }} />

      <div style={s.header}>
        <div style={{ zIndex: 1 }}>
          <div style={s.title}>語彙 · Vocabulary</div>
          <div style={s.sub}>Tap the card to reveal meaning</div>
        </div>
        <div style={{ ...s.counter, zIndex: 1 }}>
          <span style={s.cNum}>{idx + 1}</span>
          <span style={s.cOf}>/{vocab.length}</span>
        </div>
      </div>

      {/* Progress */}
      <div style={{ ...s.track, zIndex: 1 }}>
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
            style={{ width: '100%', perspective: '1200px', zIndex: 2, position: 'relative' }}
          >
            {/* Wrapper for 3D Tilt */}
            <div
              ref={cardRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              style={{
                width: '100%',
                transformStyle: 'preserve-3d',
                transform: 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))',
                transition: 'transform 0.15s cubic-bezier(0.25, 0.8, 0.25, 1)',
                position: 'relative'
              }}
            >
              {/* Soft glow pulse behind flipped card */}
              <AnimatePresence>
                {flipped && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: [0.35, 0.65, 0.35], scale: [1, 1.04, 1] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      position: 'absolute',
                      inset: '-12px',
                      background: dark ? 'radial-gradient(circle, rgba(255,92,138,0.28) 0%, transparent 70%)' : 'radial-gradient(circle, rgba(255,92,138,0.18) 0%, transparent 70%)',
                      borderRadius: '32px',
                      filter: 'blur(16px)',
                      zIndex: -1,
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </AnimatePresence>

              {/* Floating particles during card flip */}
              {particles.map(p => (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{
                    x: p.vx * 38,
                    y: p.vy * 38,
                    opacity: 0,
                    scale: 0.2,
                    rotate: Math.random() * 360,
                  }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: p.size,
                    height: p.size * 0.75,
                    background: p.color,
                    borderRadius: '80% 20% 80% 20%',
                    pointerEvents: 'none',
                    zIndex: 10,
                  }}
                />
              ))}

              <motion.div
                onClick={handleFlip}
                animate={{ 
                  rotateY: flipped ? 180 : 0, 
                  rotateX: flipped ? -5 : 0,
                  scale: flipped ? 1.06 : 1, 
                  y: flipped ? -10 : 0 
                }}
                transition={{ duration: 0.7, type: 'spring', stiffness: 160, damping: 14 }}
                style={{
                  width: '100%', minHeight: '340px', position: 'relative',
                  transformStyle: 'preserve-3d', cursor: 'pointer',
                }}
              >
                {/* Front face */}
                <motion.div
                  whileHover={{
                    scale: 1.01,
                    boxShadow: dark ? '0 30px 70px rgba(255,92,138,0.4)' : '0 30px 70px rgba(255,92,138,0.22)',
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
                      {/* Icon or Emoji */}
                      <div style={s.cardIcon}>
                        {item.emoji ? (
                          <div style={{ fontSize: '3.6rem', textAlign: 'center' }}>{item.emoji}</div>
                        ) : (
                          <IllustratedIcon lucide={vocabIconFor(item) as any} size={48} animate="float" />
                        )}
                      </div>
                    </motion.div>
                    <div style={s.word}>{item.word}</div>
                    {item.reading && <div style={s.reading}>{item.reading}</div>}
                    
                    {/* Speak Button with pulsing wave */}
                    <button
                      className="btn-sweep-sm"
                      onClick={e => { e.stopPropagation(); speakJP(item.word) }}
                      style={{ 
                        fontSize: '0.78rem', 
                        padding: '0.5rem 1.4rem', 
                        marginBottom: '0.4rem', 
                        display: 'inline-flex',
                        flexDirection: 'row', 
                        alignItems: 'center',
                        gap: '8px',
                        borderRadius: '24px',
                        background: 'rgba(255, 92, 138, 0.1)',
                        border: '1px solid var(--border-sakura)'
                      }}
                    >
                      <motion.span
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                        style={{ fontSize: '0.9rem' }}
                      >
                        🔊
                      </motion.span>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '1px', color: '#fff' }}>SPEAK</span>
                        <span style={{ fontSize: '0.55rem', opacity: 0.7, letterSpacing: '0.5px', color: 'var(--sakura-light)' }}>発音する</span>
                      </div>
                    </button>

                    <div style={s.hint}>
                      <span style={s.dotSmall} />tap to reveal<span style={s.dotSmall} />
                    </div>
                  </div>

                  <div style={dark ? { ...s.cTL, borderTopColor: 'rgba(255,200,0,0.35)', borderLeftColor: 'rgba(255,200,0,0.35)' } : s.cTL} />
                  <div style={dark ? { ...s.cBR, borderBottomColor: 'rgba(255,200,0,0.35)', borderRightColor: 'rgba(255,200,0,0.35)' } : s.cBR} />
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

                  <div style={{ ...s.cardBody, gap: '0.45rem', padding: '1.25rem 1.6rem', justifyContent: 'center' }}>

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
                    >{toRomaji(item.reading || item.word)}</motion.div>

                    {/* Glowing Divider */}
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

                    {/* Example sentence with Glassmorphism */}
                    {item.example && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.27, duration: 0.4 }}
                        style={dark ? { ...s.exampleBox, background: 'rgba(26, 21, 48, 0.55)', border: '1px solid var(--border-sakura)' } : s.exampleBox}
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
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', marginTop: '0.2rem' }}
                    >
                      <span style={s.emojiSmall}>
                        {item.emoji ? (
                          <span style={{ fontSize: '1.2rem' }}>{item.emoji}</span>
                        ) : (
                          <IllustratedIcon lucide={vocabIconFor(item) as any} size={14} />
                        )}
                      </span>
                      <span style={s.techLine}>✓ VERIFIED SYSTEM</span>
                    </motion.div>

                  </div>

                  <div style={dark ? { ...s.cTL, borderTopColor: 'rgba(255,200,0,0.35)', borderLeftColor: 'rgba(255,200,0,0.35)' } : s.cTL} />
                  <div style={dark ? { ...s.cBR, borderBottomColor: 'rgba(255,200,0,0.35)', borderRightColor: 'rgba(255,200,0,0.35)' } : s.cBR} />
                </motion.div>
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Controls: Refined hierarchy */}
      <div style={s.controls}>
        <motion.button 
          whileHover={{ x: -4 }} 
          whileTap={{ scale: 0.95 }} 
          onClick={() => go(-1)} 
          className="btn-sweep-sm" 
          style={{ padding: '0.6rem 1.4rem', fontSize: '0.82rem', flexDirection: 'column', gap: '2px', borderRadius: '60px', fontFamily: '"DM Sans", "Inter", sans-serif', letterSpacing: '1px' }}
        >
          <span>← PREV</span>
          <span style={{ fontSize: '0.7rem', opacity: 0.7, letterSpacing: '1px', fontWeight: 400, fontFamily: '"Noto Serif JP", serif' }}>前</span>
        </motion.button>

        <motion.button 
          whileHover={{ scale: 1.05 }} 
          whileTap={{ scale: 0.95 }} 
          onClick={handleFlip} 
          className="btn-sweep-sm" 
          style={{ padding: '0.65rem 1.8rem', flexDirection: 'column', gap: '2px', fontFamily: '"DM Sans", "Inter", sans-serif', letterSpacing: '1.2px' }}
        >
          <span>{flipped ? '↩ HIDE' : '↩ REVEAL'}</span>
          <span style={{ fontSize: '0.72rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400, fontFamily: '"Noto Serif JP", serif' }}>{flipped ? '隠す' : '確認'}</span>
        </motion.button>

        {/* Dominant Next Button */}
        <motion.button 
          whileHover={{ x: 4 }} 
          whileTap={{ scale: 0.95 }} 
          onClick={() => go(1)} 
          className="btn-sweep" 
          style={{ padding: '0.7rem 2.2rem', fontSize: '0.9rem', flexDirection: 'column', gap: '2px', fontFamily: '"DM Sans", "Inter", sans-serif', letterSpacing: '1.5px' }}
        >
          <span>NEXT →</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1.5px', fontWeight: 400, fontFamily: '"Noto Serif JP", serif' }}>次へ</span>
        </motion.button>
      </div>

      {/* Dots */}
      <div style={s.dots}>
        {vocab.slice(0, 30).map((_, i) => (
          <motion.div
            key={i}
            onClick={() => { setDir(i > idx ? 1 : -1); setIdx(i); setFlipped(false) }}
            animate={{ width: i === idx ? 22 : 6, background: i === idx ? 'var(--sakura)' : 'var(--border)' }}
            style={s.dot2}
          />
        ))}
      </div>
      <p style={s.keyHint}>← → arrow keys · space to flip</p>
    </div>
  )
}

let currentAudio: HTMLAudioElement | null = null;
function speakJP(text: string) {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
  }
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ja&q=${encodeURIComponent(text)}`;
  const audio = new Audio(url);
  audio.playbackRate = 0.85;
  
  let fallbackTriggered = false;
  audio.onerror = () => {
    if (fallbackTriggered) return;
    fallbackTriggered = true;
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const jaVoice = voices.find(v => v.lang.startsWith('ja') && (v.name.includes('Google') || v.name.includes('Natural'))) || voices.find(v => v.lang.startsWith('ja'));
    if (jaVoice) u.voice = jaVoice;
    window.speechSynthesis.speak(u);
  };
  
  audio.play().catch(audio.onerror);
  currentAudio = audio;
}

export function Empty({ msg, dark }: { msg: string; dark?: boolean }) {
  return (
    <div style={{
      color: dark ? 'rgba(255,255,255,0.3)' : 'var(--text-light)',
      padding: '3rem', textAlign: 'center', fontFamily: '"DM Sans", "Inter", "Noto Serif JP", sans-serif',
    }}>{msg}</div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { 
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', 
    background: 'radial-gradient(circle at top right, rgba(255,92,138,0.05), transparent 60%), radial-gradient(circle at bottom left, rgba(255,200,0,0.05), transparent 60%)',
    padding: '2.2rem 2rem', borderRadius: '32px', position: 'relative', overflow: 'hidden',
    boxShadow: 'inset 0 0 100px rgba(0,0,0,0.03)',
    width: '100%',
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' },
  title: { fontFamily: '"DM Sans", "Inter", sans-serif', fontSize: '1.3rem', fontWeight: 500, color: 'var(--text-main)', letterSpacing: '0.5px' },
  sub: { fontFamily: '"DM Sans", "Inter", sans-serif', fontSize: '0.72rem', color: 'var(--text-light)', letterSpacing: '1px' },
  counter: { display: 'flex', alignItems: 'baseline', gap: '2px' },
  cNum: { fontFamily: '"DM Sans", "Inter", sans-serif', fontSize: '2rem', fontWeight: 600, color: 'var(--sakura-dark)' },
  cOf: { fontFamily: '"DM Sans", "Inter", sans-serif', fontSize: '1rem', color: 'var(--text-light)' },
  track: { width: '100%', height: '3px', background: 'var(--bg-deep)', borderRadius: '4px', overflow: 'hidden' },
  fill: { height: '100%', background: 'linear-gradient(90deg, var(--sakura), var(--gold))', borderRadius: '4px', boxShadow: '0 0 12px var(--sakura-glow)' },
  cardOuter: { width: '100%', maxWidth: '460px', position: 'relative', zIndex: 1 },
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
    alignItems: 'center', gap: '0.75rem', padding: '2.2rem 1.8rem', width: '100%',
  },
  emoji: { fontSize: '3.6rem', lineHeight: 1, filter: 'drop-shadow(0 4px 15px rgba(212,112,138,0.5))' },
  word: { fontFamily: '"Inter", "Noto Sans JP", sans-serif', fontSize: '3.2rem', fontWeight: 300, color: 'var(--text-main)', textAlign: 'center', letterSpacing: '0.05em' },
  reading: { fontFamily: '"DM Sans", "Inter", sans-serif', fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-light)', letterSpacing: '1px' },
  hint: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.68rem', color: 'var(--text-light)', letterSpacing: '2.5px', textTransform: 'uppercase' as const, marginTop: '0.5rem' },
  dotSmall: { width: '4px', height: '4px', borderRadius: '50%', background: 'var(--sakura)', display: 'inline-block' },
  meaning: { fontFamily: '"Cormorant Garamond", serif', fontStyle: 'italic' as const, fontSize: '2.1rem', fontWeight: 500, color: 'var(--text-main)', textAlign: 'center', lineHeight: 1.2, letterSpacing: '0.02em', textShadow: 'none' },
  wordBack: { fontFamily: '"Inter", "Noto Sans JP", sans-serif', fontSize: '1.8rem', fontWeight: 500, color: 'var(--text-main)', textAlign: 'center', letterSpacing: '1px', marginBottom: '0.2rem' },
  romajiTag: { fontFamily: '"DM Sans", "Inter", sans-serif', fontSize: '0.85rem', fontWeight: 500, color: 'var(--sakura-dark)', letterSpacing: '5px', textAlign: 'center' as const, textTransform: 'uppercase' as const, opacity: 0.9, marginBottom: '0.4rem' },
  divider: { width: '60px', height: '1.5px', background: 'linear-gradient(90deg, transparent, var(--sakura), var(--gold), transparent)', margin: '0.2rem auto 0.6rem', boxShadow: '0 0 8px rgba(255,92,138,0.2)' },
  exampleBox: {
    background: 'rgba(212,112,138,0.06)', border: '1px solid rgba(212,112,138,0.2)',
    borderRadius: '16px', padding: '0.9rem 1.2rem', width: '100%', textAlign: 'center' as const,
    backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', marginTop: '0.5rem',
  },
  exampleLabel: { fontFamily: '"DM Sans", "Inter", sans-serif', fontSize: '0.62rem', letterSpacing: '3px', color: 'var(--gold)', marginBottom: '0.45rem', opacity: 0.85, fontWeight: 700, textTransform: 'uppercase' as const },
  exampleText: { fontFamily: '"Inter", "Noto Sans JP", sans-serif', fontSize: '1.05rem', fontWeight: 400, color: 'var(--text-main)', lineHeight: 1.5, marginBottom: '0.35rem' },
  exampleTrans: { fontFamily: '"Cormorant Garamond", serif', fontStyle: 'italic' as const, fontSize: '0.98rem', fontWeight: 400, color: 'var(--text-mid)', opacity: 0.9 },
  emojiSmall: { fontSize: '1.3rem' },
  techLine: { fontFamily: '"DM Sans", "Inter", sans-serif', fontSize: '0.6rem', fontWeight: 600, color: 'var(--gold)', letterSpacing: '3px', textTransform: 'uppercase' as const, opacity: 0.8 },
  cTL: { position: 'absolute', top: 14, left: 14, width: 20, height: 20, borderTop: '1.5px solid rgba(166,120,50,0.35)', borderLeft: '1.5px solid rgba(166,120,50,0.35)' },
  cBR: { position: 'absolute', bottom: 14, right: 14, width: 20, height: 20, borderBottom: '1.5px solid rgba(166,120,50,0.35)', borderRight: '1.5px solid rgba(166,120,50,0.35)' },
  controls: { display: 'flex', gap: '1rem', alignItems: 'center', width: '100%', justifyContent: 'center', zIndex: 1 },
  navLabel: { fontSize: '0.6rem', color: 'var(--text-light)', letterSpacing: '1.5px', fontFamily: '"DM Sans", "Inter", sans-serif', textTransform: 'uppercase' as const },
  dots: { display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '340px', zIndex: 1 },
  dot2: { height: '6px', borderRadius: '10px', cursor: 'pointer' },
  keyHint: { fontSize: '0.6rem', color: 'var(--text-light)', fontFamily: '"DM Sans", "Inter", sans-serif', textAlign: 'center', zIndex: 1, letterSpacing: '1px' },
}
