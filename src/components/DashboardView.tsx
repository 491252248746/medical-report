/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  FileText, 
  MessageSquare, 
  AlertTriangle, 
  HardDrive, 
  Activity, 
  UploadCloud, 
  Sparkles,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { Report } from '../types.js';

interface DashboardViewProps {
  reports: Report[];
  setTab: (tab: string) => void;
  chatsCount: number;
}

export default function DashboardView({ reports, setTab, chatsCount }: DashboardViewProps) {
  const completedReports = reports.filter(r => r.status === 'completed');
  const totalReportsCount = reports.length;
  const abnormalValuesCount = completedReports.reduce((acc, r) => {
    const abnormalInReport = r.analysis?.labResults.filter(l => l.status !== 'normal').length || 0;
    return acc + abnormalInReport;
  }, 0);

  // Storage usage calculation
  const totalStorageKB = reports.reduce((acc, r) => acc + (r.fileSize || 50000), 0) / 1024;
  const storageString = totalStorageKB > 1024 
    ? `${(totalStorageKB / 1024).toFixed(1)} MB` 
    : `${totalStorageKB.toFixed(0)} KB`;

  const latestReport = completedReports[0]; // Assumes first one or sorted descending

  return (
    <div className="space-y-8" id="dashboard-container">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-8 border border-indigo-900/40 relative overflow-hidden shadow-lg">
        <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-10 bg-radial from-emerald-400 to-transparent pointer-events-none" />
        <div className="max-w-xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono uppercase tracking-wider">
            <Sparkles className="h-3 w-3" /> System Status Active
          </div>
          <h2 className="text-3xl font-bold tracking-tight font-sans">AI-Powered Clinical Analytics Workspace</h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Upload your lab panels, diagnostic summaries, and medical records to extract key parameters, analyze trends, and ask natural-language questions through our secure RAG architecture.
          </p>
          <div className="pt-2 flex gap-3">
            <button
              id="dash-upload-btn"
              onClick={() => setTab('reports')}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer shadow-md shadow-emerald-950/40"
            >
              <UploadCloud className="h-4 w-4" /> Upload Medical Report
            </button>
            <button
              id="dash-chat-btn"
              onClick={() => setTab('chat')}
              className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" /> Start RAG Q&A
            </button>
          </div>
        </div>
      </div>

      {/* Numerical Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5" id="stats-grid">
        {/* Card 1: Total Reports */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium font-sans uppercase tracking-wider">Total Reports</p>
            <h3 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{totalReportsCount}</h3>
          </div>
          <div className="h-12 w-12 bg-blue-50 dark:bg-blue-950/40 text-blue-500 dark:text-blue-400 rounded-xl flex items-center justify-center">
            <FileText className="h-6 w-6" />
          </div>
        </div>

        {/* Card 2: AI Discussions */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium font-sans uppercase tracking-wider">AI Conversations</p>
            <h3 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{chatsCount}</h3>
          </div>
          <div className="h-12 w-12 bg-purple-50 dark:bg-purple-950/40 text-purple-500 dark:text-purple-400 rounded-xl flex items-center justify-center">
            <MessageSquare className="h-6 w-6" />
          </div>
        </div>

        {/* Card 3: Abnormal Results */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium font-sans uppercase tracking-wider">Abnormal Results</p>
            <h3 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{abnormalValuesCount}</h3>
          </div>
          <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${
            abnormalValuesCount > 0 
              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400' 
              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400'
          }`}>
            <AlertTriangle className="h-6 w-6" />
          </div>
        </div>

        {/* Card 4: Simulated Storage */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
          <div className="space-y-1">
            <p className="text-xs text-slate-500 font-medium font-sans uppercase tracking-wider">Cloud Storage</p>
            <h3 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{storageString}</h3>
          </div>
          <div className="h-12 w-12 bg-amber-50 dark:bg-amber-950/40 text-amber-500 dark:text-amber-400 rounded-xl flex items-center justify-center">
            <HardDrive className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="dashboard-details">
        {/* Column 1 & 2: Recent Uploads list */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between overflow-hidden">
          <div>
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h4 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="h-5 w-5 text-emerald-500" /> Recent Report Submissions
              </h4>
              <button onClick={() => setTab('reports')} className="text-emerald-600 hover:text-emerald-500 text-xs font-semibold flex items-center gap-1 cursor-pointer">
                Manage reports <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-500 text-[10px] font-semibold tracking-wider uppercase border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-3">File Name</th>
                    <th className="px-6 py-3">Upload Date</th>
                    <th className="px-6 py-3">File Size</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {reports.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-slate-400 text-sm">
                        No reports uploaded yet. Click "Upload" to analyze your first medical document.
                      </td>
                    </tr>
                  ) : (
                    reports.slice(0, 5).map((report) => (
                      <tr key={report.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                        <td className="px-6 py-4 font-medium text-slate-900 dark:text-white text-sm truncate max-w-[200px]">
                          {report.fileName}
                        </td>
                        <td className="px-6 py-4 text-slate-500 text-xs">
                          {new Date(report.uploadDate).toLocaleDateString()} {new Date(report.uploadDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-6 py-4 text-slate-500 text-xs">
                          {((report.fileSize || 0) / 1024).toFixed(0)} KB
                        </td>
                        <td className="px-6 py-4">
                          {report.status === 'completed' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
                              <CheckCircle className="h-3.5 w-3.5" /> Completed
                            </span>
                          )}
                          {report.status === 'processing' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30 animate-pulse">
                              <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-ping" /> Analyzing
                            </span>
                          )}
                          {report.status === 'failed' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30">
                              <XCircle className="h-3.5 w-3.5" /> Failed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          {reports.length > 5 && (
            <div className="p-4 bg-slate-50 dark:bg-slate-800/30 text-center border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500">Showing 5 of {reports.length} reports</span>
            </div>
          )}
        </div>

        {/* Column 3: Latest Report Insights Summary Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Sparkles className="h-5 w-5 text-amber-500" /> Latest Health Insight
            </h4>

            {latestReport && latestReport.analysis ? (
              <div className="space-y-4">
                <div className="bg-amber-500/5 border border-amber-500/10 p-4 rounded-lg">
                  <p className="text-xs font-mono uppercase tracking-wider text-amber-500 mb-1">Clinical Assessment</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                    "{latestReport.analysis.simpleSummary}"
                  </p>
                </div>

                <div className="space-y-2">
                  <h5 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-mono">Abnormal Metrics Identified</h5>
                  <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-2">
                    {latestReport.analysis.labResults.filter(l => l.status !== 'normal').map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs p-2 bg-slate-50 dark:bg-slate-800 rounded">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{item.name}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-500">{item.value} {item.unit}</span>
                          <span className={`px-1.5 py-0.5 rounded-[3px] text-[9px] font-bold uppercase ${
                            item.status === 'critical' 
                              ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' 
                              : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>
                    ))}
                    {latestReport.analysis.labResults.filter(l => l.status !== 'normal').length === 0 && (
                      <p className="text-xs text-slate-400 py-2">All extracted lab parameters fall within reference ranges.</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <h5 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider font-mono">Target Specialists</h5>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {latestReport.analysis.specialists.map((spec, idx) => (
                      <span key={idx} className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold rounded-md border border-indigo-100 dark:border-indigo-900/30">
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 space-y-2">
                <Activity className="h-12 w-12 text-slate-300 mx-auto stroke-[1.5]" />
                <p className="text-sm">No processed analysis available.</p>
                <p className="text-xs text-slate-500 px-4">Upload a medical report to generate summaries, flag blood ranges, and view clinical trends.</p>
              </div>
            )}
          </div>

          {latestReport && (
            <button
              id="dash-consult-ai"
              onClick={() => setTab('chat')}
              className="w-full mt-6 flex items-center justify-center gap-2 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition duration-200 cursor-pointer"
            >
              Consult AI Assistant <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
