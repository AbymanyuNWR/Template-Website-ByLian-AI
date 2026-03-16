// ============================================================
// ByLian AI – AI Code Assistant Page
// ============================================================

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Code2, Copy, Play } from 'lucide-react';
import { aiAPI } from '../../services/api';

const CODE_TOOLS = [
  { id: 'code_generator', label: 'Generate Kode', icon: '⚡', fields: [
    { key: 'description', label: 'Deskripsi', type: 'textarea', placeholder: 'Deskripsikan fungsi yang ingin dibuat...' },
    { key: 'language', label: 'Bahasa', type: 'select', options: [{ value: 'JavaScript', label: 'JavaScript' }, { value: 'TypeScript', label: 'TypeScript' }, { value: 'Python', label: 'Python' }, { value: 'PHP', label: 'PHP' }, { value: 'Go', label: 'Go' }, { value: 'Java', label: 'Java' }] },
    { key: 'framework', label: 'Framework (Opsional)', type: 'text', placeholder: 'Contoh: React, Express, FastAPI' },
  ]},
  { id: 'bug_find', label: 'Bug Finder', icon: '🐛', fields: [
    { key: 'code', label: 'Kode Bermasalah', type: 'code', placeholder: 'Paste kode yang bermasalah di sini...' },
    { key: 'language', label: 'Bahasa', type: 'select', options: [{ value: 'JavaScript', label: 'JavaScript' }, { value: 'Python', label: 'Python' }, { value: 'PHP', label: 'PHP' }, { value: 'Go', label: 'Go' }] },
    { key: 'errorMessage', label: 'Pesan Error (Opsional)', type: 'text', placeholder: 'Paste pesan error jika ada' },
  ]},
  { id: 'code_explain', label: 'Jelaskan Kode', icon: '📖', fields: [
    { key: 'code', label: 'Kode', type: 'code', placeholder: 'Paste kode yang ingin dijelaskan...' },
    { key: 'language', label: 'Bahasa', type: 'select', options: [{ value: 'JavaScript', label: 'JavaScript' }, { value: 'Python', label: 'Python' }, { value: 'PHP', label: 'PHP' }] },
    { key: 'level', label: 'Level Penjelasan', type: 'select', options: [{ value: 'beginner', label: 'Pemula' }, { value: 'intermediate', label: 'Menengah' }, { value: 'advanced', label: 'Ahli' }] },
  ]},
  { id: 'refactor', label: 'Refactor', icon: '♻️', fields: [
    { key: 'code', label: 'Kode Asli', type: 'code', placeholder: 'Paste kode yang akan di-refactor...' },
    { key: 'language', label: 'Bahasa', type: 'select', options: [{ value: 'JavaScript', label: 'JavaScript' }, { value: 'Python', label: 'Python' }, { value: 'PHP', label: 'PHP' }] },
    { key: 'goals', label: 'Tujuan Refactor', type: 'text', placeholder: 'Contoh: lebih clean, lebih performant' },
  ]},
  { id: 'unit_test', label: 'Unit Test', icon: '✅', fields: [
    { key: 'code', label: 'Kode yang Akan Di-test', type: 'code', placeholder: 'Paste kode di sini...' },
    { key: 'language', label: 'Bahasa', type: 'select', options: [{ value: 'JavaScript', label: 'JavaScript' }, { value: 'Python', label: 'Python' }] },
    { key: 'framework', label: 'Testing Framework', type: 'select', options: [{ value: 'Jest', label: 'Jest' }, { value: 'Mocha', label: 'Mocha' }, { value: 'PyTest', label: 'PyTest' }] },
  ]},
  { id: 'sql_generator', label: 'SQL Generator', icon: '🗄️', fields: [
    { key: 'description', label: 'Deskripsi Query', type: 'textarea', placeholder: 'Jelaskan query yang diinginkan dalam Bahasa Indonesia' },
    { key: 'dbType', label: 'Database', type: 'select', options: [{ value: 'PostgreSQL', label: 'PostgreSQL' }, { value: 'MySQL', label: 'MySQL' }, { value: 'MongoDB', label: 'MongoDB' }, { value: 'SQLite', label: 'SQLite' }] },
    { key: 'schema', label: 'Schema Tabel (Opsional)', type: 'textarea', placeholder: 'CREATE TABLE...' },
  ]},
];

export default function AICode() {
  const [activeTool, setActiveTool] = useState(CODE_TOOLS[0]);
  const [formData, setFormData] = useState({});
  const [result, setResult] = useState('');

  const generateMutation = useMutation({
    mutationFn: (data) => aiAPI.generate(data),
    onSuccess: () => {
      setResult('⏳ Sedang diproses... Hasil akan muncul via notifikasi.');
    },
    onError: (error) => toast.error(error.message || 'Gagal generate kode'),
  });

  const handleGenerate = (e) => {
    e.preventDefault();
    generateMutation.mutate({ tool: activeTool.id, params: formData });
  };

  const copy = () => { navigator.clipboard.writeText(result); toast.success('Disalin!'); };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
          <Code2 size={24} className="text-green-400" />
          Code Assistant AI
        </h1>
        <p className="text-gray-400 text-sm">Generate, debug, refactor, dan dokumentasikan kode Anda</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {CODE_TOOLS.map((tool) => (
              <button key={tool.id} onClick={() => { setActiveTool(tool); setFormData({}); }}
                className={`p-3 rounded-xl text-left transition-all ${activeTool.id === tool.id ? 'bg-green-500/10 border border-green-500/30 text-white' : 'glass-card text-gray-400 hover:text-white'}`}>
                <span className="text-lg block mb-1">{tool.icon}</span>
                <span className="text-xs font-medium">{tool.label}</span>
              </button>
            ))}
          </div>
          <div className="glass-card p-5">
            <h2 className="font-semibold text-white text-sm mb-4">{activeTool.label}</h2>
            <form onSubmit={handleGenerate} className="space-y-3">
              {activeTool.fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">{field.label}</label>
                  {field.type === 'textarea' || field.type === 'code' ? (
                    <textarea value={formData[field.key] || ''} onChange={(e) => setFormData((p) => ({ ...p, [field.key]: e.target.value }))}
                      placeholder={field.placeholder} rows={field.type === 'code' ? 6 : 3}
                      className={`textarea-field text-sm ${field.type === 'code' ? 'font-mono text-xs' : ''}`} />
                  ) : field.type === 'select' ? (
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
              <button type="submit" disabled={generateMutation.isPending} className="btn-primary w-full">
                {generateMutation.isPending ? <div className="loading-dots"><span/><span/><span/></div> : <><Play size={15} /> Proses</>}
              </button>
            </form>
          </div>
        </div>
        <div className="lg:col-span-2">
          <div className="glass-card h-full min-h-[400px] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white text-sm">Output</h3>
              {result && <button onClick={copy} className="btn-ghost py-1.5 px-3 text-xs"><Copy size={13} /> Salin</button>}
            </div>
            <div className="flex-1 overflow-y-auto">
              {result ? (
                <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono leading-relaxed code-block">{result}</pre>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <Code2 size={40} className="text-gray-700 mb-3" />
                  <p className="text-gray-500 text-sm">Pilih tool dan isi form untuk mulai</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
