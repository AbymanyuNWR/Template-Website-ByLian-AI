// ============================================================
// ByLian AI – Zustand Global State Store
// Slices: auth, credit, chat, theme, notification, team
// Persisted: auth, theme via localStorage
// ============================================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

// ── Auth Slice ───────────────────────────────────────────────
const authSlice = (set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user) =>
    set((state) => {
      state.user = user;
      state.isAuthenticated = !!user;
      state.isLoading = false;
    }),

  updateUser: (updates) =>
    set((state) => {
      if (state.user) {
        Object.assign(state.user, updates);
      }
    }),

  clearUser: () =>
    set((state) => {
      state.user = null;
      state.isAuthenticated = false;
    }),

  setLoading: (loading) =>
    set((state) => {
      state.isLoading = loading;
    }),
});

// ── Credit Slice ─────────────────────────────────────────────
const creditSlice = (set) => ({
  credit: 0,
  creditUsed: 0,
  plan: 'free',

  setCredit: (credit) =>
    set((state) => {
      state.credit = credit;
    }),

  updateCredit: (newCredit, newCreditUsed) =>
    set((state) => {
      state.credit = newCredit;
      if (newCreditUsed !== undefined) state.creditUsed = newCreditUsed;
    }),

  setPlan: (plan) =>
    set((state) => {
      state.plan = plan;
    }),

  deductCredit: (amount) =>
    set((state) => {
      state.credit = Math.max(0, state.credit - amount);
      state.creditUsed += amount;
    }),
});

// ── Chat/AI Slice ────────────────────────────────────────────
const chatSlice = (set) => ({
  activeThread: null,
  streamingContent: '',
  isStreaming: false,
  streamError: null,
  currentJobId: null,

  setActiveThread: (threadId) =>
    set((state) => {
      state.activeThread = threadId;
    }),

  startStreaming: (jobId) =>
    set((state) => {
      state.isStreaming = true;
      state.streamingContent = '';
      state.streamError = null;
      state.currentJobId = jobId;
    }),

  appendChunk: (chunk) =>
    set((state) => {
      state.streamingContent += chunk;
    }),

  stopStreaming: () =>
    set((state) => {
      state.isStreaming = false;
      state.currentJobId = null;
    }),

  setStreamError: (error) =>
    set((state) => {
      state.streamError = error;
      state.isStreaming = false;
    }),

  clearStream: () =>
    set((state) => {
      state.streamingContent = '';
      state.isStreaming = false;
      state.streamError = null;
      state.currentJobId = null;
    }),
});

// ── Theme Slice ──────────────────────────────────────────────
const themeSlice = (set) => ({
  theme: 'dark',

  setTheme: (theme) => {
    set((state) => {
      state.theme = theme;
    });
    // Apply theme ke document
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  toggleTheme: () =>
    set((state) => {
      const newTheme = state.theme === 'dark' ? 'light' : 'dark';
      state.theme = newTheme;
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }),
});

// ── Notification Slice ───────────────────────────────────────
const notificationSlice = (set) => ({
  notifications: [],
  unreadCount: 0,

  addNotification: (notification) =>
    set((state) => {
      state.notifications.unshift({
        id: Date.now(),
        isRead: false,
        createdAt: new Date().toISOString(),
        ...notification,
      });
      state.unreadCount += 1;
    }),

  markAsRead: (id) =>
    set((state) => {
      const notification = state.notifications.find((n) => n.id === id);
      if (notification && !notification.isRead) {
        notification.isRead = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    }),

  markAllAsRead: () =>
    set((state) => {
      state.notifications.forEach((n) => (n.isRead = true));
      state.unreadCount = 0;
    }),

  clearNotifications: () =>
    set((state) => {
      state.notifications = [];
      state.unreadCount = 0;
    }),
});

// ── Team Slice ───────────────────────────────────────────────
const teamSlice = (set) => ({
  workspace: null,
  teamRole: null,

  setWorkspace: (workspace) =>
    set((state) => {
      state.workspace = workspace;
    }),

  setTeamRole: (role) =>
    set((state) => {
      state.teamRole = role;
    }),

  clearTeam: () =>
    set((state) => {
      state.workspace = null;
      state.teamRole = null;
    }),
});

// ── Buat Store Utama ─────────────────────────────────────────
const useStore = create(
  persist(
    immer((set, get) => ({
      ...authSlice(set),
      ...creditSlice(set),
      ...chatSlice(set),
      ...themeSlice(set),
      ...notificationSlice(set),
      ...teamSlice(set),
    })),
    {
      name: 'bylianai-store',
      storage: createJSONStorage(() => localStorage),
      // Hanya persist data yang perlu (jangan persist streaming state)
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        credit: state.credit,
        plan: state.plan,
        theme: state.theme,
        workspace: state.workspace,
        teamRole: state.teamRole,
      }),
    }
  )
);

// ── Selector hooks untuk performance (menghindari re-render) ──
export const useAuth = () => useStore((s) => ({ user: s.user, isAuthenticated: s.isAuthenticated, isLoading: s.isLoading }));
export const useCredit = () => useStore((s) => ({ credit: s.credit, plan: s.plan, creditUsed: s.creditUsed }));
export const useChat = () => useStore((s) => ({ activeThread: s.activeThread, isStreaming: s.isStreaming, streamingContent: s.streamingContent, streamError: s.streamError }));
export const useTheme = () => useStore((s) => ({ theme: s.theme, setTheme: s.setTheme, toggleTheme: s.toggleTheme }));
export const useNotifications = () => useStore((s) => ({ notifications: s.notifications, unreadCount: s.unreadCount }));

export default useStore;
