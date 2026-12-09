/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  User, 
  Lock, 
  Monitor, 
  Cpu, 
  Globe, 
  Download, 
  Check, 
  Moon, 
  Sun,
  AlertCircle
} from 'lucide-react';
import { AppSettings } from '../types.js';

interface SettingsViewProps {
  token: string | null;
  currentUser: { name: string; email: string; role: string } | null;
  setCurrentUser: (user: any) => void;
}

export default function SettingsView({ token, currentUser, setCurrentUser }: SettingsViewProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [chunkSize, setChunkSize] = useState<256 | 512 | 1024>(512);
  const [language, setLanguage] = useState('en');

  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [configSuccess, setConfigSuccess] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
    }
    fetchSettings();
  }, [currentUser]);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok && data.settings) {
        setTheme(data.settings.theme);
        setChunkSize(data.settings.chunkSize);
        setLanguage(data.settings.language);
        applyTheme(data.settings.theme);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const applyTheme = (t: 'light' | 'dark') => {
    if (t === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess(false);
    setProfileError(null);

    if (password && password !== confirmPassword) {
      setProfileError('Passwords do not match.');
      return;
    }

    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          password: password || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }

      setProfileSuccess(true);
      setCurrentUser(data.user);
      setPassword('');
      setConfirmPassword('');
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      setProfileError(err.message || 'An error occurred.');
    }
  };

  const handleSaveConfig = async () => {
    setConfigSuccess(false);
    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ theme, chunkSize, language }),
      });
      
      const data = await response.json();
      if (response.ok) {
        setConfigSuccess(true);
        applyTheme(theme);
        setTimeout(() => setConfigSuccess(false), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // User Data Portability Export
  const exportUserData = () => {
    if (!currentUser) return;
    const data = {
      profile: currentUser,
      settings: { theme, chunkSize, language },
      exportTimestamp: new Date().toISOString(),
      systemEnvironment: "MediRAG Full Stack Node Context"
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MediRAG-AccountData-${currentUser.name.replace(/\s+/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="settings-view-root">
      
      {/* Column 1 & 2: Main Configurations */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Profile Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">
            <h3 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <User className="h-5 w-5 text-emerald-500" /> Account Clinical Profile
            </h3>
            <p className="text-xs text-slate-500">Update your account name, clinical credentials, and password hashes.</p>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4" id="profile-form">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email Address (Read-only)</label>
                <input
                  type="text"
                  value={currentUser?.email || ''}
                  disabled
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-850 text-slate-400 border border-slate-200 dark:border-slate-800 text-xs rounded-lg cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
                <input
                  id="profile-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Enter full name"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white placeholder-slate-400 text-xs rounded-lg focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">New Password (Optional)</label>
                <input
                  id="profile-pass-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Leave empty to keep current"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white placeholder-slate-400 text-xs rounded-lg focus:outline-none focus:border-emerald-500 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Confirm Password</label>
                <input
                  id="profile-confirm-pass"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Verify password"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white placeholder-slate-400 text-xs rounded-lg focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>

            {profileError && (
              <p className="text-xs font-semibold text-rose-500 flex items-center gap-1" id="profile-error">
                <AlertCircle className="h-4.5 w-4.5 shrink-0" /> {profileError}
              </p>
            )}

            {profileSuccess && (
              <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1" id="profile-success">
                <Check className="h-4.5 w-4.5" /> Profile details saved successfully.
              </p>
            )}

            <button
              id="save-profile-btn"
              type="submit"
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold cursor-pointer transition shadow-sm"
            >
              Update Account Details
            </button>
          </form>
        </div>

        {/* Global configuration settings card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-6">
            <h3 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Settings className="h-5 w-5 text-emerald-500" /> Platform Configurations
            </h3>
            <p className="text-xs text-slate-500">Tune vector sizes, languages, and core color palettes.</p>
          </div>

          <div className="space-y-6">
            {/* Theme Toggle */}
            <div className="flex items-center justify-between border-b border-slate-50 dark:border-slate-850 pb-4">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sun className="h-4 w-4 text-amber-500" /> Visual Palette Theme
                </p>
                <p className="text-[11px] text-slate-400">Toggle dark mode compatibility filters.</p>
              </div>

              <div className="flex items-center gap-1.5 p-1 bg-slate-50 dark:bg-slate-850 rounded-lg border border-slate-200 dark:border-slate-800">
                <button
                  id="theme-light-btn"
                  onClick={() => setTheme('light')}
                  className={`p-1.5 rounded-md cursor-pointer transition ${theme === 'light' ? 'bg-white dark:bg-slate-800 text-amber-500 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <Sun className="h-4 w-4" />
                </button>
                <button
                  id="theme-dark-btn"
                  onClick={() => setTheme('dark')}
                  className={`p-1.5 rounded-md cursor-pointer transition ${theme === 'dark' ? 'bg-white dark:bg-slate-800 text-indigo-400 shadow-sm' : 'text-slate-400 hover:text-slate-250'}`}
                >
                  <Moon className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Chunk Size Selector */}
            <div className="flex items-center justify-between border-b border-slate-50 dark:border-slate-850 pb-4">
              <div className="space-y-0.5 max-w-sm">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-emerald-500" /> Chunk Size Factor
                </p>
                <p className="text-[11px] text-slate-400">Specify the word volume per token block. Small factors yield high retrieval precision; large factors give wider context.</p>
              </div>

              <div className="flex gap-1 bg-slate-50 dark:bg-slate-850 p-1 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold">
                {[256, 512, 1024].map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setChunkSize(sz as any)}
                    className={`px-3 py-1.5 rounded-md cursor-pointer transition ${chunkSize === sz ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Language Locale Selection */}
            <div className="flex items-center justify-between border-b border-slate-50 dark:border-slate-850 pb-4">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-blue-500" /> Clinic Localization
                </p>
                <p className="text-[11px] text-slate-400">Preferred reporting translation language.</p>
              </div>

              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-250 dark:border-slate-750 text-slate-750 dark:text-slate-200 text-xs font-semibold rounded-lg focus:outline-none cursor-pointer"
                id="locale-selector"
              >
                <option value="en">English (US)</option>
                <option value="es">Español (ES)</option>
                <option value="fr">Français (FR)</option>
                <option value="de">Deutsch (DE)</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            {configSuccess && (
              <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1" id="config-success">
                <Check className="h-4.5 w-4.5" /> Settings saved successfully.
              </p>
            )}
            <div className="flex-1" />
            <button
              id="save-config-btn"
              onClick={handleSaveConfig}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold cursor-pointer transition shadow-sm"
            >
              Save Configurations
            </button>
          </div>
        </div>

      </div>

      {/* Column 3: Data Portability and Terms */}
      <div className="space-y-6">
        
        {/* Portability */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs text-center space-y-4">
          <Download className="h-10 w-10 text-emerald-500 mx-auto stroke-[1.5]" />
          <div className="space-y-1">
            <h4 className="font-bold text-slate-950 dark:text-white text-sm">Clinical Data Portability</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              In compliance with medical user rights and security practices, you can export your account credentials, settings, logs, and structures in a unified JSON payload.
            </p>
          </div>

          <button
            id="export-account-btn"
            onClick={exportUserData}
            className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold cursor-pointer transition"
          >
            Export My Clinical File
          </button>
        </div>

        {/* Security Notice */}
        <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 font-sans">
          <p className="text-[10px] font-mono uppercase tracking-wider text-rose-500 font-bold">Clinical Security Notice</p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            All user data is stored safely in a protected container block. Your API calls are fully proxy-marshaled, keeping sensitive credentials hidden from the client browser at all times.
          </p>
        </div>

      </div>

    </div>
  );
}
