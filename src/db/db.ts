/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { User, Report, ReportChunk, ChatSession, Message, AppSettings, SystemLog } from '../types.js';

const DATA_FILE = path.join(process.cwd(), 'data-store.json');

interface Schema {
  users: User[];
  reports: Report[];
  reportChunks: ReportChunk[];
  chats: ChatSession[];
  messages: Message[];
  settings: AppSettings[];
  logs: SystemLog[];
}

const DEFAULT_SCHEMA: Schema = {
  users: [],
  reports: [],
  reportChunks: [],
  chats: [],
  messages: [],
  settings: [],
  logs: [],
};

// Ensure database file exists
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_SCHEMA, null, 2), 'utf8');
}

export class DB {
  private static read(): Schema {
    try {
      if (!fs.existsSync(DATA_FILE)) {
        return DEFAULT_SCHEMA;
      }
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(raw);
    } catch (e) {
      console.error('Failed to read database, resetting', e);
      return DEFAULT_SCHEMA;
    }
  }

  private static write(data: Schema): void {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (e) {
      console.error('Failed to write database', e);
    }
  }

  // Password Utility using standard Node.js pbkdf2
  public static hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
  }

  public static verifyPassword(password: string, storedHash: string): boolean {
    const [salt, hash] = storedHash.split(':');
    if (!salt || !hash) return false;
    const verifyHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return hash === verifyHash;
  }

  // --- LOGGING ---
  public static log(userId: string | undefined, action: string, details: string, type: 'info' | 'warning' | 'error' = 'info'): void {
    const db = this.read();
    const newLog: SystemLog = {
      id: crypto.randomUUID(),
      userId,
      action,
      details,
      timestamp: new Date().toISOString(),
      type,
    };
    db.logs.unshift(newLog); // Keep latest logs at front
    if (db.logs.length > 500) {
      db.logs = db.logs.slice(0, 500); // Caps logs size
    }
    this.write(db);
  }

  public static getLogs(): SystemLog[] {
    return this.read().logs;
  }

  // --- USERS ---
  public static getUsers(): User[] {
    return this.read().users;
  }

  public static getUserByEmail(email: string): User | undefined {
    return this.read().users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public static getUserById(id: string): User | undefined {
    return this.read().users.find(u => u.id === id);
  }

  public static createUser(name: string, email: string, passwordPlain: string, role: 'user' | 'admin' = 'user'): User {
    const db = this.read();
    const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('User already exists');
    }

    const newUser: User = {
      id: crypto.randomUUID(),
      name,
      email: email.toLowerCase(),
      passwordHash: this.hashPassword(passwordPlain),
      role,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    
    // Create default settings for user
    const defaultSettings: AppSettings = {
      userId: newUser.id,
      theme: 'light',
      chunkSize: 512,
      language: 'en',
    };
    db.settings.push(defaultSettings);

    this.write(db);
    this.log(newUser.id, 'user_register', `User ${name} registered successfully`);
    return newUser;
  }

  public static updateUser(id: string, updates: Partial<Pick<User, 'name' | 'passwordHash'>>): User {
    const db = this.read();
    const index = db.users.findIndex(u => u.id === id);
    if (index === -1) {
      throw new Error('User not found');
    }
    db.users[index] = { ...db.users[index], ...updates };
    this.write(db);
    this.log(id, 'user_update', `User updated profile information`);
    return db.users[index];
  }

  // --- REPORTS ---
  public static getReports(userId: string): Report[] {
    return this.read().reports.filter(r => r.userId === userId);
  }

  public static getAllReportsAdmin(): Report[] {
    return this.read().reports;
  }

  public static getReportById(id: string, userId?: string): Report | undefined {
    const reports = this.read().reports;
    return reports.find(r => r.id === id && (!userId || r.userId === userId));
  }

  public static createReport(userId: string, fileName: string, fileType: string, fileSize: number, rawText: string = ''): Report {
    const db = this.read();
    const newReport: Report = {
      id: crypto.randomUUID(),
      userId,
      fileName,
      fileType,
      fileSize,
      uploadDate: new Date().toISOString(),
      rawText,
      status: 'processing',
    };
    db.reports.push(newReport);
    this.write(db);
    this.log(userId, 'report_upload', `Uploaded file: ${fileName} (${fileSize} bytes)`);
    return newReport;
  }

  public static updateReport(id: string, updates: Partial<Omit<Report, 'id' | 'userId'>>): Report {
    const db = this.read();
    const index = db.reports.findIndex(r => r.id === id);
    if (index === -1) {
      throw new Error('Report not found');
    }
    db.reports[index] = { ...db.reports[index], ...updates };
    this.write(db);
    return db.reports[index];
  }

  public static deleteReport(id: string, userId: string): void {
    const db = this.read();
    const index = db.reports.findIndex(r => r.id === id && r.userId === userId);
    if (index === -1) {
      throw new Error('Report not found');
    }
    const report = db.reports[index];
    db.reports.splice(index, 1);
    
    // Clean up chunks as well
    db.reportChunks = db.reportChunks.filter(c => c.reportId !== id);

    this.write(db);
    this.log(userId, 'report_delete', `Deleted file: ${report.fileName}`);
  }

  // --- REPORT CHUNKS ---
  public static getReportChunks(userId: string, reportIds?: string[]): ReportChunk[] {
    let chunks = this.read().reportChunks.filter(c => c.userId === userId);
    if (reportIds && reportIds.length > 0) {
      chunks = chunks.filter(c => reportIds.includes(c.reportId));
    }
    return chunks;
  }

  public static saveReportChunks(chunks: ReportChunk[]): void {
    const db = this.read();
    // Filter out old chunks for these reportIds to avoid duplication
    const reportIds = Array.from(new Set(chunks.map(c => c.reportId)));
    db.reportChunks = db.reportChunks.filter(c => !reportIds.includes(c.reportId));
    
    db.reportChunks.push(...chunks);
    this.write(db);
  }

  // --- CHATS & MESSAGES ---
  public static getChats(userId: string): ChatSession[] {
    return this.read().chats.filter(c => c.userId === userId);
  }

  public static getChatById(id: string, userId: string): ChatSession | undefined {
    return this.read().chats.find(c => c.id === id && c.userId === userId);
  }

  public static createChat(userId: string, title: string): ChatSession {
    const db = this.read();
    const newChat: ChatSession = {
      id: crypto.randomUUID(),
      userId,
      title,
      createdAt: new Date().toISOString(),
    };
    db.chats.push(newChat);
    this.write(db);
    this.log(userId, 'chat_create', `Created chat session: ${title}`);
    return newChat;
  }

  public static deleteChat(id: string, userId: string): void {
    const db = this.read();
    db.chats = db.chats.filter(c => !(c.id === id && c.userId === userId));
    db.messages = db.messages.filter(m => !(m.sessionId === id && m.userId === userId));
    this.write(db);
    this.log(userId, 'chat_delete', `Deleted chat session`);
  }

  public static getMessages(sessionId: string, userId: string): Message[] {
    return this.read().messages.filter(m => m.sessionId === sessionId && m.userId === userId);
  }

  public static createMessage(sessionId: string, userId: string, sender: 'user' | 'ai', text: string, sources?: Message['sources']): Message {
    const db = this.read();
    const newMessage: Message = {
      id: crypto.randomUUID(),
      sessionId,
      userId,
      sender,
      text,
      createdAt: new Date().toISOString(),
      sources,
    };
    db.messages.push(newMessage);
    this.write(db);
    return newMessage;
  }

  // --- SETTINGS ---
  public static getSettings(userId: string): AppSettings {
    const db = this.read();
    let settings = db.settings.find(s => s.userId === userId);
    if (!settings) {
      settings = {
        userId,
        theme: 'light',
        chunkSize: 512,
        language: 'en',
      };
      db.settings.push(settings);
      this.write(db);
    }
    return settings;
  }

  public static updateSettings(userId: string, updates: Partial<Omit<AppSettings, 'userId'>>): AppSettings {
    const db = this.read();
    const index = db.settings.findIndex(s => s.userId === userId);
    if (index === -1) {
      const newSettings: AppSettings = {
        userId,
        theme: updates.theme || 'light',
        chunkSize: updates.chunkSize || 512,
        language: updates.language || 'en',
      };
      db.settings.push(newSettings);
      this.write(db);
      return newSettings;
    } else {
      db.settings[index] = { ...db.settings[index], ...updates };
      this.write(db);
      return db.settings[index];
    }
  }
}
