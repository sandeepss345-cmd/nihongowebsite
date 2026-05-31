import { create } from 'zustand';
import type { Screen, Lesson, LessonTab } from '../types';

export interface PresentationState {
  active: boolean;
  type: 'vocab' | 'kanji' | 'listen' | 'quiz' | 'reading' | 'grammar' | null;
  items: Array<{ id: string | number; explanation: string }>;
  currentIndex: number;
}

interface AppState {
  screen: Screen;
  level: string;
  lessons: Lesson[];
  currentLesson: Lesson | null;
  currentTab: LessonTab;
  totalXP: number;
  streak: number;
  
  // Highlighting specific item IDs in the current tab
  highlightedItemId: string | number | null;
  
  // Presentation / Tutor Mode
  presentation: PresentationState;
  triggerListeningAudio: string | number | null;
  listeningIdx: number;
  quizIdx: number;
  grammarIdx: number;
  readingIdx: number;
  vocabIdx: number;
  kanjiIdx: number;

  setScreen: (screen: Screen) => void;
  setLevel: (level: string) => void;
  setLessons: (lessons: Lesson[] | ((prev: Lesson[]) => Lesson[])) => void;
  setCurrentLesson: (lesson: Lesson | null) => void;
  setCurrentTab: (tab: LessonTab) => void;
  setTotalXP: (xp: number | ((prev: number) => number)) => void;
  setStreak: (streak: number) => void;
  setHighlightedItemId: (id: string | number | null) => void;

  startPresentation: (type: 'vocab' | 'kanji' | 'listen' | 'quiz' | 'reading' | 'grammar', items: Array<{ id: string | number; explanation: string }>) => void;
  advancePresentation: () => void;
  endPresentation: () => void;
  setTriggerListeningAudio: (id: string | number | null) => void;
  setListeningIdx: (idx: number | ((prev: number) => number)) => void;
  setQuizIdx: (idx: number | ((prev: number) => number)) => void;
  setGrammarIdx: (idx: number | ((prev: number) => number)) => void;
  setReadingIdx: (idx: number | ((prev: number) => number)) => void;
  setVocabIdx: (idx: number | ((prev: number) => number)) => void;
  setKanjiIdx: (idx: number | ((prev: number) => number)) => void;

  selectLevel: (lvl: string) => Promise<void>;
  openLesson: (id: number | string, targetLevel?: string, section?: string) => Promise<void>;
  getContextSummary: () => string;
}

