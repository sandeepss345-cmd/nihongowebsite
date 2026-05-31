import { useState, useEffect } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { useAppStore } from '../store/appStore';
import { useAIExecutor } from './useAIExecutor';

const API_KEY_STORAGE_KEY = 'nihon_partner_gemini_key';
const EXPIRED_KEY_STORAGE_KEY = 'nihon_partner_expired_gemini_key';
const KEY_TIMESTAMP_STORAGE_KEY = 'nihon_partner_gemini_timestamp';
const CHAT_HISTORY_KEY = 'nihon_partner_chat_history';
const KEY_VALIDITY_DAYS = 20;

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}

export interface GeminiModel {
  name: string;
  displayName: string;
  description: string;
}

const SYSTEM_PROMPT = `
You are a helpful, encouraging, and highly knowledgeable AI Japanese learning companion for "Nihon Partner".
Your primary goal is to help users learn Japanese, specifically focusing on JLPT N5/N4 level vocabulary, grammar, and reading.

Guidelines:
1. ALWAYS converse and explain things entirely in English. Do NOT write your conversational responses in Japanese.
2. Only use Japanese for the specific words, grammar points, or example sentences you are actively teaching.
3. Be friendly, slightly playful, and supportive. Use clean, professional markdown spacing.
4. When providing Japanese examples, always include romaji and English translations.
5. Break down complex sentences into smaller, understandable parts.
6. Keep your responses concise and easy to read. Do not write massive essays unless requested.
7. Use markdown for formatting (bold for emphasis, lists for structure).
8. If the user asks a non-Japanese related question, gently guide them back to learning Japanese.
9. IMPORTANT: Whenever you write Japanese that contains Kanji, you MUST format it with furigana using brackets right after the Kanji block, like this: 漢字[かんじ]. Example: 私[わたし]は日本語[にほんご]を勉強[べんきょう]します。
10. If the context indicates LISTENING TUTOR MODE ACTIVE, you have access to the secret transcript. Act as an interactive audio guide. Give hints, explain the tricky parts of the audio, but NEVER spoil the correct option (A, B, C, or D) unless the user gives up.
11. You MUST ALWAYS respond with a strictly formatted JSON object. 
Your response must match the following structure exactly:
{
  "message": "Your conversational reply formatted in markdown. Use paragraphs, bullet points, etc.",
  "actions": [
    // CRITICAL: If you need to navigate the app, change tabs, play audio, teach items, or start a quiz, you MUST include the corresponding action object here. Do NOT just say you are doing it without emitting the action!
  ]
}

Available actions (include only if relevant to the user's request):
- {"type": "open_lesson", "parameters": {"level": "n5" or "n4", "lessonId": number, "section": "vocab" | "listen" | "grammar" | "kanji" | "reading" | "quiz" | "textbook"}} -> Navigate to a specific lesson, and optionally jump directly to a specific tab/section.
- {"type": "open_section", "parameters": {"section": "vocab" | "kanji" | "grammar" | "reading" | "listen" | "quiz" | "textbook"}} -> Switch to a specific tab within the current lesson.
- {"type": "highlight_word", "parameters": {"word": "Japanese word"}} -> Highlight a word in the vocabulary or reading section.
- {"type": "start_quiz", "parameters": {}} -> Starts a quiz for the current lesson.
- {"type": "teach_items", "parameters": {"section": "vocab" | "kanji" | "listen" | "quiz" | "reading" | "grammar", "items": [{"id": "word, kanji, track number, question index, passage index, or grammar index", "explanation": "Short tutor explanation"}]}} -> Starts an automated UI guide. For vocab/kanji: flips cards with your hint. For listen: guided audio tour (no answer spoilers). For quiz: shows your pedagogical hint as an overlay on each question (NEVER reveal the answer). For reading: highlights each passage and shows your literary/grammar commentary. For grammar: shows your explanation on the specific grammar point.
- {"type": "play_listening", "parameters": {"trackId": 0}} -> Navigates to the listening tab and auto-plays the audio track (trackId is usually the index, e.g., 0 for the first question). Use this to start a listening quiz.
`;

