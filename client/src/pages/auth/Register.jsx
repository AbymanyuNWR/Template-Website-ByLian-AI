// ============================================================
// ByLian AI – Register Page
// ============================================================

import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Mail, Lock, User, Gift, Zap } from 'lucide-react';
import { authAPI } from '../../services/api';
import useStore from '../../store';

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const defaultRef = searchParams.get('ref') || '';

  const [form, setForm] = useState({ name: '', email: '', password: '', referralCode: defaultRef });
  const [showPassword, setShowPassword] = useState(false);

  const registerMutation = useMutation({
    mutationFn: authAPI.register,
    onSuccess: (res) => {
      const { user } = res.data.data;
      useStore.getState().setUser(user);
      useStore.getState().setCredit(user.credit);
      useStore.getState().setPlan(user.plan);
      toast.success(`Selamat datang di ByLian AI, ${user.name}! 🎉 Anda mendapat 100 kredit gratis.`);
      navigate('/dashboard', { replace: true });
    },
    onError: (error) => {
      toast.error(error.message || 'Pendaftaran gagal. Silakan coba lagi.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast.error('Password minimal 8 karakter');
      return;
    }
    registerMutation.mutate(form);
  };

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <div className="min-h-screen bg-dark-900 bg-grid-pattern flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl animated-gradient flex items-center justify-center shadow-glow">
            <span className="font-black text-white">B</span>
          </div>
          <span className="text-xl font-bold text-white">ByLian AI</span>
        </div>

        <div className="glass-card p-8">
          <h2 className="text-2xl font-bold text-white mb-1">Buat Akun Gratis</h2>
          <p className="text-gray-400 text-sm mb-6">
            Dapatkan 100 kredit gratis untuk memulai perjalanan AI Anda.
          </p>

          {/* Free plan benefits */}
          <div className="bg-primary-500/10 border border-primary-500/20 rounded-xl p-3 mb-6">
            <div className="flex flex-wrap gap-2 text-xs text-primary-300">
              <span>✓ 100 kredit/bulan gratis</span>
              <span>✓ Semua AI tools</span>
              <span>✓ Tanpa kartu kredit</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Nama Lengkap</label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  value={form.name}
                  onChange={update('name')}
                  placeholder="Nama Anda"
                  className="input-field pl-10"
                  required
                  minLength={2}
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="email"
                  value={form.email}
                  onChange={update('email')}
                  placeholder="email@contoh.com"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={update('password')}
                  placeholder="Minimal 8 karakter"
                  className="input-field pl-10 pr-10"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Minimal 8 karakter</p>
            </div>

            {/* Referral Code (optional) */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Kode Referral <span className="text-gray-500">(opsional)</span>
              </label>
              <div className="relative">
                <Gift size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  value={form.referralCode}
                  onChange={update('referralCode')}
                  placeholder="Kode referral (opsional)"
                  className="input-field pl-10 uppercase"
                  maxLength={8}
                />
              </div>
            </div>

            {/* Terms */}
            <p className="text-xs text-gray-500">
              Dengan mendaftar, Anda menyetujui{' '}
              <a href="/terms" className="text-primary-400 hover:underline">Syarat & Ketentuan</a> dan{' '}
              <a href="/privacy" className="text-primary-400 hover:underline">Kebijakan Privasi</a> kami.
            </p>

            <button
              type="submit"
              disabled={registerMutation.isPending}
              className="btn-primary w-full"
            >
              {registerMutation.isPending ? (
                <div className="loading-dots"><span/><span/><span/></div>
              ) : (
                <>
                  <Zap size={16} />
                  Daftar Gratis Sekarang
                </>
              )}
            </button>
          </form>

          <div className="divider my-6" />

          <p className="text-center text-sm text-gray-500">
            Sudah punya akun?{' '}
            <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium">
              Masuk di sini
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
