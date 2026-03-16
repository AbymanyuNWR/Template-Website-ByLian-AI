// ============================================================
// ByLian AI – AI Document Analysis Page
// ============================================================

import { useState, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { FileText, Upload, Copy, X } from 'lucide-react';
import { aiAPI } from '../../services/api';

const DOC_TOOLS = [
  { id: 'pdf_summarizer', label: 'Ringkas Dokumen', icon: '📋', desc: 'Ringkasan cepat dokumen panjang', fields: [
    { key: 'length', label: 'Panjang Ringkasan', type: 'select', options: [{ value: 'short', label: 'Singkat (5 poin)' }, { value: 'medium', label: 'Sedang (10 poin)' }, { value: 'long', label: 'Panjang (15+ poin)' }] },
    { key: 'style', label: 'Format', type: 'select', options: [{ value: 'bullet_points', label: 'Bullet Points' }, { value: 'paragraph', label: 'Paragraf' }] },
  ]},
  { id: 'doc_analyzer', label: 'Analisis Dokumen', icon: '🔬', desc: 'Analisis mendalam: tema, sentimen, entity', fields: [
    { key: 'analysisType', label: 'Tipe Analisis', type: 'select', options: [{ value: 'comprehensive', label: 'Komprehensif' }, { value: 'sentiment', label: 'Sentimen saja' }, { value: 'entity', label: 'Entity Extraction' }] },
  ]},
  { id: 'sentiment', label: 'Sentimen', icon: '😊', desc: 'Analisis sentimen dan emosi teks', fields: [
    { key: 'granularity', label: 'Granularitas', type: 'select', options: [{ value: 'document', label: 'Keseluruhan' }, { value: 'sentence', label: 'Per kalimat' }] },
  ]},
  { id: 'keyword_extract', label: 'Keyword', icon: '🏷️', desc: 'Ekstrak kata kunci penting', fields: [
    { key: 'count', label: 'Jumlah Keyword', type: 'select', options: [{ value: 10, label: '10 keyword' }, { value: 20, label: '20 keyword' }, { value: 30, label: '30 keyword' }] },
  ]},
  { id: 'translate', label: 'Terjemahkan', icon: '🌐', desc: 'Terjemah ke berbagai bahasa', fields: [
    { key: 'targetLanguage', label: 'Bahasa Target', type: 'select', options: [{ value: 'English', label: 'English' }, { value: 'Bahasa Indonesia', label: 'Bahasa Indonesia' }, { value: 'Bahasa Melayu', label: 'Bahasa Melayu' }, { value: 'Mandarin', label: 'Mandarin' }, { value: 'Arabic', label: 'Arabic' }] },
  ]},
  { id: 'doc_qa', label: 'Tanya Dokumen', icon: '❓', desc: 'Tanya jawab berdasarkan isi dokumen', fields: [
    { key: 'question', label: 'Pertanyaan', type: 'text', placeholder: 'Apa yang ingin Anda ketahui dari dokumen ini?' },
  ]},
];

export default function AIDocument() {
  const [activeTool, setActiveTool] = useState(DOC_TOOLS[0]);
  const [formData, setFormData] = useState({});
  const [docText, setDocText] = useState('');
  const [result, setResult] = useState('');
  const fileRef = useRef();

  const generateMutation = useMutation({
    mutationFn: (data) => aiAPI.generate(data),
    onSuccess: () => setResult('⏳ Sedang memproses dokumen... Hasil akan muncul via notifikasi.'),
    onError: (error) => toast.error(error.message || 'Gagal memproses dokumen'),
  });

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('File maksimal 5MB'); return; }
    const text = await file.text();
    setDocText(text.substring(0, 50000));
    toast.success(`Dokumen "${file.name}" berhasil dimuat`);
  };

  const handleGenerate = (e) => {
    e.preventDefault();
    if (!docText.trim()) { toast.error('Mohon masukkan teks dokumen terlebih dahulu'); return; }
    generateMutation.mutate({ tool: activeTool.id, params: { ...formData, text: docText, document: docText } });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
          <FileText size={24} className="text-orange-400" />
          Analisis Dokumen AI
        </h1>
        <p className="text-gray-400 text-sm">Ringkas, analisis, dan ekstrak informasi dari dokumen apa saja</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          {/* Tool selector */}
          <div className="grid grid-cols-2 gap-2">
            {DOC_TOOLS.map((tool) => (
              <button key={tool.id} onClick={() => { setActiveTool(tool); setFormData({}); }}
                className={`p-3 rounded-xl text-left transition-all ${activeTool.id === tool.id ? 'bg-orange-500/10 border border-orange-500/30 text-white' : 'glass-card text-gray-400 hover:text-white'}`}>
                <span className="text-lg block mb-1">{tool.icon}</span>
                <span className="text-xs font-medium">{tool.label}</span>
              </button>
            ))}
          </div>
          {/* Form */}
          <div className="glass-card p-5">
            <h2 className="font-semibold text-white text-sm mb-4">{activeTool.label}</h2>
            <form onSubmit={handleGenerate} className="space-y-3">
              {activeTool.fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">{field.label}</label>
                  {field.type === 'select' ? (
                    <select value={formData[field.key] || ''} onChange={(e) => setFormData((p) => ({ ...p, [field.key]: e.target.value }))} className="input-field text-sm">
                      <option value="">Pilih...</option>
                      {field.options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                  ) : (
                    <input type="text" value={formData[field.key] || ''} onChange={(e) => setFormData((p) => ({ ...p, [field.key]: e.target.value }))}
                      placeholder={field.placeholder} className="input-field text-sm" />
                  )}
                </div>
              ))}
              <button type="submit" disabled={generateMutation.isPending || !docText} className="btn-primary w-full">
                {generateMutation.isPending ? <div className="loading-dots"><span/><span/><span/></div> : <><FileText size={15} /> Proses Dokumen</>}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {/* Document input */}
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-white">Teks Dokumen</span>
              <div className="flex gap-2">
                <button onClick={() => fileRef.current?.click()} className="btn-ghost py-1.5 px-3 text-xs">
                  <Upload size={13} /> Upload File
                </button>
                {docText && <button onClick={() => setDocText('')} className="btn-ghost py-1.5 px-3 text-xs text-red-400"><X size={13} /> Hapus</button>}
              </div>
            </div>
            <input ref={fileRef} type="file" accept=".txt,.md,.csv" onChange={handleFile} className="hidden" />
            <textarea
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
              placeholder="Paste teks dokumen di sini, atau upload file .txt/.md..."
              rows={8}
              className="textarea-field text-sm w-full"
            />
            <p className="text-xs text-gray-600 mt-1">{docText.length.toLocaleString()} karakter</p>
          </div>

          {/* Result */}
          <div className="glass-card p-5 min-h-[200px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white text-sm">Hasil Analisis</h3>
              {result && <button onClick={() => { navigator.clipboard.writeText(result); toast.success('Disalin!'); }} className="btn-ghost py-1.5 px-3 text-xs"><Copy size={13} /> Salin</button>}
            </div>
            {result ? (
              <pre className="text-sm text-gray-300 whitespace-pre-wrap font-sans leading-relaxed flex-1">{result}</pre>
            ) : (
              <div className="flex-1 flex items-center justify-center text-center py-8">
                <p className="text-gray-500 text-sm">Masukkan dokumen dan pilih tool untuk mulai analisis</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
