import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ThemeToggle from '../components/ThemeToggle'
import Flashcards from '../components/Flashcards'
import KanjiView from '../components/KanjiView'
import GrammarView from '../components/GrammarView'
import ListeningView from '../components/ListeningView'
import QuizView from '../components/QuizView'
import TextbookView from '../components/TextbookView'
import ReadingView from '../components/ReadingView'
import SakuraPetals from '../three/SakuraPetals'
import type { Lesson, LessonTab } from '../types'
import { lessonDisplayName } from '../utils/lessonDisplay'

const TABS: { id: LessonTab; jp: string; en: string; icon: string }[] = [
  { id: 'vocab', jp: '語彙', en: 'Vocab', icon: '🎴' },
  { id: 'kanji', jp: '漢字', en: 'Kanji', icon: '漢' },
  { id: 'grammar', jp: '文法', en: 'Grammar', icon: '📜' },
  { id: 'reading', jp: '読解', en: 'Reading', icon: '📖' },
  { id: 'listen', jp: '聴解', en: 'Listen', icon: '🎧' },
  { id: 'quiz', jp: '試験', en: 'Quiz', icon: '⚔️' },
  { id: 'textbook', jp: '教科書', en: 'Textbook', icon: '📚' },
]

const TAB_BG: Record<LessonTab, [string, string]> = {
  vocab: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #130a21, #080313)'],
  kanji: ['linear-gradient(180deg, #efe3ce 0%, #ead7b8 45%, #e8d3b1 100%)', 'linear-gradient(160deg, #1a080e, #0a0205)'],
  grammar: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #081713, #020a08)'],
  reading: ['linear-gradient(160deg, #ebe4d8, #ddd2c4)', 'linear-gradient(160deg, #101820, #060c12)'],
  listen: ['linear-gradient(160deg, #0a0508, #1a0e14)', 'linear-gradient(160deg, #070d24, #02050f)'],
  quiz: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #1e0909, #0a0202)'],
  textbook: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #0a1b24, #03090f)'],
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
  const [tab, setTab] = useState<LessonTab>('vocab')
  const forceDark = tab === 'listen'
  const dark = isDark || forceDark
  const tabBg = dark ? TAB_BG[tab][1] : TAB_BG[tab][0]

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: tabBg, transition: 'background 0.5s', position: 'relative' }}
    >
      {/* Animated Sakura Background */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <SakuraPetals count={45} dark={dark} />
      </div>

      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
        padding: '0.875rem 1.25rem',
        background: dark ? 'rgba(6,4,16,0.92)' : 'rgba(239,227,206,0.92)',
        backdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${dark ? 'rgba(255,200,0,0.08)' : 'rgba(166,120,50,0.12)'}`,
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <motion.button whileHover={{ x: -3 }} onClick={onBack} className="btn-sweep-sm" style={{ padding: '5px 14px', fontSize: '0.85rem', flexDirection: 'column', gap: '2px' }}>
          <span>← MAP</span>
          <span style={{ fontSize: '0.65rem', opacity: 0.8, letterSpacing: '1px', fontWeight: 400 }}>マップ</span>
        </motion.button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', flex: 1 }}>
          <span style={{
            fontSize: '0.55rem', letterSpacing: '3px',
            color: dark ? 'rgba(255,255,255,0.25)' : 'var(--text-light)',
            textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace',
          }}>LESSON {String(lesson.lessonNumber ?? lesson.id).padStart(2, '0')}</span>
          <span style={{
            fontFamily: 'M PLUS U, sans-serif', fontWeight: 600, fontSize: '0.95rem',
            color: dark ? 'white' : 'var(--text-main)',
          }}>{lessonDisplayName(lesson)}</span>
        </div>

        <span style={{
          fontSize: '0.68rem', color: 'var(--sakura)', fontFamily: 'JetBrains Mono, monospace',
          padding: '3px 10px', border: '1px solid var(--border-sakura)', borderRadius: '20px',
          background: 'var(--sakura-pale)', whiteSpace: 'nowrap',
        }}>🌸 {lesson.topic}</span>

        <ThemeToggle isDark={isDark} onToggle={onThemeToggle} />
      </div>

      {/* Tab bar */}
      <div style={{
        display: 'flex', overflowX: 'auto', scrollbarWidth: 'none',
        background: dark ? 'rgba(6,3,14,0.75)' : 'rgba(245,236,220,0.75)',
        backdropFilter: 'blur(30px)',
        borderBottom: `1px solid ${dark ? 'rgba(255,255,255,0.04)' : 'rgba(166,120,50,0.08)'}`,
        padding: '1.25rem 1.5rem',
        gap: '0.875rem',
        position: 'relative',
      }}>
        {TABS.map(t => {
          const active = tab === t.id
          return (
            <motion.button
              key={t.id}
              whileHover={{ y: -6, scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setTab(t.id)}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                padding: '1.25rem 1.2rem', cursor: 'pointer',
                background: dark ? 'rgba(255,255,255,0.02)' : 'rgba(20,10,15,0.02)',
                border: active
                  ? dark ? '1px solid rgba(255,92,138,0.45)' : '1px solid rgba(212,112,138,0.5)'
                  : dark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.06)',
                borderRadius: '20px', position: 'relative', minWidth: '120px',
                transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: active
                  ? dark ? '0 15px 30px rgba(255,92,138,0.15)' : '0 15px 30px rgba(212,112,138,0.15)'
                  : dark ? '0 15px 30px rgba(0,0,0,0.3)' : '0 5px 20px rgba(0,0,0,0.05)',
                backdropFilter: 'blur(10px)', flexShrink: 0,
              }}
            >
              {/* Active glow dot */}
              {active && (
                <motion.span
                  layoutId="tab-indicator"
                  style={{
                    position: 'absolute', top: 10, right: 10,
                    width: 5, height: 5, borderRadius: '50%',
                    background: dark ? '#ff6fa8' : '#c04070',
                    boxShadow: dark ? '0 0 8px 3px rgba(255,92,138,0.7)' : '0 0 6px 3px rgba(200,80,120,0.5)',
                  }}
                />
              )}

              <motion.span
                animate={{ scale: active ? 1.1 : 1 }}
                style={{ 
                  fontSize: '2rem', marginBottom: '0.6rem', 
                  color: t.id === 'kanji'
                    ? dark
                      ? '#ffffff'
                      : '#1a0e06'
                    : undefined,
                  filter: active ? (dark ? 'drop-shadow(0 0 10px rgba(255,92,138,0.4))' : 'drop-shadow(0 0 10px rgba(212,112,138,0.4))') : 'drop-shadow(0 0 10px rgba(0,0,0,0.05))' 
                }}
              >
                {t.icon}
              </motion.span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem', width: '100%' }}>
                <span style={{
                  fontFamily: 'M PLUS U, "Noto Serif JP", sans-serif', fontSize: '0.65rem', 
                  color: active ? (dark ? '#ff9ec0' : '#a8365a') : (dark ? 'rgba(255,255,255,0.4)' : 'rgba(212,112,138,0.8)'),
                  letterSpacing: '3px', textAlign: 'center', textTransform: 'uppercase',
                  transition: 'color 0.2s', marginLeft: '3px',
                }}>{t.jp}</span>
                <span style={{
                  fontFamily: 'M PLUS U, sans-serif', fontSize: '1.15rem', fontWeight: active ? 600 : 400,
                  color: active ? (dark ? '#ffffff' : '#1a0e06') : (dark ? 'rgba(255,255,255,0.8)' : 'rgba(26,14,6,0.8)'),
                  textAlign: 'center', transition: 'all 0.2s',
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
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {tab === 'vocab' && <Flashcards vocab={lesson.vocabulary ?? []} dark={dark} />}
            {tab === 'kanji' && <KanjiView kanji={lesson.kanji ?? []} dark={dark} />}
            {tab === 'grammar' && <GrammarView grammar={lesson.grammar ?? []} dark={dark} />}
            {tab === 'reading' && <ReadingView reading={lesson.reading ?? []} dark={dark} />}
            {tab === 'listen' && <ListeningView lines={lesson.listening ?? []} />}
            {tab === 'quiz' && <QuizView quiz={lesson.quiz ?? []} level={level} lessonId={lesson.id} onDone={onXP} />}
            {tab === 'textbook' && <TextbookView level={level} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
