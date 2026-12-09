/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Plus, 
  Trash2, 
  Send, 
  Sparkles, 
  FileText, 
  HelpCircle, 
  Search, 
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Download,
  AlertCircle,
  AlertTriangle
} from 'lucide-react';
import { ChatSession, Message, Report } from '../types.js';

interface ChatViewProps {
  reports: Report[];
  token: string | null;
}

// Lightweight custom Markdown-to-HTML formatter to render responses beautifully in React 19 without dependency mismatches
function renderMarkdown(text: string) {
  if (!text) return '';
  // Convert bullet points, strong bold text, lists, and line breaks
  let formatted = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Bold **text**
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  
  // Bullets
  formatted = formatted.replace(/^\s*-\s+(.*?)$/gm, '<li class="list-disc ml-5 mb-1">$1</li>');
  
  // Paragraphs / Breaks
  formatted = formatted.replace(/\n\n/g, '</p><p class="mb-3">');
  formatted = formatted.replace(/\n/g, '<br/>');

  return `<p class="mb-3">${formatted}</p>`;
}

export default function ChatView({ reports, token }: ChatViewProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatSearch, setChatSearch] = useState('');
  
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedReportIds, setSelectedReportIds] = useState<string[]>([]);
  const [showScopeDropdown, setShowScopeDropdown] = useState(false);
  
  const [openSourceId, setOpenSourceId] = useState<string | null>(null);
  const [deleteSessionConfirmId, setDeleteSessionConfirmId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const completedReports = reports.filter(r => r.status === 'completed');

  // Load chat sessions on mount
  useEffect(() => {
    fetchSessions();
  }, []);

  // Sync selected reports when completedReports list updates
  useEffect(() => {
    if (selectedReportIds.length === 0 && completedReports.length > 0) {
      setSelectedReportIds(completedReports.map(r => r.id));
    }
  }, [reports]);

  // Load messages when current session changes
  useEffect(() => {
    if (currentSession) {
      fetchMessages(currentSession.id);
    } else {
      setMessages([]);
    }
  }, [currentSession]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const fetchSessions = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/chats', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) return;
      const data = await response.json();
      if (data.chats) {
        setSessions(data.chats);
        if (data.chats.length > 0 && !currentSession) {
          setCurrentSession(data.chats[0]);
        }
      }
    } catch (e) {
      console.warn('Unable to load chat sessions', e);
    }
  };

  const fetchMessages = async (sessionId: string) => {
    if (!token) return;
    try {
      const response = await fetch(`/api/chats/${sessionId}/messages`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!response.ok) return;
      const data = await response.json();
      if (data.messages) {
        setMessages(data.messages);
      }
    } catch (e) {
      console.warn('Unable to load chat messages', e);
    }
  };

  const createSession = async (title: string = 'New AI Consultation'): Promise<ChatSession | null> => {
    if (!token) return null;
    try {
      const response = await fetch('/api/chats', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ title }),
      });
      const data = await response.json();
      if (response.ok && data.chat) {
        setSessions(prev => [data.chat, ...prev]);
        setCurrentSession(data.chat);
        return data.chat;
      }
    } catch (e) {
      console.warn('Unable to create chat session', e);
    }
    return null;
  };

  const deleteSession = async (id: string) => {
    try {
      const response = await fetch(`/api/chats/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        setSessions(prev => prev.filter(s => s.id !== id));
        if (currentSession?.id === id) {
          setCurrentSession(null);
        }
      }
    } catch (e) {
      console.warn('Unable to delete chat session', e);
    } finally {
      setDeleteSessionConfirmId(null);
    }
  };

  const handleSendMessage = async (textToSend: string, targetSession: ChatSession | null = currentSession) => {
    if (!textToSend.trim() || !targetSession || loading) return;

    setInputText('');
    setLoading(true);

    // Optimistically insert user message
    const tempUserMsg: Message = {
      id: Math.random().toString(),
      sessionId: targetSession.id,
      userId: '',
      sender: 'user',
      text: textToSend,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const response = await fetch(`/api/chats/${targetSession.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: textToSend,
          selectedReportIds: selectedReportIds,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'RAG response failed');
      }

      // Sync real chat messages
      fetchMessages(targetSession.id);
    } catch (err: any) {
      // Insert error message as AI placeholder
      const errorMsg: Message = {
        id: Math.random().toString(),
        sessionId: targetSession.id,
        userId: '',
        sender: 'ai',
        text: `Error: ${err.message || 'Could not fetch RAG analysis. Please try again.'}`,
        createdAt: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const selectSuggestedPrompt = async (prompt: string) => {
    if (!currentSession) {
      const created = await createSession('Quick Question');
      if (created) {
        handleSendMessage(prompt, created);
      }
    } else {
      handleSendMessage(prompt, currentSession);
    }
  };

  const exportChatHistory = () => {
    if (messages.length === 0) return;
    let exportText = `MediRAG AI Consultation History\n`;
    exportText += `Session Title: ${currentSession?.title || 'Chat'}\n`;
    exportText += `Export Date: ${new Date().toLocaleDateString()}\n`;
    exportText += `==========================================\n\n`;

    messages.forEach(m => {
      exportText += `[${m.sender === 'user' ? 'PATIENT' : 'AI CLINICIAN'}] - ${new Date(m.createdAt).toLocaleTimeString()}\n`;
      exportText += `${m.text}\n`;
      if (m.sources && m.sources.length > 0) {
        exportText += `Sources cited:\n`;
        m.sources.forEach(s => {
          exportText += `  - ${s.fileName} (Page ${s.pageNumber})\n`;
        });
      }
      exportText += `\n------------------------------------------\n\n`;
    });

    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MediRAG-Chat-${currentSession?.id.slice(0, 8)}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // Quick Chips
  const suggestedPills = [
    "What values are abnormal?",
    "Explain my report in plain English",
    "What does low hemoglobin mean?",
    "Which doctor should I consult?",
  ];

  // Toggle checklist
  const handleScopeToggle = (id: string) => {
    setSelectedReportIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Sessions filtered by sidebar search
  const filteredSessions = sessions.filter(s => 
    s.title.toLowerCase().includes(chatSearch.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-140px)]" id="chat-view-root">
      
      {/* Session Management Sidebar */}
      <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col justify-between overflow-hidden">
        <div>
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
            <button
              id="new-chat-btn"
              onClick={() => createSession(`Consultation ${sessions.length + 1}`)}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold cursor-pointer transition shadow-sm"
            >
              <Plus className="h-4 w-4" /> New AI Consultation
            </button>

            {/* Sidebar Chat Search */}
            <div className="relative">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search histories..."
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 text-xs rounded-md focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-50 dark:divide-slate-800/60 overflow-y-auto max-h-[450px]" id="sessions-list">
            {filteredSessions.length === 0 ? (
              <p className="text-xs text-slate-400 p-6 text-center">No consultations found.</p>
            ) : (
              filteredSessions.map((session) => {
                const isActive = currentSession?.id === session.id;
                return (
                  <div
                    key={session.id}
                    onClick={() => setCurrentSession(session)}
                    className={`p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-all ${
                      isActive 
                        ? 'bg-slate-50 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border-l-4 border-emerald-500 pl-2.5' 
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <MessageSquare className="h-4 w-4 text-slate-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate leading-tight">{session.title}</p>
                        <span className="text-[9px] text-slate-400 font-sans">{new Date(session.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteSessionConfirmId(session.id);
                      }}
                      className="p-1 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-400 hover:text-rose-500 rounded cursor-pointer"
                      title="Delete Session"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {currentSession && messages.length > 0 && (
          <div className="p-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={exportChatHistory}
              className="w-full flex items-center justify-center gap-2 py-2 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 border border-slate-250 dark:border-slate-700 rounded-lg text-xs font-semibold cursor-pointer transition"
            >
              <Download className="h-3.5 w-3.5" /> Export Chat Log
            </button>
          </div>
        )}
      </div>

      {/* Main Chat Conversation Space */}
      <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col h-full justify-between overflow-hidden">
        
        {/* Chat Header and Search scope selector */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/40 dark:bg-slate-800/20">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-sans">
              MediRAG Contextual Agent
            </span>
          </div>

          {/* RAG Knowledge scope selection dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowScopeDropdown(!showScopeDropdown)}
              className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-250 dark:border-slate-750 text-slate-750 dark:text-slate-200 rounded-lg text-xs font-semibold cursor-pointer hover:bg-slate-50 transition"
              id="scope-dropdown-trigger"
            >
              <FileText className="h-3.5 w-3.5 text-emerald-500" /> 
              RAG Scope ({selectedReportIds.length} of {completedReports.length})
              {showScopeDropdown ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {showScopeDropdown && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-3 z-30 space-y-2">
                <p className="text-[10px] uppercase tracking-wider font-mono text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800 pb-1.5">Configure Knowledge Index</p>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {completedReports.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No processed reports found.</p>
                  ) : (
                    completedReports.map((report) => (
                      <label key={report.id} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={selectedReportIds.includes(report.id)}
                          onChange={() => handleScopeToggle(report.id)}
                          className="accent-emerald-500"
                        />
                        <span className="truncate flex-1">{report.fileName}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Messages Scrolling Arena */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/20 dark:bg-slate-900" id="messages-arena">
          {messages.length === 0 && !loading ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-5 py-12">
              <Sparkles className="h-12 w-12 text-emerald-500 animate-pulse stroke-[1.5]" />
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-base">Retrieval-Augmented Medical Assistant</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Ask medical questions regarding your uploaded laboratory and imaging reports. The AI will cross-reference the vector database index and extract grounded answers.
                </p>
              </div>

              {/* Suggestions Chips */}
              <div className="grid grid-cols-2 gap-2.5 pt-3 w-full">
                {suggestedPills.map((pill, idx) => (
                  <button
                    key={idx}
                    onClick={() => selectSuggestedPrompt(pill)}
                    className="p-3 text-left bg-white dark:bg-slate-850 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/10 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/30 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-xl shadow-xs transition-all duration-250 cursor-pointer"
                  >
                    {pill}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div key={msg.id} className={`flex gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    
                    {/* Bot Avatar */}
                    {!isUser && (
                      <div className="h-8 w-8 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center shrink-0 shadow-xs">
                        <Sparkles className="h-4 w-4" />
                      </div>
                    )}

                    <div className="max-w-2xl space-y-1.5 min-w-0">
                      <div 
                        className={`p-4 rounded-2xl text-sm leading-relaxed border ${
                          isUser 
                            ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm' 
                            : 'bg-white dark:bg-slate-850 text-slate-900 dark:text-slate-100 border-slate-100 dark:border-slate-800'
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        ) : (
                          // Custom rendered markdown text
                          <div 
                            className="space-y-1.5"
                            dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.text) }} 
                          />
                        )}
                      </div>

                      {/* Display Sources for AI answers */}
                      {!isUser && msg.sources && msg.sources.length > 0 && (
                        <div className="bg-white dark:bg-slate-850 rounded-lg border border-slate-100 dark:border-slate-800 overflow-hidden text-xs">
                          <button
                            onClick={() => setOpenSourceId(openSourceId === msg.id ? null : msg.id)}
                            className="w-full flex items-center justify-between p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300 font-semibold cursor-pointer bg-slate-50 dark:bg-slate-800/40"
                          >
                            <span className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5 text-emerald-500" /> Grounding Sources Cited ({msg.sources.length})</span>
                            {openSourceId === msg.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                          
                          {openSourceId === msg.id && (
                            <div className="p-3 divide-y divide-slate-100 dark:divide-slate-800 space-y-2">
                              {msg.sources.map((src, idx) => (
                                <div key={idx} className="pt-2 first:pt-0 space-y-1.5">
                                  <div className="flex items-center justify-between text-[11px] font-mono uppercase text-slate-400 font-bold">
                                    <span>Source {idx+1}: {src.fileName}</span>
                                    <span>Page {src.pageNumber}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-800 p-2 rounded leading-relaxed">
                                    "{src.textSnippet}"
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* User Initials Avatar */}
                    {isUser && (
                      <div className="h-8 w-8 bg-slate-800 text-white rounded-full flex items-center justify-center shrink-0 font-bold text-xs border border-slate-700">
                        U
                      </div>
                    )}

                  </div>
                );
              })}

              {/* Generating response indicator */}
              {loading && (
                <div className="flex gap-4 justify-start">
                  <div className="h-8 w-8 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center shrink-0 animate-bounce">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="bg-white dark:bg-slate-850 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 flex items-center gap-3">
                    <span className="flex gap-1">
                      <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                    <span className="text-xs text-slate-500 font-sans">AI is performing similarity matching across RAG indexes...</span>
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Prompt Input Box Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          {selectedReportIds.length === 0 && completedReports.length > 0 && (
            <div className="flex items-center gap-2 p-2 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-semibold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              RAG Scope is empty! No reports are currently selected in your knowledge context. Toggle the "RAG Scope" dropdown above.
            </div>
          )}

          <div className="flex gap-2">
            <input
              id="chat-input"
              type="text"
              placeholder={currentSession ? "Ask a question about your medical files..." : "Select New AI Consultation to start..."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !loading) {
                  handleSendMessage(inputText);
                }
              }}
              disabled={!currentSession || loading}
              className="flex-1 px-4 py-3 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white placeholder-slate-400 text-sm rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 transition"
            />
            <button
              id="send-chat-btn"
              onClick={() => handleSendMessage(inputText)}
              disabled={!currentSession || loading || !inputText.trim()}
              className="px-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl flex items-center justify-center transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>

      </div>

      {/* Custom Chat Deletion Confirmation Modal */}
      {deleteSessionConfirmId && (
        <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-2 bg-rose-50 dark:bg-rose-950/40 rounded-full">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900 dark:text-white">Delete Chat History?</h4>
            </div>
            
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Are you sure you want to permanently delete <span className="font-semibold text-slate-800 dark:text-slate-200">"{sessions.find(s => s.id === deleteSessionConfirmId)?.title || 'this consultation'}"</span>? This will wipe out all messages and question history inside this session. This action cannot be undone.
            </p>
            
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteSessionConfirmId(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-250 text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteSession(deleteSessionConfirmId)}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
              >
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
