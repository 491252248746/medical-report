/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { DB } from './src/db/db.js';
import { GeminiService } from './src/lib/gemini.js';
import { createServer as createViteServer } from 'vite';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Set up larger limit for base64 file uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// --- AUTHENTICATION MIDDLEWARE ---
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized. Authorization header is missing or invalid.' });
  }

  const token = authHeader.split(' ')[1];
  if (!token || !token.startsWith('user-token-')) {
    return res.status(401).json({ error: 'Unauthorized. Invalid token.' });
  }

  const userId = token.replace('user-token-', '');
  const user = DB.getUserById(userId);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized. User session not found.' });
  }

  // Attach user object to request
  (req as any).user = user;
  next();
}

function adminOnly(req: express.Request, res: express.Response, next: express.NextFunction) {
  const user = (req as any).user;
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden. Admin privileges required.' });
  }
  next();
}

// --- API ROUTES ---

function sanitizeUser(user: any) {
  if (!user) return user;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

// 1. Authentication Endpoints
app.post('/api/auth/register', (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const existing = DB.getUserByEmail(email);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    const user = DB.createUser(name, email, password);
    const token = `user-token-${user.id}`;
    res.status(201).json({ user: sanitizeUser(user), token });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Registration failed.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = DB.getUserByEmail(email);
    if (!user || !DB.verifyPassword(password, user.passwordHash)) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const token = `user-token-${user.id}`;
    DB.log(user.id, 'user_login', `User logged in: ${user.name}`);
    res.json({ user: sanitizeUser(user), token });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Login failed.' });
  }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  const user = (req as any).user;
  res.json({ user: sanitizeUser(user) });
});

app.put('/api/auth/profile', authenticate, (req, res) => {
  try {
    const user = (req as any).user;
    const { name, password } = req.body;
    
    const updates: any = {};
    if (name) updates.name = name;
    if (password) {
      updates.passwordHash = DB.hashPassword(password);
    }

    const updatedUser = DB.updateUser(user.id, updates);
    res.json({ user: sanitizeUser(updatedUser) });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to update profile.' });
  }
});

// 2. Report Upload & Management
app.post('/api/reports/upload', authenticate, async (req, res) => {
  try {
    const user = (req as any).user;
    const { fileName, fileType, fileSize, base64 } = req.body;

    if (!fileName || !fileType || !base64) {
      return res.status(400).json({ error: 'Invalid file data. Filename, filetype, and base64 string are required.' });
    }

    // Check for duplicate filenames
    const existingReports = DB.getReports(user.id);
    const isDuplicate = existingReports.some(r => r.fileName === fileName && r.fileSize === fileSize);
    if (isDuplicate) {
      return res.status(400).json({ error: 'This report has already been uploaded.' });
    }

    // Create report entry with status 'processing'
    const report = DB.createReport(user.id, fileName, fileType, fileSize);

    // Run asynchronous processing (OCR, chunking, and embedding) in background to keep API responsive
    // Express can return the initial report and process in background
    res.status(202).json({ report });

    // Background Processing Task
    (async () => {
      try {
        const fileBuffer = Buffer.from(base64, 'base64');
        
        // 1. Run OCR (Gemini Multimodal text extraction)
        const extractedText = await GeminiService.performOCR(fileBuffer, fileType);
        
        // 2. Structural Analysis
        const analysis = await GeminiService.analyzeReport(extractedText);
        
        // 3. Generate logical chunks based on user's preference
        const settings = DB.getSettings(user.id);
        const chunks = GeminiService.chunkText(report.id, user.id, extractedText, settings.chunkSize);
        
        // 4. Generate embeddings for chunks
        const chunksWithEmbeddings = await Promise.all(
          chunks.map(async (chunk) => {
            const embedding = await GeminiService.generateEmbedding(chunk.text);
            return { ...chunk, embedding };
          })
        );

        // 5. Save chunks to database
        DB.saveReportChunks(chunksWithEmbeddings);

        // 6. Complete report status
        DB.updateReport(report.id, {
          rawText: extractedText,
          analysis,
          status: 'completed',
        });
        
        DB.log(user.id, 'report_processed', `Report "${fileName}" processed and RAG indexed successfully`);
      } catch (processingErr: any) {
        console.error('Background processing failed for report:', report.id, processingErr);
        DB.updateReport(report.id, {
          status: 'failed',
        });
        DB.log(user.id, 'report_failed', `Failed to process report "${fileName}": ${processingErr.message}`, 'error');
      }
    })();

  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Upload initialization failed.' });
  }
});

app.get('/api/reports', authenticate, (req, res) => {
  const user = (req as any).user;
  res.json({ reports: DB.getReports(user.id) });
});

