import { motion, AnimatePresence } from 'framer-motion'
import ThemeToggle from '../components/ThemeToggle'
import Flashcards from '../components/Flashcards'
import KanjiView from '../components/KanjiView'
import GrammarView from '../components/GrammarView'
import ListeningView from '../components/ListeningView'
import QuizView from '../components/QuizView'
import TextbookView from '../components/TextbookView'
import ReadingView from '../components/ReadingView'
import type { Lesson, LessonTab } from '../types'
import { lessonDisplayName } from '../utils/lessonDisplay'
import { useAppStore } from '../store/appStore'
import IllustratedIcon from '../components/IllustratedIcon'
import type { IllustratedIconName } from '../components/IllustratedIcon'

const TABS: { id: LessonTab; jp: string; en: string; icon: IllustratedIconName }[] = [
  { id: 'vocab', jp: '語彙', en: 'Vocab', icon: 'vocab' },
  { id: 'kanji', jp: '漢字', en: 'Kanji', icon: 'kanji' },
  { id: 'grammar', jp: '文法', en: 'Grammar', icon: 'grammar' },
  { id: 'reading', jp: '読解', en: 'Reading', icon: 'reading' },
  { id: 'listen', jp: '聴解', en: 'Listen', icon: 'listening' },
  { id: 'quiz', jp: '試験', en: 'Quiz', icon: 'quiz' },
  { id: 'textbook', jp: '教科書', en: 'Textbook', icon: 'textbook' },
]

const TAB_BG: Record<LessonTab, [string, string]> = {
  vocab: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #0c081a, #060410)'],
  kanji: ['linear-gradient(180deg, #efe3ce 0%, #ead7b8 45%, #e8d3b1 100%)', 'linear-gradient(160deg, #0c081a, #060410)'],
  grammar: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #0c081a, #060410)'],
  reading: ['linear-gradient(160deg, #ebe4d8, #ddd2c4)', 'linear-gradient(160deg, #0c081a, #060410)'],
  listen: ['linear-gradient(160deg, #0a0508, #1a0e14)', 'linear-gradient(160deg, #0c081a, #060410)'],
  quiz: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #0c081a, #060410)'],
  textbook: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #0c081a, #060410)'],
}

interface Props {
  isDark: boolean
  onThemeToggle: () => void
  lesson: Lesson
  level: string
  onBack: () => void
  onXP: (xp: number) => void
}

