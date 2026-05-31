import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from './hooks/useTheme'
import HomePage from './pages/HomePage'
import LevelSelect from './pages/LevelSelect'
import LessonMap from './pages/LessonMap'
import LessonView from './pages/LessonView'
import AIChatBot from './components/AIChatBot'
import GlobalSakuraBackground from './three/GlobalSakuraBackground'
import { useAppStore } from './store/appStore'

export default function App() {
  const { isDark, toggle } = useTheme()
  const [
    petalsOn, setPetalsOn
  ] = useState<boolean>(() => {
    try { return localStorage.getItem('sakura-petals') !== 'off' } catch { return true }
  })

  function togglePetals() {
    setPetalsOn(prev => {
      const next = !prev
      try { localStorage.setItem('sakura-petals', next ? 'on' : 'off') } catch {}
      return next
    })
  }
  const { 
    screen, setScreen, 
    level, 
    lessons, setLessons, 
    currentLesson, 
    totalXP, setTotalXP, 
    streak, setStreak,
    selectLevel, openLesson
  } = useAppStore()

  useEffect(() => {
    fetch('/api/user')
      .then(r => r.json())
      .then(u => {
        setTotalXP(u.total_xp ?? 0)
        setStreak(u.streak ?? 0)
      })
      .catch(() => {})
  }, [setTotalXP, setStreak])

  useEffect(() => {
    window.dispatchEvent(new Event('sakura-blast'))
  }, [screen])



  async function refreshMap() {
    try {
      const res = await fetch('/api/lessons/' + level)
      const data = await res.json()
      setLessons(data.map((l: any) => ({ ...l, status: l.status === 'locked' ? 'unlocked' : l.status })))
    } catch {}
  }

  function handleQuizDone(xp: number) {
    setTotalXP(p => p + xp)
    // Update the current lesson locally as completed
    setLessons(prev => {
      const idx = prev.findIndex(l => l.id === currentLesson?.id)
      if (idx === -1) return prev
      const updated = [...prev]
      updated[idx] = { ...updated[idx], status: 'completed', xp }
      // Unlock next
      if (idx + 1 < updated.length && updated[idx + 1].status === 'locked') {
        updated[idx + 1] = { ...updated[idx + 1], status: 'unlocked' }
      }
      return updated
    })
  }

  return (
    <>
      {/* Global sakura canvas — persists across all routes, strictly background */}
      <GlobalSakuraBackground isDark={isDark} enabled={petalsOn} />

      {/* Petal toggle button — fixed bottom-left, above chatbot */}
      <div style={{ position: 'fixed', bottom: '2rem', left: '2rem', zIndex: 999, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
        <motion.button
          onClick={togglePetals}
          initial={false}
          animate={{
            background: petalsOn ? 'rgba(255, 92, 138, 0.2)' : (isDark ? 'rgba(40, 40, 50, 0.6)' : 'rgba(200, 200, 200, 0.4)'),
            borderColor: petalsOn ? 'rgba(255, 92, 138, 0.5)' : (isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'),
          }}
          style={{
            width: '74px', height: '36px', borderRadius: '18px',
            display: 'flex', alignItems: 'center', padding: '4px',
            cursor: 'pointer',
            border: '1px solid',
            justifyContent: petalsOn ? 'flex-end' : 'flex-start',
            backdropFilter: 'blur(12px)',
            boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.1), 0 4px 15px rgba(0,0,0,0.1)',
            position: 'relative', overflow: 'hidden'
          }}
          title={petalsOn ? 'Hide sakura petals' : 'Show sakura petals'}
        >
          {/* Track Background Illustrations */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' }}>
            <AnimatePresence initial={false}>
              {petalsOn && (
                <motion.div key="petals-on" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', paddingLeft: '8px', fontSize: '11px', color: 'var(--sakura)', fontWeight: 'bold' }}>
                  ON
                </motion.div>
              )}
              {!petalsOn && (
                <motion.div key="petals-off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '6px', fontSize: '11px', color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)', fontWeight: 'bold' }}>
                  OFF
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.div
            layout
            transition={{ type: "spring", stiffness: 700, damping: 30 }}
            style={{
              width: '26px', height: '26px', borderRadius: '50%',
              background: petalsOn ? 'linear-gradient(145deg, #ff9ab5, #d45b7a)' : (isDark ? 'linear-gradient(145deg, #4a5568, #2d3748)' : 'linear-gradient(145deg, #fff, #e2e8f0)'),
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
              position: 'relative', zIndex: 1
            }}
          >
            {petalsOn ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="white" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2C12 2 15 8 18 10C21 12 21 15 19 18C17 21 14 21 12 19C10 21 7 21 5 18C3 15 3 12 6 10C9 8 12 2 12 2Z"></path>
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isDark ? "white" : "gray"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            )}
          </motion.div>
        </motion.button>
        <span style={{ fontSize: '0.65rem', fontFamily: 'Inter, sans-serif', fontWeight: 700, letterSpacing: '1px', color: petalsOn ? 'var(--sakura)' : (isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)'), textTransform: 'uppercase' }}>
          PETALS
        </span>
      </div>
      <AnimatePresence mode="wait">
        {screen === 'home' && (
          <HomePage
            key="home"
            isDark={isDark}
            onThemeToggle={toggle}
            onStart={() => setScreen('level')}
          />
        )}
        {screen === 'level' && (
          <LevelSelect
            key="level"
            isDark={isDark}
            onThemeToggle={toggle}
            totalXP={totalXP}
            streak={streak}
            onSelect={selectLevel}
            onBack={() => setScreen('home')}
          />
        )}
        {screen === 'map' && (
          <LessonMap
            key="map"
            isDark={isDark}
            onThemeToggle={toggle}
            level={level}
            lessons={lessons}
            totalXP={totalXP}
            onBack={() => setScreen('level')}
            onOpen={openLesson}
            petalsOn={petalsOn}
          />
        )}
        {screen === 'lesson' && currentLesson && (
          <LessonView
            key="lesson"
            isDark={isDark}
            onThemeToggle={toggle}
            lesson={currentLesson}
            level={level}
            onBack={() => { setScreen('map'); refreshMap() }}
            onXP={handleQuizDone}
          />
        )}
      </AnimatePresence>
      <AIChatBot totalXP={totalXP} streak={streak} />
    </>
  )
}
