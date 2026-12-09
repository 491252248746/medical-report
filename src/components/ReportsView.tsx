/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Search, 
  Trash2, 
  Edit2, 
  Download, 
  Eye, 
  Check, 
  X, 
  AlertTriangle, 
  ChevronRight, 
  Clock, 
  Stethoscope, 
  FileCode,
  CheckCircle,
  HelpCircle,
  XCircle
} from 'lucide-react';
import { Report } from '../types.js';

interface ReportsViewProps {
  reports: Report[];
  fetchReports: () => void;
  token: string | null;
}

export default function ReportsView({ reports, fetchReports, token }: ReportsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [activeAnalysisTab, setActiveAnalysisTab] = useState<'summary' | 'labs' | 'notes' | 'raw'>('summary');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- UPLOAD FUNCTIONALITY ---
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = async (file: File) => {
    setUploadError(null);
    setUploadProgress(10);

    // File Validation
    const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Invalid file type. Only PDF, PNG, and JPG files are supported.');
      setUploadProgress(null);
      return;
    }

    if (file.size > 15 * 1024 * 1024) { // 15MB limit
      setUploadError('File size exceeds the 15MB limit.');
      setUploadProgress(null);
      return;
    }

    try {
      setUploadProgress(30);
      // Convert to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        try {
          const base64String = (reader.result as string).split(',')[1];
          setUploadProgress(60);

          const response = await fetch('/api/reports/upload', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              fileName: file.name,
              fileType: file.type,
              fileSize: file.size,
              base64: base64String,
            }),
          });

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || 'Failed to upload report');
          }

          setUploadProgress(100);
          setTimeout(() => {
            setUploadProgress(null);
            fetchReports();
          }, 800);
        } catch (err: any) {
          setUploadError(err.message || 'File processing failed.');
          setUploadProgress(null);
        }
      };
      reader.onerror = () => {
        setUploadError('Failed to read the selected file.');
        setUploadProgress(null);
      };
    } catch (err: any) {
      setUploadError('FileReader failed to compile binary data.');
      setUploadProgress(null);
    }
  };

  // --- EDIT & DELETE ACTIONS ---
  const startRename = (report: Report) => {
    setEditingId(report.id);
    setEditName(report.fileName);
  };

  const saveRename = async (id: string) => {
    try {
      const response = await fetch(`/api/reports/${id}/rename`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ fileName: editName }),
      });
      if (response.ok) {
        setEditingId(null);
        fetchReports();
        if (selectedReport?.id === id) {
          setSelectedReport(prev => prev ? { ...prev, fileName: editName } : null);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteReport = async (id: string) => {
    try {
      const response = await fetch(`/api/reports/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        if (selectedReport?.id === id) setSelectedReport(null);
        fetchReports();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeleteConfirmId(null);
    }
  };

  const downloadReport = (id: string, name: string) => {
    fetch(`/api/reports/${id}/download`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    })
    .then(response => {
      if (!response.ok) throw new Error('Failed to download report');
      return response.blob();
    })
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name.endsWith('.txt') ? name : name + '.txt';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    })
    .catch(err => console.warn('Report download failed', err));
  };

  // Filter reports list based on search
  const filteredReports = reports.filter(r => 
    r.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (r.analysis?.diagnosis && r.analysis.diagnosis.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="reports-view-root">
      {/* Column 1 & 2: Reports List & Upload Panel */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Upload Panel */}
        <div 
          className={`bg-white dark:bg-slate-900 border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 relative overflow-hidden ${
            dragActive 
              ? 'border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/10' 
              : 'border-slate-300 dark:border-slate-800 bg-white'
          }`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          id="drop-zone"
        >
          {uploadProgress !== null ? (
            <div className="space-y-4 py-4" id="upload-progress-container">
              <Clock className="h-10 w-10 text-emerald-500 animate-spin mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Uploading & Analyzing report...</p>
                <p className="text-xs text-slate-500">Gemini is reading, running OCR, chunking, and embedding vectors.</p>
              </div>
              <div className="w-64 bg-slate-100 dark:bg-slate-800 h-2 rounded-full mx-auto overflow-hidden">
                <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          ) : (
            <div className="space-y-4" id="upload-prompt">
              <div className="h-12 w-12 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <Upload className="h-6 w-6 stroke-[2]" />
              </div>
              <div>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="text-sm font-semibold text-emerald-600 hover:text-emerald-500 cursor-pointer focus:outline-none"
                >
                  Choose a file
                </button>
                <span className="text-sm text-slate-500"> or drag and drop here</span>
                <p className="text-xs text-slate-400 mt-1.5">PDF, PNG, JPG, or JPEG (Max 15MB)</p>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileInput} 
                className="hidden" 
                accept=".pdf,.png,.jpg,.jpeg" 
              />
            </div>
          )}

          {uploadError && (
            <div className="mt-4 flex items-center justify-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-semibold" id="upload-error">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {uploadError}
            </div>
          )}
        </div>

        {/* Reports Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
            <h3 className="font-sans font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-500" /> My Diagnostic Archives
            </h3>
            
            {/* Search filter */}
            <div className="relative">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="search-reports-input"
                type="text"
                placeholder="Search report titles or clinical diagnoses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white placeholder-slate-400 text-sm rounded-lg focus:outline-none focus:border-emerald-500 transition"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800" id="reports-list">
            {filteredReports.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-sm">
                No report records found matching search queries.
              </div>
            ) : (
              filteredReports.map((report) => (
                <div 
                  key={report.id} 
                  className={`p-5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all ${
                    selectedReport?.id === report.id ? 'bg-slate-50 dark:bg-slate-800/60 border-l-4 border-emerald-500 pl-4' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 overflow-hidden min-w-0 flex-1">
                    <div className={`p-2 rounded-lg shrink-0 ${
                      report.status === 'completed' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600' :
                      report.status === 'processing' ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 animate-pulse' :
                      'bg-rose-50 dark:bg-rose-950/40 text-rose-600'
                    }`}>
                      <FileText className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 space-y-1 flex-1">
                      {editingId === report.id ? (
                        <div className="flex items-center gap-2 max-w-md">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="bg-white dark:bg-slate-850 border border-slate-300 dark:border-slate-800 rounded px-2 py-0.5 text-sm text-slate-900 dark:text-white focus:outline-none w-full"
                          />
                          <button onClick={() => saveRename(report.id)} className="text-emerald-500 hover:text-emerald-400 cursor-pointer p-1"><Check className="h-4 w-4" /></button>
                          <button onClick={() => setEditingId(null)} className="text-slate-400 hover:text-slate-300 cursor-pointer p-1"><X className="h-4 w-4" /></button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-slate-950 dark:text-white text-sm truncate">{report.fileName}</h4>
                          {report.status === 'completed' && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
                              Completed
                            </span>
                          )}
                          {report.status === 'processing' && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30 animate-pulse">
                              Processing
                            </span>
                          )}
                          {report.status === 'failed' && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30">
                              Failed
                            </span>
                          )}
                        </div>
                      )}
                      
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-sans">
                        <span>{new Date(report.uploadDate).toLocaleDateString()}</span>
                        <span>{((report.fileSize || 0)/1024).toFixed(0)} KB</span>
                        {report.analysis?.patientInfo?.age && (
                          <span>Patient: {report.analysis.patientInfo.name || 'John Doe'} ({report.analysis.patientInfo.age}yo)</span>
                        )}
                      </div>
                      {report.status === 'completed' && report.analysis?.diagnosis && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400 truncate mt-1">
                          <strong className="font-semibold">Diagnosis:</strong> {report.analysis.diagnosis}
                        </p>
                      )}
                      {report.status === 'failed' && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1 mt-1">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>Processing failed. Please check file readability or try re-uploading.</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    {report.status === 'completed' && (
                      <button
                        onClick={() => setSelectedReport(report)}
                        className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg cursor-pointer"
                        title="View Report Analysis"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => startRename(report)}
                      className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg cursor-pointer"
                      title="Rename Report"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => downloadReport(report.id, report.fileName)}
                      className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg cursor-pointer"
                      title="Download Text Summary"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(report.id)}
                      className="p-2 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 rounded-lg cursor-pointer"
                      title="Delete Report"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Column 3: Analysis Details Drawer Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between overflow-hidden min-h-[500px]">
        {selectedReport ? (
          <div className="flex flex-col h-full">
            {/* Analysis Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start gap-4 bg-slate-50/50 dark:bg-slate-800/20">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-500 font-bold">Diagnostic Insight</span>
                <h3 className="font-sans font-bold text-slate-900 dark:text-white leading-tight truncate max-w-[200px]" title={selectedReport.fileName}>
                  {selectedReport.fileName}
                </h3>
                <p className="text-[10px] text-slate-400">Analyzed on {new Date(selectedReport.uploadDate).toLocaleDateString()}</p>
              </div>
              <button 
                onClick={() => setSelectedReport(null)}
                className="text-slate-400 hover:text-slate-500 dark:hover:text-slate-300 p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sub Tabs Navigation */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-800/10 text-xs font-semibold">
              <button 
                onClick={() => setActiveAnalysisTab('summary')}
                className={`flex-1 py-3 text-center border-b-2 cursor-pointer ${activeAnalysisTab === 'summary' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                Summaries
              </button>
              <button 
                onClick={() => setActiveAnalysisTab('labs')}
                className={`flex-1 py-3 text-center border-b-2 cursor-pointer ${activeAnalysisTab === 'labs' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                Lab Results
              </button>
              <button 
                onClick={() => setActiveAnalysisTab('notes')}
                className={`flex-1 py-3 text-center border-b-2 cursor-pointer ${activeAnalysisTab === 'notes' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                Directives
              </button>
              <button 
                onClick={() => setActiveAnalysisTab('raw')}
                className={`flex-1 py-3 text-center border-b-2 cursor-pointer ${activeAnalysisTab === 'raw' ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
              >
                Raw Text
              </button>
            </div>

            {/* Analysis Content Body */}
            <div className="p-6 flex-1 overflow-y-auto max-h-[600px] space-y-6">
              
              {/* TAB 1: SUMMARY DETAILS */}
              {activeAnalysisTab === 'summary' && selectedReport.analysis && (
                <div className="space-y-6" id="analysis-summary-tab">
                  <div className="bg-emerald-500/5 p-4 border border-emerald-500/10 rounded-lg space-y-1">
                    <h5 className="text-[11px] font-mono uppercase tracking-wider text-emerald-500 font-bold">Simple Assessment</h5>
                    <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed italic">
                      "{selectedReport.analysis.simpleSummary}"
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h5 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">Patient-Friendly Translation</h5>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-850 p-4 rounded-lg">
                      {selectedReport.analysis.patientFriendlySummary}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h5 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">Technical Clinical Summary</h5>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedReport.analysis.detailedSummary}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <h5 className="text-[11px] font-mono uppercase tracking-wider text-indigo-500 font-bold flex items-center gap-1.5">
                      <Stethoscope className="h-4 w-4" /> Target Specialists to Consult
                    </h5>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedReport.analysis.specialists.map((spec, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 text-xs font-semibold rounded-md border border-indigo-100 dark:border-indigo-900/30">
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: LABORATORY VALUES MATRIX */}
              {activeAnalysisTab === 'labs' && selectedReport.analysis && (
                <div className="space-y-5" id="analysis-labs-tab">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider font-mono">Detailed Measurements</h4>
                  
                  <div className="space-y-3">
                    {selectedReport.analysis.labResults.map((item, idx) => (
                      <div 
                        key={idx} 
                        className={`p-4 rounded-xl border transition-all ${
                          item.status === 'normal' 
                            ? 'bg-slate-50/50 dark:bg-slate-800/10 border-slate-100 dark:border-slate-800' 
                            : item.status === 'critical'
                            ? 'bg-rose-500/5 dark:bg-rose-950/10 border-rose-100 dark:border-rose-900/20'
                            : 'bg-amber-500/5 dark:bg-amber-950/10 border-amber-100 dark:border-amber-900/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-2">
                          <span className="font-semibold text-slate-900 dark:text-white text-sm">{item.name}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-600 dark:text-slate-400 font-mono text-sm font-bold">
                              {item.value} <span className="text-xs font-normal text-slate-400">{item.unit}</span>
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                              item.status === 'normal' 
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border-emerald-100' 
                                : item.status === 'critical'
                                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 border-rose-100'
                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-500 border-amber-100'
                            }`}>
                              {item.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs space-y-1.5 font-sans">
                          <p className="text-slate-400">Reference: <span className="font-mono text-slate-600 dark:text-slate-300">{item.referenceRange}</span></p>
                          <p className="text-slate-600 dark:text-slate-400 italic">"{item.explanation}"</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: CLINICAL DIRECTIVES */}
              {activeAnalysisTab === 'notes' && selectedReport.analysis && (
                <div className="space-y-6" id="analysis-notes-tab">
                  {selectedReport.analysis.prescription && (
                    <div className="space-y-2">
                      <h5 className="text-[11px] font-mono uppercase tracking-wider text-rose-500 font-bold flex items-center gap-1.5">
                        <FileCode className="h-4 w-4" /> Prescription Directives
                      </h5>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-rose-500/5 dark:bg-rose-950/10 p-4 border border-rose-500/10 rounded-lg italic">
                        "{selectedReport.analysis.prescription}"
                      </p>
                    </div>
                  )}

                  {selectedReport.analysis.doctorNotes && (
                    <div className="space-y-2">
                      <h5 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">Doctor Impressions</h5>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-850 p-4 rounded-lg">
                        {selectedReport.analysis.doctorNotes}
                      </p>
                    </div>
                  )}

                  {selectedReport.analysis.recommendations && (
                    <div className="space-y-2">
                      <h5 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">Recommendations & Advisories</h5>
                      <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                        {selectedReport.analysis.recommendations}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: RAW TEXT EXTRACT */}
              {activeAnalysisTab === 'raw' && (
                <div className="space-y-3" id="analysis-raw-tab">
                  <h5 className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">OCR Extracted Data</h5>
                  <pre className="text-xs bg-slate-50 dark:bg-slate-850 text-slate-600 dark:text-slate-400 p-4 rounded-lg overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[400px] border border-slate-100 dark:border-slate-800">
                    {selectedReport.rawText || 'Text extraction empty.'}
                  </pre>
                </div>
              )}

            </div>

            {/* Analysis Footer */}
            <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex gap-3 bg-slate-50/30 dark:bg-slate-800/10">
              <button 
                onClick={() => downloadReport(selectedReport.id, selectedReport.fileName)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                <Download className="h-4 w-4" /> Export Summary
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-12 py-24 my-auto space-y-4 text-slate-400">
            <Eye className="h-16 w-16 text-slate-300 stroke-[1.2]" />
            <div className="space-y-1">
              <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">No Report Selected</h4>
              <p className="text-xs text-slate-500 px-6 leading-relaxed">
                Click the preview eye icon (<Eye className="h-3 w-3 inline" />) next to any completed report in the diagnostic archive list to view its complete RAG analysis.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Custom Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-2 bg-rose-50 dark:bg-rose-950/40 rounded-full">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white">Delete Diagnostic Report?</h4>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Are you absolutely sure you want to delete <span className="font-semibold text-slate-800 dark:text-slate-200">"{reports.find(r => r.id === deleteConfirmId)?.fileName}"</span>? This will permanently remove the record and all its associated AI search index embeddings. This action cannot be undone.
            </p>
            
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteReport(deleteConfirmId)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
