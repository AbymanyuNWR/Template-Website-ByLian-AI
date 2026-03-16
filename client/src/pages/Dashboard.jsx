// ============================================================
// ByLian AI – Dashboard Page
// Overview: credit, usage stats, quick actions, recent history
// ============================================================

import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { MessageSquare, Wand2, Code2, FileText, Image, Zap, TrendingUp, Clock, ChevronRight } from 'lucide-react';
import { useAuth, useCredit } from '../store';
import { billingAPI, aiAPI } from '../services/api';
import { formatIDR, formatDateID, timeAgo } from '../utils/format';

const AI_TOOLS = [
  { label: 'AI Chat', to: '/ai/chat', icon: MessageSquare, color: 'from-blue-500 to-cyan-500', desc: 'Chat pintar seperti ChatGPT' },
  { label: 'Generator Konten', to: '/ai/content', icon: Wand2, color: 'from-purple-500 to-pink-500', desc: 'Blog, SEO, Social Media' },
  { label: 'Code Assistant', to: '/ai/code', icon: Code2, color: 'from-green-500 to-emerald-500', desc: 'Generate, debug, refactor kode' },
  { label: 'Analisis Dokumen', to: '/ai/document', icon: FileText, color: 'from-orange-500 to-yellow-500', desc: 'Ringkas dan analisis dokumen' },
  { label: 'Pembuat Gambar', to: '/ai/image', icon: Image, color: 'from-pink-500 to-red-500', desc: 'Generate gambar dengan DALL-E 3' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { credit, plan } = useCredit();

  const { data: usageData } = useQuery({
    queryKey: ['billing', 'usage', '7d'],
    queryFn: () => billingAPI.getUsageStats('7d').then((r) => r.data.data),
    staleTime: 2 * 60 * 1000,
  });

  const { data: historyData } = useQuery({
    queryKey: ['ai', 'history'],
    queryFn: () => aiAPI.getHistory({ limit: 5 }).then((r) => r.data.data),
    staleTime: 2 * 60 * 1000,
  });

  const dailyStats = usageData?.dailyStats || [];
  const totalRequests = usageData?.summary?.totalRequests || 0;
  const totalTokens = usageData?.summary?.totalTokens || 0;
  const recentChats = historyData?.chats || [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Welcome Header ──────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white">
          Selamat datang, <span className="gradient-text">{user?.name?.split(' ')[0]}</span>! 👋
        </h1>
        <p className="text-gray-400 mt-1 text-sm">
          Apa yang ingin Anda buat hari ini?
        </p>
      </motion.div>

      {/* ── Stats Cards ─────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Credit Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-5 col-span-1"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 text-sm">Kredit Tersisa</span>
            <span className={`badge ${plan === 'pro' ? 'badge-primary' : plan === 'enterprise' ? 'badge-success' : 'badge-warning'}`}>
              {plan.toUpperCase()}
            </span>
          </div>
          <div className="text-3xl font-bold text-white mb-1">
            {credit.toLocaleString('id-ID')}
          </div>
          <div className="h-2 bg-dark-500 rounded-full overflow-hidden mt-3">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-purple-500 rounded-full"
              style={{ width: `${Math.min((credit / (plan === 'free' ? 100 : 1000)) * 100, 100)}%` }}
            />
          </div>
          {plan === 'free' && (
            <Link to="/billing" className="mt-3 text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">
              Upgrade untuk lebih banyak kredit <ChevronRight size={12} />
            </Link>
          )}
        </motion.div>

        {/* Requests Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card p-5"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 text-sm">Request AI (7 Hari)</span>
            <TrendingUp size={18} className="text-primary-400" />
          </div>
          <div className="text-3xl font-bold text-white">{totalRequests.toLocaleString()}</div>
          <p className="text-xs text-gray-500 mt-1">Total {totalTokens.toLocaleString()} token digunakan</p>
        </motion.div>

        {/* Usage Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-5"
        >
          <span className="text-gray-400 text-sm block mb-2">Penggunaan Harian</span>
          <ResponsiveContainer width="100%" height={60}>
            <AreaChart data={dailyStats}>
              <defs>
                <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Tooltip
                contentStyle={{ background: '#19191f', border: '1px solid #3a3a47', borderRadius: 8, fontSize: 12 }}
                formatter={(v) => [v, 'Requests']}
              />
              <Area
                type="monotone"
                dataKey="requests"
                stroke="#6366f1"
                strokeWidth={2}
                fill="url(#colorRequests)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* ── AI Tools Grid ─────────────────────────────── */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">AI Tools</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {AI_TOOLS.map((tool, i) => (
            <motion.div
              key={tool.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + i * 0.05 }}
            >
              <Link to={tool.to} className="glass-card-hover p-4 block group">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center mb-3 shadow-glow group-hover:shadow-glow-lg transition-shadow`}>
                  <tool.icon size={20} className="text-white" />
                </div>
                <p className="text-sm font-semibold text-white mb-1">{tool.label}</p>
                <p className="text-xs text-gray-500 line-clamp-2">{tool.desc}</p>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {/* ── Recent Chats ──────────────────────────────── */}
      {recentChats.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Percakapan Terakhir</h2>
            <Link to="/ai/chat" className="btn-ghost text-sm">
              Lihat Semua <ChevronRight size={14} />
            </Link>
          </div>
          <div className="space-y-2">
            {recentChats.map((chat) => (
              <Link
                key={chat.threadId}
                to={`/ai/chat/${chat.threadId}`}
                className="glass-card-hover p-4 flex items-center gap-3 block"
              >
                <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center flex-shrink-0">
                  <MessageSquare size={16} className="text-primary-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{chat.title}</p>
                  <p className="text-xs text-gray-500">{timeAgo(chat.updatedAt)}</p>
                </div>
                <span className="badge badge-primary text-xs hidden sm:flex">
                  {chat.totalMessages} pesan
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
