// ============================================================
// ByLian AI – AI Chat Page (Full featured)
// Left: Thread list | Right: Chat messages with streaming
// ============================================================

import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Plus, MessageSquare, Trash2, Share2, Copy, Bot, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { aiAPI } from '../../services/api';
import { useChat, useCredit } from '../../store';
import { timeAgo } from '../../utils/format';

export default function AIChat() {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const { isStreaming, streamingContent, streamError } = useChat();
  const { credit } = useCredit();

  // Thread list
  const { data: historyData, refetch } = useQuery({
    queryKey: ['ai', 'history'],
    queryFn: () => aiAPI.getHistory({ limit: 30 }).then((r) => r.data.data),
  });

  // Current thread messages
  const { data: threadData } = useQuery({
    queryKey: ['ai', 'thread', threadId],
    queryFn: () => aiAPI.getThread(threadId).then((r) => r.data.data),
    enabled: !!threadId,
    onSuccess: (data) => {
      setMessages(data.chat.messages || []);
    },
  });

  useEffect(() => {
    if (threadData?.chat?.messages) {
      setMessages(threadData.chat.messages);
    }
  }, [threadData]);

  // Auto scroll ke bawah
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const sendMessage = async () => {
    if (!message.trim() || isStreaming || credit <= 0) return;

    const userMsg = { role: 'user', content: message, createdAt: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setMessage('');

    try {
      const res = await aiAPI.chat({
        message: userMsg.content,
        threadId: threadId || undefined,
      });

      const newThreadId = res.data.data.threadId;
      if (!threadId) {
        navigate(`/ai/chat/${newThreadId}`, { replace: true });
      }
    } catch (error) {
      toast.error(error.message || 'Gagal mengirim pesan');
      setMessages((prev) => prev.slice(0, -1));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const copyMessage = (content) => {
    navigator.clipboard.writeText(content);
    toast.success('Teks disalin!');
  };

  const threads = historyData?.chats || [];

  return (
    <div className="flex h-full">
      {/* ── Thread Sidebar ─────────────────────────────── */}
      <div className="hidden md:flex flex-col w-64 border-r border-dark-600 bg-dark-800">
        <div className="p-3 border-b border-dark-600">
          <button
            onClick={() => navigate('/ai/chat')}
            className="btn-primary w-full py-2 text-sm"
          >
            <Plus size={15} />
            Percakapan Baru
          </button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar p-2 space-y-1">
          {threads.map((thread) => (
            <button
              key={thread.threadId}
              onClick={() => navigate(`/ai/chat/${thread.threadId}`)}
              className={`w-full text-left p-3 rounded-xl transition-all text-sm ${
                thread.threadId === threadId
                  ? 'bg-primary-500/10 border border-primary-500/20 text-white'
                  : 'text-gray-400 hover:bg-dark-600 hover:text-white'
              }`}
            >
              <p className="font-medium truncate">{thread.title}</p>
              <p className="text-xs text-gray-600 mt-0.5">{timeAgo(thread.updatedAt)}</p>
            </button>
          ))}
        </div>
      </div>

      {/* ── Chat Area ──────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Empty state */}
        {!threadId && messages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 rounded-2xl animated-gradient flex items-center justify-center mb-4 shadow-glow-lg">
              <Bot size={28} className="text-white" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">ByLian AI Chat</h2>
            <p className="text-gray-400 text-sm max-w-sm">
              Tanya apa saja dalam Bahasa Indonesia. Saya siap membantu Anda dengan konten, kode, analisis, dan banyak lagi!
            </p>
            <div className="grid grid-cols-2 gap-3 mt-8 max-w-md w-full">
              {[
                'Bantu saya tulis artikel SEO tentang digital marketing',
                'Jelaskan perbedaan async/await dan Promise di JavaScript',
                'Buat caption Instagram untuk produk kecantikan',
                'Analisis strengths dan weaknesses startup saya',
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => setMessage(prompt)}
                  className="glass-card-hover p-3 text-left text-xs text-gray-400 hover:text-white"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {(threadId || messages.length > 0) && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <AnimatePresence>
              {messages.map((msg, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  {/* Avatar */}
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    msg.role === 'user' ? 'bg-primary-500' : 'animated-gradient'
                  }`}>
                    {msg.role === 'user' ? <User size={14} className="text-white" /> : <Bot size={14} className="text-white" />}
                  </div>

                  {/* Content */}
                  <div className={`max-w-[75%] group relative ${msg.role === 'user' ? 'items-end' : ''}`}>
                    <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-primary-500 text-white rounded-tr-sm'
                        : 'glass-card text-gray-200 rounded-tl-sm'
                    }`}>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                    {msg.role === 'assistant' && (
                      <button
                        onClick={() => copyMessage(msg.content)}
                        className="absolute -bottom-5 left-2 opacity-0 group-hover:opacity-100 btn-ghost py-0.5 px-2 text-xs text-gray-500 transition-opacity"
                      >
                        <Copy size={11} /> Salin
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Streaming indicator */}
            {isStreaming && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-full animated-gradient flex items-center justify-center flex-shrink-0">
                  <Bot size={14} className="text-white" />
                </div>
                <div className="glass-card rounded-2xl rounded-tl-sm px-4 py-3 max-w-[75%]">
                  {streamingContent ? (
                    <p className="text-sm text-gray-200 whitespace-pre-wrap">{streamingContent}</p>
                  ) : (
                    <div className="loading-dots py-1"><span/><span/><span/></div>
                  )}
                </div>
              </motion.div>
            )}

            {streamError && (
              <div className="glass-card border-red-500/30 p-3 text-sm text-red-400 rounded-xl">
                ❌ {streamError.message}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}

        {/* ── Input Area ───────────────────────────────── */}
        <div className="p-4 border-t border-dark-600 bg-dark-800">
          {credit <= 0 && (
            <div className="mb-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl text-sm text-yellow-300 flex items-center justify-between">
              <span>⚠️ Kredit Anda habis. Anda tidak dapat mengirim pesan baru.</span>
              <a href="/billing" className="text-primary-400 hover:underline text-sm">Upgrade</a>
            </div>
          )}
          <div className="flex gap-3 items-end">
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ketik pesan Anda... (Enter untuk kirim, Shift+Enter untuk baris baru)"
              rows={1}
              disabled={isStreaming || credit <= 0}
              className="textarea-field flex-1 min-h-[48px] max-h-36 resize-none"
              style={{ height: 'auto' }}
            />
            <button
              onClick={sendMessage}
              disabled={!message.trim() || isStreaming || credit <= 0}
              className="btn-primary flex-shrink-0 h-12 w-12 p-0 justify-center"
            >
              <Send size={18} />
            </button>
          </div>
          <p className="text-xs text-gray-600 mt-2 text-center">
            ByLian AI dapat membuat kesalahan. Periksa informasi penting sebelum menggunakannya.
          </p>
        </div>
      </div>
    </div>
  );
}
