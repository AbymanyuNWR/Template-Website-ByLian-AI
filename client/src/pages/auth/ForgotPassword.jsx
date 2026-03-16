// ============================================================
// ByLian AI – Forgot Password Page
// ============================================================

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import { authAPI } from '../../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const mutation = useMutation({
    mutationFn: (email) => authAPI.forgotPassword(email),
    onSuccess: () => {
      setSent(true);
    },
    onError: (error) => {
      toast.error(error.message || 'Terjadi kesalahan. Silakan coba lagi.');
    },
  });

  if (sent) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-8 max-w-md w-full text-center"
        >
          <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-3">Email Terkirim!</h2>
          <p className="text-gray-400 text-sm mb-6">
            Jika email <strong className="text-white">{email}</strong> terdaftar,
            kami sudah mengirim link reset password. Cek inbox Anda.
          </p>
          <p className="text-gray-500 text-xs mb-6">
            Link berlaku selama 1 jam. Tidak ada email? Cek folder spam.
          </p>
          <Link to="/login" className="btn-primary inline-flex">
            <ArrowLeft size={16} />
            Kembali ke Login
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="glass-card p-8">
          <Link to="/login" className="btn-ghost inline-flex mb-6 -ml-2 text-gray-400">
            <ArrowLeft size={16} />
            Kembali ke Login
          </Link>
          <h2 className="text-2xl font-bold text-white mb-2">Lupa Password?</h2>
          <p className="text-gray-400 text-sm mb-8">
            Masukkan email Anda dan kami akan mengirim link untuk mereset password.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(email); }} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@contoh.com"
                  className="input-field pl-10"
                  required
                />
              </div>
            </div>
            <button type="submit" disabled={mutation.isPending} className="btn-primary w-full">
              {mutation.isPending ? <div className="loading-dots"><span/><span/><span/></div> : 'Kirim Link Reset Password'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
