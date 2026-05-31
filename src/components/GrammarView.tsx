import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { GrammarPoint } from '../types'
import { Empty } from './Flashcards'
import { useAppStore } from '../store/appStore'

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

interface Props { grammar: GrammarPoint[]; dark?: boolean }

export default function GrammarView({ grammar, dark }: Props) {
  const [gIdx, setGIdx] = useState(0)
  const [exIdx, setExIdx] = useState(0)
  const [showExplanation, setShowExplanation] = useState(true)
  const { presentation, advancePresentation, setGrammarIdx } = useAppStore()

  useEffect(() => {
    setGrammarIdx(gIdx)
  }, [gIdx, setGrammarIdx])

  // Presentation Auto-Play
  useEffect(() => {
    if (!presentation.active || presentation.type !== 'grammar' || !presentation.items.length) return;
    
    const currentItem = presentation.items[presentation.currentIndex];
    if (!currentItem) return;

    const matchIdx = typeof currentItem.id === 'number' ? currentItem.id : Number(currentItem.id);
    
    if (!isNaN(matchIdx) && matchIdx >= 0 && matchIdx < grammar.length) {
      setGIdx(matchIdx);
    } else {
      setGIdx(presentation.currentIndex % grammar.length);
    }
    
    setShowExplanation(true);
    setExIdx(0);

    const nextTimer = setTimeout(() => {
      advancePresentation();
    }, 8000); // 8s per grammar point

    return () => {
      clearTimeout(nextTimer);
    };
  }, [presentation.active, presentation.type, presentation.currentIndex, grammar, advancePresentation]);

  if (!grammar || !grammar.length) return <Empty msg="No grammar points for this lesson." dark={dark} />

  const safeGIdx = gIdx >= grammar.length ? 0 : gIdx;
  const g = grammar[safeGIdx] || grammar[0];
  const examples = g.examples || [];
  const safeExIdx = exIdx >= examples.length ? 0 : exIdx;
  
  const explanationText =
    g.explanation?.trim() ||
    [g.structure, g.meaning].filter(Boolean).join('\n\n').trim() ||
    '';

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div style={s.title}>文法 · Grammar</div>
        <div style={s.counter}>{safeGIdx + 1}/{grammar.length}</div>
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
                background: i === safeGIdx ? 'var(--sakura-pale)' : 'transparent',
                borderColor: i === safeGIdx ? 'var(--border-sakura)' : 'var(--border)',
                color: i === safeGIdx ? 'var(--sakura-dark)' : 'var(--text-light)',
              }}
            >
              {i + 1}. {(gp.point || '').slice(0, 20)}{(gp.point || '').length > 20 ? '...' : ''}
            </motion.button>
          ))}
        </div>
      )}

      {/* Grammar card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={safeGIdx}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          style={s.card}
        >
          {/* Pattern */}
          <div style={s.pattern}>{g.point || 'Grammar Point'}</div>

          {/* Explanation toggle */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={() => setShowExplanation(!showExplanation)}
            className="btn-sweep-sm"
            style={{ marginBottom: '0.8rem', flexDirection: 'column', gap: '2px' }}
          >
            <span>{showExplanation ? '▲ HIDE' : '▼ DETAILS'}</span>
            <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>{showExplanation ? '隠す' : '詳細'}</span>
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
                {explanationText}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      {/* Examples carousel */}
      <div style={s.exSection}>
        <div style={s.exHeader}>
          <span style={s.exLabel}>例文 · EXAMPLES</span>
          <span style={s.exCounter}>{examples.length > 0 ? safeExIdx + 1 : 0}/{examples.length}</span>
        </div>

        <div style={s.exTrack}>
          <motion.div style={s.exFill} animate={{ width: ((safeExIdx + 1) / Math.max(1, examples.length) * 100) + '%' }} />
        </div>

        <AnimatePresence mode="wait">
          {examples.length > 0 && (
            <motion.div
              key={safeExIdx}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              style={s.exCard}
            >
              <div style={s.exNum}>例 {String(safeExIdx + 1).padStart(2, '0')}</div>
              <div style={s.exText}>{examples[safeExIdx]}</div>
              <button
                className="btn-sweep-sm"
                onClick={() => speakJP(examples[safeExIdx])}
                style={{ marginTop: '0.75rem', fontSize: '0.75rem', padding: '0.35rem 1rem', flexDirection: 'column', gap: '2px' }}
              >
                <span>🔊 SPEAK</span>
                <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>発音</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div style={s.exControls}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.2rem' }}>
            <motion.button
              whileHover={{ x: -3 }} whileTap={{ scale: 0.95 }}
              onClick={() => setExIdx(i => Math.max(0, i - 1))}
              className="btn-sweep-sm"
              disabled={safeExIdx === 0}
              style={{ flexDirection: 'column', gap: '2px' }}
            >
              <span>← PREVIOUS</span>
              <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>前</span>
            </motion.button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.2rem' }}>
            <motion.button
              whileHover={{ x: 3 }} whileTap={{ scale: 0.95 }}
              onClick={() => setExIdx(i => Math.min(examples.length - 1, i + 1))}
              className="btn-sweep-sm"
              disabled={safeExIdx >= examples.length - 1}
              style={{ flexDirection: 'column', gap: '2px' }}
            >
              <span>NEXT →</span>
              <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>次</span>
            </motion.button>
          </div>
        </div>

        {/* Example dots */}
        <div style={s.exDots}>
          {examples.slice(0, 20).map((_, i) => (
            <motion.div
              key={i}
              onClick={() => setExIdx(i)}
              animate={{
                width: i === safeExIdx ? 18 : 5,
                background: i === safeExIdx ? 'var(--sakura-dark)' : 'var(--sakura-pale)',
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
  title: { fontFamily: 'Inter, sans-serif', fontSize: '1.3rem', fontWeight: 600, color: 'var(--text-main)' },
  counter: { fontFamily: 'Inter, sans-serif', fontSize: '0.85rem', fontWeight: 700, color: 'var(--sakura-dark)' },
  pointTabs: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  pointTab: {
    padding: '6px 14px', borderRadius: '20px', border: '1px solid',
    cursor: 'pointer', fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.78rem',
    fontWeight: 500, background: 'transparent', transition: 'all 0.2s',
  },
  card: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: '20px', padding: '2rem', boxShadow: 'var(--shadow-card)',
  },
  pattern: {
    fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '1.6rem', fontWeight: 600,
    color: 'var(--sakura-dark)', marginBottom: '1rem', lineHeight: 1.4,
    padding: '0.75rem 1rem', background: 'var(--sakura-pale)',
    borderRadius: '12px', border: '1px solid var(--border-sakura)',
  },
  explToggle: {
    background: 'none', border: 'none', color: 'var(--text-light)',
    fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'Inter, "Noto Serif JP", sans-serif',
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
    fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '1.05rem',
    color: 'var(--text-main)', lineHeight: 1.8,
  },
  exControls: { display: 'flex', justifyContent: 'space-between', gap: '1rem' },
  exBtn: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    color: 'var(--text-light)', padding: '8px 20px', borderRadius: '40px',
    cursor: 'pointer', fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.85rem',
  },
  exBtnNext: {
    background: 'var(--ink)', color: 'var(--bg-card)', border: 'none',
    padding: '8px 24px', borderRadius: '40px', cursor: 'pointer',
    fontFamily: 'Inter, "Noto Serif JP", sans-serif', fontSize: '0.85rem', fontWeight: 500,
  },
  exDots: { display: 'flex', gap: '3px', justifyContent: 'center', flexWrap: 'wrap' },
  exDot: { height: '5px', borderRadius: '10px', cursor: 'pointer' },
}
