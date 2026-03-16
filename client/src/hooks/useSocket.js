// ============================================================
// ByLian AI – Socket.io Hook
// Connect ke /user namespace, listen events, auto reconnect
// ============================================================

import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import useStore from '../store';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export function useSocket(isAuthenticated) {
  const socketRef = useRef(null);
  const queryClient = useQueryClient();
  const store = useStore.getState();

  useEffect(() => {
    if (!isAuthenticated) {
      // Pastikan socket sudah disconnect jika tidak login
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Connect ke namespace /user
    const socket = io(`${SOCKET_URL}/user`, {
      withCredentials: true, // kirim cookie access token
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketRef.current = socket;

    // Simpan socket ID di store agar bisa dikirim via header
    socket.on('connect', () => {
      console.log('🔌 Socket connected:', socket.id);
      // Patch store dengan socket ID untuk API requests
      useStore.setState({ _socketId: socket.id });
    });

    socket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      useStore.setState({ _socketId: null });
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
    });

    // ── AI Streaming Events ──────────────────────────────────
    socket.on('ai:stream:start', ({ threadId, jobId }) => {
      store.startStreaming(jobId);
    });

    socket.on('ai:stream:chunk', ({ chunk }) => {
      store.appendChunk(chunk);
    });

    socket.on('ai:stream:done', ({ content, creditDeducted, tokensUsed }) => {
      store.stopStreaming();
      // Update credit di store
      const currentCredit = useStore.getState().credit;
      useStore.getState().updateCredit(currentCredit - creditDeducted, undefined);
      // Invalidate chat history cache
      queryClient.invalidateQueries({ queryKey: ['ai', 'history'] });
    });

    socket.on('ai:stream:error', ({ message, code }) => {
      store.setStreamError({ message, code });
      if (code === 'CREDIT_INSUFFICIENT') {
        toast.error('Kredit habis! Silakan upgrade plan Anda.', { duration: 5000 });
      } else {
        toast.error(message || 'Terjadi kesalahan pada AI. Silakan coba lagi.');
      }
    });

    // ── Job Queue Events ─────────────────────────────────────
    socket.on('ai:job:processing', ({ tool, message }) => {
      toast.loading(message || `Memproses ${tool}...`, { id: 'ai-job-processing' });
    });

    socket.on('ai:job:completed', ({ tool, message }) => {
      toast.dismiss('ai-job-processing');
      toast.success(message || 'Selesai!');
      queryClient.invalidateQueries({ queryKey: ['ai', 'history'] });
    });

    socket.on('ai:job:failed', ({ message }) => {
      toast.dismiss('ai-job-processing');
      toast.error(message || 'Permintaan AI gagal. Silakan coba lagi.', { duration: 5000 });
    });

    // ── Subscription Events ──────────────────────────────────
    socket.on('subscription:activated', ({ plan, message }) => {
      toast.success(message || `Upgrade ke plan ${plan} berhasil!`, { duration: 6000 });
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['billing', 'subscriptions'] });
    });

    // ── Refund Events ────────────────────────────────────────
    socket.on('refund:approved', ({ message }) => {
      toast.success(message || 'Refund Anda disetujui!', { duration: 6000 });
      queryClient.invalidateQueries({ queryKey: ['refund'] });
    });

    socket.on('refund:rejected', ({ message }) => {
      toast.error(message || 'Permintaan refund ditolak.', { duration: 6000 });
      queryClient.invalidateQueries({ queryKey: ['refund'] });
    });

    // Ping/pong keep-alive setiap 30 detik
    const pingInterval = setInterval(() => {
      if (socket.connected) socket.emit('ping');
    }, 30000);

    return () => {
      clearInterval(pingInterval);
      socket.disconnect();
      socketRef.current = null;
      useStore.setState({ _socketId: null });
    };
  }, [isAuthenticated]);

  return socketRef;
}

export default useSocket;
