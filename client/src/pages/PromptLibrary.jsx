// ============================================================
// ByLian AI – Prompt Library, TeamWorkspace, Landing stubs
// (Placeholder pages – full implementation next phase)
// ============================================================

// ── Prompt Library ────────────────────────────────────────────
import { Library } from 'lucide-react';
export function PromptLibrary() {
  return (
    <div className="p-6 flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary-500/10 flex items-center justify-center mb-4">
        <Library size={32} className="text-primary-400" />
      </div>
      <h1 className="text-xl font-bold text-white mb-2">Prompt Library</h1>
      <p className="text-gray-500 text-sm max-w-sm">
        Koleksi prompt terbaik untuk semua kebutuhan AI Anda. <strong className="text-primary-400">Coming Soon!</strong>
      </p>
    </div>
  );
}
export default PromptLibrary;