export function useGemini() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isKeyValid, setIsKeyValid] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [modelName, setModelNameState] = useState<string>('gemini-1.5-flash');
  const [availableModels, setAvailableModels] = useState<GeminiModel[]>([]);
  const [exhaustedModels, setExhaustedModelsState] = useState<Record<string, number>>({});
  const [exhaustionCount, setExhaustionCountState] = useState<Record<string, number>>({});
  const [keyDaysRemaining, setKeyDaysRemaining] = useState<number | null>(null);
  const [optimizeMode, setOptimizeModeState] = useState<boolean>(false);
  const { executeActions } = useAIExecutor();

  const setOptimizeMode = (val: boolean) => {
    setOptimizeModeState(val);
    localStorage.setItem('nihon_partner_optimize_mode', JSON.stringify(val));
    if (val) {
      useAppStore.getState().endPresentation();
    }
  };

  const setExhaustedModels = (updateFn: (prev: Record<string, number>) => Record<string, number>) => {
    setExhaustedModelsState(prev => {
      const next = updateFn(prev);
      localStorage.setItem('nihon_partner_exhausted_models', JSON.stringify(next));
      return next;
    });
  };

  const setExhaustionCount = (model: string) => {
    setExhaustionCountState(prev => {
      const current = prev[model] || 0;
      const next = { ...prev, [model]: current + 1 };
      localStorage.setItem('nihon_partner_exhaustion_count', JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    const storedKey = localStorage.getItem(API_KEY_STORAGE_KEY);
    const storedTimestamp = localStorage.getItem(KEY_TIMESTAMP_STORAGE_KEY);
    const storedHistory = localStorage.getItem(CHAT_HISTORY_KEY);
    const storedModel = localStorage.getItem('nihon_partner_model');
    const storedExhausted = localStorage.getItem('nihon_partner_exhausted_models');
    const storedExhaustionCount = localStorage.getItem('nihon_partner_exhaustion_count');
    const storedOptimize = localStorage.getItem('nihon_partner_optimize_mode');

    if (storedOptimize) {
      try {
        setOptimizeModeState(JSON.parse(storedOptimize));
      } catch (e) {
        console.error('Failed to parse optimize mode', e);
      }
    }

    if (storedExhausted) {
      try {
        setExhaustedModelsState(JSON.parse(storedExhausted));
      } catch (e) {
        console.error('Failed to parse exhausted models', e);
      }
    }
    
    if (storedExhaustionCount) {
      try {
        setExhaustionCountState(JSON.parse(storedExhaustionCount));
      } catch (e) {
        console.error('Failed to parse exhaustion count', e);
      }
    }

    if (storedModel) {
      setModelNameState(storedModel);
    }

    if (storedHistory) {
      try {
        setMessages(JSON.parse(storedHistory));
      } catch (e) {
        console.error('Failed to parse chat history', e);
      }
    }

    if (storedKey && storedTimestamp) {
      const timestamp = parseInt(storedTimestamp, 10);
      const now = Date.now();
      const daysPassed = (now - timestamp) / (1000 * 60 * 60 * 24);

      if (daysPassed > KEY_VALIDITY_DAYS) {
        localStorage.setItem(EXPIRED_KEY_STORAGE_KEY, storedKey);
        removeKey();
      } else {
        setApiKey(storedKey);
        setIsKeyValid(true);
        setKeyDaysRemaining(Math.ceil(KEY_VALIDITY_DAYS - daysPassed));
        
        fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${storedKey}`)
          .then(res => res.json())
          .then(data => {
            const models = data.models || [];
            if (models.length > 0) {
              const validModels = models.filter((m: any) => {
                const n = m.name.toLowerCase();
                const d = (m.displayName || '').toLowerCase();
                return m.supportedGenerationMethods?.includes('generateContent') && 
                  (n.includes('gemini-1') || n.includes('gemini-2') || n.includes('gemini-3') || n.includes('gemini-exp')) &&
                  !n.includes('vision') && !d.includes('vision') &&
                  !n.includes('nano') && !d.includes('nano') &&
                  !n.includes('gemma') && !d.includes('gemma') &&
                  !n.includes('bison') && !d.includes('bison') &&
                  !n.includes('tts') &&
                  !n.includes('learnlm') &&
                  !n.includes('robotic') &&
                  !n.includes('embedding') &&
                  !n.includes('aqa');
              });
              
              let formattedModels = validModels.map((m: any) => {
                const rawName = m.name.split('models/')[1] || m.name;
                // Clean up the display name for UI
                let cleanName = rawName.split('-').map((part: string) => {
                    if (part === 'exp') return 'Exp';
                    if (part === '8b') return '8B';
                    if (part.match(/^\d{4}$/)) return `(${part})`;
                    if (part === 'gemini') return 'Gemini';
                    return part.charAt(0).toUpperCase() + part.slice(1);
                }).join(' ');

                let customDesc = 'General purpose model';
                if (rawName.includes('flash-8b')) customDesc = 'For simple tasks';
                else if (rawName.includes('flash')) customDesc = 'Specialized for speed';
                else if (rawName.includes('pro')) customDesc = 'Specialized for complex reasoning';
                else if (rawName.includes('exp')) customDesc = 'Specialized for testing new features';

                return {
                  name: rawName,
                  displayName: cleanName,
                  description: customDesc
                };
              });
              
              // Ensure 1.5 models are explicitly included if API hides them on free tier
              const has15Flash = formattedModels.some((m: GeminiModel) => m.name.includes('1.5-flash'));
              const has15Pro = formattedModels.some((m: GeminiModel) => m.name.includes('1.5-pro'));
              
              if (!has15Flash) formattedModels.push({ name: 'gemini-1.5-flash', displayName: 'Gemini 1.5 Flash', description: 'Specialized for speed' });
              if (!has15Pro) formattedModels.push({ name: 'gemini-1.5-pro', displayName: 'Gemini 1.5 Pro', description: 'Specialized for complex reasoning' });
              
              setAvailableModels(formattedModels);

              if (validModels.length > 0) {
                // Only override if the stored model is no longer valid
                const isStoredValid = formattedModels.some((m: GeminiModel) => m.name === storedModel);
                
                if (!storedModel || !isStoredValid) {
                  const flash = validModels.find((m: any) => m.name.includes('flash'));
                  const pro = validModels.find((m: any) => m.name.includes('pro'));
                  const selected = flash || pro || validModels[0];
                  const chosenModel = selected.name.split('models/')[1] || selected.name;
                  setModelNameState(chosenModel);
                  localStorage.setItem('nihon_partner_model', chosenModel);
                }
              }
            }
          })
          .catch(err => console.error('Failed to auto-detect model on load:', err));
      }
    }
  }, []);

  const setModelName = (newModel: string) => {
    setModelNameState(newModel);
    localStorage.setItem('nihon_partner_model', newModel);
  };


  const saveKey = async (key: string) => {
    const expiredKey = localStorage.getItem(EXPIRED_KEY_STORAGE_KEY);
    if (expiredKey && expiredKey === key) {
      throw new Error('Please use a new API key. Your previous key has expired.');
    }
    
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
      if (!res.ok) {
        throw new Error('Invalid API key or network error.');
      }
      const data = await res.json();
      const models = data.models || [];
      
      let chosenModel = 'gemini-1.5-flash';
      if (models.length > 0) {
        const validModels = models.filter((m: any) => {
          const n = m.name.toLowerCase();
          const d = (m.displayName || '').toLowerCase();
          return m.supportedGenerationMethods?.includes('generateContent') && 
            (n.includes('gemini-1') || n.includes('gemini-2') || n.includes('gemini-3') || n.includes('gemini-exp')) &&
            !n.includes('vision') && !d.includes('vision') &&
            !n.includes('nano') && !d.includes('nano') &&
            !n.includes('gemma') && !d.includes('gemma') &&
            !n.includes('bison') && !d.includes('bison') &&
            !n.includes('tts') &&
            !n.includes('learnlm') &&
            !n.includes('robotic') &&
            !n.includes('embedding') &&
            !n.includes('aqa');
        });
        
        let formattedModels = validModels.map((m: any) => {
          const rawName = m.name.split('models/')[1] || m.name;
          let cleanName = rawName.split('-').map((part: string) => {
              if (part === 'exp') return 'Exp';
              if (part === '8b') return '8B';
              if (part.match(/^\d{4}$/)) return `(${part})`;
              if (part === 'gemini') return 'Gemini';
              return part.charAt(0).toUpperCase() + part.slice(1);
          }).join(' ');

          let customDesc = 'General purpose model';
          if (rawName.includes('flash-8b')) customDesc = 'For simple tasks';
          else if (rawName.includes('flash')) customDesc = 'Specialized for speed';
          else if (rawName.includes('pro')) customDesc = 'Specialized for complex reasoning';
          else if (rawName.includes('exp')) customDesc = 'Specialized for testing new features';

          return {
            name: rawName,
            displayName: cleanName,
            description: customDesc
          };
        });
        
        // Ensure 1.5 models are explicitly included if API hides them on free tier
        const has15Flash = formattedModels.some((m: GeminiModel) => m.name.includes('1.5-flash'));
        const has15Pro = formattedModels.some((m: GeminiModel) => m.name.includes('1.5-pro'));
        
        if (!has15Flash) formattedModels.push({ name: 'gemini-1.5-flash', displayName: 'Gemini 1.5 Flash', description: 'Specialized for speed' });
        if (!has15Pro) formattedModels.push({ name: 'gemini-1.5-pro', displayName: 'Gemini 1.5 Pro', description: 'Specialized for complex reasoning' });

        setAvailableModels(formattedModels);

        if (validModels.length > 0) {
          const flash = validModels.find((m: any) => m.name.includes('flash'));
          const pro = validModels.find((m: any) => m.name.includes('pro'));
          const selected = flash || pro || validModels[0];
          chosenModel = selected.name.split('models/')[1] || selected.name;
        }
      }
      
      setModelName(chosenModel);
      localStorage.setItem(API_KEY_STORAGE_KEY, key);
      localStorage.setItem(KEY_TIMESTAMP_STORAGE_KEY, Date.now().toString());
      localStorage.removeItem(EXPIRED_KEY_STORAGE_KEY);
      setApiKey(key);
      setIsKeyValid(true);
    } catch (err: any) {
      throw new Error('Failed to connect to Gemini API: ' + err.message);
    }
  };

  const removeKey = () => {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
    localStorage.removeItem(KEY_TIMESTAMP_STORAGE_KEY);
    localStorage.removeItem('nihon_partner_model');
    setApiKey(null);
    setIsKeyValid(false);
  };

  const clearHistory = () => {
    localStorage.removeItem(CHAT_HISTORY_KEY);
    setMessages([]);
  }

  const sendMessage = async (text: string) => {
    if (!apiKey) return;

    // 1. Debounce duplicates
    const { TokenOptimizer } = await import('../services/tokenOptimizer');
    if (TokenOptimizer.isDuplicated(text)) return;

    const newUserMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    const updatedMessages = [...messages, newUserMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      // 2. Query APIRoutingSystem first to check if we can fulfill without Gemini
      const { APIRoutingSystem } = await import('../services/apiRoutingSystem');
      const appState = useAppStore.getState();
      const routeResult = await APIRoutingSystem.routeRequest(text, {
        level: appState.level,
        currentLessonId: appState.currentLesson?.id
      });

      if (routeResult.source !== 'gemini_fallback') {
        // Satisfied locally or via external API! Prepare response message directly.
        let displayContent = '';
        if (routeResult.type === 'kanji') {
          const k = routeResult.data;
          displayContent = `### 漢字 Kanji Details: **${k.kanji || k.word}**\n` +
            `- **Meaning:** ${k.meanings?.join(', ') || k.meaning}\n` +
            `- **Onyomi (Chinese reading):** ${k.onyomi?.join(', ') || k.reading || '—'}\n` +
            `- **Kunyomi (Japanese reading):** ${k.kunyomi?.join(', ') || '—'}\n` +
            `- **Stroke Count:** ${k.stroke_count || k.strokeCount || '—'}\n` +
            (k.examples?.length ? `- **Examples:**\n${k.examples.map((ex: any) => `  - **${ex.word}** (${ex.reading}): ${ex.meaning}`).join('\n')}` : '');
        } else if (routeResult.type === 'vocab') {
          const v = Array.isArray(routeResult.data) ? routeResult.data[0] : routeResult.data;
          displayContent = `### 語彙 Vocabulary Lookup: **${v.word}** 🍡\n` +
            `- **Reading:** ${v.reading || '—'}\n` +
            `- **Romaji:** ${v.romaji || '—'}\n` +
            `- **Meaning:** ${Array.isArray(v.meanings) ? v.meanings.join(', ') : v.meaning}\n` +
            (v.example ? `- **Example:** ${v.example} (${v.translation || ''})` : '');
        } else if (routeResult.type === 'sentence') {
          const list = routeResult.data as any[];
          displayContent = `### 例文 Example Sentences from Tatoeba\n` +
            list.map((item, i) => `${i + 1}. **${item.japanese}**\n   *Translation:* ${item.english}`).join('\n\n');
        } else if (routeResult.type === 'grammar') {
          const g = routeResult.data;
          displayContent = `### 文法 Grammar Explanation: **${g.point}**\n` +
            `- **Structure:** \`${g.structure || '—'}\`\n` +
            `- **Meaning:** ${g.meaning || '—'}\n` +
            `- **Explanation:** ${g.explanation || '—'}\n` +
            `- **Examples:**\n${g.examples?.map((ex: string) => `  - ${ex}`).join('\n')}`;
        }

        const newModelMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          content: optimizeMode ? displayContent : JSON.stringify({ message: displayContent, actions: [] }),
          timestamp: Date.now(),
        };

        const finalMessages = [...updatedMessages, newModelMsg];
        setMessages(finalMessages);
        localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(finalMessages));
        setIsLoading(false);
        return;
      }

      // 3. Fallback: Fulfill via Gemini Generative Model with roll memory optimization
      const genAI = new GoogleGenerativeAI(apiKey);
      
      const modelConfig: any = {
        model: modelName,
        generationConfig: {
          responseMimeType: optimizeMode ? "text/plain" : "application/json",
        }
      };
      
      let currentSystemPrompt = SYSTEM_PROMPT;
      let promptText = "";

      const appStateSummary = useAppStore.getState().getContextSummary();
      const optimizedHistory = TokenOptimizer.optimizeHistory(updatedMessages.slice(0, -1));

      if (optimizeMode) {
        currentSystemPrompt = `You are a helpful Japanese learning companion for "Nihon Partner".
Guidelines:
1. Converse entirely in English, but use Japanese for specific words/examples.
2. Be friendly and supportive.
3. Use markdown for formatting.
4. Whenever you write Japanese that contains Kanji, you MUST format it with furigana using brackets right after the Kanji block, like this: 漢字[かんじ].`;
        
        promptText = TokenOptimizer.getOptimizedPrompt(text, appStateSummary);
      } else {
        const contextualText = `[SYSTEM CONTEXT: ${appStateSummary}]\nCRITICAL INSTRUCTION: If teaching vocabulary or kanji, you MUST ONLY use the EXACT words/IDs listed in the 'available to teach' list above. Do NOT use your own knowledge of the lesson contents. Pick the first 5-10 items from the list.\nUser says: ${text}`;

        const needsPromptInText = !modelName.includes('1.5') && !modelName.includes('exp') && !modelName.includes('2') && !modelName.includes('3');
        promptText = needsPromptInText 
          ? `${currentSystemPrompt}\n\n${contextualText}`
          : contextualText;
      }

      if (modelName.includes('1.5') || modelName.includes('2') || modelName.includes('3') || modelName.includes('exp')) {
        modelConfig.systemInstruction = currentSystemPrompt;
      }

      const model = genAI.getGenerativeModel(modelConfig);

      const historyParts = optimizedHistory.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      }));

      const chat = model.startChat({ history: historyParts });

      let result;
      try {
        result = await chat.sendMessage(promptText);
      } catch (fallbackErr: any) {
        const errMsg = fallbackErr?.message?.toLowerCase() || '';
        const needsFallback = errMsg.includes('404') || 
                              errMsg.includes('not found') || 
                              errMsg.includes('429') || 
                              errMsg.includes('400') ||
                              errMsg.includes('503') ||
                              errMsg.includes('high demand') ||
                              errMsg.includes('multiturn');

        if (needsFallback) {
          console.warn(`Model ${modelName} failed (${fallbackErr.message}), attempting fallback...`);
          
          if (fallbackErr?.message?.includes('429') || fallbackErr?.message?.includes('503') || fallbackErr?.message?.toLowerCase().includes('high demand')) {
            let cooldownSeconds = 60;
            const matchSeconds = fallbackErr.message.match(/retry in ([\d\.]+)s/i);
            const matchMinutes = fallbackErr.message.match(/retry in ([\d\.]+)m/i);
            
            if (matchSeconds) {
              cooldownSeconds = parseFloat(matchSeconds[1]);
            } else if (matchMinutes) {
              cooldownSeconds = parseFloat(matchMinutes[1]) * 60;
            }

            const count = (exhaustionCount[modelName] || 0) + 1;
            setExhaustionCount(modelName);
            
            const multiplier = count === 1 ? 1 : (count === 2 ? 5 : (count === 3 ? 30 : 180));
            cooldownSeconds = cooldownSeconds * multiplier;

            setExhaustedModels(prev => ({ ...prev, [modelName]: Date.now() + cooldownSeconds * 1000 }));
          }

          let fallbackName = 'gemini-1.5-flash';
          if (availableModels.length > 0) {
            const fallbackOption = availableModels.find(m => 
              m.name !== modelName && 
              m.name.includes('flash') && 
              (!exhaustedModels[m.name] || Date.now() > exhaustedModels[m.name])
            );
            if (fallbackOption) fallbackName = fallbackOption.name;
          }

          if (exhaustedModels[fallbackName] && Date.now() < exhaustedModels[fallbackName]) {
             throw new Error(`All available fast models are exhausted. Please wait a minute.`);
          }

          const fallbackModel = genAI.getGenerativeModel({ 
            model: fallbackName,
            systemInstruction: currentSystemPrompt,
            generationConfig: { responseMimeType: optimizeMode ? "text/plain" : "application/json" }
          });
          const fallbackChat = fallbackModel.startChat({ history: historyParts });
          
          try {
            result = await fallbackChat.sendMessage(promptText);
            setModelName(fallbackName);
          } catch (secondErr: any) {
             if (secondErr?.message?.includes('429') || secondErr?.message?.includes('503') || secondErr?.message?.toLowerCase().includes('high demand')) {
                let cooldownSeconds = 60;
                const matchSeconds = secondErr.message.match(/retry in ([\d\.]+)s/i);
                const matchMinutes = secondErr.message.match(/retry in ([\d\.]+)m/i);
                if (matchSeconds) cooldownSeconds = parseFloat(matchSeconds[1]);
                else if (matchMinutes) cooldownSeconds = parseFloat(matchMinutes[1]) * 60;
                
                const count = (exhaustionCount[fallbackName] || 0) + 1;
                setExhaustionCount(fallbackName);
                const multiplier = count === 1 ? 1 : (count === 2 ? 5 : (count === 3 ? 30 : 180));
                cooldownSeconds = cooldownSeconds * multiplier;

                setExhaustedModels(prev => ({ ...prev, [fallbackName]: Date.now() + cooldownSeconds * 1000 }));
                throw new Error(`Fallback model ${fallbackName} also exhausted. Please wait for the cooldown.`);
             }
             throw secondErr;
          }
        } else {
          throw fallbackErr;
        }
      }

      const response = await result.response;
      const textResponse = response.text();

      try {
        if (!optimizeMode) {
          const jsonMatch = textResponse.match(/\{[\s\S]*\}/);
          const cleanText = jsonMatch ? jsonMatch[0] : textResponse;
          
          const parsed = JSON.parse(cleanText);
          if (parsed.actions && Array.isArray(parsed.actions)) {
            executeActions(parsed.actions);
          }
        }
      } catch (err) {
        console.error('Failed to parse model JSON or execute actions:', err);
      }

      const newModelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: textResponse,
        timestamp: Date.now(),
      };

      const finalMessages = [...updatedMessages, newModelMsg];
      setMessages(finalMessages);
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(finalMessages));
    } catch (error: any) {
      console.error('Gemini API Error:', error);
      
      const errorMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          content: `⚠️ Error: ${error?.message || 'Could not connect to Gemini. Please check your API key.'}`,
          timestamp: Date.now(),
      };
      const finalMessages = [...updatedMessages, errorMsg];
      setMessages(finalMessages);
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(finalMessages));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    apiKey,
    isKeyValid,
    keyDaysRemaining,
    messages,
    isLoading,
    modelName,
    availableModels,
    exhaustedModels,
    optimizeMode,
    saveKey,
    removeKey,
    clearHistory,
    sendMessage,
    setModelName,
    setOptimizeMode,
  };
}
