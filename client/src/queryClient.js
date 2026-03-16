// ============================================================
// ByLian AI – TanStack Query Client Config
// ============================================================

import { QueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry 2x untuk network errors, jangan retry untuk 4xx
      retry: (failureCount, error) => {
        if (error?.status >= 400 && error?.status < 500) return false;
        return failureCount < 2;
      },
      staleTime: 5 * 60 * 1000,      // Data dianggap fresh 5 menit
      gcTime: 10 * 60 * 1000,        // Cache disimpan 10 menit
      refetchOnWindowFocus: false,    // Tidak refetch saat tab focus (hemat request)
      refetchOnReconnect: true,       // Refetch saat koneksi internet balik
    },
    mutations: {
      onError: (error) => {
        // Global mutation error handler – hanya untuk error yang tidak ditangani component
        if (!error.handled) {
          toast.error(error.message || 'Terjadi kesalahan. Silakan coba lagi.');
        }
      },
    },
  },
});
