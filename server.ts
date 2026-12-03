import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  ChatMessage,
  HubSnapshot,
  HubUser,
  IdeaBias,
  RoomInvite,
  RoomVisibility,
  ScheduledMeeting,
  SharedFileAttachment,
  SharedTradeIdea,
  TradingRoom,
} from './src/types/hub.ts';
import {
  extractAiError,
  generateSimGuideFeedback,
  streamAiChat,
  type AiChatTurn,
  type AiWorkspaceContext,
  type SimGuideInput,
} from './server/ai.ts';

interface StoredFileMeta {
  id: string;
  storedName: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  isImage: boolean;
  uploadedBy: string;
  createdAt: string;
}

interface PersistedHubData {
  users: Record<string, HubUser>;
  rooms: TradingRoom[];
  meetings: ScheduledMeeting[];
  directMessages: Record<string, ChatMessage[]>;
  invites: RoomInvite[];
  files: Record<string, StoredFileMeta>;
}

const PORT =
  process.env.NGINX_PORT && process.env.PORT === process.env.NGINX_PORT
    ? Number(process.env.DEFAULT_APP_PORT || 3000)
    : Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'hiverland-hub-v2.json');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB max per file

if (!DATA_FILE.startsWith(DATA_DIR + path.sep) || !UPLOADS_DIR.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid storage path configuration');
}

const ALLOWED_EXTENSIONS: Record<string, { mime: string; isImage: boolean }> = {
  '.png': { mime: 'image/png', isImage: true },
  '.jpg': { mime: 'image/jpeg', isImage: true },
  '.jpeg': { mime: 'image/jpeg', isImage: true },
  '.webp': { mime: 'image/webp', isImage: true },
  '.gif': { mime: 'image/gif', isImage: true },
  '.pdf': { mime: 'application/pdf', isImage: false },
  '.csv': { mime: 'text/csv; charset=utf-8', isImage: false },
  '.txt': { mime: 'text/plain; charset=utf-8', isImage: false },
  '.md': { mime: 'text/markdown; charset=utf-8', isImage: false },
  '.json': { mime: 'application/json; charset=utf-8', isImage: false },
  '.xlsx': { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', isImage: false },
  '.xls': { mime: 'application/vnd.ms-excel', isImage: false },
  '.docx': { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', isImage: false },
  '.doc': { mime: 'application/msword', isImage: false },
  '.zip': { mime: 'application/zip', isImage: false },
};

export function makeDmThreadId(userA: string, userB: string): string {
  const [a, b] = [userA.toUpperCase(), userB.toUpperCase()].sort();
  return `dm:${a}:${b}`;
}

function createSeedData(): PersistedHubData {
  const now = new Date().toISOString();
  const founderId = 'HV-SHARIF';
  const teamId = 'HV-TEAM01';

  const users: Record<string, HubUser> = {
    [founderId]: {
      userId: founderId,
      handle: 'Ndugga Sharif',
      joinedAt: now,
    },
    [teamId]: {
      userId: teamId,
      handle: 'Hiverland Team',
      joinedAt: now,
    },
  };

  const rooms: TradingRoom[] = [
    {
      id: 'room-alpha',
      code: 'RM-ALPHA',
      name: 'Global Lounge',
      topic: 'Open text chat, trade setups, and online file sharing for traders.',
      hostId: founderId,
      hostHandle: 'Ndugga Sharif',
      visibility: 'public',
      allowedUserIds: [],
      createdAt: now,
      messages: [
        {
          id: 'msg-seed-1',
          threadType: 'room',
          threadId: 'room-alpha',
          senderId: founderId,
          senderHandle: 'Ndugga Sharif',
          text: 'Welcome to Hiverland! Copy your Invite ID to message other traders, attach charts or spreadsheets online, and collaborate across multiple rooms.',
          reactions: {},
          createdAt: now,
        },
        {
          id: 'msg-seed-2',
          threadType: 'room',
          threadId: 'room-alpha',
          senderId: teamId,
          senderHandle: 'Hiverland Team',
          text: 'London–NY overlap study idea ready below — attach chart PNGs, PDFs, or CSV logs using the paperclip button.',
          idea: {
            instrument: 'EUR/USD',
            bias: 'Long',
            entryPrice: '1.0840',
            stopLoss: '1.0820',
            targetPrice: '1.0890',
            timeframe: '1H',
            rationale: 'Clean higher-low retest into London demand with 1:2.5 risk-to-reward.',
          },
          reactions: { '🔥': [founderId] },
          createdAt: now,
        },
      ],
    },
    {
      id: 'room-study',
      code: 'RM-STUDY',
      name: 'Chart & File Exchange',
      topic: 'Share chart screenshots, CSV backtests, trade ideas, and study notes together.',
      hostId: teamId,
      hostHandle: 'Hiverland Team',
      visibility: 'public',
      allowedUserIds: [],
      createdAt: now,
      messages: [
        {
          id: 'msg-seed-3',
          threadType: 'room',
          threadId: 'room-study',
          senderId: teamId,
          senderHandle: 'Hiverland Team',
          text: 'Drop your EUR/USD, NAS100, or Gold setups using the + button, or attach chart files directly in chat.',
          reactions: {},
          createdAt: now,
        },
      ],
    },
  ];

  const meetings: ScheduledMeeting[] = [
    {
      id: 'mtg-801',
      code: 'MTG-801',
      title: 'Daily Market & Risk Sync',
      agenda: 'Live text session & chart file review with Ndugga Sharif & Hiverland Team.',
      hostId: founderId,
      hostHandle: 'Ndugga Sharif',
      scheduledFor: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      durationMin: 45,
      attendeeIds: [founderId, teamId],
      status: 'live',
      createdAt: now,
      messages: [
        {
          id: 'msg-mtg-1',
          threadType: 'meeting',
          threadId: 'mtg-801',
          senderId: founderId,
          senderHandle: 'Ndugga Sharif',
          text: 'Session thread is live! Post trade updates, attach chart snapshots, or share review files here.',
          reactions: {},
          createdAt: now,
        },
      ],
    },
    {
      id: 'mtg-802',
      code: 'MTG-802',
      title: 'London–NY Session Briefing',
      agenda: 'Review key price levels, candlestick setups, and 1% risk sizing.',
      hostId: teamId,
      hostHandle: 'Hiverland Team',
      scheduledFor: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
      durationMin: 60,
      attendeeIds: [founderId, teamId],
      status: 'scheduled',
      createdAt: now,
      messages: [],
    },
  ];

  return {
    users,
    rooms,
    meetings,
    directMessages: {},
    invites: [],
    files: {},
  };
}

function loadHubData(): PersistedHubData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      const seed = createSeedData();
      fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedHubData>;
    const seed = createSeedData();
    return {
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : seed.users,
      rooms: Array.isArray(parsed.rooms) && parsed.rooms.length > 0 ? parsed.rooms : seed.rooms,
      meetings: Array.isArray(parsed.meetings) ? parsed.meetings : seed.meetings,
      directMessages:
        parsed.directMessages && typeof parsed.directMessages === 'object'
          ? parsed.directMessages
          : {},
      invites: Array.isArray(parsed.invites) ? parsed.invites : [],
      files: parsed.files && typeof parsed.files === 'object' ? parsed.files : {},
    };
  } catch {
    return createSeedData();
  }
}

