/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar.js';
import DashboardView from './components/DashboardView.js';
import ReportsView from './components/ReportsView.js';
import ChatView from './components/ChatView.js';
import CompareView from './components/CompareView.js';
import SettingsView from './components/SettingsView.js';
import AdminView from './components/AdminView.js';
import AuthView from './components/AuthView.js';
import { Report } from './types.js';

export default function App() {
  const [user, setUser] = useState<{ id: string; name: string; email: string; role: string } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [currentTab, setTab] = useState('dashboard');
  const [reports, setReports] = useState<Report[]>([]);
  const [chatsCount, setChatsCount] = useState(0);

  // Synchronize authentication states on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('medi_rag_user');
    const storedToken = localStorage.getItem('medi_rag_token');
    
    if (storedUser && storedToken) {
      try {
        setUser(JSON.parse(storedUser));
        setToken(storedToken);
      } catch {
        localStorage.removeItem('medi_rag_user');
        localStorage.removeItem('medi_rag_token');
      }
    }
  }, []);

  const logout = () => {
    localStorage.removeItem('medi_rag_user');
    localStorage.removeItem('medi_rag_token');
    document.documentElement.classList.remove('dark'); // Restore light mode on sign out
    setUser(null);
    setToken(null);
    setTab('dashboard');
    setReports([]);
    setChatsCount(0);
  };

  const fetchReports = async (signal?: AbortSignal) => {
    if (!token) return;
    try {
      const response = await fetch('/api/reports', {
        headers: { 'Authorization': `Bearer ${token}` },
        signal,
      });
      if (response.status === 401) {
        logout();
        return;
      }
      if (!response.ok) return;
      const data = await response.json();
      if (data.reports) {
        // Sort reports: processing first, then completed descending by upload date
        const sorted = data.reports.sort((a: Report, b: Report) => {
          if (a.status === 'processing' && b.status !== 'processing') return -1;
          if (a.status !== 'processing' && b.status === 'processing') return 1;
          return new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime();
        });
        setReports(sorted);
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.warn('Reports sync paused (network unavailable)');
    }
  };

  const fetchChatsCount = async (signal?: AbortSignal) => {
    if (!token) return;
    try {
      const response = await fetch('/api/chats', {
        headers: { 'Authorization': `Bearer ${token}` },
        signal,
      });
      if (response.status === 401) {
        logout();
        return;
      }
      if (!response.ok) return;
      const data = await response.json();
      if (data.chats) {
        setChatsCount(data.chats.length);
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.warn('Chat count sync paused (network unavailable)');
    }
  };

  const loadThemeConfig = async (signal?: AbortSignal) => {
    if (!token) return;
    try {
      const response = await fetch('/api/settings', {
        headers: { 'Authorization': `Bearer ${token}` },
        signal,
      });
      if (response.status === 401) {
        logout();
        return;
      }
      if (!response.ok) return;
      const data = await response.json();
      if (data.settings) {
        if (data.settings.theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      console.warn('Theme config sync paused (network unavailable)');
    }
  };

  const handleAuthSuccess = (authUser: any, authToken: string) => {
    localStorage.setItem('medi_rag_user', JSON.stringify(authUser));
    localStorage.setItem('medi_rag_token', authToken);
    setUser(authUser);
    setToken(authToken);
    setTab('dashboard');
  };

  // Fetch initial data when authenticated
  useEffect(() => {
    if (!user || !token) return;
    const controller = new AbortController();
    fetchReports(controller.signal);
    fetchChatsCount(controller.signal);
    loadThemeConfig(controller.signal);
    return () => controller.abort();
  }, [user, token]);

  // Background poller for processing reports and dashboard/chat metrics
  const hasProcessing = reports.some(r => r.status === 'processing');
  useEffect(() => {
    if (!user || !token) return;
    if (!hasProcessing && currentTab !== 'dashboard' && currentTab !== 'chat') return;

    const controller = new AbortController();
    const pollMs = hasProcessing ? 3000 : 5000;

    const interval = setInterval(() => {
      if (hasProcessing || currentTab === 'dashboard') {
        fetchReports(controller.signal);
      }
      if (currentTab === 'chat' || currentTab === 'dashboard') {
        fetchChatsCount(controller.signal);
      }
    }, pollMs);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [hasProcessing, user, token, currentTab]);

  if (!user) {
    return <AuthView onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased" id="medi-rag-app">
      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setTab={setTab} 
        user={user} 
        logout={logout} 
      />

      {/* Main Workspace Frame */}
      <main className="flex-1 overflow-y-auto p-8 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto space-y-6">
          {currentTab === 'dashboard' && (
            <DashboardView 
              reports={reports} 
              setTab={setTab} 
              chatsCount={chatsCount} 
            />
          )}

          {currentTab === 'reports' && (
            <ReportsView 
              reports={reports} 
              fetchReports={fetchReports} 
              token={token} 
            />
          )}

          {currentTab === 'chat' && (
            <ChatView 
              reports={reports} 
              token={token} 
            />
          )}

          {currentTab === 'compare' && (
            <CompareView 
              reports={reports} 
              token={token} 
            />
          )}

          {currentTab === 'settings' && (
            <SettingsView 
              token={token} 
              currentUser={user} 
              setCurrentUser={setUser} 
            />
          )}

          {currentTab === 'admin' && user.role === 'admin' && (
            <AdminView 
              token={token} 
            />
          )}
        </div>
      </main>
    </div>
  );
}
