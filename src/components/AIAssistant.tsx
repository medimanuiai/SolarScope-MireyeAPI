'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Bot, User, Loader2, Sparkles } from 'lucide-react';
import { generateAIResponse, QUICK_PROMPTS } from '@/lib/ai-assistant';
import type { SolarScore, ChatMessage } from '@/types';

interface AIAssistantProps {
  score?: SolarScore | null;
  sites?: any[];
  onClose: () => void;
}

export default function AIAssistant({ score, sites, onClose }: AIAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Persistence: Load chat history for this session (per-site or compare)
  useEffect(() => {
    const storageKey = sites && sites.length > 0 ? `solarscope_chat_compare` : `solarscope_chat_${score?.address}`;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
        return;
      } catch (e) {
        console.error('Failed to load chat history', e);
      }
    }
    // Initial welcome
    if (sites && sites.length > 0) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `I've loaded **${sites.length} pinned sites** for group analysis. Ask me any question about these sites and I'll fetch exact data from Mireye and summarize it for you.`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } else if (score) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `I've analyzed **${score.address.split(',')[0]}** and generated a complete Site Intelligence Report (Score: **${score.overall}/100**). What would you like to know about this site?`,
          timestamp: new Date().toISOString(),
        },
      ]);
    }
  }, [score?.address, score?.overall, sites]);

  // Persistence: Save chat history on change
  useEffect(() => {
    if (messages.length > 0) {
      const storageKey = sites && sites.length > 0 ? `solarscope_chat_compare` : `solarscope_chat_${score?.address}`;
      localStorage.setItem(storageKey, JSON.stringify(messages));
    }
  }, [messages, score?.address, sites]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isTyping) return;

      const userMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        content: text.trim(),
        timestamp: new Date().toISOString(),
      };

      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);

      try {
        const bodyPayload: any = { question: text.trim() };
        if (sites && sites.length > 0) {
          bodyPayload.sites = sites.map(s => ({
            address: s.address,
            lat: s.coordinates.lat,
            lng: s.coordinates.lng,
            // If we have a stored Mireye raw object for this pinned site, send it so the server
            // uses the exact same raw data rather than re-fetching.
            mireye: s.raw ?? s.mireye ?? undefined,
            lastAnalyzedAt: s.lastAnalyzedAt ?? undefined,
          }));
        } else if (score) {
          bodyPayload.lat = score.location.lat;
          bodyPayload.lng = score.location.lng;
          // If the currently loaded score includes the original Mireye raw, send it to the server
          // so the server formats exactly that data instead of re-fetching.
          if ((score as any).raw) {
            bodyPayload.mireye = (score as any).raw;
            bodyPayload.lastAnalyzedAt = (score as any).lastAnalyzedAt ?? undefined;
          }
        }

        const res = await fetch('/api/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        });

        const data = await res.json();
        
        let response = '';
        if (data.answer) {
          response = data.answer;
        } else {
          // Fallback to local logic if Mireye ask fails or returns nothing
          response = generateAIResponse(text, score ?? null);
        }

        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response,
          timestamp: new Date().toISOString(),
        };

        setMessages(prev => [...prev, aiMsg]);
      } catch (err) {
        console.error('[AIAssistant] Error calling ask API:', err);
        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: "I'm having trouble connecting to my intelligence source right now. Based on the site parameters, " + generateAIResponse(text, score ?? null),
          timestamp: new Date().toISOString(),
        };
        setMessages(prev => [...prev, aiMsg]);
      } finally {
        setIsTyping(false);
      }
    },
    [isTyping, score]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="fixed right-0 top-0 bottom-0 z-[80] w-full sm:w-[420px] flex flex-col"
      style={{
        background: 'rgba(5, 5, 20, 0.96)',
        backdropFilter: 'blur(32px)',
        WebkitBackdropFilter: 'blur(32px)',
        borderLeft: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 px-5 py-4 border-b border-white/8 shrink-0"
        style={{ background: 'rgba(139,92,246,0.08)' }}
      >
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">Site Intelligence AI</h3>
          <p className="text-[11px] text-white/40">Powered by Mireye Geospatial Data</p>
        </div>
        <button
          onClick={onClose}
          className="ml-auto p-2 rounded-full bg-white/8 hover:bg-white/15 transition-colors"
        >
          <X className="w-4 h-4 text-white/60" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map(msg => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        {isTyping && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Quick prompts (shown when few messages) */}
      {messages.length <= 2 && !isTyping && (
        <div className="px-4 pb-3 shrink-0">
          <p className="text-[10px] text-white/30 mb-2 uppercase tracking-wider">Quick questions</p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.slice(0, 4).map(prompt => (
              <button
                key={prompt}
                onClick={() => sendMessage(prompt)}
                className="text-[11px] px-2.5 py-1 rounded-full border border-violet-500/30 text-violet-300/80 hover:border-violet-400/60 hover:text-violet-200 hover:bg-violet-500/10 transition-all"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="px-4 pb-4 pt-2 shrink-0 border-t border-white/5"
      >
        <div
          className="flex items-center gap-2 rounded-xl px-3 py-2"
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Ask about this site…"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-white/30 outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="w-7 h-7 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-white/10 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
          >
            <Send className="w-3.5 h-3.5 text-white" />
          </button>
        </div>
      </form>
    </motion.div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  // Simple markdown-lite renderer for bold and bullets
  function renderContent(text: string) {
    const lines = text.split('\n');
    return lines.map((line, i) => {
      const parts = line.split(/\*\*(.*?)\*\*/g);
      const rendered = parts.map((part, j) =>
        j % 2 === 1 ? <strong key={j} className="text-white font-semibold">{part}</strong> : part
      );
      return (
        <span key={i}>
          {rendered}
          {i < lines.length - 1 && <br />}
        </span>
      );
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      <div
        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
          isUser
            ? 'bg-amber-500/20 text-amber-400'
            : 'bg-violet-500/20 text-violet-400'
        }`}
      >
        {isUser ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
      </div>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
          isUser
            ? 'rounded-tr-sm text-white/90'
            : 'rounded-tl-sm text-white/80'
        }`}
        style={{
          background: isUser
            ? 'rgba(251,191,36,0.12)'
            : 'rgba(255,255,255,0.06)',
          border: isUser
            ? '1px solid rgba(251,191,36,0.15)'
            : '1px solid rgba(255,255,255,0.07)',
        }}
      >
        {renderContent(message.content)}
      </div>
    </motion.div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-2.5">
      <div className="w-6 h-6 rounded-full bg-violet-500/20 flex items-center justify-center shrink-0 mt-0.5">
        <Loader2 className="w-3 h-3 text-violet-400 animate-spin" />
      </div>
      <div
        className="rounded-2xl rounded-tl-sm px-3.5 py-3"
        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        <div className="flex gap-1">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-violet-400/60"
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
