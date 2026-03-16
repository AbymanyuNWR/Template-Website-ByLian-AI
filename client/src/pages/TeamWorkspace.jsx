// ── Team Workspace ─────────────────────────────────────────────
import { Users } from 'lucide-react';
export default function TeamWorkspace() {
  return (
    <div className="p-6 flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="w-16 h-16 rounded-2xl bg-green-500/10 flex items-center justify-center mb-4">
        <Users size={32} className="text-green-400" />
      </div>
      <h1 className="text-xl font-bold text-white mb-2">Team Workspace</h1>
      <p className="text-gray-500 text-sm max-w-sm">
        Kolaborasi tim dengan shared credit pool, manajemen anggota, dan workspace bersama. <strong className="text-green-400">Coming Soon!</strong>
      </p>
    </div>
  );
}
