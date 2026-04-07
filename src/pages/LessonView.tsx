import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ThemeToggle from '../components/ThemeToggle'
import Flashcards from '../components/Flashcards'
import KanjiView from '../components/KanjiView'
import GrammarView from '../components/GrammarView'
import ListeningView from '../components/ListeningView'
import QuizView from '../components/QuizView'
import TextbookView from '../components/TextbookView'
import SakuraPetals from '../three/SakuraPetals'
import type { Lesson, LessonTab } from '../types'

const TABS: { id: LessonTab; jp: string; en: string; icon: string }[] = [
  { id: 'vocab', jp: '語彙', en: 'Vocab', icon: '🎴' },
  { id: 'kanji', jp: '漢字', en: 'Kanji', icon: '漢' },
  { id: 'grammar', jp: '文法', en: 'Grammar', icon: '📜' },
  { id: 'listen', jp: '聴解', en: 'Listen', icon: '🎧' },
  { id: 'quiz', jp: '試験', en: 'Quiz', icon: '⚔️' },
  { id: 'textbook', jp: '教科書', en: 'Textbook', icon: '📚' },
]

const TAB_BG: Record<LessonTab, [string, string]> = {
  vocab: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #130a21, #080313)'],
  kanji: ['linear-gradient(160deg, #1c1008, #2d1a24)', 'linear-gradient(160deg, #1a080e, #0a0205)'],
  grammar: ['linear-gradient(160deg, #efe3ce, #e4d4ba)', 'linear-gradient(160deg, #081713, #020a08)'],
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
  const forceDark = tab === 'kanji' || tab === 'listen'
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
        <motion.button whileHover={{ x: -3 }} onClick={onBack} style={{
          background: 'none', border: `1px solid ${dark ? 'rgba(255,255,255,0.08)' : 'var(--border)'}`,
          borderRadius: '40px', color: dark ? 'rgba(255,255,255,0.5)' : 'var(--text-light)',
          padding: '5px 14px', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', fontSize: '0.85rem',
        }}>← Map</motion.button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', flex: 1 }}>
          <span style={{
            fontSize: '0.55rem', letterSpacing: '3px',
            color: dark ? 'rgba(255,255,255,0.25)' : 'var(--text-light)',
            textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace',
          }}>LESSON {String(lesson.id).padStart(2, '0')}</span>
          <span style={{
            fontFamily: 'Cormorant Garamond, serif', fontWeight: 600, fontSize: '0.95rem',
            color: dark ? 'white' : 'var(--text-main)',
          }}>{lesson.title}</span>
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
        background: dark ? 'rgba(4,2,10,0.85)' : 'rgba(239,227,206,0.85)',
        borderBottom: `1px solid ${dark ? 'rgba(255,255,255,0.04)' : 'rgba(166,120,50,0.08)'}`,
        backdropFilter: 'blur(30px)',
        padding: '1.2rem 1.5rem',
        gap: '1rem',
      }}>
        {TABS.map(t => {
          const active = tab === t.id
          return (
            <motion.button
              key={t.id}
              whileHover={{ y: -3, scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setTab(t.id)}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px',
                padding: '1rem 1.5rem', cursor: 'pointer',
                background: active ? (dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.5)') : (dark ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.2)'),
                color: active ? (dark ? 'var(--sakura-light)' : 'var(--sakura-dark)') : (dark ? 'rgba(255,255,255,0.4)' : 'var(--text-light)'),
                borderRadius: '24px',
                position: 'relative', whiteSpace: 'nowrap', minWidth: '100px',
                transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                boxShadow: active ? (dark ? '0 12px 24px rgba(0,0,0,0.3)' : '0 12px 24px rgba(255,92,138,0.15)') : 'none',
                border: active ? `1px solid ${dark ? 'rgba(255,255,255,0.15)' : 'var(--sakura-dark)'}` : `1px solid ${dark ? 'transparent' : 'rgba(255,255,255,0.4)'}`
              }}
            >
              <motion.span 
                animate={{ scale: active ? 1.2 : 1 }} 
                style={{ fontSize: '1.6rem', filter: active && dark ? 'drop-shadow(0 0 8px rgba(255,255,255,0.3))' : 'none' }}
              >
                {t.icon}
              </motion.span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                <span style={{ fontFamily: 'Noto Serif JP, serif', fontSize: '1rem', fontWeight: 700 }}>{t.jp}</span>
                <span style={{ fontSize: '0.65rem', letterSpacing: '1.5px', textTransform: 'uppercase', opacity: active ? 0.9 : 0.6, fontFamily: 'JetBrains Mono, monospace' }}>{t.en}</span>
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
            {tab === 'kanji' && <KanjiView kanji={lesson.kanji ?? []} />}
            {tab === 'grammar' && <GrammarView grammar={lesson.grammar ?? []} dark={dark} />}
            {tab === 'listen' && <ListeningView lines={lesson.listening ?? []} />}
            {tab === 'quiz' && <QuizView quiz={lesson.quiz ?? []} level={level} lessonId={lesson.id} onDone={onXP} />}
            {tab === 'textbook' && <TextbookView level={level} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
