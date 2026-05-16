export interface VocabItem {
  word: string
  meaning: string
  emoji?: string
  reading?: string
  example?: string
  translation?: string
}

export interface KanjiItem {
  kanji: string
  reading: string
  meaning: string
  emoji?: string
  onyomi?: string
  kunyomi?: string
  strokeCount?: number
  examples?: string[]
  strokes?: string[]
}

export interface GrammarPoint {
  point: string
  /** Full explanation text (preferred). */
  explanation?: string
  structure?: string
  meaning?: string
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

export interface QuizSections {
  vocabulary: QuizQuestion[]
  grammar: QuizQuestion[]
  reading: QuizQuestion[]
  listening: QuizQuestion[]
}

/** Reading comprehension passages; extend as you add lesson data. */
export interface ReadingItem {
  title?: string
  /** Single block of text (use `\n\n` for paragraph breaks) */
  paragraph?: string
  /** Or multiple paragraphs */
  paragraphs?: string[]
}

export interface Lesson {
  id: number
  /** Same as id for N5; explicit for UI labels. */
  lessonNumber?: number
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
  quiz: QuizQuestion[] | QuizSections
  reading?: ReadingItem[]
}

export type Screen = 'home' | 'level' | 'map' | 'lesson'
export type LessonTab = 'vocab' | 'kanji' | 'grammar' | 'reading' | 'listen' | 'quiz' | 'textbook'
export type Theme = 'light' | 'dark'
