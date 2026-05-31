import { DictionaryService, KanjiService, SentenceService } from './apiService';
import { LessonService } from './lessonService';

export interface RouteResult {
  source: 'local_db' | 'external_api' | 'gemini_fallback';
  type: 'kanji' | 'vocab' | 'sentence' | 'grammar' | 'quiz' | 'explain';
  data: any;
}

/**
 * Handles routing of requests to local DB first, then external APIs,
 * and only fallback/pass to Gemini when explanation or conversation is explicitly required.
 */
export const APIRoutingSystem = {
  async routeRequest(text: string, context?: { level?: string; currentLessonId?: number }): Promise<RouteResult> {
    const cleanText = text.trim();
    
    // 1. Detect Factual Kanji Lookup (e.g. single character or starts with "kanji")
    const isSingleChar = cleanText.length === 1;
    const isKanjiSearch = isSingleChar && /[\u3400-\u9fff]/.test(cleanText);
    const kanjiCommandMatch = cleanText.match(/kanji\s+([\u3400-\u9fff])/i);
    const targetKanji = isKanjiSearch ? cleanText : (kanjiCommandMatch ? kanjiCommandMatch[1] : null);

    if (targetKanji) {
      // Priority: Local DB -> External API -> Gemini
      const localKanji = LessonService.findKanjiInLessons(targetKanji);
      if (localKanji) {
        return { source: 'local_db', type: 'kanji', data: localKanji };
      }
      const apiKanji = await KanjiService.getKanjiDetails(targetKanji, context?.level);
      if (apiKanji) {
        return { source: 'external_api', type: 'kanji', data: apiKanji };
      }
      return { source: 'gemini_fallback', type: 'kanji', data: { kanji: targetKanji } };
    }

    // 2. Detect Factual Vocabulary/Dictionary Lookup (e.g. "meaning of X" or Japanese characters search)
    const vocabMatch = cleanText.match(/(?:meaning of|translate|define|vocab)\s+(\S+)/i);
    const isJapaneseWord = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/.test(cleanText) && cleanText.length < 12;
    const targetWord = vocabMatch ? vocabMatch[1] : (isJapaneseWord ? cleanText : null);

    if (targetWord) {
      const localVocab = LessonService.findVocabInLessons(targetWord);
      if (localVocab) {
        return { source: 'local_db', type: 'vocab', data: localVocab };
      }
      const apiVocab = await DictionaryService.lookupWord(targetWord);
      if (apiVocab && apiVocab.length > 0) {
        return { source: 'external_api', type: 'vocab', data: apiVocab };
      }
      return { source: 'gemini_fallback', type: 'vocab', data: { word: targetWord } };
    }

    // 3. Detect sentence example requests (e.g., "example sentence with X" or "sentences for X")
    const sentenceMatch = cleanText.match(/(?:example sentence|sentences|example)\s+with\s+(\S+)/i);
    if (sentenceMatch && sentenceMatch[1]) {
      const queryWord = sentenceMatch[1];
      const apiSentences = await SentenceService.getExampleSentences(queryWord);
      if (apiSentences && apiSentences.length > 0) {
        return { source: 'external_api', type: 'sentence', data: apiSentences };
      }
    }

    // 4. Grammar point lookups (e.g. "explain N1 は N2")
    const grammarMatch = cleanText.match(/(?:grammar|particle|explain)\s+(\S+)/i);
    if (grammarMatch && grammarMatch[1]) {
      const localGrammar = LessonService.findGrammarInLessons(grammarMatch[1]);
      if (localGrammar) {
        return { source: 'local_db', type: 'grammar', data: localGrammar };
      }
    }

    // Default to Gemini Tutor Service for explanation / tutor conversations
    return {
      source: 'gemini_fallback',
      type: 'explain',
      data: { query: cleanText }
    };
  }
};
