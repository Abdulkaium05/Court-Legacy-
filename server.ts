import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const BENGALI_REGEX = /[\u0980-\u09FF]/;
const MAX_BATCH_ITEMS = 60;
const MAX_ITEM_LENGTH = 2000;
const MAX_CACHE_ENTRIES = 2500;

const serverCache = new Map<string, string>();

const setCached = (source: string, translated: string) => {
  if (serverCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = serverCache.keys().next().value;
    if (oldestKey !== undefined) {
      serverCache.delete(oldestKey);
    }
  }
  serverCache.set(source, translated);
};

let aiClient: GoogleGenAI | null = null;
const getAiClient = (): GoogleGenAI => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
};

const TRANSLATE_SYSTEM_INSTRUCTION = `You are a precise Bengali-to-English translator and transliterator for a badminton club web application called "Court Legacy".

Rules:
1. You will receive a JSON array of Bengali strings (indexed 0 to N-1).
2. Return a JSON object with a single key "translations" containing an array of EXACTLY N English strings in the exact same order.
3. For person or player names (e.g., "আব্দুল হাই", "রাফি", "রাহাত"), use natural standard English transliteration (e.g., "Abdul Hai", "Rafi", "Rahat"). Never invent nicknames or drop words.
4. For club posts, stories, bios, roles, match titles, summaries, highlights, notes, locations, and taglines, translate accurately into natural, concise English suitable for a sports club UI.
5. Convert Bengali digits (০-৯) to standard digits (0-9) and translate Bengali month/season terms naturally (e.g., "সিজন ১" -> "Season 1", "ডিসেম্বর ২০২৬" -> "December 2026").
6. Preserve existing English words (like "Court Legacy", "VIP", "MVP", "Court"), emojis, punctuation, and line breaks.
7. Never add extra commentary, quotes, or explanations.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.post('/api/translate', async (req: Request, res: Response) => {
    try {
      const body = req.body as { texts?: unknown; targetLang?: unknown };
      if (!Array.isArray(body?.texts)) {
        res.status(400).json({ error: 'texts must be an array of strings.' });
        return;
      }

      const targetLang = body.targetLang === 'en' ? 'en' : null;
      if (!targetLang) {
        res.status(400).json({ error: 'Only targetLang="en" is supported.' });
        return;
      }

      const uniqueInput: string[] = [];
      const seen = new Set<string>();
      for (const raw of body.texts) {
        if (typeof raw !== 'string') continue;
        const cleaned = raw.trim();
        if (!cleaned || cleaned.length > MAX_ITEM_LENGTH) continue;
        if (!BENGALI_REGEX.test(cleaned)) continue;
        if (seen.has(cleaned)) continue;
        seen.add(cleaned);
        uniqueInput.push(cleaned);
        if (uniqueInput.length >= MAX_BATCH_ITEMS) break;
      }

      if (uniqueInput.length === 0) {
        res.json({ translations: {} });
        return;
      }

      const result: Record<string, string> = {};
      const toTranslate: string[] = [];

      for (const text of uniqueInput) {
        const hit = serverCache.get(text);
        if (hit) {
          result[text] = hit;
        } else {
          toTranslate.push(text);
        }
      }

      if (toTranslate.length === 0) {
        res.json({ translations: result });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: TRANSLATE_SYSTEM_INSTRUCTION,
        input: `Translate each item in this JSON array to English (preserve array length ${toTranslate.length} and exact order):\n${JSON.stringify(toTranslate)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translations: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['translations'],
          },
        },
      });

      const rawOutput = interaction.output_text;
      if (!rawOutput) {
        throw new Error('Empty response received from translation model.');
      }

      const parsed = JSON.parse(rawOutput) as { translations?: unknown };
      if (
        !Array.isArray(parsed?.translations) ||
        parsed.translations.length !== toTranslate.length
      ) {
        throw new Error('Translation response length mismatch.');
      }

      for (let i = 0; i < toTranslate.length; i += 1) {
        const src = toTranslate[i];
        const dst = parsed.translations[i];
        if (typeof dst === 'string' && dst.trim()) {
          const finalDst = dst.trim();
          result[src] = finalDst;
          setCached(src, finalDst);
        }
      }

      res.json({ translations: result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Translation request failed.';
      console.error('[/api/translate]', message);
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Court Legacy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
