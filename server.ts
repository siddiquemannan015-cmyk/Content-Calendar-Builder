import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta Live API client for gemini-4-live-translate
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function getApiErrorPayload(err: unknown, fallback: string) {
  const e = err as { status?: number; message?: string; error?: { message?: string } };
  const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500;
  const rawMessage = e?.error?.message || e?.message || fallback;
  return { status, message: rawMessage };
}

function extractResearchPayload(interaction: Record<string, unknown>) {
  const steps = Array.isArray(interaction.steps)
    ? (interaction.steps as Array<Record<string, unknown>>)
    : [];

  let fullText = '';
  const thoughts: string[] = [];
  const searchQueries: string[] = [];
  const citationsMap = new Map<string, { url: string; title?: string }>();

  for (const step of steps) {
    const stepType = step.type;
    if (stepType === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block.type === 'text' && typeof block.text === 'string') {
          fullText += block.text;
          if (Array.isArray(block.annotations)) {
            for (const ann of block.annotations as Array<Record<string, unknown>>) {
              if (ann.type === 'url_citation' && typeof ann.url === 'string') {
                if (!citationsMap.has(ann.url)) {
                  citationsMap.set(ann.url, {
                    url: ann.url,
                    title: typeof ann.title === 'string' ? ann.title : undefined,
                  });
                }
              }
            }
          }
        }
      }
    } else if (stepType === 'thought' && Array.isArray(step.summary)) {
      const text = (step.summary as Array<Record<string, unknown>>)
        .filter((c) => c.type === 'text' && typeof c.text === 'string')
        .map((c) => c.text as string)
        .join(' ')
        .trim();
      if (text) thoughts.push(text);
    } else if (stepType === 'google_search_call') {
      const args = step.arguments as Record<string, unknown> | undefined;
      if (args && Array.isArray(args.queries)) {
        for (const q of args.queries) {
          if (typeof q === 'string' && q.trim()) searchQueries.push(q.trim());
        }
      } else if (args && typeof args.query === 'string' && args.query.trim()) {
        searchQueries.push(args.query.trim());
      }
    }
  }

  return {
    id: String(interaction.id ?? ''),
    status: String(interaction.status ?? 'unknown'),
    error: interaction.error ? String(interaction.error) : undefined,
    fullText,
    thoughts,
    searchQueries: Array.from(new Set(searchQueries)),
    citations: Array.from(citationsMap.values()),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // --- Semantic Search & Match (gemini-embedding-2) ---
  app.post('/api/gemini/semantic-search', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Check Settings > Secrets.',
      });
      return;
    }

    const { query, documents } = req.body as {
      query?: string;
      documents?: Array<{ id: string; title: string; text: string; kind: string }>;
    };

    if (!query || typeof query !== 'string' || !query.trim()) {
      res.status(400).json({ error: 'Search query is required.' });
      return;
    }
    if (!Array.isArray(documents) || documents.length === 0) {
      res.json({ results: [] });
      return;
    }

    const trimmedDocs = documents.slice(0, 60);
    const contents = [
      query.trim(),
      ...trimmedDocs.map((d) => `${d.title}\n${d.text}`.slice(0, 2000)),
    ];

    try {
      const result = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents,
      });

      const embeddings = result.embeddings ?? [];
      const queryVec = embeddings[0]?.values;
      if (!queryVec || queryVec.length === 0) {
        res.status(502).json({ error: 'No embedding vector returned for query.' });
        return;
      }

      const ranked = trimmedDocs
        .map((doc, idx) => {
          const docVec = embeddings[idx + 1]?.values ?? [];
          const score = cosineSimilarity(queryVec, docVec);
          return {
            id: doc.id,
            title: doc.title,
            kind: doc.kind,
            snippet: doc.text.slice(0, 180),
            score: Number(score.toFixed(4)),
          };
        })
        .sort((a, b) => b.score - a.score);

      res.json({ results: ranked });
    } catch (err) {
      const { status, message } = getApiErrorPayload(err, 'Semantic search request failed.');
      res.status(status).json({ error: message });
    }
  });

  // --- Deep Research Agent (deep-research-preview-04-2026) ---
  app.post('/api/research/start', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Select a billing-enabled key in Settings > Secrets.',
      });
      return;
    }

    const { prompt, collaborativePlanning } = req.body as {
      prompt?: string;
      collaborativePlanning?: boolean;
    };

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Research topic or question is required.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        agent: 'deep-research-preview-04-2026',
        input: prompt.trim(),
        background: true,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          collaborative_planning: Boolean(collaborativePlanning),
        },
      });
      res.json({
        id: interaction.id,
        status: interaction.status,
      });
    } catch (err) {
      const { status, message } = getApiErrorPayload(err, 'Could not start Deep Research task.');
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/research/continue', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Select a billing-enabled key in Settings > Secrets.',
      });
      return;
    }

    const { previousInteractionId, prompt, collaborativePlanning } = req.body as {
      previousInteractionId?: string;
      prompt?: string;
      collaborativePlanning?: boolean;
    };

    if (!previousInteractionId || !prompt?.trim()) {
      res.status(400).json({ error: 'previousInteractionId and prompt are required.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        agent: 'deep-research-preview-04-2026',
        previous_interaction_id: previousInteractionId,
        input: prompt.trim(),
        background: true,
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          collaborative_planning: Boolean(collaborativePlanning),
        },
      });
      res.json({
        id: interaction.id,
        status: interaction.status,
      });
    } catch (err) {
      const { status, message } = getApiErrorPayload(err, 'Could not continue Deep Research task.');
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/research/:id', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Gemini API key is not configured.' });
      return;
    }
    const id = req.params.id;
    if (!id || id.length > 200) {
      res.status(400).json({ error: 'Invalid research interaction ID.' });
      return;
    }
    try {
      const interaction = (await ai.interactions.get(id)) as unknown as Record<string, unknown>;
      res.json(extractResearchPayload(interaction));
    } catch (err) {
      const { status, message } = getApiErrorPayload(err, 'Failed to poll Deep Research status.');
      res.status(status).json({ error: message });
    }
  });

  // --- Vite middleware (dev) or static dist serving (prod) ---
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const server = http.createServer(app);

  // --- WebSocket Bridge for Live Speech-to-Speech Translation (gemini-4-live-translate) ---
  const wss = new WebSocketServer({ server, path: '/api/live-translate' });

  wss.on('connection', async (clientWs: WebSocket, req: http.IncomingMessage) => {
    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    if (!process.env.GEMINI_API_KEY) {
      safeSend({
        type: 'error',
        error: 'Gemini API key is not configured on the server. Check Settings > Secrets.',
      });
      clientWs.close();
      return;
    }

    const reqUrl = new URL(req.url || '/api/live-translate', 'http://localhost');
    const targetLanguageCode = (reqUrl.searchParams.get('targetLang') || 'es').slice(0, 12);
    const voiceName = (reqUrl.searchParams.get('voice') || '').trim();

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosed = false;

    const cleanup = () => {
      if (isClosed) return;
      isClosed = true;
      if (session) {
        try {
          session.close();
        } catch {
          // ignore close errors
        }
        session = null;
      }
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);

    try {
      const config: Parameters<typeof liveAi.live.connect>[0]['config'] = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguageCode,
          echoTargetLanguage: false,
        },
      };

      if (voiceName) {
        config.speechConfig = {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        };
      }

      session = await liveAi.live.connect({
        model: 'gemini-4-live-translate',
        config,
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              safeSend({ type: 'inputTranscript', text: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              safeSend({ type: 'outputTranscript', text: content.outputTranscription.text });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({ type: 'audio', data: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              safeSend({ type: 'interrupted' });
            }
          },
          onerror: (err: unknown) => {
            const msg = err instanceof Error ? err.message : 'Live translation session error.';
            safeSend({ type: 'error', error: msg });
          },
          onclose: () => {
            safeSend({ type: 'closed' });
          },
        },
      });

      safeSend({ type: 'ready', targetLanguageCode, voiceName: voiceName || 'mirror' });
    } catch (err) {
      const { message } = getApiErrorPayload(err, 'Failed to connect to Live Translation.');
      safeSend({ type: 'error', error: message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (rawData) => {
      if (!session || isClosed) return;
      try {
        const parsed = JSON.parse(rawData.toString()) as { audio?: string };
        if (typeof parsed.audio === 'string' && parsed.audio.length > 0) {
          session.sendRealtimeInput({
            audio: {
              data: parsed.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        }
      } catch {
        // ignore malformed client frame
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Content Calendar Builder server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
