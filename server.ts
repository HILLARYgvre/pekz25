import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';

export interface GuestbookMessage {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  dateKey: string;
}

interface StoredMessage extends GuestbookMessage {
  visitorId: string;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'guestbook.json');

const SEED_MESSAGES: StoredMessage[] = [];

function getTodayDateKey(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function ensureStore(): StoredMessage[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED_MESSAGES, null, 2), 'utf-8');
    return [...SEED_MESSAGES];
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredMessage[]) : [...SEED_MESSAGES];
  } catch {
    return [...SEED_MESSAGES];
  }
}

function saveStore(messages: StoredMessage[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(messages, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function toPublicMessage(msg: StoredMessage): GuestbookMessage {
  return {
    id: msg.id,
    author: msg.author,
    text: msg.text,
    createdAt: msg.createdAt,
    dateKey: msg.dateKey,
  };
}

function resolveVisitorId(req: Request, bodyVisitorId?: string): string {
  const cookies = parseCookies(req.headers.cookie);
  const headerId = sanitizeText(req.headers['x-visitor-id'], 80);
  const queryId = sanitizeText(req.query.visitorId, 80);
  const bodyId = sanitizeText(bodyVisitorId, 80);
  const cookieId = sanitizeText(cookies.peksis_vid, 80);
  return bodyId || headerId || queryId || cookieId || '';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/messages', (req: Request, res: Response) => {
    const todayKey = getTodayDateKey();
    const cookies = parseCookies(req.headers.cookie);
    const visitorId = resolveVisitorId(req);
    const messages = ensureStore();

    const todayMatch = messages.find(
      (m) =>
        m.dateKey === todayKey &&
        ((visitorId && m.visitorId === visitorId) ||
          (cookies.peksis_vid && m.visitorId === cookies.peksis_vid))
    );
    const postedViaCookie = cookies.peksis_posted_day === todayKey;

    res.json({
      messages: messages.map(toPublicMessage),
      canPostToday: !todayMatch && !postedViaCookie,
      todayMessage: todayMatch ? toPublicMessage(todayMatch) : null,
      todayDate: todayKey,
    });
  });

  app.post('/api/messages', (req: Request, res: Response) => {
    const todayKey = getTodayDateKey();
    const cookies = parseCookies(req.headers.cookie);
    const body = (req.body || {}) as {
      author?: string;
      text?: string;
      visitorId?: string;
    };

    const author = sanitizeText(body.author, 28);
    const text = sanitizeText(body.text, 140);

    if (author.length < 1) {
      res.status(400).json({ error: 'Isi nama atau inisial dulu ya.' });
      return;
    }
    if (text.length < 2) {
      res.status(400).json({ error: 'Tulis pesan minimal 2 huruf.' });
      return;
    }

    let visitorId = resolveVisitorId(req, body.visitorId);
    if (!visitorId) {
      visitorId = crypto.randomUUID();
    }

    const messages = ensureStore();
    const alreadyPosted =
      cookies.peksis_posted_day === todayKey ||
      messages.some(
        (m) =>
          m.dateKey === todayKey &&
          (m.visitorId === visitorId ||
            (cookies.peksis_vid && m.visitorId === cookies.peksis_vid))
      );

    if (alreadyPosted) {
      res.status(429).json({
        error: 'Maksimal 1 pesan per hari. Kamu sudah titip pesan hari ini, coba lagi besok ya.',
      });
      return;
    }

    const created: StoredMessage = {
      id: `msg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      author,
      text,
      createdAt: new Date().toISOString(),
      dateKey: todayKey,
      visitorId,
    };

    const updated = [created, ...messages].slice(0, 60);
    saveStore(updated);

    res.setHeader('Set-Cookie', [
      `peksis_vid=${encodeURIComponent(visitorId)}; Path=/; Max-Age=31536000; SameSite=Lax`,
      `peksis_posted_day=${encodeURIComponent(todayKey)}; Path=/; Max-Age=86400; SameSite=Lax`,
    ]);

    res.status(201).json({
      message: toPublicMessage(created),
      canPostToday: false,
      todayDate: todayKey,
    });
  });

  const isDev = process.env.NODE_ENV === 'development';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Peksis 25 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
