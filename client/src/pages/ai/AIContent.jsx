// ============================================================
// ByLian AI – AI Content Generator Page
// All content tools in one tabbed interface
// ============================================================

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Wand2, Copy, Download, RefreshCw } from 'lucide-react';
import { aiAPI } from '../../services/api';

const CONTENT_TOOLS = [
  { id: 'blog_generator', label: 'Blog Artikel', icon: '📝', desc: 'Artikel blog komprehensif dengan SEO', fields: [
    { key: 'title', label: 'Judul Artikel', type: 'text', placeholder: 'Contoh: 10 Tips Marketing Digital untuk UMKM Indonesia' },
    { key: 'keywords', label: 'Kata Kunci', type: 'text', placeholder: 'Contoh: marketing digital, UMKM, tips bisnis' },
    { key: 'wordCount', label: 'Panjang Artikel', type: 'select', options: [{ value: 500, label: '500 kata' }, { value: 1000, label: '1.000 kata' }, { value: 1500, label: '1.500 kata' }, { value: 2000, label: '2.000 kata' }] },
    { key: 'tone', label: 'Nada Tulisan', type: 'select', options: [{ value: 'informatif', label: 'Informatif' }, { value: 'santai', label: 'Santai' }, { value: 'profesional', label: 'Profesional' }, { value: 'persuasif', label: 'Persuasif' }] },
  ]},
  { id: 'social_media', label: 'Social Media', icon: '📱', desc: '5 variasi caption Instagram, Twitter, LinkedIn', fields: [
    { key: 'topic', label: 'Topik', type: 'text', placeholder: 'Topik atau produk yang ingin dipromosikan' },
    { key: 'platform', label: 'Platform', type: 'select', options: [{ value: 'Instagram', label: 'Instagram' }, { value: 'Twitter/X', label: 'Twitter/X' }, { value: 'LinkedIn', label: 'LinkedIn' }, { value: 'TikTok', label: 'TikTok' }] },
    { key: 'tone', label: 'Tone', type: 'select', options: [{ value: 'casual', label: 'Santai & Fun' }, { value: 'professional', label: 'Profesional' }, { value: 'inspirational', label: 'Inspiratif' }] },
  ]},
  { id: 'marketing_copy', label: 'Marketing Copy', icon: '🎯', desc: 'Copywriting AIDA untuk landing page', fields: [
    { key: 'productName', label: 'Nama Produk', type: 'text', placeholder: 'Contoh: Aplikasi Kasir ByLian UMKM' },
    { key: 'features', label: 'Fitur Utama', type: 'textarea', placeholder: 'Fitur 1, Fitur 2, Fitur 3...' },
    { key: 'targetAudience', label: 'Target Audiens', type: 'text', placeholder: 'Contoh: Pemilik UMKM Indonesia' },
  ]},
  { id: 'seo_article', label: 'Artikel SEO', icon: '🔍', desc: 'Artikel teroptimasi dengan meta description', fields: [
    { key: 'keyword', label: 'Keyword Utama', type: 'text', placeholder: 'Contoh: cara membuat website UMKM' },
    { key: 'wordCount', label: 'Panjang Artikel', type: 'select', options: [{ value: 1000, label: '1.000 kata' }, { value: 1500, label: '1.500 kata' }, { value: 2000, label: '2.000 kata' }] },
  ]},
  { id: 'product_description', label: 'Deskripsi Produk', icon: '🛒', desc: 'Deskripsi e-commerce yang persuasif', fields: [
    { key: 'productName', label: 'Nama Produk', type: 'text', placeholder: 'Nama produk Anda' },
    { key: 'category', label: 'Kategori', type: 'text', placeholder: 'Contoh: Fashion, Elektronik, Makanan' },
    { key: 'features', label: 'Fitur Produk', type: 'textarea', placeholder: 'Deskripsikan fitur utama produk' },
  ]},
  { id: 'headline', label: 'Generator Headline', icon: '💥', desc: '15 variasi headline dengan skor SEO', fields: [
    { key: 'topic', label: 'Topik', type: 'text', placeholder: 'Topik konten Anda' },
    { key: 'tone', label: 'Tone', type: 'select', options: [{ value: 'persuasif', label: 'Persuasif' }, { value: 'informatif', label: 'Informatif' }, { value: 'curiosity', label: 'Curiosity' }] },
  ]},
];

