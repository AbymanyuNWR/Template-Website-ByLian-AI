// ============================================================
// ByLian AI – Admin Panel Page
// Manage refunds, users; view stats  
// ============================================================

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Shield, CheckCircle, XCircle, Clock, Users, CreditCard } from 'lucide-react';
import { adminAPI } from '../services/api';
import { queryClient } from '../queryClient';
import { formatDateID } from '../utils/format';

export default function AdminPanel({ tab: defaultTab = 'refunds' }) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [refundFilter, setRefundFilter] = useState('pending');

  const { data: refundsData, isLoading } = useQuery({
    queryKey: ['admin', 'refunds', refundFilter],
    queryFn: () => adminAPI.listRefunds({ status: refundFilter }).then((r) => r.data.data),
    enabled: activeTab === 'refunds',
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, data }) => adminAPI.approveRefund(id, data),
    onSuccess: () => {
      toast.success('Refund berhasil diapprove dan diproses!');
      queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] });
    },
    onError: (error) => toast.error(error.message || 'Gagal approve refund'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, adminNote }) => adminAPI.rejectRefund(id, { adminNote }),
    onSuccess: () => {
      toast.success('Refund ditolak.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] });
    },
  });

  const refunds = refundsData?.refunds || [];

  const STATUS_BADGE = {
    pending: 'badge-warning',
    approved: 'badge-success',
    rejected: 'badge-danger',
    processed: 'badge-primary',
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6 flex items-center gap-3">
        <Shield size={24} className="text-red-400" />
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
          <p className="text-gray-400 text-sm">Kelola platform ByLian AI</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {[{ id: 'refunds', label: '🔄 Kelola Refund', icon: CreditCard }, { id: 'users', label: '👥 Kelola Users', icon: Users }].map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === tab.id ? 'bg-red-500/10 border border-red-500/30 text-white' : 'text-gray-400 hover:text-white hover:bg-dark-600'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Refunds Tab */}
      {activeTab === 'refunds' && (
        <div>
          {/* Filter */}
          <div className="flex gap-2 mb-4">
            {['pending', 'approved', 'rejected', 'all'].map((status) => (
              <button key={status} onClick={() => setRefundFilter(status === 'all' ? undefined : status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${(refundFilter === status || (!refundFilter && status === 'all')) ? 'bg-primary-500/20 text-primary-300' : 'text-gray-500 hover:text-gray-300'}`}>
                {status === 'all' ? 'Semua' : status}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="glass-card p-12 text-center"><div className="loading-dots mx-auto"><span/><span/><span/></div></div>
          ) : refunds.length === 0 ? (
            <div className="glass-card p-12 text-center"><p className="text-gray-500">Tidak ada refund request</p></div>
          ) : (
            <div className="space-y-3">
              {refunds.map((refund) => (
                <motion.div key={refund._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-white text-sm">{refund.userId?.name}</p>
                        <span className="text-gray-500 text-xs">{refund.userId?.email}</span>
                        <span className={`badge text-xs ${STATUS_BADGE[refund.status] || 'badge-warning'}`}>{refund.status}</span>
                      </div>
                      <p className="text-sm text-gray-400 mb-2">{refund.reason}</p>
                      <div className="flex gap-3 text-xs text-gray-600">
                        <span>Plan: <strong className="text-gray-400">{refund.subscriptionId?.plan}</strong></span>
                        <span>Diajukan: <strong className="text-gray-400">{formatDateID(refund.createdAt)}</strong></span>
                      </div>
                    </div>
                    {refund.status === 'pending' && (
                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          onClick={() => {
                            const note = prompt('Catatan Admin (opsional):');
                            approveMutation.mutate({ id: refund._id, data: { adminNote: note } });
                          }}
                          disabled={approveMutation.isPending}
                          className="btn-secondary py-1.5 px-3 text-xs text-green-400 border-green-500/30 hover:bg-green-500/10"
                        >
                          <CheckCircle size={13} /> Setujui
                        </button>
                        <button
                          onClick={() => {
                            const note = prompt('Alasan penolakan:');
                            if (!note) return;
                            rejectMutation.mutate({ id: refund._id, adminNote: note });
                          }}
                          disabled={rejectMutation.isPending}
                          className="btn-secondary py-1.5 px-3 text-xs text-red-400 border-red-500/30 hover:bg-red-500/10"
                        >
                          <XCircle size={13} /> Tolak
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="glass-card p-12 text-center">
          <Users size={40} className="text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500">User management coming soon</p>
        </div>
      )}
    </div>
  );
}
