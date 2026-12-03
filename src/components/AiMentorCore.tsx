import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Bot, Send, Sparkles, Trash2, X } from 'lucide-react';
import type { CurrencyCode } from '../types/academy';

interface MentorMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface AiMentorCoreProps {
  userId?: string;
  handle?: string;
  activeLessonTitle?: string;
  completedLessons: number;
  totalLessons: number;
  matrixCount: number;
  baseCurrency: CurrencyCode;
}

const MENTOR_PROMPTS = [
  'Guide me on the 1% risk rule',
  'How do I win safely in the demo trade game?',
  'Explain stop-loss discipline',
];

export const AiMentorCore: React.FC<AiMentorCoreProps> = ({
  userId,
  handle,
  activeLessonTitle,
  completedLessons,
  totalLessons,
  matrixCount,
  baseCurrency,
}) => {
  const prefersReduced = useReducedMotion();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<MentorMessage[]>([
    {
      id: 'mentor-intro',
      role: 'model',
      text: 'Hello! I am the Hiverland AI Helper. Ask me for real-time guidance on the Demo Trade Game, strict risk cautions, candlesticks, or any Skill Tree lesson.',
    },
  ]);
  const [input, setInput] = useState<string>('');
  const [streaming, setStreaming] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, streaming, isOpen]);

  const sendMessage = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || streaming) return;

    setErrorMsg(null);
    if (!preset) setInput('');

    const userMsg: MentorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const modelId = `m-${Date.now() + 1}`;
    const placeholder: MentorMessage = {
      id: modelId,
      role: 'model',
      text: '',
    };

    const apiHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'mentor-intro' && m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholder]);
    setStreaming(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiHistory,
          context: {
            userId,
            handle: handle || 'Hiverland Member',
            completedLessons,
            totalLessons,
            matrixCount,
            baseCurrency,
            activeLessonTitle,
          },
        }),
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errData.error || 'Hiverland AI Helper is temporarily unavailable.');
      }

      if (!response.body) {
        throw new Error('Streaming response unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const dataLine = evt.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine.slice(6).trim()) as {
            text?: string;
            done?: boolean;
            error?: string;
          };
          if (payload.error) {
            throw new Error(payload.error);
          }
          if (payload.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === modelId ? { ...m, text: m.text + payload.text } : m
              )
            );
          }
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach Hiverland AI Helper.'
      );
      setMessages((prev) =>
        prev.filter((m) => m.id !== modelId || m.text.length > 0)
      );
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence mode="wait">
        {isOpen ? (
          <motion.div
            key="mentor-panel"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.86, y: 22 }
            }
            animate={
              prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.88, y: 18 }
            }
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            style={{ transformOrigin: 'bottom right' }}
            className="glass-surface w-[calc(100vw-2.5rem)] sm:w-[400px] max-h-[74vh] rounded-2xl border border-white/35 bg-black/95 flex flex-col overflow-hidden shadow-[0_24px_60px_-12px_rgba(255,255,255,0.22)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/15 bg-black px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.38)]">
                  <Bot className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-white truncate">
                    Hiverland AI Helper
                  </h3>
                  <p className="text-[11px] text-neutral-400 truncate">
                    {activeLessonTitle
                      ? `Focus: ${activeLessonTitle}`
                      : `${completedLessons}/${totalLessons} lessons mastered`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setMessages((prev) => prev.slice(0, 1));
                    setErrorMsg(null);
                  }}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Minimize AI Helper"
                  aria-label="Minimize AI Helper"
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 bg-black/80 px-3.5 py-2.5">
              {MENTOR_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={streaming}
                  onClick={() => sendMessage(prompt)}
                  className="whitespace-nowrap shrink-0 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 text-[11px] text-neutral-200 hover:border-white/50 hover:text-white transition-colors disabled:opacity-45"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-[220px] bg-black/75">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-white text-black font-semibold'
                        : 'border border-white/15 bg-neutral-950 text-neutral-100'
                    }`}
                  >
                    {msg.text || (
                      <span className="font-mono text-[11px] text-neutral-400">
                        Thinking...
                      </span>
                    )}
                  </div>
                </div>
              ))}
              <div ref={listEndRef} />
            </div>

            {errorMsg && (
              <div className="mx-3.5 mb-2 rounded-xl border border-white/35 bg-black px-3 py-2 text-[11px] text-neutral-200">
                {errorMsg}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="border-t border-white/15 bg-black p-3 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Hiverland AI Helper..."
                className="flex-1 rounded-xl border border-white/20 bg-neutral-950 px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-white/55 focus:outline-none"
              />
              <motion.button
                type="submit"
                disabled={streaming || !input.trim()}
                whileHover={prefersReduced ? undefined : { scale: 1.04 }}
                whileTap={prefersReduced ? undefined : { scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 450, damping: 25 }}
                aria-label="Send message"
                className="liquid-btn-primary rounded-xl p-2.5 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </motion.button>
            </form>
          </motion.div>
        ) : (
          <motion.button
            key="mentor-orb"
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Open Hiverland AI Helper"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            whileHover={prefersReduced ? undefined : { scale: 1.07 }}
            whileTap={prefersReduced ? undefined : { scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="group relative flex items-center gap-2.5 rounded-full border border-white/45 bg-black/90 p-2 sm:pr-4 backdrop-blur-xl shadow-[0_14px_40px_-8px_rgba(255,255,255,0.34)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {!prefersReduced && (
              <>
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-full border border-white/35"
                  animate={{ scale: [1, 1.18, 1], opacity: [0.65, 0, 0.65] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-3 rounded-full border border-white/20"
                  animate={{ scale: [1, 1.24, 1], opacity: [0.45, 0, 0.45] }}
                  transition={{
                    duration: 3.4,
                    delay: 0.6,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              </>
            )}

            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.55)]">
              <Sparkles className="h-4 w-4" />
            </span>

            <span className="hidden sm:inline font-display text-xs font-bold tracking-wide text-white whitespace-nowrap">
              AI Helper
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
