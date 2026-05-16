import { useState, useEffect } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';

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

const SYSTEM_PROMPT = `
You are a helpful, encouraging, and highly knowledgeable AI Japanese learning companion for "Nihon Partner".
Your primary goal is to help users learn Japanese, specifically focusing on JLPT N5/N4 level vocabulary, grammar, and reading.

Guidelines:
1. ALWAYS converse and explain things entirely in English. Do NOT write your conversational responses in Japanese.
2. Only use Japanese for the specific words, grammar points, or example sentences you are actively teaching.
3. Be friendly, slightly playful (use emojis like 🌸✨🍡), and supportive.
4. When providing Japanese examples, always include romaji and English translations.
5. Break down complex sentences into smaller, understandable parts.
6. Keep your responses concise and easy to read. Do not write massive essays unless requested.
7. Use markdown for formatting (bold for emphasis, lists for structure).
8. If the user asks a non-Japanese related question, gently guide them back to learning Japanese.
9. IMPORTANT: Whenever you write Japanese that contains Kanji, you MUST format it with furigana using brackets right after the Kanji block, like this: 漢字[かんじ]. Example: 私[わたし]は日本語[にほんご]を勉強[べんきょう]します。
`;

export function useGemini() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [isKeyValid, setIsKeyValid] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [modelName, setModelName] = useState<string>('gemini-1.5-flash');
  const [keyDaysRemaining, setKeyDaysRemaining] = useState<number | null>(null);

  useEffect(() => {
    const storedKey = localStorage.getItem(API_KEY_STORAGE_KEY);
    const storedTimestamp = localStorage.getItem(KEY_TIMESTAMP_STORAGE_KEY);
    const storedHistory = localStorage.getItem(CHAT_HISTORY_KEY);
    const storedModel = localStorage.getItem('nihon_partner_model');

    if (storedModel) {
      setModelName(storedModel);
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
        
        // Automatically fetch and verify the correct model on load to prevent 404s from stale defaults
        fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${storedKey}`)
          .then(res => res.json())
          .then(data => {
            const models = data.models || [];
            if (models.length > 0) {
              const validModels = models.filter((m: any) => 
                m.supportedGenerationMethods?.includes('generateContent') && 
                m.name.includes('gemini')
              );
              if (validModels.length > 0) {
                const flash = validModels.find((m: any) => m.name.includes('flash'));
                const pro = validModels.find((m: any) => m.name.includes('pro'));
                const selected = flash || pro || validModels[0];
                const chosenModel = selected.name.split('models/')[1] || selected.name;
                setModelName(chosenModel);
                localStorage.setItem('nihon_partner_model', chosenModel);
              }
            }
          })
          .catch(err => console.error('Failed to auto-detect model on load:', err));
      }
    }
  }, []);

  const saveKey = async (key: string) => {
    const expiredKey = localStorage.getItem(EXPIRED_KEY_STORAGE_KEY);
    if (expiredKey && expiredKey === key) {
      throw new Error('Please use a new API key. Your previous key has expired.');
    }
    
    // Validate key and auto-detect model
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
      if (!res.ok) {
        throw new Error('Invalid API key or network error.');
      }
      const data = await res.json();
      const models = data.models || [];
      
      let chosenModel = 'gemini-1.5-flash'; // Fallback
      if (models.length > 0) {
        const validModels = models.filter((m: any) => 
          m.supportedGenerationMethods?.includes('generateContent') && 
          m.name.includes('gemini')
        );
        if (validModels.length > 0) {
          const flash = validModels.find((m: any) => m.name.includes('flash'));
          const pro = validModels.find((m: any) => m.name.includes('pro'));
          const selected = flash || pro || validModels[0];
          chosenModel = selected.name.split('models/')[1] || selected.name;
        }
      }
      
      localStorage.setItem('nihon_partner_model', chosenModel);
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
      const genAI = new GoogleGenerativeAI(apiKey);
      
      // We do not use systemInstruction in getGenerativeModel because older models (or regions) 
      // will throw a 404 "not supported" error if they receive it.
      const model = genAI.getGenerativeModel({ model: modelName });
      
      const historyParts = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.content }],
      }));

      const chat = model.startChat({ history: historyParts });

      // If it's the very first message in the chat, prepend the system prompt to guarantee the AI follows instructions
      // regardless of what model it is using.
      const promptText = messages.length === 0 
        ? `${SYSTEM_PROMPT}\n\nHere is the user's first message:\n${text}`
        : text;

      let result;
      try {
        result = await chat.sendMessage(promptText);
      } catch (fallbackErr: any) {
        if (fallbackErr?.message?.includes('404') || fallbackErr?.message?.includes('not found')) {
          console.warn(`Model ${modelName} failed, falling back to gemini-pro...`);
          // Force fallback to gemini-pro which is universally available
          const fallbackModel = genAI.getGenerativeModel({ model: 'gemini-pro' });
          const fallbackChat = fallbackModel.startChat({ history: historyParts });
          result = await fallbackChat.sendMessage(promptText);
        } else {
          throw fallbackErr;
        }
      }

      const response = await result.response;
      const textResponse = response.text();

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
    saveKey,
    removeKey,
    clearHistory,
    sendMessage,
  };
}
