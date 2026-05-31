/**
 * Factual Local structured data or external API request handlers for Japanese study data.
 * Priority: Local Cache -> External API -> Gemini Fallback
 */

import * as wanakana from 'wanakana';

// Type declarations
export interface KanjiDetails {
  kanji: string;
  meanings: string[];
  onyomi: string[];
  kunyomi: string[];
  stroke_count: number;
  jlpt: number;
  examples: Array<{
    word: string;
    reading: string;
    meaning: string;
  }>;
}

export interface DictionaryWord {
  word: string;
  reading: string;
  romaji: string;
  meanings: string[];
  partsOfSpeech: string[];
}

export interface SentencePair {
  japanese: string;
  english: string;
}

// In-Memory cache for session reuse
const kanjiCache: Record<string, KanjiDetails> = {};
const dictionaryCache: Record<string, DictionaryWord[]> = {};
const sentenceCache: Record<string, SentencePair[]> = {};

/**
 * Service to fetch Kanji data from KanjiAPI.dev or fallback to local lessons
 */
export const KanjiService = {
  async getKanjiDetails(kanjiChar: string, level?: string): Promise<KanjiDetails | null> {
    if (!kanjiChar) return null;
    
    // 1. Check local session cache
    if (kanjiCache[kanjiChar]) {
      console.log(`[KanjiService] Cache hit for: ${kanjiChar}`);
      return kanjiCache[kanjiChar];
    }

    try {
      // 2. Fetch from KanjiAPI.dev
      console.log(`[KanjiService] Fetching from KanjiAPI for: ${kanjiChar}`);
      const res = await fetch(`https://kanjiapi.dev/v1/kanji/${encodeURIComponent(kanjiChar)}`);
      if (!res.ok) throw new Error('KanjiAPI call failed');
      const data = await res.json();
      
      const details: KanjiDetails = {
        kanji: data.kanji,
        meanings: data.meanings || [],
        onyomi: data.on_readings || [],
        kunyomi: data.kun_readings || [],
        stroke_count: data.stroke_count || 0,
        jlpt: data.jlpt || (level === 'n5' ? 5 : level === 'n4' ? 4 : 0),
        examples: [] // Example vocab fetched optionally
      };

      // Try fetching example words for this kanji
      try {
        const wordsRes = await fetch(`https://kanjiapi.dev/v1/words/${encodeURIComponent(kanjiChar)}`);
        if (wordsRes.ok) {
          const wordsData = await wordsRes.json();
          // Filter to first 5 useful words
          details.examples = wordsData.slice(0, 5).map((w: any) => {
            const variant = w.variants?.find((v: any) => v.written.includes(kanjiChar)) || w.variants?.[0];
            return {
              word: variant?.written || '',
              reading: variant?.pronounced || '',
              meaning: w.meanings?.[0]?.glosses?.join(', ') || ''
            };
          });
        }
      } catch (e) {
        console.warn('[KanjiService] Failed to fetch example words', e);
      }

      // Cache it
      kanjiCache[kanjiChar] = details;
      return details;
    } catch (err) {
      console.warn(`[KanjiService] API failed for ${kanjiChar}. Trying local db fallback.`, err);
      
      // 3. Fallback: Query local lessons database if available
      return null; // Let the caller handle fallback to Gemini explanation if needed
    }
  }
};

/**
 * Service to search vocabulary from Jisho / unofficial Jisho proxy API
 */
export const DictionaryService = {
  async lookupWord(word: string): Promise<DictionaryWord[] | null> {
    if (!word) return null;

    if (dictionaryCache[word]) {
      console.log(`[DictionaryService] Cache hit for: ${word}`);
      return dictionaryCache[word];
    }

    try {
      console.log(`[DictionaryService] Fetching dictionary lookup for: ${word}`);
      // Use unofficial Jisho API proxy (requires CORS-enabled URL or custom endpoints)
      // Standard Jisho API: https://jisho.org/api/v1/search/words?keyword=...
      const res = await fetch(`https://cors-anywhere.herokuapp.com/https://jisho.org/api/v1/search/words?keyword=${encodeURIComponent(word)}`);
      
      // Fallback proxy or direct jisho API (some browser environments allow direct if same domain, else proxy/fallback)
      const data = res.ok ? await res.json() : null;
      
      if (!data || !data.data || data.data.length === 0) {
        // Try fallback to local matching in N4/N5 json lessons
        return null;
      }

      const results: DictionaryWord[] = data.data.slice(0, 5).map((item: any) => {
        const japanese = item.japanese?.[0] || {};
        const reading = japanese.reading || '';
        return {
          word: japanese.word || reading,
          reading: reading,
          romaji: wanakana.toRomaji(reading),
          meanings: item.senses?.map((s: any) => s.english_definitions?.join(', ')).filter(Boolean) || [],
          partsOfSpeech: item.senses?.[0]?.parts_of_speech || []
        };
      });

      dictionaryCache[word] = results;
      return results;
    } catch (err) {
      console.warn(`[DictionaryService] Dictionary API failed for: ${word}`, err);
      return null;
    }
  }
};

/**
 * Service to fetch Japanese sentence examples from Tatoeba database API
 */
export const SentenceService = {
  async getExampleSentences(queryWord: string): Promise<SentencePair[] | null> {
    if (!queryWord) return null;

    if (sentenceCache[queryWord]) {
      console.log(`[SentenceService] Cache hit for: ${queryWord}`);
      return sentenceCache[queryWord];
    }

    try {
      console.log(`[SentenceService] Fetching Tatoeba sentences for: ${queryWord}`);
      // Query Tatoeba API: https://tatoeba.org/eng/api_v1/...
      // Using public query endpoint
      const res = await fetch(`https://dev.tatoeba.org/api_v1/sentences/search?from=jpn&to=eng&query=${encodeURIComponent(queryWord)}&orphans=no&unapproved=no&user=&tags=&sort=relevance`);
      if (!res.ok) throw new Error('Tatoeba API failed');
      const data = await res.json();
      
      if (!data || !data.results || data.results.length === 0) {
        return null;
      }

      const results: SentencePair[] = data.results.slice(0, 5).map((item: any) => {
        const englishTranslation = item.translations?.[0]?.[0]?.text || '';
        return {
          japanese: item.text || '',
          english: englishTranslation
        };
      });

      sentenceCache[queryWord] = results;
      return results;
    } catch (err) {
      console.warn(`[SentenceService] Sentence API failed for: ${queryWord}`, err);
      return null;
    }
  }
};