app.get('/api/reports/:id', authenticate, (req, res) => {
  const user = (req as any).user;
  const report = DB.getReportById(req.params.id, user.id);
  if (!report) {
    return res.status(404).json({ error: 'Report not found.' });
  }
  res.json({ report });
});

app.put('/api/reports/:id/rename', authenticate, (req, res) => {
  try {
    const user = (req as any).user;
    const { fileName } = req.body;
    if (!fileName) {
      return res.status(400).json({ error: 'New file name is required.' });
    }

    const report = DB.getReportById(req.params.id, user.id);
    if (!report) {
      return res.status(404).json({ error: 'Report not found.' });
    }

    const updated = DB.updateReport(report.id, { fileName });
    DB.log(user.id, 'report_rename', `Renamed report to: ${fileName}`);
    res.json({ report: updated });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to rename report.' });
  }
});

app.delete('/api/reports/:id', authenticate, (req, res) => {
  try {
    const user = (req as any).user;
    DB.deleteReport(req.params.id, user.id);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to delete report.' });
  }
});

// Mock/Simulated download
app.get('/api/reports/:id/download', authenticate, (req, res) => {
  const user = (req as any).user;
  const report = DB.getReportById(req.params.id, user.id);
  if (!report) {
    return res.status(404).json({ error: 'Report not found.' });
  }
  
  res.setHeader('Content-disposition', `attachment; filename=${report.fileName}`);
  res.setHeader('Content-type', 'text/plain');
  res.write(`MEDICAL REPORT ANALYSIS SUMMARY\n`);
  res.write(`Filename: ${report.fileName}\n`);
  res.write(`Uploaded: ${report.uploadDate}\n`);
  res.write(`===================================\n\n`);
  res.write(`RAW TEXT EXTRACT:\n`);
  res.write(report.rawText || 'Processing text...');
  res.end();
});

// 3. RAG Q&A Chat Endpoints
app.get('/api/chats', authenticate, (req, res) => {
  const user = (req as any).user;
  res.json({ chats: DB.getChats(user.id) });
});

app.post('/api/chats', authenticate, (req, res) => {
  try {
    const user = (req as any).user;
    const { title } = req.body;
    const chat = DB.createChat(user.id, title || 'New AI Consultation');
    res.status(201).json({ chat });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to create chat.' });
  }
});

app.delete('/api/chats/:id', authenticate, (req, res) => {
  try {
    const user = (req as any).user;
    DB.deleteChat(req.params.id, user.id);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to delete chat.' });
  }
});

app.get('/api/chats/:id/messages', authenticate, (req, res) => {
  const user = (req as any).user;
  const chat = DB.getChatById(req.params.id, user.id);
  if (!chat) {
    return res.status(404).json({ error: 'Chat session not found.' });
  }
  res.json({ messages: DB.getMessages(chat.id, user.id) });
});

app.post('/api/chats/:id/messages', authenticate, async (req, res) => {
  try {
    const user = (req as any).user;
    const { text, selectedReportIds } = req.body;
    const sessionId = req.params.id;

    if (!text) {
      return res.status(400).json({ error: 'Message text is required.' });
    }

    const chat = DB.getChatById(sessionId, user.id);
    if (!chat) {
      return res.status(404).json({ error: 'Chat session not found.' });
    }

    // 1. Save user's question message
    const userMsg = DB.createMessage(sessionId, user.id, 'user', text);

    // 2. Fetch all completed reports or specifically selected reports
    const allReports = DB.getReports(user.id).filter(r => r.status === 'completed');
    const targetReportIds = selectedReportIds && selectedReportIds.length > 0 
      ? selectedReportIds 
      : allReports.map(r => r.id);

    const reportsToUse = allReports.filter(r => targetReportIds.includes(r.id));
    const reportMap = reportsToUse.map(r => ({ id: r.id, fileName: r.fileName }));

    // 3. Load report chunks
    const chunks = DB.getReportChunks(user.id, targetReportIds);

    // 4. Run RAG Pipeline (Find similarities, build prompt, call Gemini)
    const ragResult = await GeminiService.answerQuestionWithRAG(user.id, text, chunks, reportMap);

    // 5. Save AI's response message with sources
    const aiMsg = DB.createMessage(sessionId, user.id, 'ai', ragResult.answer, ragResult.sources);

    res.status(201).json({ userMessage: userMsg, aiMessage: aiMsg });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to process chat response.' });
  }
});

