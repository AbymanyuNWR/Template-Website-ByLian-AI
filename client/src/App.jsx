// ============================================================
// ByLian AI – App Root Component
// Init: fetch user session, setup Socket.io, theme
// ============================================================

import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useStore, { useAuth } from './store';
import { authAPI } from './services/api';
import { useSocket } from './hooks/useSocket';
import PageSkeleton from './components/ui/PageSkeleton';

function App() {
  const { setUser, clearUser, setLoading, isLoading } = useStore();
  const { isAuthenticated } = useAuth();
  const { theme } = useStore((s) => ({ theme: s.theme }));

  // Apply theme dari store saat mount
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Fetch current user saat pertama kali load
  const { isLoading: queryLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        const res = await authAPI.getMe();
        const user = res.data.data.user;
        setUser(user);
        // Update credit di store
        useStore.getState().setCredit(user.credit);
        useStore.getState().setPlan(user.plan);
        return user;
      } catch {
        clearUser();
        return null;
      }
    },
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  // Pasang Socket.io jika sudah login
  useSocket(isAuthenticated);

  if (queryLoading && isLoading) {
    return <PageSkeleton />;
  }

  return <Outlet />;
}

export default App;
