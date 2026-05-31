/**
 * Local structured lessons provider. Matches JLPT N5/N4 queries directly in cached json files
 * to prevent querying Gemini for lessons or definitions.
 */

import n5Lessons from '../data/n5_lessons.json';
import n4Lessons from '../data/n4_lessons.json';
import type { Lesson, VocabItem, KanjiItem, GrammarPoint } from '../types';

export const LessonService = {
  getLessonsByLevel(level: string): Lesson[] {
    const lvl = String(level).toLowerCase();
    const source = lvl === 'n4' ? n4Lessons : n5Lessons;
    return (source.lessons as any[] || []).map((l: any) => ({
      ...l,
      status: 'unlocked',
      score: 0,
      xp: 0,
      deadline: null
    })) as Lesson[];
  },

  getLessonById(level: string, id: number): Lesson | null {
    const lessons = this.getLessonsByLevel(level);
    return lessons.find(l => l.id === id) || null;
  },

  /**
   * Searches local vocabulary files to get immediate details and definitions
   */
  findVocabInLessons(query: string): VocabItem | null {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    // Search N5 and N4
    for (const source of [n5Lessons, n4Lessons]) {
      for (const lesson of source.lessons || []) {
        for (const vocab of (lesson.vocabulary as any[]) || []) {
          if (
            vocab.word.toLowerCase() === q ||
            (vocab.reading && vocab.reading.toLowerCase() === q) ||
            (vocab.meaning && vocab.meaning.toLowerCase().includes(q))
          ) {
            return vocab;
          }
        }
      }
    }
    return null;
  },

  /**
   * Searches local kanji files to get immediate details and definitions
   */
  findKanjiInLessons(queryKanji: string): KanjiItem | null {
    const q = queryKanji.trim();
    if (!q) return null;

    for (const source of [n5Lessons, n4Lessons]) {
      for (const lesson of source.lessons || []) {
        for (const k of (lesson.kanji as any[]) || []) {
          if (k.kanji === q) {
            return k;
          }
        }
      }
    }
    return null;
  },

  /**
   * Searches local grammar points
   */
  findGrammarInLessons(queryPoint: string): GrammarPoint | null {
    const q = queryPoint.trim().toLowerCase();
    if (!q) return null;

    for (const source of [n5Lessons, n4Lessons]) {
      for (const lesson of source.lessons || []) {
        for (const g of (lesson.grammar as any[]) || []) {
          const gPoint = g.point || '';
          const gMeaning = g.meaning || '';
          if (gPoint.toLowerCase().includes(q) || gMeaning.toLowerCase().includes(q)) {
            return g;
          }
        }
      }
    }
    return null;
  }
};
