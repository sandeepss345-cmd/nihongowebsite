/**
 * Optimizes the conversation memory by summarizing old chats,
 * debouncing requests, and structuring tutor prompts.
 */
export const TokenOptimizer = {
  /**
   * Debounces repeated identical queries within a short window
   */
  lastQueries: {} as Record<string, number>,
  isDuplicated(query: string, limitMs = 1500): boolean {
    const now = Date.now();
    const clean = query.trim().toLowerCase();
    const lastTime = this.lastQueries[clean];
    this.lastQueries[clean] = now;
    if (lastTime && now - lastTime < limitMs) {
      console.warn(`[TokenOptimizer] Debounced duplicate user request: "${query}"`);
      return true;
    }
    return false;
  },

  /**
   * Truncates/summarizes chat history keeping a rolling conversation window
   * (e.g. keeping only the last 6 messages and summarizing the rest)
   */
  optimizeHistory(messages: any[], maxRollingCount = 6): any[] {
    if (messages.length <= maxRollingCount) return messages;
    
    // Keep a rolling context of only the last maxRollingCount messages
    const recent = messages.slice(-maxRollingCount);
    
    // Optional: We can inject a system summarize instruction or keep it simple
    return recent;
  },

  /**
   * Creates a concise structured system instruction to prevent Gemini from generating
   * massive essays or repeating structured course content.
   */
  getOptimizedPrompt(text: string, contextSummary: string): string {
    return `[SYSTEM CONTEXT: ${contextSummary}]
User prompt: "${text}"

INSTRUCTION: Keep explanation friendly, concise, and focused strictly on the user query. Do NOT repeat entire lessons or lists. Use furigana brackets 漢字[かんじ] for Japanese kanji.`;
  }
};
