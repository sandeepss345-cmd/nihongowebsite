import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import DOMPurify from 'dompurify';
import { useGemini } from '../hooks/useGemini';
import { useAppStore } from '../store/appStore';
import IllustratedIcon from './IllustratedIcon';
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
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [inputKey, setInputKey] = useState('');
  const [inputText, setInputText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(Date.now());
  
  const { isKeyValid, keyDaysRemaining, messages, isLoading, modelName, availableModels, exhaustedModels, optimizeMode, setModelName, setOptimizeMode, saveKey, removeKey, clearHistory, sendMessage } = useGemini();
  const { presentation } = useAppStore();
  const avatarSrc = "/cute-robot-waving-hand-cartoon-illustration_138676-2744.avif";

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Close custom dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsModelDropdownOpen(false);
      }
    };
    if (isModelDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isModelDropdownOpen]);

  // Live countdown timer for exhausted models
  useEffect(() => {
    let interval: any;
    if (isModelDropdownOpen) {
      interval = setInterval(() => {
        setNow(Date.now());
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isModelDropdownOpen]);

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

  const getDisplayContent = (msg: any) => {
    if (msg.role === 'user') return msg.content;
    try {
      const jsonMatch = msg.content.match(/\{[\s\S]*\}/);
      const cleanText = jsonMatch ? jsonMatch[0] : msg.content;
      
      const parsed = JSON.parse(cleanText);
      return parsed.message || msg.content;
    } catch {
      return msg.content;
    }
  };

  // Helper to format the cooldown timestamp
  const formatCooldownDate = (timestamp: number, nowMs: number) => {
    const diffSeconds = Math.ceil((timestamp - nowMs) / 1000);
    if (diffSeconds < 60) return `in ${diffSeconds}s`;
    
    const date = new Date(timestamp);
    const today = new Date(nowMs);
    const isToday = date.getDate() === today.getDate() && date.getMonth() === today.getMonth();
    
    const timeString = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const dateString = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    
    return isToday ? `today at ${timeString}` : `on ${dateString} at ${timeString}`;
  };

  // Helper to render model badges
  const renderModelBadges = (name: string) => {
    const n = name.toLowerCase();
    const badges = [];
    if (n.includes('flash')) badges.push(<span key="fast" className="model-badge badge-fast"><IllustratedIcon name="zap" size={12} /> Fast</span>);
    if (n.includes('flash-8b')) badges.push(<span key="cheap" className="model-badge badge-cheap"><IllustratedIcon name="coins" size={12} /> Cheap</span>);
    if (n.includes('pro')) badges.push(<span key="smart" className="model-badge badge-smart"><IllustratedIcon name="brain" size={12} /> Smartest</span>);
    if (n.includes('exp')) badges.push(<span key="exp" className="model-badge badge-exp"><IllustratedIcon name="flask" size={12} /> Exp</span>);
    return badges.length ? <div className="model-badges">{badges}</div> : null;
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
                    <IllustratedIcon name="settings" size={20} />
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
                  
                  <div className="settings-section" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem', borderBottom: '1px solid var(--cafe-border)' }}>
                    {/* Model Dropdown */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      <div className="premium-switch-label" style={{ marginBottom: '0.2rem' }}>
                        <span className="premium-switch-icon"><IllustratedIcon name="brain" size={16} /></span>
                        <div className="premium-switch-text">
                          <span className="premium-switch-title">AI Model</span>
                          <span className="premium-switch-desc">Select the brain for your buddy.</span>
                        </div>
                      </div>
                      
                      <div className="model-dropdown-container" ref={dropdownRef}>
                        <button 
                          className="model-dropdown-btn" 
                          onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
                        >
                          <span style={{ fontWeight: 600 }}>{modelName}</span>
                          <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>▼</span>
                        </button>

                        <AnimatePresence>
                          {isModelDropdownOpen && (
                            <motion.div 
                              initial={{ opacity: 0, y: -5, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -5, scale: 0.98 }}
                              transition={{ duration: 0.15 }}
                              className="model-dropdown-menu"
                            >
                              {availableModels.length === 0 ? (
                                <div className="model-skeleton" />
                              ) : (
                                availableModels.map(m => {
                                  const isExhausted = !!(exhaustedModels[m.name] && now < exhaustedModels[m.name]);
                                  const cooldownSeconds = isExhausted ? Math.ceil((exhaustedModels[m.name] - now) / 1000) : 0;
                                  
                                  return (
                                    <button 
                                      key={m.name}
                                      className={`model-option ${m.name === modelName ? 'active' : ''} ${isExhausted ? 'exhausted' : ''}`}
                                      onClick={() => { 
                                        if (!isExhausted) {
                                          setModelName(m.name); 
                                          setIsModelDropdownOpen(false); 
                                        }
                                      }}
                                      disabled={isExhausted}
                                      title={isExhausted ? `Cooldown ends ${formatCooldownDate(exhaustedModels[m.name], now)}` : ''}
                                    >
                                      <div className="model-option-header">
                                        <span className="model-option-name" style={{ textDecoration: isExhausted ? 'line-through' : 'none', opacity: isExhausted ? 0.6 : 1 }}>
                                          {m.displayName || m.name}
                                        </span>
                                        {isExhausted ? (
                                          <div className="model-badges"><span className="model-badge badge-exhausted">⏳ {cooldownSeconds < 60 ? `${cooldownSeconds}s` : 'WAIT'}</span></div>
                                        ) : (
                                          renderModelBadges(m.name)
                                        )}
                                      </div>
                                      {isExhausted ? (
                                        <div className="model-option-desc error">Model exhausted — cooled down {formatCooldownDate(exhaustedModels[m.name], now)}</div>
                                      ) : m.description ? (
                                        <div className="model-option-desc">{m.description}</div>
                                      ) : null}
                                    </button>
                                  );
                                })
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {/* Optimize Mode Toggle */}
                    <div className="premium-switch-wrapper">
                      <div className="premium-switch-label">
                        <span className="premium-switch-icon"><IllustratedIcon name="leaf" size={16} /></span>
                        <div className="premium-switch-text">
                          <span className="premium-switch-title">Optimize Mode</span>
                          <span className="premium-switch-desc">Saves tokens by disabling UI navigation.</span>
                        </div>
                      </div>
                      <label className="premium-switch">
                        <input 
                          type="checkbox" 
                          checked={optimizeMode} 
                          onChange={(e) => setOptimizeMode(e.target.checked)}
                        />
                        <span className="premium-slider"></span>
                      </label>
                    </div>
                  </div>

                  <button className="settings-item" onClick={handleReplaceKey}>Replace Key</button>
                  <button className="settings-item" onClick={handleClearChat}>Clear Chat</button>
                  <button className="settings-item danger" onClick={handleRemoveKey}>Remove Key</button>
                </motion.div>
              )}
            </AnimatePresence>

            {!isKeyValid ? (
              <div className="byok-modal">
                <motion.div 
                  className="byok-icon"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                  style={{ fontSize: '3.5rem', lineHeight: 1, marginBottom: '1rem', textShadow: '0 8px 16px rgba(212, 112, 138, 0.2)' }}
                >
                  ☕
                </motion.div>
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
                  {isConnecting ? 'Connecting...' : <span style={{display: 'flex', alignItems: 'center', gap: '6px'}}>Connect <IllustratedIcon name="rocket" size={16} /></span>}
                </button>
              </div>
            ) : (
              <>
                <div className="chat-body" onClick={() => setShowSettings(false)}>
                  
                  {messages.length === 0 && (
                    <motion.div 
                      initial={{opacity: 0, y: 10}}
                      animate={{opacity: 1, y: 0}}
                      className="welcome-container"
                    >
                      <div className="chat-message-wrapper model">
                        <img src={avatarSrc} alt="AI" className="msg-avatar" />
                        <div className="welcome-message">
                          <p>Konnichiwa! <IllustratedIcon name="sakura" size={16} style={{display: 'inline-block', verticalAlign: 'text-bottom'}} /> I'm your AI Buddy. You have {totalXP} XP and a {streak}-day streak!</p>
                          <p>Ready to level up your Japanese? Pick a topic below or type anything you'd like to practice.</p>
                        </div>
                      </div>
                      
                      <div className="suggested-actions">
                        <button className="suggested-btn" onClick={() => sendMessage("Let's do a quick N5 vocabulary quiz!")}>
                          <IllustratedIcon name="book" size={14} /> Quick N5 Vocab Quiz
                        </button>
                        <button className="suggested-btn" onClick={() => sendMessage("Can you explain the difference between 'wa' and 'ga'?")}>
                          <IllustratedIcon name="pen" size={14} /> Explain 'wa' vs 'ga'
                        </button>
                        <button className="suggested-btn" onClick={() => sendMessage("Tell me a fun fact about Japan!")}>
                          <IllustratedIcon name="sparkles" size={14} /> Fun fact about Japan
                        </button>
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
                              {DOMPurify.sanitize(getDisplayContent(msg))}
                            </ReactMarkdown>
                          ) : (
                            // Render furigana for user messages too if they typed it
                            <p>{parseFurigana(msg.content)}</p>
                          )}
                        </div>
                        <div className="msg-actions" style={{justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start'}}>
                          <span className="msg-time">{formatTime(msg.timestamp)}</span>
                          {msg.role === 'model' && (
                            <button className="tts-btn" onClick={() => speak(getDisplayContent(msg))} title="Read Aloud">🔊</button>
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

                {presentation.active && presentation.items.length > 0 && (
                  <motion.div 
                    initial={{opacity: 0, y: 10}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, y: 10}}
                    style={{ 
                      background: 'var(--sakura-pale)', padding: '12px 16px', 
                      borderTop: '2px solid var(--sakura)',
                      borderBottom: '1px solid rgba(0,0,0,0.05)',
                      display: 'flex', gap: '12px', alignItems: 'flex-start',
                      boxShadow: '0 -4px 12px rgba(0,0,0,0.05)'
                    }}
                  >
                    <img src={avatarSrc} alt="AI Tutor" className="msg-avatar" style={{ width: '32px', height: '32px' }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--sakura-dark)', fontWeight: 'bold', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        Teaching Mode
                      </div>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', lineHeight: 1.4 }}>
                        <ReactMarkdown components={MarkdownComponents}>
                          {presentation.items[presentation.currentIndex]?.explanation || "Moving to next item..."}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </motion.div>
                )}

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
