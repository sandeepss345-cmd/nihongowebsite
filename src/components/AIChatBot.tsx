import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import DOMPurify from 'dompurify';
import { useGemini } from '../hooks/useGemini';
import './AIChatBot.css';

// Custom Markdown Component to parse Furigana syntax: Kanji[kana]
const parseFurigana = (text: string) => {
  // Regex matches Word[kana]
  const regex = /([一-龯]+)\[([ぁ-んァ-ン]+)\]/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Push preceding text
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    // Push the ruby element
    parts.push(
      <ruby key={match.index}>
        {match[1]}
        <rt>{match[2]}</rt>
      </ruby>
    );
    lastIndex = regex.lastIndex;
  }
  
  // Push remaining text
  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts.length > 0 ? parts : text;
};

// Custom Markdown renderer for paragraphs to support Furigana
const MarkdownComponents = {
  p: ({ children }: any) => {
    const processChildren = (child: any): any => {
      if (typeof child === 'string') {
        return parseFurigana(child);
      }
      if (Array.isArray(child)) {
        return child.map((c, i) => <React.Fragment key={i}>{processChildren(c)}</React.Fragment>);
      }
      return child;
    };
    return <p>{processChildren(children)}</p>;
  }
};

interface AIChatBotProps {
  totalXP?: number;
  streak?: number;
}