export default function LessonView({ isDark, onThemeToggle, lesson, level, onBack, onXP }: Props) {
  const { currentTab: tab, setCurrentTab: setTab } = useAppStore();
  const forceDark = tab === 'listen'
  const dark = isDark || forceDark
  const tabBg = dark ? TAB_BG[tab][1] : TAB_BG[tab][0]

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: tabBg, transition: 'background 0.5s', position: 'relative' }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
        padding: '0.875rem 1.25rem',
        background: dark ? '#060410' : '#efe3ce',
        backdropFilter: dark ? 'none' : 'blur(20px)',
        borderBottom: `1px solid ${dark ? 'rgba(255,255,255,0.04)' : 'rgba(166,120,50,0.12)'}`,
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <motion.button whileHover={{ x: -3 }} onClick={onBack} className="btn-sweep-sm" style={{ padding: '5px 14px', fontSize: '0.85rem', flexDirection: 'column', gap: '2px' }}>
          <span>← MAP</span>
          <span style={{ fontSize: '0.75rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>マップ</span>
        </motion.button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', flex: 1 }}>
          <span style={{
            fontSize: '0.55rem', letterSpacing: '3px',
            color: dark ? 'rgba(255,255,255,0.25)' : 'var(--text-light)',
            textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace',
          }}>LESSON {String(lesson.lessonNumber ?? lesson.id).padStart(2, '0')}</span>
          <span style={{
            fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: '0.95rem',
            color: dark ? 'white' : 'var(--text-main)',
          }}>{lessonDisplayName(lesson)}</span>
        </div>

        <span style={{
          fontSize: '0.68rem', color: 'var(--sakura)', fontFamily: 'JetBrains Mono, monospace',
          padding: '3px 10px', border: '1px solid var(--border-sakura)', borderRadius: '20px',
          background: 'var(--sakura-pale)', whiteSpace: 'nowrap',
          display: 'inline-flex', alignItems: 'center', gap: '4px'
        }}>
          <IllustratedIcon name="sakura" size={12} />
          <span>{lesson.topic}</span>
        </span>

        <ThemeToggle isDark={isDark} onToggle={onThemeToggle} />
      </div>

      {/* Tab bar */}
      <div style={{
        display: 'flex', overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none',
        background: dark 
          ? '#0c081a'
          : 'rgba(239, 227, 206, 0.4)',
        backdropFilter: dark ? 'none' : 'blur(30px)',
        borderBottom: dark ? `1px solid rgba(255,255,255,0.04)` : `1px solid rgba(166,120,50,0.15)`,
        padding: '2rem 3rem',
        gap: '1.5rem',
        position: 'relative',
        boxShadow: 'none',
      }}>
        {/* Ambient atmospheric lighting behind tabs */}
        <div style={{ position: 'absolute', top: '-50%', left: '20%', width: '60%', height: '200%', background: 'radial-gradient(circle, rgba(255,70,140,0.03) 0%, transparent 70%)', pointerEvents: 'none' }} />
        
        {TABS.map(t => {
          const active = tab === t.id
          return (
            <motion.button
              key={t.id}
              whileHover={{ 
                y: -6, 
                scale: 1.015,
                boxShadow: active 
                  ? dark ? '0 15px 40px rgba(255,70,140,0.35), inset 0 1px 0 rgba(255,255,255,0.2)' : '0 15px 40px rgba(255,70,140,0.2), inset 0 1px 0 rgba(255,255,255,0.8)'
                  : dark ? '0 15px 45px rgba(0,0,0,0.6), 0 0 20px rgba(255,255,255,0.08), inset 0 1px 0 rgba(255,255,255,0.15)' : '0 15px 30px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,1)',
                borderColor: active 
                  ? dark ? 'rgba(255,120,180,0.8)' : 'rgba(255,90,140,0.8)'
                  : dark ? 'rgba(255,255,255,0.25)' : 'rgba(200,160,120,0.4)',
              }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setTab(t.id)}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                padding: '1.8rem 1.2rem', cursor: 'pointer',
                background: dark 
                  ? (active ? 'linear-gradient(180deg, rgba(26,14,32,0.95), rgba(16,8,22,0.98))' : 'linear-gradient(180deg, rgba(18,10,22,0.92), rgba(10,5,14,0.96))')
                  : 'linear-gradient(180deg, rgba(245,236,220,0.4), rgba(239,227,206,0.6))',
                border: active
                  ? dark ? '1px solid rgba(255,120,180,0.6)' : '1px solid rgba(255,90,140,0.7)'
                  : dark ? '1px solid rgba(255,255,255,0.15)' : '1px solid rgba(212,175,135,0.5)',
                borderRadius: '28px', position: 'relative', minWidth: '135px',
                transition: 'all 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                boxShadow: active
                  ? dark ? '0 10px 40px rgba(255,70,140,0.25), inset 0 1px 0 rgba(255,255,255,0.15)' : '0 10px 30px rgba(255,70,140,0.15), inset 0 1px 0 rgba(255,255,255,0.8)'
                  : dark ? '0 10px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.08)' : '0 8px 25px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,0.4)',
                backdropFilter: 'blur(20px)', flexShrink: 0,
              }}
            >
              {/* Active glow radial background */}
              {active && (
                <div style={{
                  position: 'absolute', inset: 0,
                  background: dark 
                    ? 'radial-gradient(circle at 50% 30%, rgba(255,70,140,0.15) 0%, transparent 60%)'
                    : 'radial-gradient(circle at 50% 30%, rgba(255,92,138,0.08) 0%, transparent 60%)',
                  borderRadius: '28px', pointerEvents: 'none',
                }} />
              )}
              


              {/* Floating particles around active card */}
              {active && (
                <>
                  <motion.div animate={{ y: [0, -10, 0], opacity: [0, 0.8, 0] }} transition={{ duration: 2, repeat: Infinity }} style={{ position: 'absolute', top: 20, left: 20, width: 3, height: 3, background: '#ff9ab5', borderRadius: '50%', boxShadow: '0 0 8px #ff9ab5', pointerEvents: 'none' }} />
                  <motion.div animate={{ y: [0, -15, 0], opacity: [0, 0.6, 0] }} transition={{ duration: 3, delay: 1, repeat: Infinity }} style={{ position: 'absolute', top: 40, right: 25, width: 2, height: 2, background: '#ff9ab5', borderRadius: '50%', boxShadow: '0 0 6px #ff9ab5', pointerEvents: 'none' }} />
                </>
              )}

              {/* Icon Container */}
              <div className={`icon-well ${active ? 'active' : ''}`} style={{ marginBottom: '1.2rem' }}>
                <IllustratedIcon name={t.icon} size={36} active={active} />
              </div>

              {/* Text Hierarchy */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', width: '100%', position: 'relative', zIndex: 2 }}>
                <span style={{
                  fontFamily: '"Noto Sans JP", sans-serif', fontSize: '0.65rem', 
                  color: active 
                    ? (dark ? '#ff9ab5' : '#d45b7a') 
                    : (dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.45)'),
                  letterSpacing: '0.3em', textAlign: 'center', fontWeight: 400,
                  transition: 'color 0.3s',
                }}>{t.jp}</span>
                <span style={{
                  fontFamily: '"Noto Sans JP", sans-serif', fontSize: '1.15rem', fontWeight: 600,
                  color: active 
                    ? (dark ? '#ffffff' : '#1a0a10') 
                    : (dark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)'),
                  textAlign: 'center', transition: 'all 0.3s',
                  letterSpacing: '0.05em'
                }}>{t.en}</span>
              </div>
            </motion.button>
          )
        })}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '1.75rem', maxWidth: '850px', margin: '0 auto', width: '100%', position: 'relative', zIndex: 1 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {tab === 'vocab' && <Flashcards vocab={lesson.vocabulary ?? []} dark={dark} />}
            {tab === 'kanji' && <KanjiView kanji={lesson.kanji ?? []} dark={dark} />}
            {tab === 'grammar' && <GrammarView grammar={lesson.grammar ?? []} dark={dark} />}
            {tab === 'reading' && <ReadingView reading={lesson.reading ?? []} dark={dark} />}
            {tab === 'listen' && <ListeningView lines={lesson.listening ?? []} />}
            {tab === 'quiz' && <QuizView quiz={lesson.quiz ?? []} level={level} lessonId={lesson.id} onDone={onXP} dark={dark} />}
            {tab === 'textbook' && <TextbookView level={level} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
