import type { Lesson } from '../types'

/** Human-readable lesson title for cards and headers (never empty). */
export function lessonDisplayName(lesson: Pick<Lesson, 'id' | 'title' | 'topic'> & { lessonNumber?: number }): string {
  const t = (lesson.title ?? '').trim()
  if (t) return t
  const tp = (lesson.topic ?? '').trim()
  if (tp) return tp
  const n = lesson.lessonNumber ?? lesson.id
  return `Lesson ${n}`
}
