/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  MessageSquare, 
  Diff, 
  Settings, 
  ShieldAlert, 
  LogOut, 
  Activity 
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  user: { name: string; email: string; role: string } | null;
  logout: () => void;
}

export default function Sidebar({ currentTab, setTab, user, logout }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'reports', name: 'My Reports', icon: FileText },
    { id: 'chat', name: 'AI Chat RAG', icon: MessageSquare },
    { id: 'compare', name: 'Compare Reports', icon: Diff },
    { id: 'settings', name: 'Settings', icon: Settings },
  ];

  if (user?.role === 'admin') {
    menuItems.push({ id: 'admin', name: 'Admin Panel', icon: ShieldAlert });
  }

  return (
    <aside id="app-sidebar" className="w-64 bg-slate-900 text-slate-100 flex flex-col justify-between border-r border-slate-800 shrink-0">
      <div className="p-6">
        <div className="flex items-center gap-3 text-emerald-400 mb-8">
          <Activity className="h-8 w-8 stroke-[2.5]" id="logo-icon" />
          <div>
            <h1 className="font-sans font-bold leading-none tracking-tight text-lg text-white">MediRAG</h1>
            <span className="text-[10px] text-emerald-500 font-mono tracking-widest uppercase">Clinical AI</span>
          </div>
        </div>

        <nav className="space-y-1.5" id="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                id={`btn-nav-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                  isActive 
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {item.name}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-6 border-t border-slate-800" id="sidebar-footer">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-9 w-9 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center font-bold text-sm">
            {user?.name?.slice(0, 2).toUpperCase() || 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold truncate text-white">{user?.name || 'User'}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email || 'user@example.com'}</p>
          </div>
        </div>

        <button
          id="btn-logout"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-rose-950/40 hover:text-rose-400 text-slate-400 border border-slate-700/60 hover:border-rose-900/50 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
