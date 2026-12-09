/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Diff, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Activity, 
  Sparkles, 
  FileText,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { Report, CompareResult } from '../types.js';

interface CompareViewProps {
  reports: Report[];
  token: string | null;
}

export default function CompareView({ reports, token }: CompareViewProps) {
  const completedReports = reports.filter(r => r.status === 'completed' && r.analysis);
  const [selectedReportIds, setSelectedReportIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [comparison, setComparison] = useState<CompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTrendMetric, setActiveTrendMetric] = useState<string>('');

  const handleCheckboxChange = (id: string) => {
    setSelectedReportIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleCompare = async () => {
    if (selectedReportIds.length === 0) return;
    setLoading(true);
    setError(null);
    setComparison(null);

    try {
      const response = await fetch('/api/reports/compare', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ reportIds: selectedReportIds }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Comparison failed');
      }

      setComparison(data.comparison);
      if (data.comparison?.trends && data.comparison.trends.length > 0) {
        setActiveTrendMetric(data.comparison.trends[0].parameter);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while running report comparison.');
    } finally {
      setLoading(false);
    }
  };

  // Prepare chart data for active parameter trend
  const getChartData = () => {
    if (!comparison || !activeTrendMetric) return [];
    const trend = comparison.trends.find(t => t.parameter === activeTrendMetric);
    if (!trend) return [];

    // Map into Recharts sorted date structure
    return trend.values.map(val => ({
      name: val.date,
      value: val.value,
      reportName: val.reportName,
      status: val.status,
    }));
  };

  const chartData = getChartData();

  return (
    <div className="space-y-8" id="compare-view-root">
      
      {/* Selector Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
          <div className="space-y-1">
            <h3 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Diff className="h-5 w-5 text-emerald-500" /> Medical Report Comparative Suite
            </h3>
            <p className="text-xs text-slate-500">Select two or more processed historical reports to analyze blood parameters, diagnostic trends, and overall improvements.</p>
          </div>

          <button
            onClick={handleCompare}
            disabled={selectedReportIds.length < 1 || loading}
            className="flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition"
            id="compare-btn"
          >
            {loading ? 'Analyzing Trends...' : 'Run Lab Trend Comparison'}
          </button>
        </div>

        {/* List of selectables */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" id="selectable-reports">
          {completedReports.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 col-span-full text-center">
              No completed clinical reports are available to compare. Please upload reports in the Archives tab.
            </p>
          ) : (
            completedReports.map((report) => (
              <label 
                key={report.id} 
                className={`flex items-start gap-3 p-3.5 border rounded-xl cursor-pointer transition-all ${
                  selectedReportIds.includes(report.id)
                    ? 'bg-emerald-50/20 dark:bg-emerald-950/10 border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-900/40 hover:bg-slate-50 border-slate-200 dark:border-slate-800'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedReportIds.includes(report.id)}
                  onChange={() => handleCheckboxChange(report.id)}
                  className="mt-1 accent-emerald-500 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate" title={report.fileName}>
                    {report.fileName}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Uploaded: {new Date(report.uploadDate).toLocaleDateString()}
                  </p>
                  {report.analysis?.patientInfo?.date && (
                    <p className="text-[9px] text-emerald-600 font-sans">
                      Report Date: {report.analysis.patientInfo.date}
                    </p>
                  )}
                </div>
              </label>
            ))
          )}
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-semibold" id="compare-error">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {/* Comparison Loading Screen */}
      {loading && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-4" id="compare-loader">
          <Activity className="h-10 w-10 text-emerald-500 animate-spin mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Analyzing laboratory variance...</p>
            <p className="text-xs text-slate-500">Generating timeline charts, normalizations, and compiling medical logs.</p>
          </div>
        </div>
      )}

      {/* Comparison Results Area */}
      {comparison && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="compare-results">
          
          {/* Column 1 & 2: Graphical trend charts & matrix table */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Trend Graphs */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <h4 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-500" /> Longitudinal Laboratory Trends
                </h4>

                {/* Dropdown to select metric */}
                <select
                  value={activeTrendMetric}
                  onChange={(e) => setActiveTrendMetric(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-250 dark:border-slate-750 text-slate-750 dark:text-slate-200 text-xs font-semibold rounded-lg focus:outline-none cursor-pointer"
                  id="metric-trend-selector"
                >
                  {comparison.trends.map((t, idx) => (
                    <option key={idx} value={t.parameter}>{t.parameter}</option>
                  ))}
                </select>
              </div>

              {/* Chart Plot */}
              {chartData.length > 0 ? (
                <div className="h-80" id="trend-chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                      <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0F172A', border: 'none', borderRadius: '8px', color: '#F1F5F9' }}
                        itemStyle={{ color: '#10B981', fontSize: '12px' }}
                        labelStyle={{ fontSize: '11px', color: '#94A3B8' }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#10B981" 
                        strokeWidth={3} 
                        dot={{ r: 6, fill: '#10B981', strokeWidth: 0 }}
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-12 text-center">No trend plotting data alignable for this metric.</p>
              )}
            </div>

            {/* Parameter Matrix Table */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="h-5 w-5 text-indigo-500" /> Comparison Values Matrix
                </h4>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-500 text-[10px] font-semibold tracking-wider uppercase border-b border-slate-100 dark:border-slate-800">
                      <th className="px-6 py-3">Lab Parameter</th>
                      {comparison.reports.map((rep) => (
                        <th key={rep.id} className="px-6 py-3 min-w-[140px]">
                          <span className="block truncate text-slate-900 dark:text-white text-xs" title={rep.fileName}>
                            {rep.fileName}
                          </span>
                          <span className="text-[9px] text-slate-400 font-sans block mt-0.5">{rep.date}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {comparison.trends.map((trend, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                        <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white text-xs">
                          {trend.parameter} <span className="text-[10px] text-slate-400 font-normal">({trend.unit})</span>
                        </td>
                        {comparison.reports.map((rep) => {
                          const item = trend.values.find(v => v.reportId === rep.id);
                          return (
                            <td key={rep.id} className="px-6 py-4">
                              {item ? (
                                <div className="space-y-1">
                                  <span className="text-xs text-slate-800 dark:text-slate-200 font-mono font-bold">{item.value}</span>
                                  <span className={`block text-[9px] font-extrabold uppercase ${
                                    item.status === 'normal' ? 'text-emerald-500' :
                                    item.status === 'critical' ? 'text-rose-500' : 'text-amber-500'
                                  }`}>
                                    {item.status}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-300 dark:text-slate-600">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Column 3: Summary Insights */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-xs flex flex-col justify-between">
            <div className="space-y-6">
              <h4 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Sparkles className="h-5 w-5 text-amber-500" /> Longitudinal Assessment
              </h4>

              {comparison.improvementSummary && (
                <div className="space-y-2">
                  <h5 className="text-[10px] font-mono uppercase tracking-wider text-emerald-500 font-bold flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4" /> Notable Improvements
                  </h5>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-emerald-500/5 p-3.5 border border-emerald-500/10 rounded-lg italic">
                    "{comparison.improvementSummary}"
                  </p>
                </div>
              )}

              {comparison.declineSummary && (
                <div className="space-y-2">
                  <h5 className="text-[10px] font-mono uppercase tracking-wider text-rose-500 font-bold flex items-center gap-1.5">
                    <TrendingDown className="h-4 w-4" /> Areas for Clinical Caution
                  </h5>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-rose-500/5 p-3.5 border border-rose-500/10 rounded-lg italic">
                    "{comparison.declineSummary}"
                  </p>
                </div>
              )}

              {comparison.generalNotes && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <h5 className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">Clinical Overview</h5>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {comparison.generalNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[9px] text-slate-400 leading-relaxed text-center font-sans">
                Notice: Trend charts are generated programmatically matching medical keywords. Verify trends against physician recommendations before making adjustments to medical schedules.
              </p>
            </div>
          </div>

        </div>
      )}

      {/* No comparison state */}
      {!comparison && !loading && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center max-w-lg mx-auto space-y-4" id="compare-empty">
          <Diff className="h-14 w-14 text-slate-300 stroke-[1.2] mx-auto" />
          <div className="space-y-2">
            <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">No Comparison Performed</h4>
            <p className="text-xs text-slate-500 px-6 leading-relaxed">
              Select multiple historical health panel reports above and click "Run Lab Trend Comparison" to overlay biometric curves, analyze improvement profiles, and evaluate longitudinal records.
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
