// ============================================================
// ByLian AI – AI Image Generator Page
// DALL-E 3 image generation with style presets
// ============================================================

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Image, Download, RefreshCw, Zap } from 'lucide-react';
import { aiAPI } from '../../services/api';
import { useCredit } from '../../store';

const STYLE_PRESETS = [
  { id: 'realistic', label: 'Realistis', emoji: '📷' },
  { id: 'cartoon', label: 'Kartun', emoji: '🎨' },
  { id: 'anime', label: 'Anime', emoji: '⛩️' },
  { id: 'watercolor', label: 'Watercolor', emoji: '🎭' },
  { id: 'minimalist', label: 'Minimalis', emoji: '◻️' },
  { id: 'cyberpunk', label: 'Cyberpunk', emoji: '🤖' },
];

const IMAGE_TYPES = [
  { id: 'general', label: 'Gambar Umum', icon: '🖼️' },
  { id: 'logo', label: 'Logo Brand', icon: '🏷️' },
  { id: 'thumbnail', label: 'Thumbnail', icon: '📺' },
  { id: 'avatar', label: 'Avatar', icon: '👤' },
  { id: 'art', label: 'Digital Art', icon: '🎨' },
];

export default function AIImage() {
  const { credit } = useCredit();
  const [imageType, setImageType] = useState('general');
  const [style, setStyle] = useState('realistic');
  const [description, setDescription] = useState('');
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [revisedPrompt, setRevisedPrompt] = useState('');

  const generateMutation = useMutation({
    mutationFn: (data) => aiAPI.generateImage(data),
    onSuccess: (res) => {
      const { imageUrl, revisedPrompt } = res.data.data;
      setGeneratedUrl(imageUrl);
      setRevisedPrompt(revisedPrompt || '');
      toast.success('Gambar berhasil digenerate!');
    },
    onError: (error) => toast.error(error.message || 'Gagal generate gambar'),
  });

  const handleGenerate = (e) => {
    e.preventDefault();
    if (!description.trim()) { toast.error('Deskripsikan gambar yang ingin dibuat'); return; }
    if (credit < 5) { toast.error('Kredit tidak cukup. Diperlukan minimal 5 kredit.'); return; }
    generateMutation.mutate({ type: imageType, params: { description, style } });
  };

  const downloadImage = () => {
    const link = document.createElement('a');
    link.href = generatedUrl;
    link.download = 'bylianai-image.png';
    link.click();
    toast.success('Gambar sedang diunduh...');
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
          <Image size={24} className="text-pink-400" />
          Pembuat Gambar AI
        </h1>
        <p className="text-gray-400 text-sm">Generate gambar berkualitas tinggi dengan DALL-E 3 · <span className="text-yellow-400">5 kredit/gambar</span></p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Controls */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass-card p-5 space-y-4">
            {/* Image type */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">Jenis Gambar</label>
              <div className="grid grid-cols-3 gap-2">
                {IMAGE_TYPES.map((type) => (
                  <button key={type.id} onClick={() => setImageType(type.id)}
                    className={`p-2.5 rounded-xl text-center transition-all ${imageType === type.id ? 'bg-pink-500/10 border border-pink-500/30 text-white' : 'glass-card text-gray-400 hover:text-white'}`}>
                    <span className="text-lg block">{type.icon}</span>
                    <span className="text-xs mt-1 block">{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Style preset */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-3">Gaya Visual</label>
              <div className="grid grid-cols-3 gap-2">
                {STYLE_PRESETS.map((s) => (
                  <button key={s.id} onClick={() => setStyle(s.id)}
                    className={`p-2.5 rounded-xl text-center transition-all ${style === s.id ? 'bg-purple-500/10 border border-purple-500/30 text-white' : 'glass-card text-gray-400 hover:text-white'}`}>
                    <span className="text-lg block">{s.emoji}</span>
                    <span className="text-xs mt-1 block">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Deskripsi Gambar</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsikan gambar yang ingin Anda buat secara detail. Contoh: Pemandangan kota Jakarta modern di malam hari dengan pencahayaan neon, gaya fotografi arsitektur..."
                rows={5}
                className="textarea-field text-sm"
              />
              <p className="text-xs text-gray-600 mt-1">{description.length}/1000 karakter</p>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generateMutation.isPending || !description.trim() || credit < 5}
              className="btn-primary w-full"
            >
              {generateMutation.isPending ? (
                <><div className="loading-dots"><span/><span/><span/></div> Generating...</>
              ) : (
                <><Zap size={16} /> Generate Gambar (5 kredit)</>
              )}
            </button>

            {credit < 5 && (
              <p className="text-xs text-yellow-400 text-center">Kredit Anda tidak cukup. Diperlukan minimal 5 kredit.</p>
            )}
          </div>
        </div>

        {/* Result */}
        <div className="lg:col-span-3">
          <div className="glass-card p-5 min-h-[400px] flex flex-col">
            {generatedUrl ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-white">Gambar yang Digenerate</span>
                  <div className="flex gap-2">
                    <button onClick={handleGenerate} className="btn-ghost py-1.5 px-3 text-xs">
                      <RefreshCw size={13} /> Regenerate
                    </button>
                    <button onClick={downloadImage} className="btn-secondary py-1.5 px-3 text-xs">
                      <Download size={13} /> Unduh
                    </button>
                  </div>
                </div>
                <motion.img
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  src={generatedUrl}
                  alt="Generated by ByLian AI"
                  className="w-full rounded-xl object-cover max-h-[500px]"
                />
                {revisedPrompt && (
                  <div className="mt-4 p-3 bg-dark-700 rounded-xl">
                    <p className="text-xs text-gray-500 font-medium mb-1">Prompt yang digunakan DALL-E:</p>
                    <p className="text-xs text-gray-400">{revisedPrompt}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
                {generateMutation.isPending ? (
                  <>
                    <div className="w-16 h-16 rounded-full animated-gradient flex items-center justify-center mb-4 shadow-glow-lg">
                      <Image size={28} className="text-white" />
                    </div>
                    <p className="text-white font-medium mb-2">Sedang membuat gambar Anda...</p>
                    <p className="text-gray-500 text-sm">DALL-E 3 sedang bekerja. Biasanya 10-30 detik.</p>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-2xl bg-dark-700 flex items-center justify-center mb-4">
                      <Image size={32} className="text-gray-600" />
                    </div>
                    <p className="text-gray-500 text-sm">Gambar Anda akan ditampilkan di sini</p>
                    <div className="grid grid-cols-2 gap-2 mt-6 max-w-sm">
                      {['Pemandangan alam Indonesia yang indah', 'Logo modern untuk startup tech', 'Avatar karakter anime untuk profil', 'Thumbnail YouTube untuk konten marketing'].map((prompt) => (
                        <button key={prompt} onClick={() => setDescription(prompt)} className="glass-card p-2.5 text-left text-xs text-gray-400 hover:text-white transition-colors rounded-xl">
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
