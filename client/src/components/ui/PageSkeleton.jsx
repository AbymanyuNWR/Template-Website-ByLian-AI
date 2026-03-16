// ============================================================
// ByLian AI – Page Skeleton Loading Component
// ============================================================

export default function PageSkeleton() {
  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        {/* Animated logo */}
        <div className="w-16 h-16 rounded-2xl animated-gradient flex items-center justify-center shadow-glow-lg">
          <span className="text-2xl font-black text-white">B</span>
        </div>
        {/* Loading dots */}
        <div className="loading-dots">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <p className="text-gray-500 text-sm">Memuat ByLian AI...</p>
      </div>
    </div>
  );
}