export const useAppStore = create<AppState>((set, get) => ({
  screen: 'home',
  level: '',
  lessons: [],
  currentLesson: null,
  currentTab: 'vocab',
  totalXP: 0,
  streak: 0,
  highlightedItemId: null,

  presentation: { active: false, type: null, items: [], currentIndex: 0 },
  triggerListeningAudio: null,
  listeningIdx: 0,
  quizIdx: 0,
  grammarIdx: 0,
  readingIdx: 0,
  vocabIdx: 0,
  kanjiIdx: 0,

  setScreen: (screen) => set({ screen }),
  setLevel: (level) => set({ level }),
  setLessons: (lessons) => set((state) => ({
    lessons: typeof lessons === 'function' ? lessons(state.lessons) : lessons
  })),
  setCurrentLesson: (currentLesson) => set({ currentLesson }),
  setCurrentTab: (currentTab) => set({ 
    currentTab, 
    highlightedItemId: null,
    presentation: { active: false, type: null, items: [], currentIndex: 0 }, // Reset presentation on tab switch
    listeningIdx: 0, // Reset indices on tab switch
    quizIdx: 0,
    grammarIdx: 0,
    readingIdx: 0,
    vocabIdx: 0,
    kanjiIdx: 0
  }),
  setTotalXP: (xp) => set((state) => ({
    totalXP: typeof xp === 'function' ? xp(state.totalXP) : xp
  })),
  setStreak: (streak) => set({ streak }),
  setHighlightedItemId: (id) => set({ highlightedItemId: id }),

  startPresentation: (type, items) => {
    const safeType = String(type).toLowerCase() as 'vocab' | 'kanji' | 'listen' | 'quiz' | 'reading' | 'grammar';
    // Map quiz/reading to their actual tab names
    const tabMap: Record<string, string> = { vocab: 'vocab', kanji: 'kanji', listen: 'listen', quiz: 'quiz', reading: 'reading', grammar: 'grammar' };
    const targetTab = (tabMap[safeType] ?? safeType) as any;
    set({
      presentation: { active: true, type: safeType, items, currentIndex: 0 },
      currentTab: targetTab
    });
  },
  advancePresentation: () => set((state) => {
    if (!state.presentation.active) return state;
    const nextIdx = state.presentation.currentIndex + 1;
    if (nextIdx >= state.presentation.items.length) {
      return { presentation: { ...state.presentation, active: false } }; // End of presentation
    }
    return { presentation: { ...state.presentation, currentIndex: nextIdx } };
  }),
  endPresentation: () => set({ presentation: { active: false, type: null, items: [], currentIndex: 0 } }),
  setTriggerListeningAudio: (id) => set({ triggerListeningAudio: id, currentTab: 'listen' }),
  setListeningIdx: (idx) => set((state) => ({ listeningIdx: typeof idx === 'function' ? idx(state.listeningIdx) : idx })),
  setQuizIdx: (idx) => set((state) => ({ quizIdx: typeof idx === 'function' ? idx(state.quizIdx) : idx })),
  setGrammarIdx: (idx) => set((state) => ({ grammarIdx: typeof idx === 'function' ? idx(state.grammarIdx) : idx })),
  setReadingIdx: (idx) => set((state) => ({ readingIdx: typeof idx === 'function' ? idx(state.readingIdx) : idx })),
  setVocabIdx: (idx) => set((state) => ({ vocabIdx: typeof idx === 'function' ? idx(state.vocabIdx) : idx })),
  setKanjiIdx: (idx) => set((state) => ({ kanjiIdx: typeof idx === 'function' ? idx(state.kanjiIdx) : idx })),

  selectLevel: async (lvl: string) => {
    set({ level: lvl });
    try {
      const res = await fetch('/api/lessons/' + lvl);
      const data = await res.json();
      set({ 
        lessons: data.map((l: any) => ({ ...l, status: l.status === 'locked' ? 'unlocked' : l.status })),
        screen: 'map'
      });
    } catch {
      // Fallback
      const mod = lvl === 'n5'
        ? await import('../data/n5_lessons.json')
        : await import('../data/n4_lessons.json');
      const ls = (mod.default as any).lessons.map((l: any) => ({
        ...l,
        status: 'unlocked',
        score: 0,
        xp: 0,
        deadline: null,
      }));
      set({ lessons: ls, screen: 'map' });
    }
  },

  openLesson: async (id: number | string, targetLevel?: string, section?: string) => {
    const numericId = Number(id);
    const lvl = targetLevel || get().level;
    const tabToOpen = (section || 'vocab') as LessonTab;
    // Set level if we don't have one active, or if we switched
    if (get().level !== lvl && (lvl === 'n5' || lvl === 'n4')) {
      set({ level: lvl });
    }

    try {
      const res = await fetch(`/api/lesson/${lvl}/${numericId}`);
      const data = await res.json();
      set({ currentLesson: data, currentTab: tabToOpen, screen: 'lesson', highlightedItemId: null });
    } catch {
      // Fallback
      const mod = lvl === 'n5'
        ? await import('../data/n5_lessons.json')
        : await import('../data/n4_lessons.json');
      const lesson = (mod.default as any).lessons.find((l: any) => l.id === numericId);
      if (lesson) {
        const matched = get().lessons.find(l => l.id === numericId);
        set({
          currentLesson: {
            ...lesson,
            status: matched?.status ?? 'unlocked',
            score: matched?.score ?? 0,
            xp: matched?.xp ?? 0,
            deadline: matched?.deadline ?? null,
          },
          currentTab: tabToOpen,
          screen: 'lesson',
          highlightedItemId: null
        });
      }
    }
  },

  getContextSummary: () => {
    const state = get();
    if (state.screen === 'home') return "User is on the home screen.";
    if (state.screen === 'level') return "User is selecting a JLPT level.";
    if (state.screen === 'map') return `User is viewing the lesson map for level ${state.level.toUpperCase()}.`;
    if (state.screen === 'lesson' && state.currentLesson) {
      let summary = `User is studying Level: ${state.level.toUpperCase()}, Lesson ${state.currentLesson.id} (${state.currentLesson.title}). They are currently on the "${state.currentTab}" section.`;

      // --- VOCAB TAB CONTEXT ---
      if (state.currentTab === 'vocab' && state.currentLesson.vocabulary?.length > 0) {
        const currentVocab = state.currentLesson.vocabulary[state.vocabIdx];
        summary += `\n\n--- VOCABULARY TUTOR MODE ACTIVE ---`;
        summary += `\nUser is currently looking at Vocabulary Word ${state.vocabIdx + 1} of ${state.currentLesson.vocabulary.length}.`;
        if (currentVocab) {
          summary += `\n\nCurrent Word Details (id: ${currentVocab.word}):`;
          summary += `\n  Word: ${currentVocab.word}`;
          summary += `\n  Reading: ${currentVocab.reading || '—'}`;
          summary += `\n  Meaning: ${currentVocab.meaning || '—'}`;
          if (currentVocab.example) summary += `\n  Example: ${currentVocab.example}`;
        }
        
        const upcoming = state.currentLesson.vocabulary.slice(state.vocabIdx, state.vocabIdx + 8);
        if (upcoming.length > 1) {
          summary += `\n\nUpcoming Words (next ${upcoming.length}):`;
          upcoming.forEach((v: any) => {
            if (v.word !== currentVocab?.word) summary += `\n  - ${v.word}: ${v.meaning}`;
          });
        }
        
        summary += `\n\nINSTRUCTION: If the user asks for a vocabulary explanation, you can teach just the current word, OR you can do a guided tour of up to 8 words! Use teach_items with section="vocab" and provide multiple items in the array (id is the word itself).`;
      }
      
      // --- KANJI TAB CONTEXT ---
      if (state.currentTab === 'kanji' && state.currentLesson.kanji?.length > 0) {
        const currentKanji = state.currentLesson.kanji[state.kanjiIdx];
        summary += `\n\n--- KANJI TUTOR MODE ACTIVE ---`;
        summary += `\nUser is currently looking at Kanji ${state.kanjiIdx + 1} of ${state.currentLesson.kanji.length}.`;
        if (currentKanji) {
          summary += `\n\nCurrent Kanji Details (id: ${currentKanji.kanji}):`;
          summary += `\n  Kanji: ${currentKanji.kanji}`;
          summary += `\n  Reading: ${currentKanji.reading || '—'}`;
          summary += `\n  Meaning: ${currentKanji.meaning || '—'}`;
          summary += `\n  On'yomi: ${currentKanji.onyomi || '—'}`;
          summary += `\n  Kun'yomi: ${currentKanji.kunyomi || '—'}`;
          if (currentKanji.examples?.length) {
            summary += `\n  Examples:\n${currentKanji.examples.slice(0, 3).map((e: string) => `  - ${e}`).join('\n')}`;
          }
        }
        
        const upcoming = state.currentLesson.kanji.slice(state.kanjiIdx, state.kanjiIdx + 5);
        if (upcoming.length > 1) {
          summary += `\n\nUpcoming Kanji (next ${upcoming.length}):`;
          upcoming.forEach((k: any) => {
            if (k.kanji !== currentKanji?.kanji) summary += `\n  - ${k.kanji}: ${k.meaning}`;
          });
        }
        
        summary += `\n\nINSTRUCTION: To guide the user through kanji, use teach_items with section="kanji". Each item id should be the kanji character itself. You can teach just the current kanji, or provide an array of multiple upcoming kanji for a guided tour!`;
      }
      
      // --- GRAMMAR TAB CONTEXT ---
      if (state.currentTab === 'grammar' && state.currentLesson.grammar?.length > 0) {
        summary += `\n\n--- GRAMMAR TUTOR MODE ACTIVE ---`;
        summary += `\nUser is currently looking at Grammar Point ${state.grammarIdx + 1} of ${state.currentLesson.grammar.length}.`;
        const currentGrammar = state.currentLesson.grammar[state.grammarIdx];
        if (currentGrammar) {
          summary += `\n\nCurrent Grammar Point Details (id: ${state.grammarIdx}):`;
          summary += `\n  Point: ${currentGrammar.point}`;
          summary += `\n  Meaning: ${currentGrammar.meaning || '—'}`;
          summary += `\n  Explanation: ${currentGrammar.explanation || '—'}`;
          if (currentGrammar.examples?.length) {
            summary += `\n  Examples:\n${currentGrammar.examples.slice(0, 3).map((e: string) => `  - ${e}`).join('\n')}`;
          }
        }
        summary += `\n\nINSTRUCTION: If the user asks for a grammar explanation, focus on the current grammar point. Use teach_items with section="grammar" and id=${state.grammarIdx}. Give a concise, helpful explanation or tips on how to use it.`;
      }

      // --- LISTENING TAB CONTEXT ---
      if (state.currentTab === 'listen' && state.currentLesson.listening?.length > 0) {
        const listening = state.currentLesson.listening;
        summary += `\n\n--- LISTENING TUTOR MODE ACTIVE ---`;
        summary += `\nUser is currently on Track ${state.listeningIdx + 1} of ${listening.length}.`;
        summary += `\n\nINSTRUCTION: If the user wants to learn the listening section, use teach_items with section="listen". The items array should have one entry per track: {"id": track_index_number, "explanation": "a brief 1-2 sentence explanation/hint about the conversation, key vocabulary, or grammar. Do NOT reveal the answer"}. The UI will automatically play each audio track in sequence.`;
        const currentTrack = listening[state.listeningIdx];
        if (currentTrack) {
          summary += `\n\nCurrent Track Full Details (id: ${state.listeningIdx}) for hints if user asks:`;
          if (typeof currentTrack === 'string') {
            summary += `\n  Transcript: ${currentTrack}`;
          } else {
            summary += `\n  Transcript: ${currentTrack.sentence}`;
            if (currentTrack.options) {
              summary += `\n  Options: ${currentTrack.options.map((o: string, i: number) => `${String.fromCharCode(65+i)}: ${o}`).join(' | ')}`;
              summary += `\n  Correct: Option ${String.fromCharCode(65 + currentTrack.answer)} (DO NOT reveal this directly)`;
            }
          }
        }
      }

      // --- READING TAB CONTEXT ---
      if (state.currentTab === 'reading' && state.currentLesson.reading?.length) {
        summary += `\n\n--- READING TUTOR MODE ACTIVE ---`;
        summary += `\nUser is currently reading Passage ${state.readingIdx + 1} of ${state.currentLesson.reading.length}.`;
        const currentReading = state.currentLesson.reading[state.readingIdx];
        if (currentReading) {
          const paras = currentReading.paragraphs ?? (currentReading.paragraph ? [currentReading.paragraph] : []);
          summary += `\n\nCurrent Passage Details (id: ${state.readingIdx}): "${currentReading.title || `Passage ${state.readingIdx+1}`}"`;
          paras.forEach((p: string, j: number) => {
            summary += `\n  Para ${j}: ${p}`;
          });
        }
        summary += `\n\nINSTRUCTION: To guide the user through reading, use teach_items with section="reading". Each item id should be the passage index, and explanation should be a 1-2 sentence commentary on that passage's theme, key vocabulary, or grammar point.`;
      }

      // --- QUIZ TAB CONTEXT ---
      if (state.currentTab === 'quiz') {
        let currentQuizList = [];
        const quiz = state.currentLesson.quiz;
        if (Array.isArray(quiz)) {
          currentQuizList = quiz;
        } else {
          // Assuming it's in a specific sub-section, wait, QuizView.tsx handles parts. We don't track which quiz part is active in appStore yet, but usually we can find the current question by index.
          // Let's just flatten all quiz questions into one list or use the first available array.
          // QuizView switches parts and resets qIdx to 0. It's tricky to know which part they are on from appStore.
          // If we want to be precise, we need to know the part. Let's just find the first non-empty list for now, or just dump the question if it's an array.
          if ((quiz as any).vocabulary?.length) currentQuizList = (quiz as any).vocabulary;
          else if ((quiz as any).grammar?.length) currentQuizList = (quiz as any).grammar;
          else if ((quiz as any).reading?.length) currentQuizList = (quiz as any).reading;
          else if ((quiz as any).listening?.length) currentQuizList = (quiz as any).listening;
        }
        
        summary += `\n\n--- QUIZ TUTOR MODE ACTIVE ---`;
        summary += `\nUser is currently on Question ${state.quizIdx + 1}.`;
        
        const currentQuestion = currentQuizList[state.quizIdx];
        if (currentQuestion) {
          summary += `\n\nCurrent Question Details (id: ${state.quizIdx}):`;
          summary += `\n  Question: ${currentQuestion.question}`;
          summary += `\n  Options: ${currentQuestion.options.map((o: string, oi: number) => `${String.fromCharCode(65+oi)}: ${o}`).join(' | ')}`;
          summary += `\n  Correct: ${String.fromCharCode(65+currentQuestion.answer)} (DO NOT reveal this directly)`;
        }
        
        summary += `\n\nINSTRUCTION: To run a guided quiz walkthrough, use teach_items with section="quiz". Each item id should be the question index (0, 1, 2...), and explanation should be a pedagogical hint that helps the user think through the question WITHOUT revealing the answer. If answering a question about the current quiz question, just provide the hint for the current id=${state.quizIdx}.`;
      }

      return summary;
    }
    return "User is browsing the app.";
  }
}));
