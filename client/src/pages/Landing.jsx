// ============================================================
// ByLian AI – Landing Page
// Modern SaaS landing with hero, features, pricing, CTA
// ============================================================

import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { MessageSquare, Wand2, Code2, FileText, Image, Zap, Check, Star, ArrowRight, Globe } from 'lucide-react';

const FEATURES = [
  { icon: MessageSquare, title: 'AI Chat Pintar', desc: 'Chat multi-turn seperti ChatGPT dalam Bahasa Indonesia. Konteks tersimpan, selalu ingat percakapan sebelumnya.', color: 'from-blue-500 to-cyan-500' },
  { icon: Wand2, title: 'Generator Konten', desc: 'Blog, artikel SEO, social media caption, email marketing – semuanya dalam Bahasa Indonesia yang natural.', color: 'from-purple-500 to-pink-500' },
  { icon: Code2, title: 'Code Assistant', desc: 'Generate, debug, refactor, dan dokumentasikan kode. Mendukung 15+ bahasa pemrograman populer.', color: 'from-green-500 to-emerald-500' },
  { icon: FileText, title: 'Analisis Dokumen', desc: 'Upload PDF dan dokumen, dapatkan ringkasan, ekstraksi poin penting, dan analisis sentimen instan.', color: 'from-orange-500 to-yellow-500' },
  { icon: Image, title: 'Pembuat Gambar AI', desc: 'Generate ilustrasi, logo, thumbnail, dan gambar marketing dengan DALL-E 3 berkualitas tinggi.', color: 'from-pink-500 to-rose-500' },
  { icon: Globe, title: 'Fokus Indonesia', desc: 'Dirancang khusus untuk kebutuhan bisnis dan kreator Indonesia. Semua output dalam Bahasa Indonesia.', color: 'from-indigo-500 to-violet-500' },
];

const STATS = [
  { value: '50+', label: 'AI Tools Tersedia' },
  { value: '100%', label: 'Bahasa Indonesia' },
  { value: '99.9%', label: 'Uptime SLA' },
  { value: '24/7', label: 'Support Tersedia' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-dark-900 text-white overflow-x-hidden">
      {/* ── Navbar ─────────────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-dark-900/80 backdrop-blur-md border-b border-dark-600">
        <div className="section-wrapper h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg animated-gradient flex items-center justify-center shadow-glow">
              <span className="text-sm font-black">B</span>
            </div>
            <span className="font-bold text-white">ByLian AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-ghost text-sm">Masuk</Link>
            <Link to="/register" className="btn-primary py-2 px-5 text-sm">
              Coba Gratis <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="pt-32 pb-20 px-4 text-center relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative max-w-4xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-300 text-sm mb-6">
            <Zap size={14} />
            Platform AI #1 untuk Indonesia
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
            AI Super Lengkap<br />
            <span className="gradient-text">untuk Indonesia</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-8 leading-relaxed">
            Chatbot Pintar, Generator Konten SEO, Code Assistant, Analisis Dokumen, dan Pembuat Gambar AI — 
            <strong className="text-white"> semua dalam satu platform</strong> dengan Bahasa Indonesia.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn-primary text-base px-8 py-4">
              <Zap size={20} />
              Mulai Gratis – 100 Kredit/Bulan
            </Link>
            <Link to="/login" className="btn-secondary text-base px-8 py-4">
              Sudah Punya Akun? Masuk
            </Link>
          </div>
          <p className="text-sm text-gray-600 mt-4">Tidak perlu kartu kredit • Gratis selamanya untuk plan Free</p>
        </motion.div>
      </section>

      {/* ── Stats ──────────────────────────────────────────── */}
      <section className="py-12 border-y border-dark-600 bg-dark-800/50">
        <div className="section-wrapper">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {STATS.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <div className="text-3xl font-black gradient-text mb-1">{stat.value}</div>
                <div className="text-sm text-gray-500">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────── */}
      <section className="py-24 px-4">
        <div className="section-wrapper">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Semua AI yang Anda Butuhkan</h2>
            <p className="text-gray-400 max-w-xl mx-auto">Dari konten hingga kode, dari dokumen hingga gambar – satu platform untuk semua kebutuhan kreatif dan produktivitas Anda.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                viewport={{ once: true }}
                className="glass-card-hover p-6"
              >
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 shadow-glow`}>
                  <feature.icon size={22} className="text-white" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────── */}
      <section className="py-24 px-4">
        <div className="section-wrapper">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card p-12 text-center relative overflow-hidden"
          >
            <div className="absolute inset-0 animated-gradient opacity-5" />
            <div className="relative">
              <h2 className="text-4xl font-bold mb-4">Siap Mulai Perjalanan AI Anda?</h2>
              <p className="text-gray-400 mb-8">Bergabung dengan ribuan kreator dan pebisnis Indonesia yang sudah menggunakan ByLian AI.</p>
              <Link to="/register" className="btn-primary text-base px-10 py-4 inline-flex">
                <Zap size={20} />
                Daftar Gratis Sekarang
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer className="border-t border-dark-600 py-8 px-4">
        <div className="section-wrapper flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg animated-gradient flex items-center justify-center">
              <span className="text-xs font-black">B</span>
            </div>
            <span className="font-bold text-sm">ByLian AI</span>
            <span className="text-gray-600 text-sm">© 2024</span>
          </div>
          <div className="flex gap-6 text-sm text-gray-500">
            <a href="/terms" className="hover:text-white transition-colors">Syarat & Ketentuan</a>
            <a href="/privacy" className="hover:text-white transition-colors">Kebijakan Privasi</a>
            <a href="mailto:support@bylian.ai" className="hover:text-white transition-colors">Kontak</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