const hubData: PersistedHubData = loadHubData();

function saveHubData() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(hubData, null, 2), 'utf8');
  } catch {
    // Ignore disk write failure gracefully
  }
}

function generateIdCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

function cleanString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeOriginalFilename(rawName: unknown): string {
  if (typeof rawName !== 'string') return 'file.txt';
  let decoded = rawName;
  try {
    decoded = decodeURIComponent(rawName);
  } catch {
    decoded = rawName;
  }
  const base = path.basename(decoded).replace(/[\x00-\x1f\x7f<>:"/\\|?*]+/g, '_').trim();
  return (base || 'shared-file').slice(0, 96);
}

function hasRoomAccess(userId: string | undefined, room: TradingRoom): boolean {
  if (room.visibility === 'public') return true;
  if (!userId) return false;
  const norm = userId.toUpperCase();
  if (room.hostId.toUpperCase() === norm) return true;
  return room.allowedUserIds.some((id) => id.toUpperCase() === norm);
}

function sanitizeRoomForUser(room: TradingRoom, userId: string | undefined): TradingRoom {
  if (hasRoomAccess(userId, room)) {
    return room;
  }
  return {
    ...room,
    messages: [],
  };
}

interface ClientSocketMeta {
  ws: WebSocket;
  userId: string;
  handle: string;
}

const clients = new Map<WebSocket, ClientSocketMeta>();

function getOnlineUserIds(): string[] {
  const set = new Set<string>();
  for (const meta of clients.values()) {
    if (meta.userId) set.add(meta.userId);
  }
  return Array.from(set);
}

function buildSnapshotForUser(userId?: string): HubSnapshot {
  const dmMap: Record<string, ChatMessage[]> = {};
  if (userId) {
    for (const [threadId, msgs] of Object.entries(hubData.directMessages)) {
      const parts = threadId.split(':');
      if (parts.length === 3 && (parts[1] === userId || parts[2] === userId)) {
        dmMap[threadId] = msgs;
      }
    }
  }

  return {
    usersDirectory: Object.values(hubData.users),
    rooms: hubData.rooms.map((r) => sanitizeRoomForUser(r, userId)),
    meetings: hubData.meetings,
    directMessages: dmMap,
    invites: userId
      ? hubData.invites.filter((inv) => inv.toUserId === userId || inv.fromUserId === userId)
      : [],
    onlineUserIds: getOnlineUserIds(),
  };
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastAll(payloadFactory: (meta: ClientSocketMeta) => unknown) {
  for (const meta of clients.values()) {
    const payload = payloadFactory(meta);
    if (payload !== null && payload !== undefined) {
      sendJson(meta.ws, payload);
    }
  }
}

function sendToUserIds(userIds: string[], payload: unknown) {
  const targetSet = new Set(userIds.map((id) => id.toUpperCase()));
  for (const meta of clients.values()) {
    if (meta.userId && targetSet.has(meta.userId.toUpperCase())) {
      sendJson(meta.ws, payload);
    }
  }
}

async function startServer() {
  const app = express();
  app.use('/api/files/upload', express.raw({ type: '*/*', limit: '6mb' }));
  app.use(express.json({ limit: '512kb' }));

  // Give every user a personal ID (HV-XXXX)
  app.post('/api/users/register', (req, res) => {
    const requestedId = cleanString(req.body?.userId, 24).toUpperCase();
    const requestedHandle = cleanString(req.body?.handle, 28) || 'Hiverland Member';

    if (requestedId && hubData.users[requestedId]) {
      const existing = hubData.users[requestedId];
      if (requestedHandle && requestedHandle !== existing.handle) {
        existing.handle = requestedHandle;
        saveHubData();
        broadcastAll(() => ({
          type: 'users:directory',
          usersDirectory: Object.values(hubData.users),
        }));
      }
      return res.json({ user: existing, snapshot: buildSnapshotForUser(existing.userId) });
    }

    let userId = requestedId && /^HV-[A-Z0-9]{4,10}$/.test(requestedId) ? requestedId : '';
    if (!userId || hubData.users[userId]) {
      do {
        userId = generateIdCode('HV');
      } while (hubData.users[userId]);
    }

    const user: HubUser = {
      userId,
      handle: requestedHandle,
      joinedAt: new Date().toISOString(),
    };
    hubData.users[userId] = user;
    saveHubData();

    broadcastAll(() => ({
      type: 'users:directory',
      usersDirectory: Object.values(hubData.users),
    }));

    return res.json({ user, snapshot: buildSnapshotForUser(user.userId) });
  });

  app.get('/api/hub/snapshot', (req, res) => {
    const userId = cleanString(req.query.userId, 24).toUpperCase();
    const user = userId ? hubData.users[userId] : undefined;
    return res.json({
      user: user || null,
      snapshot: buildSnapshotForUser(user?.userId),
    });
  });

  // Upload an image, chart, CSV, PDF, or study file for online sharing (max 5 MB)
  app.post('/api/files/upload', (req, res) => {
    const userId = cleanString(req.header('x-user-id'), 24).toUpperCase();
    if (!userId || !hubData.users[userId]) {
      return res.status(401).json({ error: 'Valid registered user ID required to upload files.' });
    }

    const rawName = req.header('x-file-name');
    const cleanName = sanitizeOriginalFilename(rawName);
    const ext = path.extname(cleanName).toLowerCase();
    const spec = ALLOWED_EXTENSIONS[ext];
    if (!spec) {
      return res.status(400).json({
        error:
          'Unsupported file type. Allowed: PNG, JPG, WEBP, GIF, PDF, CSV, TXT, MD, JSON, XLSX, DOCX, ZIP.',
      });
    }

    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (buf.length === 0) {
      return res.status(400).json({ error: 'Cannot upload an empty file.' });
    }
    if (buf.length > MAX_UPLOAD_BYTES) {
      return res.status(413).json({ error: 'File exceeds the 5 MB upload limit.' });
    }

    const fileId = `f-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const storedName = `${fileId}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, storedName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload destination.' });
    }

    try {
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      fs.writeFileSync(targetPath, buf);
    } catch {
      return res.status(500).json({ error: 'Failed to store uploaded file on server.' });
    }

    const meta: StoredFileMeta = {
      id: fileId,
      storedName,
      name: cleanName,
      mimeType: spec.mime,
      sizeBytes: buf.length,
      isImage: spec.isImage,
      uploadedBy: userId,
      createdAt: new Date().toISOString(),
    };
    hubData.files[fileId] = meta;
    saveHubData();

    const attachment: SharedFileAttachment = {
      id: meta.id,
      name: meta.name,
      mimeType: meta.mimeType,
      sizeBytes: meta.sizeBytes,
      url: `/api/files/${meta.id}`,
      isImage: meta.isImage,
    };

    return res.status(201).json({ file: attachment });
  });

  // Serve or download shared files safely
  app.get('/api/files/:fileId', (req, res) => {
    const fileId = cleanString(req.params.fileId, 64);
    if (!/^f-[0-9]+-[a-f0-9]+$/i.test(fileId)) {
      return res.status(400).json({ error: 'Invalid file identifier.' });
    }
    const meta = hubData.files[fileId];
    if (!meta) {
      return res.status(404).json({ error: 'Shared file not found.' });
    }
    const filePath = path.resolve(UPLOADS_DIR, meta.storedName);
    if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Shared file data is unavailable.' });
    }

    const forceDownload = req.query.download === '1' || !meta.isImage;
    const safeDispName = meta.name.replace(/"/g, "'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', meta.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${forceDownload ? 'attachment' : 'inline'}; filename="${safeDispName}"`
    );
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.sendFile(filePath);
  });

  // Server-side Hiverland AI Assistant (SSE streaming)
  app.post('/api/ai/chat', async (req, res) => {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages: AiChatTurn[] = rawMessages
      .slice(-16)
      .map((item: unknown) => {
        const obj = item as { role?: unknown; text?: unknown };
        const role: 'user' | 'model' = obj?.role === 'model' ? 'model' : 'user';
        const text = cleanString(obj?.text, 2000);
        return { role, text };
      })
      .filter((m: AiChatTurn) => m.text.length > 0);

    if (messages.length === 0 || !messages.some((m) => m.role === 'user')) {
      return res.status(400).json({ error: 'Please enter a message before sending.' });
    }

    const rawCtx = (req.body?.context && typeof req.body.context === 'object'
      ? req.body.context
      : {}) as Record<string, unknown>;
    const context: AiWorkspaceContext = {
      userId: cleanString(rawCtx.userId, 24) || undefined,
      handle: cleanString(rawCtx.handle, 28) || undefined,
      completedLessons:
        typeof rawCtx.completedLessons === 'number' && Number.isFinite(rawCtx.completedLessons)
          ? Math.max(0, Math.round(rawCtx.completedLessons))
          : undefined,
      totalLessons:
        typeof rawCtx.totalLessons === 'number' && Number.isFinite(rawCtx.totalLessons)
          ? Math.max(1, Math.round(rawCtx.totalLessons))
          : undefined,
      matrixCount:
        typeof rawCtx.matrixCount === 'number' && Number.isFinite(rawCtx.matrixCount)
          ? Math.max(0, Math.round(rawCtx.matrixCount))
          : undefined,
      baseCurrency: cleanString(rawCtx.baseCurrency, 8) || undefined,
      activeLessonTitle: cleanString(rawCtx.activeLessonTitle, 100) || undefined,
    };

    let headersSent = false;
    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    try {
      await streamAiChat(messages, context, (chunkText) => {
        if (clientClosed) return;
        if (!headersSent) {
          headersSent = true;
          res.status(200);
          res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache, no-transform');
          res.setHeader('Connection', 'keep-alive');
          res.flushHeaders?.();
        }
        res.write(`data: ${JSON.stringify({ text: chunkText })}\n\n`);
      });

      if (!clientClosed) {
        if (!headersSent) {
          headersSent = true;
          res.status(200);
          res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache, no-transform');
          res.setHeader('Connection', 'keep-alive');
          res.flushHeaders?.();
        }
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
    } catch (err) {
      const { status, message } = extractAiError(err);
      if (!headersSent) {
        return res.status(status).json({ error: message });
      }
      if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  // Server-side Simulation Demo AI Guide (Structured JSON coaching)
  app.post('/api/ai/sim-guide', async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const scenarioTitle = cleanString(body.scenarioTitle, 120);
    const instrument = cleanString(body.instrument, 32);
    const timeframe = cleanString(body.timeframe, 16);
    const keyLevelLabel = cleanString(body.keyLevelLabel, 80);
    const keyLevelPrice = Number(body.keyLevelPrice);
    const candleStep = Number(body.candleStep);
    const totalCandles = Number(body.totalCandles);
    const accountBalance = Number(body.accountBalance);
    const riskPct = Number(body.riskPct);
    const lastDecision = cleanString(body.lastDecision, 160) || 'Inspecting price action';
    const userQuestion = cleanString(body.userQuestion, 400) || undefined;

    const rawCandles = Array.isArray(body.recentCandles) ? body.recentCandles : [];
    const recentCandles = rawCandles
      .slice(-15)
      .map((c: unknown) => {
        const obj = c as Record<string, unknown>;
        return {
          step: Number(obj?.step),
          o: Number(obj?.o),
          h: Number(obj?.h),
          l: Number(obj?.l),
          c: Number(obj?.c),
        };
      })
      .filter(
        (c) =>
          Number.isFinite(c.step) &&
          Number.isFinite(c.o) &&
          Number.isFinite(c.h) &&
          Number.isFinite(c.l) &&
          Number.isFinite(c.c)
      );

    if (
      !scenarioTitle ||
      !instrument ||
      !Number.isFinite(keyLevelPrice) ||
      !Number.isFinite(candleStep) ||
      !Number.isFinite(totalCandles) ||
      !Number.isFinite(accountBalance) ||
      !Number.isFinite(riskPct) ||
      recentCandles.length === 0
    ) {
      return res.status(400).json({ error: 'Invalid simulation state payload.' });
    }

    let openPosition: SimGuideInput['openPosition'] = null;
    if (body.openPosition && typeof body.openPosition === 'object') {
      const pos = body.openPosition as Record<string, unknown>;
      const side = pos.side === 'Short' ? 'Short' : pos.side === 'Long' ? 'Long' : null;
      const entryPrice = Number(pos.entryPrice);
      const stopPrice = Number(pos.stopPrice);
      const unrealizedR = Number(pos.unrealizedR);
      if (
        side &&
        Number.isFinite(entryPrice) &&
        Number.isFinite(stopPrice) &&
        Number.isFinite(unrealizedR)
      ) {
        openPosition = { side, entryPrice, stopPrice, unrealizedR };
      }
    }

    const input: SimGuideInput = {
      scenarioTitle,
      instrument,
      timeframe: timeframe || '1H',
      keyLevelLabel: keyLevelLabel || 'Key Structure Zone',
      keyLevelPrice,
      candleStep: Math.max(1, Math.round(candleStep)),
      totalCandles: Math.max(1, Math.round(totalCandles)),
      recentCandles,
      accountBalance,
      riskPct,
      openPosition,
      lastDecision,
      userQuestion,
    };

    try {
      const guide = await generateSimGuideFeedback(input);
      return res.json({ guide });
    } catch (err) {
      const { status, message } = extractAiError(err);
      return res.status(status).json({ error: message });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const meta: ClientSocketMeta = {
      ws,
      userId: '',
      handle: 'Member',
    };
    clients.set(ws, meta);

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = cleanString(msg.type, 40);

      if (type === 'auth:identify') {
        const userId = cleanString(msg.userId, 24).toUpperCase();
        const user = hubData.users[userId];
        if (!user) return;
        meta.userId = user.userId;
        meta.handle = user.handle;
        sendJson(ws, {
          type: 'init:state',
          user,
          snapshot: buildSnapshotForUser(user.userId),
        });
        broadcastAll(() => ({
          type: 'presence:online',
          onlineUserIds: getOnlineUserIds(),
        }));
        return;
      }

      if (!meta.userId || !hubData.users[meta.userId]) return;
      const user = hubData.users[meta.userId];

      // Send chat message (text, attached files, reply, or shared idea) in DM, Room, or Meeting
      if (type === 'chat:send') {
        const threadType = cleanString(msg.threadType, 12);
        const threadId = cleanString(msg.threadId, 80);
        const text = cleanString(msg.text, 1000);

        const rawFileIds = Array.isArray(msg.fileIds) ? msg.fileIds.slice(0, 3) : [];
        const attachments: SharedFileAttachment[] = [];
        for (const fidRaw of rawFileIds) {
          const fid = cleanString(fidRaw, 64);
          const fMeta = fid ? hubData.files[fid] : undefined;
          if (fMeta) {
            attachments.push({
              id: fMeta.id,
              name: fMeta.name,
              mimeType: fMeta.mimeType,
              sizeBytes: fMeta.sizeBytes,
              url: `/api/files/${fMeta.id}`,
              isImage: fMeta.isImage,
            });
          }
        }

        let idea: SharedTradeIdea | undefined;
        if (msg.idea && typeof msg.idea === 'object') {
          const rawIdea = msg.idea as Record<string, unknown>;
          const instrument = cleanString(rawIdea.instrument, 20).toUpperCase();
          const rawBias = cleanString(rawIdea.bias, 12);
          const bias: IdeaBias =
            rawBias === 'Long' || rawBias === 'Short' ? rawBias : 'Watch';
          const entryPrice = cleanString(rawIdea.entryPrice, 24);
          if (instrument && entryPrice) {
            idea = {
              instrument,
              bias,
              entryPrice,
              stopLoss: cleanString(rawIdea.stopLoss, 24) || 'N/A',
              targetPrice: cleanString(rawIdea.targetPrice, 24) || 'N/A',
              timeframe: cleanString(rawIdea.timeframe, 12) || '15M',
              rationale: cleanString(rawIdea.rationale, 320),
            };
          }
        }

        let replyTo: ChatMessage['replyTo'];
        if (msg.replyTo && typeof msg.replyTo === 'object') {
          const r = msg.replyTo as Record<string, unknown>;
          const rid = cleanString(r.id, 60);
          const rHandle = cleanString(r.senderHandle, 32);
          const rExcerpt = cleanString(r.excerpt, 120);
          if (rid && rHandle) {
            replyTo = { id: rid, senderHandle: rHandle, excerpt: rExcerpt };
          }
        }

        if (!text && attachments.length === 0 && !idea) return;

        if (threadType === 'room') {
          const room = hubData.rooms.find((r) => r.id === threadId);
          if (!room || !hasRoomAccess(user.userId, room)) return;
          const chatMsg: ChatMessage = {
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            threadType: 'room',
            threadId: room.id,
            senderId: user.userId,
            senderHandle: user.handle,
            text,
            attachments: attachments.length > 0 ? attachments : undefined,
            replyTo,
            idea,
            reactions: {},
            createdAt: new Date().toISOString(),
          };
          room.messages.push(chatMsg);
          if (room.messages.length > 200) room.messages = room.messages.slice(-200);
          saveHubData();
          broadcastAll((target) => {
            if (!hasRoomAccess(target.userId, room)) return null;
            return { type: 'chat:message', message: chatMsg };
          });
          return;
        }

        if (threadType === 'meeting') {
          const mtg = hubData.meetings.find((m) => m.id === threadId);
          if (!mtg) return;
          if (!mtg.attendeeIds.includes(user.userId)) {
            mtg.attendeeIds.push(user.userId);
          }
          const chatMsg: ChatMessage = {
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            threadType: 'meeting',
            threadId: mtg.id,
            senderId: user.userId,
            senderHandle: user.handle,
            text,
            attachments: attachments.length > 0 ? attachments : undefined,
            replyTo,
            idea,
            reactions: {},
            createdAt: new Date().toISOString(),
          };
          mtg.messages.push(chatMsg);
          if (mtg.messages.length > 200) mtg.messages = mtg.messages.slice(-200);
          saveHubData();
          broadcastAll(() => ({ type: 'chat:message', message: chatMsg }));
          return;
        }

        if (threadType === 'dm') {
          const peerId = cleanString(msg.peerUserId, 24).toUpperCase();
          if (!peerId || peerId === user.userId) return;
          const dmKey = makeDmThreadId(user.userId, peerId);
          const chatMsg: ChatMessage = {
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            threadType: 'dm',
            threadId: dmKey,
            senderId: user.userId,
            senderHandle: user.handle,
            text,
            attachments: attachments.length > 0 ? attachments : undefined,
            replyTo,
            idea,
            reactions: {},
            createdAt: new Date().toISOString(),
          };
          if (!hubData.directMessages[dmKey]) {
            hubData.directMessages[dmKey] = [];
          }
          hubData.directMessages[dmKey].push(chatMsg);
          if (hubData.directMessages[dmKey].length > 200) {
            hubData.directMessages[dmKey] = hubData.directMessages[dmKey].slice(-200);
          }
          saveHubData();
          sendToUserIds([user.userId, peerId], { type: 'chat:message', message: chatMsg });
          return;
        }
      }

      // Toggle emoji reaction on a message
      if (type === 'chat:react') {
        const threadType = cleanString(msg.threadType, 12);
        const threadId = cleanString(msg.threadId, 80);
        const messageId = cleanString(msg.messageId, 60);
        const emoji = cleanString(msg.emoji, 8);
        if (!emoji || !messageId) return;

        let targetMsg: ChatMessage | undefined;
        let recipientIds: string[] | null = null;
        let targetRoom: TradingRoom | undefined;

        if (threadType === 'room') {
          targetRoom = hubData.rooms.find((r) => r.id === threadId);
          if (!targetRoom || !hasRoomAccess(user.userId, targetRoom)) return;
          targetMsg = targetRoom.messages.find((m) => m.id === messageId);
        } else if (threadType === 'meeting') {
          const mtg = hubData.meetings.find((m) => m.id === threadId);
          targetMsg = mtg?.messages.find((m) => m.id === messageId);
        } else if (threadType === 'dm') {
          const parts = threadId.split(':');
          if (parts.length !== 3 || (parts[1] !== user.userId && parts[2] !== user.userId)) return;
          targetMsg = hubData.directMessages[threadId]?.find((m) => m.id === messageId);
          recipientIds = [parts[1], parts[2]];
        }

        if (!targetMsg) return;
        const currentReactors = targetMsg.reactions[emoji] || [];
        if (currentReactors.includes(user.userId)) {
          targetMsg.reactions[emoji] = currentReactors.filter((id) => id !== user.userId);
          if (targetMsg.reactions[emoji].length === 0) delete targetMsg.reactions[emoji];
        } else {
          targetMsg.reactions[emoji] = [...currentReactors, user.userId];
        }
        saveHubData();

        const payload = {
          type: 'chat:message_updated',
          threadType,
          threadId,
          message: targetMsg,
        };
        if (recipientIds) {
          sendToUserIds(recipientIds, payload);
        } else if (targetRoom) {
          const roomRef = targetRoom;
          broadcastAll((target) => (hasRoomAccess(target.userId, roomRef) ? payload : null));
        } else {
          broadcastAll(() => payload);
        }
        return;
      }

      // Create open or invite-only room
      if (type === 'room:create') {
        const name = cleanString(msg.name, 48);
        const topic = cleanString(msg.topic, 140) || 'Group text chat, file exchange & idea sharing.';
        const rawVis = cleanString(msg.visibility, 16);
        const visibility: RoomVisibility = rawVis === 'invite' ? 'invite' : 'public';
        if (!name) return;

        const code = generateIdCode('RM');
        const roomId = `room-${Date.now()}`;
        const newRoom: TradingRoom = {
          id: roomId,
          code,
          name,
          topic,
          hostId: user.userId,
          hostHandle: user.handle,
          visibility,
          allowedUserIds: [user.userId],
          createdAt: new Date().toISOString(),
          messages: [
            {
              id: `msg-${Date.now()}`,
              threadType: 'room',
              threadId: roomId,
              senderId: user.userId,
              senderHandle: user.handle,
              text: `Room ${code} created by ${user.handle} (${user.userId}).`,
              reactions: {},
              createdAt: new Date().toISOString(),
            },
          ],
        };
        hubData.rooms.push(newRoom);
        saveHubData();

        broadcastAll((target) => ({
          type: 'room:created',
          room: sanitizeRoomForUser(newRoom, target.userId),
        }));
        return;
      }

      // Schedule a meeting
      if (type === 'meeting:schedule') {
        const title = cleanString(msg.title, 64);
        const agenda = cleanString(msg.agenda, 200) || 'Open discussion and live review.';
        const scheduledFor = cleanString(msg.scheduledFor, 40) || new Date().toISOString();
        const durationMin = Math.max(15, Math.min(180, Number(msg.durationMin) || 30));
        if (!title) return;

        const meetingId = `mtg-${Date.now()}`;
        const code = generateIdCode('MTG');
        const meeting: ScheduledMeeting = {
          id: meetingId,
          code,
          title,
          agenda,
          hostId: user.userId,
          hostHandle: user.handle,
          scheduledFor,
          durationMin,
          attendeeIds: [user.userId],
          status: 'live',
          createdAt: new Date().toISOString(),
          messages: [
            {
              id: `msg-mtg-${Date.now()}`,
              threadType: 'meeting',
              threadId: meetingId,
              senderId: user.userId,
              senderHandle: user.handle,
              text: `Meeting ${code} started by ${user.handle} (${user.userId}).`,
              reactions: {},
              createdAt: new Date().toISOString(),
            },
          ],
        };
        hubData.meetings.unshift(meeting);
        saveHubData();
        broadcastAll(() => ({ type: 'meeting:created', meeting }));
        return;
      }

      if (type === 'meeting:status') {
        const meetingId = cleanString(msg.meetingId, 40);
        const nextStatus = cleanString(msg.status, 16);
        const meeting = hubData.meetings.find((m) => m.id === meetingId);
        if (!meeting || meeting.hostId !== user.userId) return;
        if (nextStatus === 'live' || nextStatus === 'ended' || nextStatus === 'scheduled') {
          meeting.status = nextStatus;
          saveHubData();
          broadcastAll(() => ({ type: 'meeting:updated', meeting }));
        }
        return;
      }

      if (type === 'meeting:join') {
        const meetingId = cleanString(msg.meetingId, 40);
        const meeting = hubData.meetings.find((m) => m.id === meetingId);
        if (!meeting) return;
        if (!meeting.attendeeIds.includes(user.userId)) {
          meeting.attendeeIds.push(user.userId);
          saveHubData();
          broadcastAll(() => ({ type: 'meeting:updated', meeting }));
        }
        return;
      }

      // Send Invite by User ID (works for Rooms, Meetings, or Direct Chats)
      if (type === 'invite:send') {
        const toUserId = cleanString(msg.toUserId, 24).toUpperCase();
        const targetKind = cleanString(msg.targetKind, 16) as 'room' | 'meeting' | 'dm';
        const targetId = cleanString(msg.targetId, 60);
        const customMessage = cleanString(msg.message, 160);
        if (!toUserId || toUserId === user.userId) return;

        let targetCode = toUserId;
        let targetName = 'Direct Chat';

        if (targetKind === 'room') {
          const room = hubData.rooms.find((r) => r.id === targetId);
          if (!room) return;
          if (!room.allowedUserIds.includes(toUserId)) {
            room.allowedUserIds.push(toUserId);
          }
          targetCode = room.code;
          targetName = room.name;
        } else if (targetKind === 'meeting') {
          const mtg = hubData.meetings.find((m) => m.id === targetId);
          if (!mtg) return;
          if (!mtg.attendeeIds.includes(toUserId)) {
            mtg.attendeeIds.push(toUserId);
          }
          targetCode = mtg.code;
          targetName = mtg.title;
        }

        const invite: RoomInvite = {
          id: `inv-${Date.now()}`,
          fromUserId: user.userId,
          fromHandle: user.handle,
          toUserId,
          targetKind,
          targetId,
          targetCode,
          targetName,
          message: customMessage || `Join me in ${targetName} (${targetCode}) on Hiverland.`,
          createdAt: new Date().toISOString(),
        };
        hubData.invites.unshift(invite);
        saveHubData();

        const roomObj =
          targetKind === 'room' ? hubData.rooms.find((r) => r.id === targetId) : undefined;
        const mtgObj =
          targetKind === 'meeting' ? hubData.meetings.find((m) => m.id === targetId) : undefined;

        for (const target of clients.values()) {
          if (target.userId === toUserId || target.userId === user.userId) {
            sendJson(target.ws, {
              type: 'invite:received',
              invite,
              unlockedRoom: roomObj ? sanitizeRoomForUser(roomObj, target.userId) : undefined,
              updatedMeeting: mtgObj,
            });
          }
        }
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      broadcastAll(() => ({
        type: 'presence:online',
        onlineUserIds: getOnlineUserIds(),
      }));
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Hiverland server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
