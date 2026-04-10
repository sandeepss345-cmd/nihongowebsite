export interface VocabItem {
  word: string
  meaning: string
  emoji: string
  reading?: string
  example?: string
  translation?: string
}

export interface KanjiItem {
  kanji: string
  reading: string
  meaning: string
  emoji: string
  onyomi?: string
  kunyomi?: string
  strokeCount?: number
  examples?: string[]
  strokes?: string[]
}

export interface GrammarPoint {
  point: string
  explanation: string
  examples: string[]
}

export interface ListeningItem {
  sentence: string
  question: string
  options: string[]
  answer: number
}

export interface QuizQuestion {
  question: string
  options: string[]
  answer: number
}

export interface Lesson {
  id: number
  title: string
  topic: string
  status: 'locked' | 'unlocked' | 'completed'
  score: number
  xp: number
  deadline: string | null
  vocabulary: VocabItem[]
  kanji: KanjiItem[]
  grammar: GrammarPoint[]
  listening: string[] | ListeningItem[]
  quiz: QuizQuestion[]
}

export type Screen = 'home' | 'level' | 'map' | 'lesson'
export type LessonTab = 'vocab' | 'kanji' | 'grammar' | 'listen' | 'quiz' | 'textbook'
export type Theme = 'light' | 'dark'
