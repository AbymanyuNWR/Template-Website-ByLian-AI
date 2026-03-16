// ============================================================
// ByLian AI – Reset Password Page
// ============================================================

import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { authAPI } from '../../services/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const mutation = useMutation({
    mutationFn: authAPI.resetPassword,
    onSuccess: () => {
      toast.success('Password berhasil direset! Silakan login dengan password baru Anda.');
      setTimeout(() => navigate('/login'), 2000);
    },
    onError: (error) => {
      toast.error(error.message || 'Link tidak valid atau sudah kadaluarsa.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password !== confirm) { toast.error('Password tidak cocok'); return; }
    if (password.length < 8) { toast.error('Password minimal 8 karakter'); return; }
    mutation.mutate({ token, password });
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center p-6">
        <div className="glass-card p-8 max-w-md w-full text-center">
          <p className="text-gray-400">Link reset password tidak valid.</p>
          <Link to="/forgot-password" className="btn-primary inline-flex mt-4">Minta Link Baru</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center p-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="glass-card p-8">
          <h2 className="text-2xl font-bold text-white mb-2">Reset Password</h2>
          <p className="text-gray-400 text-sm mb-6">Buat password baru untuk akun Anda.</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Password Baru</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="input-field pl-10 pr-10"
                  required
                  minLength={8}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Konfirmasi Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Ulangi password baru"
                  className={`input-field pl-10 ${confirm && confirm !== password ? 'border-red-500' : ''}`}
                  required
                />
              </div>
              {confirm && confirm !== password && (
                <p className="text-xs text-red-400 mt-1">Password tidak cocok</p>
              )}
            </div>
            <button type="submit" disabled={mutation.isPending || password !== confirm} className="btn-primary w-full">
              {mutation.isPending ? <div className="loading-dots"><span/><span/><span/></div> : 'Reset Password'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