// 4. Report Comparison Dashboard
app.post('/api/reports/compare', authenticate, async (req, res) => {
  try {
    const user = (req as any).user;
    const { reportIds } = req.body;

    if (!reportIds || !Array.isArray(reportIds) || reportIds.length < 1) {
      return res.status(400).json({ error: 'At least one report ID must be selected to compare.' });
    }

    const allReports = DB.getReports(user.id);
    const reportsToCompare = allReports.filter(r => reportIds.includes(r.id) && r.status === 'completed' && r.analysis);

    if (reportsToCompare.length === 0) {
      return res.status(400).json({ error: 'None of the selected reports are completed or have analysis data available.' });
    }

    // Perform analysis comparison
    const compareResult = await GeminiService.compareReports(reportsToCompare as any);
    res.json({ comparison: compareResult });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to compare reports.' });
  }
});

// 5. Settings Endpoints
app.get('/api/settings', authenticate, (req, res) => {
  const user = (req as any).user;
  res.json({ settings: DB.getSettings(user.id) });
});

app.put('/api/settings', authenticate, (req, res) => {
  try {
    const user = (req as any).user;
    const { theme, chunkSize, language } = req.body;
    const updated = DB.updateSettings(user.id, { theme, chunkSize, language });
    res.json({ settings: updated });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to save settings.' });
  }
});

// 6. Global Search
app.get('/api/search', authenticate, (req, res) => {
  const user = (req as any).user;
  const q = (req.query.q as string || '').toLowerCase();

  const reports = DB.getReports(user.id);
  const chats = DB.getChats(user.id);

  const matchedReports = reports.filter(r => 
    r.fileName.toLowerCase().includes(q) ||
    r.rawText.toLowerCase().includes(q) ||
    (r.analysis?.diagnosis && r.analysis.diagnosis.toLowerCase().includes(q))
  );

  const matchedChats: any[] = [];
  chats.forEach(chat => {
    const msgs = DB.getMessages(chat.id, user.id);
    const matchedMsgs = msgs.filter(m => m.text.toLowerCase().includes(q));
    if (matchedMsgs.length > 0 || chat.title.toLowerCase().includes(q)) {
      matchedChats.push({
        chat,
        matchedMessages: matchedMsgs,
      });
    }
  });

  res.json({
    reports: matchedReports.map(r => ({ id: r.id, fileName: r.fileName, uploadDate: r.uploadDate, status: r.status })),
    chats: matchedChats,
  });
});

// 7. Admin Panel Endpoints
app.get('/api/admin/stats', authenticate, adminOnly, (req, res) => {
  const users = DB.getUsers();
  const reports = DB.getAllReportsAdmin();
  const logs = DB.getLogs();

  // Storage usage simulation (assuming avg 100KB per report)
  const totalReportsCount = reports.length;
  const simulatedStorageBytes = reports.reduce((acc, r) => acc + (r.fileSize || 50000), 0);
  
  // AI usage: count logs matching AI actions or RAG queries
  const aiQueriesCount = logs.filter(l => l.action === 'chat_create' || l.action === 'report_processed').length;

  res.json({
    totalUsers: users.length,
    totalReports: totalReportsCount,
    storageUsedBytes: simulatedStorageBytes,
    activeUsers: users.filter(u => new Date(u.createdAt).getTime() > Date.now() - 30 * 24 * 3600 * 1000).length,
    aiUsageCount: aiQueriesCount,
  });
});

app.get('/api/admin/users', authenticate, adminOnly, (req, res) => {
  const users = DB.getUsers().map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt }));
  res.json({ users });
});

app.delete('/api/admin/users/:id', authenticate, adminOnly, (req, res) => {
  try {
    const db = (DB as any).read();
    const index = db.users.findIndex((u: any) => u.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'User not found.' });
    }
    const userToDelete = db.users[index];
    if (userToDelete.role === 'admin') {
      return res.status(400).json({ error: 'Cannot delete an administrator account.' });
    }
    
    db.users.splice(index, 1);
    // Delete their associated items too
    db.reports = db.reports.filter((r: any) => r.userId !== req.params.id);
    db.reportChunks = db.reportChunks.filter((c: any) => c.userId !== req.params.id);
    db.chats = db.chats.filter((c: any) => c.userId !== req.params.id);
    db.messages = db.messages.filter((m: any) => m.userId !== req.params.id);
    db.settings = db.settings.filter((s: any) => s.userId !== req.params.id);

    (DB as any).write(db);
    DB.log((req as any).user.id, 'admin_delete_user', `Admin deleted user account: ${userToDelete.email}`);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'Failed to delete user.' });
  }
});

app.get('/api/admin/logs', authenticate, adminOnly, (req, res) => {
  res.json({ logs: DB.getLogs() });
});


// --- INTEGRATING VITE DEV SERVER OR STATIC SERVING IN PRODUCTION ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Open dev workspace to see live iframe.`);
  });
}

startServer();
