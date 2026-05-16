import { useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useTheme } from './hooks/useTheme'
import HomePage from './pages/HomePage'
import LevelSelect from './pages/LevelSelect'
import LessonMap from './pages/LessonMap'
import LessonView from './pages/LessonView'
import AIChatBot from './components/AIChatBot'
import type { Screen, Lesson } from './types'

export default function App() {
  const { isDark, toggle } = useTheme()
  const [screen, setScreen] = useState<Screen>('home')
  const [level, setLevel] = useState('')
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [current, setCurrent] = useState<Lesson | null>(null)
  const [totalXP, setTotalXP] = useState(0)
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    fetch('/api/user')
      .then(r => r.json())
      .then(u => {
        setTotalXP(u.total_xp ?? 0)
        setStreak(u.streak ?? 0)
      })
      .catch(() => {})
  }, [])

  async function selectLevel(lvl: string) {
    setLevel(lvl)
    try {
      const res = await fetch('/api/lessons/' + lvl)
      const data = await res.json()
      setLessons(data.map((l: any) => ({ ...l, status: l.status === 'locked' ? 'unlocked' : l.status })))
      setScreen('map')
    } catch {
      // Fallback: load from static data if no backend
      const mod = lvl === 'n5'
        ? await import('./data/n5_lessons.json')
        : await import('./data/n4_lessons.json')
      const ls = (mod.default as any).lessons.map((l: any) => ({
        ...l,
        status: 'unlocked',
        score: 0,
        xp: 0,
        deadline: null,
      }))
      setLessons(ls)
      setScreen('map')
    }
  }

  async function openLesson(id: number) {
    try {
      const res = await fetch(`/api/lesson/${level}/${id}`)
      const data = await res.json()
      setCurrent(data)
      setScreen('lesson')
    } catch {
      // Fallback: find from loaded lessons
      const mod = level === 'n5'
        ? await import('./data/n5_lessons.json')
        : await import('./data/n4_lessons.json')
      const lesson = (mod.default as any).lessons.find((l: any) => l.id === id)
      if (lesson) {
        const matched = lessons.find(l => l.id === id)
        setCurrent({
          ...lesson,
          status: matched?.status ?? 'unlocked',
          score: matched?.score ?? 0,
          xp: matched?.xp ?? 0,
          deadline: matched?.deadline ?? null,
        })
        setScreen('lesson')
      }
    }
  }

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
      const idx = prev.findIndex(l => l.id === current?.id)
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
          />
        )}
        {screen === 'lesson' && current && (
          <LessonView
            key="lesson"
            isDark={isDark}
            onThemeToggle={toggle}
            lesson={current}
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
