/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Activity, 
  Mail, 
  Lock, 
  User, 
  AlertCircle, 
  ArrowRight,
  Check
} from 'lucide-react';

interface AuthViewProps {
  onAuthSuccess: (user: any, token: string) => void;
}

export default function AuthView({ onAuthSuccess }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';

    try {
      if (mode === 'forgot') {
        // Simulated forgot password recovery
        setSuccess('Clinical password retrieval instruction sent. (Demo Mode: Reset instructions logged in server audit records.)');
        setEmail('');
        setLoading(false);
        return;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: mode === 'register' ? name : undefined,
          email,
          password,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Success
      onAuthSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message || 'Server connection failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-6 relative overflow-hidden" id="auth-root">
      
      {/* Decorative Grid and Ambient Lights */}
      <div className="absolute inset-0 bg-radial from-slate-900/40 via-slate-950 to-slate-950 z-0 pointer-events-none" />
      <div className="absolute right-1/4 bottom-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute left-1/4 top-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-md bg-slate-900/80 border border-slate-800/80 p-8 rounded-2xl shadow-xl backdrop-blur-md relative z-10 space-y-6" id="auth-card">
        
        {/* Brand Icon & Heading */}
        <div className="text-center space-y-2">
          <div className="h-12 w-12 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto shadow-sm shadow-emerald-950/20">
            <Activity className="h-6 w-6 stroke-[2.5]" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold font-sans tracking-tight text-white">Clinical MediRAG Workspace</h1>
            <p className="text-xs text-slate-400">Secure Medical Report Analysis and Grounded Q&A Interface</p>
          </div>
        </div>

        {/* Mode Selector */}
        {mode !== 'forgot' && (
          <div className="flex border border-slate-800 p-1 bg-slate-950/50 rounded-xl text-xs font-semibold">
            <button
              id="auth-toggle-login"
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex-1 py-2 text-center rounded-lg transition-all cursor-pointer ${mode === 'login' ? 'bg-slate-800 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Sign In
            </button>
            <button
              id="auth-toggle-register"
              onClick={() => { setMode('register'); setError(null); }}
              className={`flex-1 py-2 text-center rounded-lg transition-all cursor-pointer ${mode === 'register' ? 'bg-slate-800 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Register
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" id="auth-form">
          {mode === 'register' && (
            <div className="space-y-1.5 relative">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="reg-name-input"
                  type="text"
                  required
                  placeholder="Clinical practitioner / patient name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-sm rounded-xl focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                id="auth-email-input"
                type="email"
                required
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-sm rounded-xl focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(null); }}
                    className="text-[10px] font-mono text-emerald-500 hover:text-emerald-400 cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="auth-pass-input"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-sm rounded-xl focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Verify Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  id="reg-pass-confirm"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-sm rounded-xl focus:outline-none focus:border-emerald-500 transition"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-semibold" id="auth-error">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-semibold" id="auth-success">
              <Check className="h-4 w-4 shrink-0 mt-0.5" />
              <p>{success}</p>
            </div>
          )}

          <button
            id="auth-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow transition cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Processing session...' : mode === 'login' ? 'Access Workspace' : mode === 'register' ? 'Create Account' : 'Request Password Retrieval'}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        {mode === 'forgot' && (
          <button
            onClick={() => { setMode('login'); setError(null); setSuccess(null); }}
            className="text-xs text-slate-400 hover:text-white cursor-pointer block text-center mx-auto"
          >
            Back to clinical login
          </button>
        )}

      </div>
    </div>
  );
}
