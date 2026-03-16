// ============================================================
// ByLian AI – Billing & Subscription Page
// Plans, current subscription, usage, refund request
// ============================================================

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { CreditCard, Zap, Check, Star } from 'lucide-react';
import { billingAPI, refundAPI } from '../services/api';
import { useCredit } from '../store';
import { formatIDR } from '../utils/format';

const PLAN_COLORS = {
  free: 'from-gray-500 to-gray-600',
  pro: 'from-primary-500 to-purple-600',
  enterprise: 'from-yellow-500 to-orange-500',
};

export default function Billing() {
  const { plan: currentPlan, credit } = useCredit();
  const [activeTab, setActiveTab] = useState('plans');

  const { data: plansData } = useQuery({
    queryKey: ['billing', 'plans'],
    queryFn: () => billingAPI.getPlans().then((r) => r.data.data),
  });

  const { data: subscriptionsData } = useQuery({
    queryKey: ['billing', 'subscriptions'],
    queryFn: () => billingAPI.getSubscriptions().then((r) => r.data.data),
    enabled: activeTab === 'history',
  });

  const { data: usageData } = useQuery({
    queryKey: ['billing', 'usage', '30d'],
    queryFn: () => billingAPI.getUsageStats('30d').then((r) => r.data.data),
    enabled: activeTab === 'usage',
  });

  const checkoutMutation = useMutation({
    mutationFn: (planId) => billingAPI.createCheckout(planId),
    onSuccess: (res) => {
      const { checkoutUrl } = res.data.data;
      window.location.href = checkoutUrl;
    },
    onError: (error) => toast.error(error.message || 'Gagal membuat sesi pembayaran'),
  });

  const plans = plansData?.plans || [];
  const subscriptions = subscriptionsData?.subscriptions || [];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
          <CreditCard size={24} className="text-primary-400" />
          Billing & Subscription
        </h1>
        <p className="text-gray-400 text-sm">Kelola langganan dan pantau penggunaan kredit Anda</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {[{ id: 'plans', label: 'Pilih Plan' }, { id: 'history', label: 'Riwayat' }, { id: 'usage', label: 'Penggunaan' }].map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === tab.id ? 'bg-primary-500/10 border border-primary-500/30 text-white' : 'text-gray-400 hover:text-white hover:bg-dark-600'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Plans Tab */}
      {activeTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`glass-card p-6 relative ${plan.id === 'pro' ? 'border-primary-500/50 shadow-glow' : ''}`}
            >
              {plan.id === 'pro' && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="badge-primary px-3 py-1 text-xs font-bold">⭐ PALING POPULER</span>
                </div>
              )}
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${PLAN_COLORS[plan.id]} flex items-center justify-center mb-4`}>
                {plan.id === 'free' ? <Zap size={20} className="text-white" /> : plan.id === 'pro' ? <Star size={20} className="text-white" /> : <CreditCard size={20} className="text-white" />}
              </div>
              <h3 className="text-lg font-bold text-white mb-1">{plan.name}</h3>
              <div className="mb-4">
                <span className="text-2xl font-bold text-white">{plan.priceIDR === 0 ? 'Gratis' : formatIDR(plan.priceIDR)}</span>
                {plan.priceIDR > 0 && <span className="text-gray-500 text-sm">/bulan</span>}
              </div>
              <ul className="space-y-2 mb-6">
                {plan.features?.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-gray-300">
                    <Check size={14} className="text-green-400 mt-0.5 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => plan.id !== 'free' && checkoutMutation.mutate(plan.id)}
                disabled={currentPlan === plan.id || checkoutMutation.isPending || plan.id === 'free'}
                className={`w-full ${currentPlan === plan.id ? 'btn-ghost cursor-default' : plan.id === 'free' ? 'btn-secondary' : 'btn-primary'}`}
              >
                {currentPlan === plan.id ? '✓ Plan Aktif' : plan.id === 'free' ? 'Plan Saat Ini' : plan.id === 'enterprise' ? 'Hubungi Kami' : 'Upgrade Sekarang'}
              </button>
            </motion.div>
          ))}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {subscriptions.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <CreditCard size={40} className="text-gray-700 mb-3 mx-auto" />
              <p className="text-gray-500">Belum ada riwayat pembayaran</p>
            </div>
          ) : subscriptions.map((sub) => (
            <div key={sub._id} className="glass-card p-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${PLAN_COLORS[sub.plan]} flex items-center justify-center`}>
                <Star size={18} className="text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-white">{sub.plan.toUpperCase()} Plan</p>
                <p className="text-xs text-gray-500">Invoice: {sub.invoiceNumber || '-'}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-white">{formatIDR(sub.amountPaid)}</p>
                <span className={`badge text-xs ${sub.status === 'active' ? 'badge-success' : sub.status === 'canceled' ? 'badge-danger' : 'badge-warning'}`}>
                  {sub.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Usage Tab */}
      {activeTab === 'usage' && (
        <div className="glass-card p-6">
          <h3 className="font-semibold text-white mb-4">Penggunaan 30 Hari Terakhir</h3>
          {usageData ? (
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="glass-card p-4 text-center">
                <p className="text-2xl font-bold text-white">{usageData.summary?.totalRequests?.toLocaleString() || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Total Requests</p>
              </div>
              <div className="glass-card p-4 text-center">
                <p className="text-2xl font-bold text-white">{usageData.summary?.totalTokens?.toLocaleString() || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Total Tokens</p>
              </div>
              <div className="glass-card p-4 text-center">
                <p className="text-2xl font-bold text-white">{usageData.summary?.totalCredits?.toLocaleString() || 0}</p>
                <p className="text-xs text-gray-500 mt-1">Kredit Digunakan</p>
              </div>
            </div>
          ) : <p className="text-gray-500 text-sm">Memuat data penggunaan...</p>}
        </div>
      )}
    </div>
  );
}