export default function AIChatBot({ totalXP = 0, streak = 0 }: AIChatBotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [inputKey, setInputKey] = useState('');
  const [inputText, setInputText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { isKeyValid, keyDaysRemaining, messages, isLoading, saveKey, removeKey, clearHistory, sendMessage } = useGemini();
  const avatarSrc = "/cute-robot-waving-hand-cartoon-illustration_138676-2744.avif";

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  const handleConnect = async () => {
    try {
      setErrorMsg('');
      if (!inputKey.trim()) {
        setErrorMsg('Please enter a valid key.');
        return;
      }
      setIsConnecting(true);
      await saveKey(inputKey.trim());
      setInputKey('');
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;
    sendMessage(inputText.trim());
    setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      // Remove furigana brackets for TTS
      const cleanText = text.replace(/([一-龯]+)\[([ぁ-んァ-ン]+)\]/g, '$1');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voices = window.speechSynthesis.getVoices();
      const jpVoice = voices.find(v => v.lang.includes('ja') || v.lang.includes('JP'));
      if (jpVoice) utterance.voice = jpVoice;
      utterance.lang = 'ja-JP';
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleRemoveKey = () => {
    if (window.confirm("Disconnect your AI Buddy?")) {
      removeKey();
      setShowSettings(false);
    }
  };
  
  const handleReplaceKey = () => {
    removeKey();
    setShowSettings(false);
  };
  
  const handleClearChat = () => {
    if (window.confirm("Clear all chat history?")) {
      clearHistory();
      setShowSettings(false);
    }
  };

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Generate 15 sakura petals
  const sakuraPetals = Array.from({ length: 15 }).map((_, i) => (
    <div 
      key={i} 
      className="sakura-petal" 
      style={{
        left: `${Math.random() * 100}%`,
        width: `${Math.random() * 8 + 6}px`,
        height: `${Math.random() * 12 + 10}px`,
        animationDuration: `${Math.random() * 5 + 4}s`,
        animationDelay: `-${Math.random() * 5}s`
      }}
    />
  ));

  return (
    <div className="chatbot-container chatbot-theme">
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="chat-modal"
          >
            <div className="sakura-container">{sakuraPetals}</div>
            
            <div className="chat-header">
              <div className="chat-header-info">
                <img src={avatarSrc} alt="Avatar" className="chat-header-avatar" />
                <div className="chat-header-title">
                  <h3>AI Buddy</h3>
                  <div className="chat-header-status">
                    <span className="status-dot"></span>
                    <span>Online</span>
                  </div>
                </div>
              </div>
              <div className="chat-header-actions">
                {isKeyValid && (
                  <button className="chat-header-btn" onClick={() => setShowSettings(!showSettings)} title="Settings">
                    ⚙️
                  </button>
                )}
                <button className="chat-header-btn" onClick={() => setIsOpen(false)} title="Close">
                  &times;
                </button>
              </div>
            </div>

            <AnimatePresence>
              {showSettings && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="settings-dropdown"
                >
                  <div className="settings-info">
                    Key expires in {keyDaysRemaining !== null ? keyDaysRemaining : '--'} days
                  </div>
                  <button className="settings-item" onClick={handleReplaceKey}>Replace Key</button>
                  <button className="settings-item" onClick={handleClearChat}>Clear Chat</button>
                  <button className="settings-item danger" onClick={handleRemoveKey}>Remove Key</button>
                </motion.div>
              )}
            </AnimatePresence>

            {!isKeyValid ? (
              <div className="byok-modal">
                <div className="byok-icon">🌸</div>
                <h2 className="byok-title">Welcome to the Café</h2>
                <p className="byok-text">
                  Take a seat. To study with your personal AI companion, paste your Gemini API key below.
                </p>
                <a 
                  href="https://aistudio.google.com/app/apikey" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="btn-cafe-outline"
                  style={{marginBottom: '0.5rem'}}
                >
                  Get Free Key
                </a>
                
                <input 
                  type="password"
                  className="byok-input"
                  placeholder="Paste your API key..."
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleConnect() }}
                />
                
                {errorMsg && <div className="byok-error">{errorMsg}</div>}
                
                <button className="btn-cafe" onClick={handleConnect} disabled={isConnecting}>
                  {isConnecting ? 'Connecting...' : 'Connect 🚀'}
                </button>
              </div>
            ) : (
              <>
                <div className="chat-body" onClick={() => setShowSettings(false)}>
                  
                  {messages.length === 0 && (
                    <motion.div 
                      initial={{opacity: 0, y: 10}}
                      animate={{opacity: 1, y: 0}}
                    >
                      <div className="stats-card">
                        <div className="stat-item">
                          <span className="stat-label">Total XP</span>
                          <span className="stat-val">{totalXP}</span>
                        </div>
                        <div className="stat-item">
                          <span className="stat-label">Streak</span>
                          <span className="stat-val">🔥 {streak}</span>
                        </div>
                      </div>
                      
                      <div className="text-center text-sm text-[var(--cafe-ink-light)] mt-2">
                        Your quiet study corner is ready.<br/><br/>
                        Try asking for a vocab quiz, or type a sentence for grammar breakdown!
                      </div>
                    </motion.div>
                  )}
                  
                  {messages.map((msg) => (
                    <motion.div 
                      initial={{opacity: 0, y: 10}}
                      animate={{opacity: 1, y: 0}}
                      key={msg.id} 
                      className={`chat-message-wrapper ${msg.role}`}
                    >
                      {msg.role === 'model' && (
                        <img src={avatarSrc} alt="AI" className="msg-avatar" />
                      )}
                      
                      <div className="chat-message-content">
                        <div className={`chat-message ${msg.role}`}>
                          {msg.role === 'model' ? (
                            <ReactMarkdown components={MarkdownComponents}>
                              {DOMPurify.sanitize(msg.content)}
                            </ReactMarkdown>
                          ) : (
                            // Render furigana for user messages too if they typed it
                            <p>{parseFurigana(msg.content)}</p>
                          )}
                        </div>
                        <div className="msg-actions" style={{justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start'}}>
                          <span className="msg-time">{formatTime(msg.timestamp)}</span>
                          {msg.role === 'model' && (
                            <button className="tts-btn" onClick={() => speak(msg.content)} title="Read Aloud">🔊</button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  
                  {isLoading && (
                    <motion.div 
                      initial={{opacity: 0}}
                      animate={{opacity: 1}}
                      className="chat-message-wrapper model"
                    >
                      <img src={avatarSrc} alt="AI" className="msg-avatar" />
                      <div className="typing-indicator">
                        <div className="typing-dot"></div>
                        <div className="typing-dot"></div>
                        <div className="typing-dot"></div>
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} style={{height: 1}} />
                </div>

                <div className="chat-footer">
                  <div className="chat-input-wrapper">
                    <input 
                      type="text" 
                      className="chat-input"
                      placeholder="Type your message..."
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      disabled={isLoading}
                    />
                    <button 
                      className="chat-send-btn" 
                      onClick={handleSend}
                      disabled={!inputText.trim() || isLoading}
                    >
                      ➤
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button 
        className="chatbot-button" 
        onClick={() => setIsOpen(!isOpen)}
        title="Chat with AI Buddy"
      >
        <div className="chatbot-ripple"></div>
        <img src={avatarSrc} alt="AI Buddy" />
      </button>
    </div>
  );
}