export default function AIContent() {
  const [activeTool, setActiveTool] = useState(CONTENT_TOOLS[0]);
  const [formData, setFormData] = useState({});
  const [result, setResult] = useState('');

  const generateMutation = useMutation({
    mutationFn: (data) => aiAPI.generate(data),
    onSuccess: (res) => {
      toast.success('Konten berhasil digenerate!');
      // Result akan datang via Socket.io event
    },
    onError: (error) => {
      toast.error(error.message || 'Gagal generate konten');
    },
  });

  const handleGenerate = (e) => {
    e.preventDefault();
    const requiredFields = activeTool.fields.filter((f) => f.required !== false);
    const hasRequired = requiredFields.every((f) => formData[f.key]);
    if (!hasRequired) { toast.error('Mohon isi semua field yang diperlukan'); return; }

    generateMutation.mutate({ tool: activeTool.id, params: formData });
    setResult('⏳ AI sedang menggenerate konten Anda... Hasilnya akan muncul sebentar lagi.');
  };

  const updateField = (key) => (e) => setFormData((prev) => ({ ...prev, [key]: e.target.value }));

  const copyResult = () => {
    navigator.clipboard.writeText(result);
    toast.success('Konten disalin!');
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
          <Wand2 size={24} className="text-purple-400" />
          Generator Konten AI
        </h1>
        <p className="text-gray-400 text-sm">Buat konten berkualitas tinggi dalam hitungan detik</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Tool selector + Form */}
        <div className="lg:col-span-1 space-y-4">
          {/* Tool tabs */}
          <div className="grid grid-cols-2 gap-2">
            {CONTENT_TOOLS.map((tool) => (
              <button
                key={tool.id}
                onClick={() => { setActiveTool(tool); setFormData({}); }}
                className={`p-3 rounded-xl text-left transition-all ${
                  activeTool.id === tool.id
                    ? 'bg-primary-500/10 border border-primary-500/30 text-white'
                    : 'glass-card text-gray-400 hover:text-white'
                }`}
              >
                <span className="text-lg block mb-1">{tool.icon}</span>
                <span className="text-xs font-medium">{tool.label}</span>
              </button>
            ))}
          </div>

          {/* Form */}
          <div className="glass-card p-5">
            <h2 className="font-semibold text-white text-sm mb-1">{activeTool.label}</h2>
            <p className="text-xs text-gray-500 mb-4">{activeTool.desc}</p>
            <form onSubmit={handleGenerate} className="space-y-4">
              {activeTool.fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">{field.label}</label>
                  {field.type === 'textarea' ? (
                    <textarea
                      value={formData[field.key] || ''}
                      onChange={updateField(field.key)}
                      placeholder={field.placeholder}
                      rows={3}
                      className="textarea-field text-sm"
                    />
                  ) : field.type === 'select' ? (
                    <select
                      value={formData[field.key] || ''}
                      onChange={updateField(field.key)}
                      className="input-field text-sm"
                    >
                      <option value="">Pilih...</option>
                      {field.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formData[field.key] || ''}
                      onChange={updateField(field.key)}
                      placeholder={field.placeholder}
                      className="input-field text-sm"
                    />
                  )}
                </div>
              ))}
              <button
                type="submit"
                disabled={generateMutation.isPending}
                className="btn-primary w-full"
              >
                {generateMutation.isPending ? (
                  <><div className="loading-dots"><span/><span/><span/></div> Memproses...</>
                ) : (
                  <><Wand2 size={16} /> Generate Sekarang</>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Result */}
        <div className="lg:col-span-2">
          <div className="glass-card h-full min-h-[400px] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white text-sm">Hasil Generate</h3>
              {result && (
                <div className="flex gap-2">
                  <button onClick={copyResult} className="btn-ghost py-1.5 px-3 text-xs">
                    <Copy size={13} /> Salin
                  </button>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto">
              {result ? (
                <pre className="text-sm text-gray-300 whitespace-pre-wrap font-sans leading-relaxed">
                  {result}
                </pre>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <Wand2 size={40} className="text-gray-700 mb-3" />
                  <p className="text-gray-500 text-sm">Isi form dan klik "Generate" untuk membuat konten</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
