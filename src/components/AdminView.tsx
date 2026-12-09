/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Users, 
  FileText, 
  HardDrive, 
  Cpu, 
  Trash2, 
  Clock, 
  Search, 
  Terminal,
  Activity,
  UserCheck,
  AlertTriangle
} from 'lucide-react';
import { SystemLog } from '../types.js';

interface AdminViewProps {
  token: string | null;
}

export default function AdminView({ token }: AdminViewProps) {
  const [stats, setStats] = useState<any>({
    totalUsers: 0,
    totalReports: 0,
    storageUsedBytes: 0,
    activeUsers: 0,
    aiUsageCount: 0,
  });
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [logFilter, setLogFilter] = useState<'all' | 'info' | 'warning' | 'error'>('all');
  const [loading, setLoading] = useState(true);
  const [userToDelete, setUserToDelete] = useState<{ id: string; email: string } | null>(null);
  const [adminAlertMessage, setAdminAlertMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Stats
      const statsRes = await fetch('/api/admin/stats', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const statsData = await statsRes.json();
      if (statsRes.ok) setStats(statsData);

      // 2. Fetch Users
      const usersRes = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const usersData = await usersRes.json();
      if (usersRes.ok && usersData.users) setUsers(usersData.users);

      // 3. Fetch Logs
      const logsRes = await fetch('/api/admin/logs', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const logsData = await logsRes.json();
      if (logsRes.ok && logsData.logs) setLogs(logsData.logs);

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (userId: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete user');
      }

      fetchAdminData();
    } catch (e: any) {
      setAdminAlertMessage(e.message || 'Deletion failed.');
    } finally {
      setUserToDelete(null);
    }
  };

  const filteredLogs = logs.filter(l => 
    logFilter === 'all' ? true : l.type === logFilter
  );

  const getStorageString = (bytes: number) => {
    const kb = bytes / 1024;
    if (kb > 1024) {
      return `${(kb / 1024).toFixed(1)} MB`;
    }
    return `${kb.toFixed(0)} KB`;
  };

  if (loading) {
    return (
      <div className="py-24 text-center space-y-4" id="admin-loader">
        <Activity className="h-10 w-10 text-emerald-500 animate-spin mx-auto" />
        <p className="text-sm text-slate-500">Loading administrator cockpit diagnostics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8" id="admin-panel-container">
      
      {/* Page Header */}
      <div className="border-b border-slate-200 dark:border-slate-850 pb-5">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldAlert className="h-7 w-7 text-rose-500" /> Administrative Operations Center
        </h2>
        <p className="text-xs text-slate-500 mt-1">System wide governance, storage logs, user directories, and computational vector statistics.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5" id="admin-stats-grid">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase font-mono tracking-wider">Total Users</span>
            <p className="text-2xl font-extrabold text-slate-950 dark:text-white">{stats.totalUsers}</p>
          </div>
          <div className="h-10 w-10 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 dark:text-indigo-400 rounded-lg flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase font-mono tracking-wider">Reports Hosted</span>
            <p className="text-2xl font-extrabold text-slate-950 dark:text-white">{stats.totalReports}</p>
          </div>
          <div className="h-10 w-10 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400 rounded-lg flex items-center justify-center">
            <FileText className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase font-mono tracking-wider">Storage Load</span>
            <p className="text-2xl font-extrabold text-slate-950 dark:text-white">{getStorageString(stats.storageUsedBytes)}</p>
          </div>
          <div className="h-10 w-10 bg-amber-50 dark:bg-amber-950/40 text-amber-500 dark:text-amber-400 rounded-lg flex items-center justify-center">
            <HardDrive className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase font-mono tracking-wider">Active Users</span>
            <p className="text-2xl font-extrabold text-slate-950 dark:text-white">{stats.activeUsers}</p>
          </div>
          <div className="h-10 w-10 bg-purple-50 dark:bg-purple-950/40 text-purple-500 dark:text-purple-400 rounded-lg flex items-center justify-center">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 font-bold uppercase font-mono tracking-wider">AI API Queries</span>
            <p className="text-2xl font-extrabold text-slate-950 dark:text-white">{stats.aiUsageCount}</p>
          </div>
          <div className="h-10 w-10 bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400 rounded-lg flex items-center justify-center">
            <Cpu className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" id="admin-details">
        
        {/* User Accounts Directory */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs">
          <div>
            <div className="p-5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-500" /> User Directory
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-500 text-[10px] font-semibold tracking-wider uppercase border-b border-slate-100 dark:border-slate-800">
                    <th className="px-5 py-3">Profile Details</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Created On</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {users.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="px-5 py-4">
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-950 dark:text-white">{item.name}</p>
                          <p className="text-[10px] text-slate-500 font-sans">{item.email}</p>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                          item.role === 'admin' 
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border border-rose-100 dark:border-rose-900/30' 
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-500'
                        }`}>
                          {item.role}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-[10px] text-slate-500">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {item.role !== 'admin' && (
                          <button
                            onClick={() => {
                              setUserToDelete({ id: item.id, email: item.email });
                            }}
                            className="p-1.5 bg-slate-50 hover:bg-rose-50 dark:bg-slate-800 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-500 rounded-lg cursor-pointer transition"
                            title="Delete user account"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-800/30 text-center border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500">Managing {users.length} clinical profiles</span>
          </div>
        </div>

        {/* Audit Logs Workspace */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between shadow-xs">
          <div>
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Terminal className="h-5 w-5 text-emerald-500" /> Audit Logs Monitor
              </h3>
              
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider font-mono">
                <button 
                  onClick={() => setLogFilter('all')}
                  className={`px-2 py-1 rounded cursor-pointer ${logFilter === 'all' ? 'bg-slate-900 text-white dark:bg-slate-800' : 'text-slate-400 hover:text-slate-650'}`}
                >
                  All
                </button>
                <button 
                  onClick={() => setLogFilter('info')}
                  className={`px-2 py-1 rounded cursor-pointer ${logFilter === 'info' ? 'bg-blue-500 text-white' : 'text-slate-400 hover:text-blue-500'}`}
                >
                  Info
                </button>
                <button 
                  onClick={() => setLogFilter('warning')}
                  className={`px-2 py-1 rounded cursor-pointer ${logFilter === 'warning' ? 'bg-amber-500 text-white' : 'text-slate-400 hover:text-amber-500'}`}
                >
                  Warning
                </button>
                <button 
                  onClick={() => setLogFilter('error')}
                  className={`px-2 py-1 rounded cursor-pointer ${logFilter === 'error' ? 'bg-rose-500 text-white' : 'text-slate-400 hover:text-rose-500'}`}
                >
                  Error
                </button>
              </div>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-4 space-y-2.5 font-mono text-[11px]" id="logs-container">
              {filteredLogs.length === 0 ? (
                <p className="text-xs text-slate-400 py-12 text-center font-sans">No event log records match filter queries.</p>
              ) : (
                filteredLogs.map((log) => (
                  <div 
                    key={log.id} 
                    className={`p-3.5 border rounded-lg flex flex-col gap-1 ${
                      log.type === 'error' ? 'bg-rose-500/5 border-rose-500/20 text-rose-700 dark:text-rose-400' :
                      log.type === 'warning' ? 'bg-amber-500/5 border-amber-500/20 text-amber-700 dark:text-amber-400' :
                      'bg-slate-50 dark:bg-slate-850 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[10px] opacity-80 border-b border-dashed border-current/10 pb-1">
                      <span className="font-bold uppercase flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <span className="uppercase font-extrabold">[{log.action}]</span>
                    </div>
                    <p className="font-sans font-medium text-xs text-slate-900 dark:text-white mt-1">{log.details}</p>
                    {log.userId && (
                      <span className="text-[9px] opacity-60 mt-1 self-end">UID: {log.userId}</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-800/30 text-center border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500">Showing {filteredLogs.length} audit records</span>
          </div>
        </div>

      </div>

      {/* Custom Admin Alert Modal */}
      {adminAlertMessage && (
        <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-amber-500">
              <div className="p-2 bg-amber-50 dark:bg-amber-950/40 rounded-full">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white">Administrative Advisory</h4>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {adminAlertMessage}
            </p>
            
            <div className="flex items-center justify-end pt-2">
              <button
                onClick={() => setAdminAlertMessage(null)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom User Deletion Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-2 bg-rose-50 dark:bg-rose-950/40 rounded-full">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white">Irreversible Deletion?</h4>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Are you sure you want to permanently delete user account <span className="font-semibold text-slate-800 dark:text-slate-200">"{userToDelete.email}"</span>? This will wipe out all of their reports, chunks, vector database search indices, and conversation chats. This action is final and cannot be recovered.
            </p>
            
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteUser(userToDelete.id)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
