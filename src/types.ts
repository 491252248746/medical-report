/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface Report {
  id: string;
  userId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadDate: string;
  rawText: string;
  status: 'processing' | 'completed' | 'failed';
  analysis?: ReportAnalysis;
}

export interface LabValue {
  name: string;
  value: number;
  unit: string;
  referenceRange: string;
  status: 'normal' | 'abnormal' | 'critical';
  explanation: string;
}

export interface ReportAnalysis {
  patientInfo: {
    name?: string;
    age?: string;
    gender?: string;
    date?: string;
  };
  diagnosis: string;
  labResults: LabValue[];
  prescription: string;
  doctorNotes: string;
  recommendations: string;
  specialists: string[];
  simpleSummary: string;
  detailedSummary: string;
  patientFriendlySummary: string;
}

export interface ReportChunk {
  id: string;
  reportId: string;
  userId: string;
  pageNumber: number;
  chunkNumber: number;
  text: string;
  embedding?: number[];
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
}

export interface Message {
  id: string;
  sessionId: string;
  userId: string;
  sender: 'user' | 'ai';
  text: string;
  createdAt: string;
  sources?: { reportId: string; fileName: string; pageNumber: number; textSnippet: string }[];
}

export interface AppSettings {
  userId: string;
  theme: 'light' | 'dark';
  chunkSize: 256 | 512 | 1024;
  language: string;
}

export interface SystemLog {
  id: string;
  userId?: string;
  action: string;
  details: string;
  timestamp: string;
  type: 'info' | 'warning' | 'error';
}

export interface CompareResult {
  reports: { id: string; fileName: string; date: string }[];
  trends: {
    parameter: string;
    unit: string;
    values: { reportId: string; reportName: string; date: string; value: number; status: 'normal' | 'abnormal' | 'critical' }[];
  }[];
  improvementSummary: string;
  declineSummary: string;
  generalNotes: string;
}
