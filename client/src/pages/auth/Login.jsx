// ============================================================
// ByLian AI – Login Page
// ============================================================

import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Mail, Lock, Zap } from 'lucide-react';
import { authAPI } from '../../services/api';
import useStore from '../../store';
import { queryClient } from '../../queryClient';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const loginMutation = useMutation({
    mutationFn: authAPI.login,
    onSuccess: (res) => {
      const { user } = res.data.data;
      useStore.getState().setUser(user);
      useStore.getState().setCredit(user.credit);
      useStore.getState().setPlan(user.plan);
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      toast.success(`Selamat datang kembali, ${user.name}!`);
      navigate(from, { replace: true });
    },
    onError: (error) => {
      toast.error(error.message || 'Login gagal. Periksa email dan password Anda.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) return;
    loginMutation.mutate({ email, password });
  };

  return (
    <div className="min-h-screen bg-dark-900 bg-grid-pattern flex">
      {/* Left: Brand Section */}
      <div className="hidden lg:flex flex-col justify-center items-center w-1/2 p-12 relative">
        <div className="absolute inset-0 bg-gradient-radial from-primary-900/40 to-transparent" />
        <div className="relative z-10 text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl animated-gradient flex items-center justify-center mx-auto mb-6 shadow-glow-lg">
            <span className="text-2xl font-black text-white">B</span>
          </div>
          <h1 className="text-4xl font-bold mb-4">
            <span className="gradient-text">ByLian AI</span>
          </h1>
          <p className="text-gray-400 text-lg leading-relaxed">
            Platform AI Super Lengkap untuk Indonesia.<br />
            Chatbot, Konten, Kode, Dokumen — Semua di Satu Tempat.
          </p>
          
          {/* Feature highlights */}
          <div className="mt-8 space-y-3 text-left">
            {[
              '🤖 AI Chat Pintar seperti ChatGPT',
              '✍️ Generator Konten SEO Bahasa Indonesia',
              '💻 Code Assistant untuk Developer',
              '📄 Analisis dan Ringkasan Dokumen PDF',
              '🎨 Pembuat Gambar dengan DALL-E 3',
            ].map((feature) => (
              <div key={feature} className="flex items-center gap-3 text-gray-300 text-sm">
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Login Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl animated-gradient flex items-center justify-center shadow-glow">
              <span className="font-black text-white">B</span>
            </div>
            <span className="text-xl font-bold text-white">ByLian AI</span>
          </div>

          <div className="glass-card p-8">
            <h2 className="text-2xl font-bold text-white mb-2">Selamat Datang Kembali!</h2>
            <p className="text-gray-400 text-sm mb-8">
              Masuk ke akun ByLian AI Anda untuk melanjutkan.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@contoh.com"
                    className="input-field pl-10"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-300">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
                  >
                    Lupa password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password Anda"
                    className="input-field pl-10 pr-10"
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loginMutation.isPending || !email || !password}
                className="btn-primary w-full"
              >
                {loginMutation.isPending ? (
                  <div className="loading-dots">
                    <span/><span/><span/>
                  </div>
                ) : (
                  <>
                    <Zap size={16} />
                    Masuk Sekarang
                  </>
                )}
              </button>
            </form>

            <div className="divider my-6" />

            <p className="text-center text-sm text-gray-500">
              Belum punya akun?{' '}
              <Link to="/register" className="text-primary-400 hover:text-primary-300 font-medium">
                Daftar gratis sekarang
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
