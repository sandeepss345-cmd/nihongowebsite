import { motion } from 'framer-motion'
import ThemeToggle from '../components/ThemeToggle'

interface Props {
  isDark: boolean
  onThemeToggle: () => void
  totalXP: number
  streak: number
  onSelect: (level: string) => void
  onBack: () => void
}

export default function LevelSelect({ isDark, onThemeToggle, totalXP, streak, onSelect, onBack }: Props) {
  const levels = [
    {
      id: 'n5', n: 'N5', jp: '初級', en: 'Beginner',
      desc: 'Minna no Nihongo I · Lessons 1-10',
      detail: '400+ vocabulary · 50 kanji · 25 lessons',
      color: '#ff5c8a', emoji: '🌸',
    },
    {
      id: 'n4', n: 'N4', jp: '初中級', en: 'Elementary',
      desc: 'Minna no Nihongo II · Lessons 1-5',
      detail: '150+ vocabulary · 25 kanji · 5 lessons',
      color: '#ffc800', emoji: '⛩️',
    },
  ]

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      style={s.wrap}
    >
      {/* Header */}
      <div style={s.header}>
        <div style={s.headerLeft}>
          <motion.button whileHover={{ x: -3 }} onClick={onBack} className="btn-sweep-sm" style={{ padding: '5px 16px', fontSize: '0.85rem', flexDirection: 'column', gap: '2px' }}>
            <span>← HOME</span>
            <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>ホーム</span>
          </motion.button>
          <span style={s.logo}>日本語パートナー</span>
        </div>

        <div style={s.headerRight}>
          <div style={s.statChip}>⚡ {totalXP} XP</div>
          {streak > 0 && <div style={s.statChip}>🔥 {streak} day streak</div>}
          <ThemeToggle isDark={isDark} onToggle={onThemeToggle} />
        </div>
      </div>

      {/* Main content */}
      <div style={s.content}>
        <motion.div
          initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          style={s.titleWrap}
        >
          <div style={s.eyebrow}>レベルを選択 · SELECT LEVEL</div>
          <h1 style={s.title}>Choose Your Path</h1>
          <p style={s.subtitle}>Each level follows the Minna no Nihongo curriculum</p>
        </motion.div>

        <div style={s.grid}>
          {levels.map((l, i) => (
            <motion.div
              key={l.id}
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.2 + i * 0.15, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <motion.div
                whileHover={{ y: -12, scale: 1.03, boxShadow: `0 30px 80px ${l.color}30` }}
                style={{ ...s.card, borderColor: l.color + '20' }}
              >
                {/* Glow effect */}
                <div style={{ ...s.cardGlow, background: `radial-gradient(circle at 50% 0%, ${l.color}15, transparent 70%)` }} />

                <div style={s.cardContent}>
                  <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>{l.emoji}</div>
                  <div style={{ ...s.cardN, color: l.color, textShadow: `0 0 30px ${l.color}50` }}>{l.n}</div>
                  <div style={s.cardJP}>{l.jp}</div>
                  <div style={s.cardEn}>{l.en}</div>
                  <div style={s.divider} />
                  <div style={s.cardDesc}>{l.desc}</div>
                  <div style={s.cardDetail}>{l.detail}</div>

                  <motion.button
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onSelect(l.id)}
                    className="btn-sweep"
                    style={{ padding: '0.75rem 2.5rem', fontSize: '1rem', marginTop: '1rem', flexDirection: 'column', gap: '4px' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>START</span>
                      <motion.span animate={{ x: [0, 5, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>→</motion.span>
                    </div>
                    <span style={{ fontSize: '0.8rem', opacity: 0.8, letterSpacing: '2px', fontWeight: 400 }}>開始</span>
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

const s: Record<string, React.CSSProperties> = {
  wrap: { minHeight: '100vh', background: 'var(--bg-base)', display: 'flex', flexDirection: 'column' },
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
    background: 'none', border: '1.5px solid var(--border-sakura)', borderRadius: '40px',
    color: 'var(--sakura-dark)', padding: '5px 16px', cursor: 'pointer',
    fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.85rem',
    transition: 'all 0.3s',
  },
  logo: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.85rem', fontWeight: 300, color: 'var(--text-light)', letterSpacing: '1px' },
  statChip: {
    fontSize: '0.72rem', fontFamily: 'JetBrains Mono, monospace',
    padding: '4px 12px', borderRadius: '20px',
    background: 'var(--gold-pale)', border: '1px solid var(--border)',
    color: 'var(--gold)',
  },
  content: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem 2rem' },
  titleWrap: { textAlign: 'center', marginBottom: '3rem' },
  eyebrow: { fontSize: '0.65rem', letterSpacing: '4px', color: 'var(--sakura)', fontFamily: 'JetBrains Mono, monospace', marginBottom: '0.75rem' },
  title: { fontFamily: 'M PLUS U, sans-serif', fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 300, color: 'var(--text-main)', marginBottom: '0.75rem' },
  subtitle: { fontSize: '0.95rem', color: 'var(--text-light)', fontWeight: 300 },
  grid: { display: 'flex', gap: '2rem', flexWrap: 'wrap', justifyContent: 'center' },
  card: {
    background: 'var(--bg-card)', border: '1px solid',
    borderRadius: '24px', padding: 0, cursor: 'default',
    width: '300px', position: 'relative', overflow: 'hidden',
    boxShadow: 'var(--shadow-card)', textAlign: 'center',
    fontFamily: 'inherit', color: 'inherit',
  },
  cardGlow: { position: 'absolute', inset: 0, pointerEvents: 'none' },
  cardContent: { position: 'relative', zIndex: 1, padding: '2.5rem 2rem' },
  cardN: { fontFamily: 'Orbitron, sans-serif', fontSize: '3rem', fontWeight: 900, marginBottom: '4px' },
  cardJP: { fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.3rem' },
  cardEn: { fontFamily: 'M PLUS U, sans-serif', fontSize: '1.6rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '1rem' },
  divider: { width: '50px', height: '1px', background: 'var(--border)', margin: '0 auto 1rem' },
  cardDesc: { fontSize: '0.82rem', color: 'var(--text-mid)', marginBottom: '0.3rem', lineHeight: 1.6 },
  cardDetail: { fontSize: '0.7rem', color: 'var(--text-light)', fontFamily: 'JetBrains Mono, monospace', marginBottom: '0.5rem' },
  startTag: {
    display: 'inline-block', padding: '6px 18px', borderRadius: '20px',
    border: '1px solid', fontSize: '0.78rem', fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontWeight: 500,
  },
}
