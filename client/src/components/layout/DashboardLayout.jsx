// ============================================================
// ByLian AI – Dashboard Layout Component
// Sidebar nav + header + main content area
// Responsive: hide sidebar on mobile, show hamburger menu
// ============================================================

import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  MessageSquare, Wand2, Code2, FileText, Image, Library,
  CreditCard, Users, LayoutDashboard, Settings, LogOut,
  ChevronDown, Menu, X, Bell, Zap, Shield,
  ChevronLeft, ChevronRight
} from 'lucide-react';
import useStore, { useAuth, useCredit, useNotifications } from '../../store';
import { authAPI } from '../../services/api';
import { queryClient } from '../../queryClient';
import { formatIDR } from '../../utils/format';

// Sidebar navigation items
const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { 
    label: 'AI Tools',
    icon: Zap,
    children: [
      { label: 'AI Chat', icon: MessageSquare, to: '/ai/chat' },
      { label: 'Generator Konten', icon: Wand2, to: '/ai/content' },
      { label: 'Code Assistant', icon: Code2, to: '/ai/code' },
      { label: 'Analisis Dokumen', icon: FileText, to: '/ai/document' },
      { label: 'Pembuat Gambar', icon: Image, to: '/ai/image' },
    ]
  },
  { label: 'Prompt Library', icon: Library, to: '/prompts' },
  { label: 'Team Workspace', icon: Users, to: '/team' },
  { label: 'Billing & Credit', icon: CreditCard, to: '/billing' },
];

const ADMIN_NAV_ITEMS = [
  { label: 'Admin Panel', icon: Shield, to: '/admin' },
  { label: 'Kelola Refund', icon: CreditCard, to: '/admin/refunds' },
  { label: 'Kelola Users', icon: Users, to: '/admin/users' },
];

function SidebarNavItem({ item, collapsed }) {
  const [expanded, setExpanded] = useState(false);

  if (item.children) {
    return (
      <div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="nav-item w-full"
        >
          <item.icon size={18} />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">{item.label}</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              />
            </>
          )}
        </button>
        <AnimatePresence>
          {expanded && !collapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden pl-4 mt-1 space-y-1"
            >
              {item.children.map((child) => (
                <NavLink
                  key={child.to}
                  to={child.to}
                  className={({ isActive }) =>
                    isActive ? 'nav-item-active' : 'nav-item'
                  }
                >
                  <child.icon size={16} />
                  <span>{child.label}</span>
                </NavLink>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <NavLink
      to={item.to}
      className={({ isActive }) => isActive ? 'nav-item-active' : 'nav-item'}
      title={collapsed ? item.label : undefined}
    >
      <item.icon size={18} />
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  );
}

export default function DashboardLayout({ isAdmin = false }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { credit, plan } = useCredit();
  const { unreadCount } = useNotifications();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const logoutMutation = useMutation({
    mutationFn: authAPI.logout,
    onSuccess: () => {
      useStore.getState().clearUser();
      queryClient.clear();
      navigate('/login');
      toast.success('Anda berhasil keluar');
    },
  });

  const navItems = isAdmin ? ADMIN_NAV_ITEMS : NAV_ITEMS;

  return (
    <div className="flex h-screen overflow-hidden bg-dark-900">
      {/* ── Mobile Overlay ───────────────────────────────── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Sidebar ─────────────────────────────────────── */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 240 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className={`
          fixed lg:relative z-40 h-full
          bg-dark-800 border-r border-dark-600
          flex flex-col
          transition-transform duration-200
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 p-4 h-16 border-b border-dark-600">
          <div className="w-8 h-8 rounded-lg animated-gradient flex items-center justify-center flex-shrink-0 shadow-glow">
            <span className="text-sm font-black text-white">B</span>
          </div>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-bold text-white text-sm"
            >
              ByLian AI
            </motion.span>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto no-scrollbar">
          {navItems.map((item) => (
            <SidebarNavItem key={item.label} item={item} collapsed={collapsed} />
          ))}
        </nav>

        {/* Credit indicator */}
        {!collapsed && (
          <div className="p-3 border-t border-dark-600">
            <div className="glass-card p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Kredit Tersisa</span>
                <span className={`badge ${plan === 'pro' ? 'badge-primary' : plan === 'enterprise' ? 'badge-success' : 'badge-warning'}`}>
                  {plan.toUpperCase()}
                </span>
              </div>
              <div className="text-lg font-bold text-white">{credit.toLocaleString('id-ID')}</div>
              <div className="h-1.5 bg-dark-500 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary-500 to-purple-500 rounded-full"
                  style={{ width: `${Math.min((credit / 100) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* User profile */}
        <div className="p-3 border-t border-dark-600">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-white">
                {user?.name?.[0]?.toUpperCase()}
              </span>
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            )}
            <button
              onClick={() => logoutMutation.mutate()}
              className="btn-ghost p-1.5 text-gray-500 hover:text-red-400"
              title="Keluar"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-dark-600 border border-dark-400 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-primary-500 transition-all z-10 hidden lg:flex"
        >
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      </motion.aside>

      {/* ── Main Content ──────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-dark-800 border-b border-dark-600 flex items-center justify-between px-4 flex-shrink-0">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="btn-ghost lg:hidden"
          >
            <Menu size={20} />
          </button>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            {/* Notifications */}
            <button className="btn-ghost relative">
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary-500 text-white text-xs rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Upgrade button for free plan */}
            {plan === 'free' && (
              <NavLink to="/billing" className="btn-primary py-2 px-4 text-sm">
                <Zap size={14} />
                Upgrade
              </NavLink>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
