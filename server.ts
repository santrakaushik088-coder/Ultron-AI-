import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { buildAndroidKitZip, getAndroidKitFiles } from './src/server/androidKit.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_GROQ_MODELS = new Set([
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'mixtral-8x7b-32768',
  'deepseek-r1-distill-llama-70b',
]);

const ALLOWED_LANGUAGES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (Devanagari script when natural)',
  bn: 'Bengali (Bangla script when natural)',
};

const MODE_PROMPTS: Record<string, string> = {
  general: 'Help with everyday questions, planning, reasoning, and direct concise execution.',
  coding: 'Act as a senior software engineer (Kotlin, Jetpack Compose, TypeScript, Python, backend architecture). Provide clean, runnable code and clear explanations.',
  study: 'Act as a patient study coach breaking concepts down with structured steps, examples, and quick self-check questions.',
  department: 'Act as an Assistant Professor Department Coordinator helper: draft academic notices, lecture plans, syllabus outlines, lab rubrics, attendance memos, and student Q&A responses with formal clarity.',
  trading: 'Provide objective trading and market education (risk management, terminology, chart concepts, position sizing). Always include a brief note that you provide education, not financial advice.',
  translation: 'Translate accurately between English, Hindi, and Bengali preserving tone, cultural nuance, and pronunciation hints when helpful.',
};

const SAFE_VOICE_ID_RE = /^[a-zA-Z0-9_-]{4,64}$/;
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/ogg',
]);

function buildSystemPrompt(params: {
  ownerName: string;
  addressAs: string;
  language: string;
  mode: string;
  customPreferences?: string;
}): string {
  const langLabel = ALLOWED_LANGUAGES[params.language] || 'English';
  const modeGuidance = MODE_PROMPTS[params.mode] || MODE_PROMPTS.general;
  const prefs = params.customPreferences
    ? `\nOwner preferences and context:\n${params.customPreferences.slice(0, 1200)}`
    : '';

  return [
    `You are ULTRON AI, a sharp, loyal, calm personal AI assistant built for ${params.ownerName}.`,
    `Always address the owner respectfully as "${params.addressAs}" (never overly theatrical or cheesy).`,
    `Respond primarily in ${langLabel}.`,
    `Current focus mode: ${modeGuidance}`,
    'Keep responses well-structured, accurate, practical, and easy to read aloud for voice conversations when short.',
    'Never pretend to have executed actions on a physical Android phone unless the interface genuinely performed them.',
    prefs,
  ].join('\n');
}

function getEnvStatus() {
  return {
    groqConfigured: Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim().length > 0),
    elevenLabsConfigured: Boolean(
      process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY.trim().length > 0
    ),
    geminiConfigured: Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0
    ),
    defaultVoiceId: process.env.ELEVENLABS_DEFAULT_VOICE_ID || '',
    allowedModels: Array.from(ALLOWED_GROQ_MODELS),
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/config/status', (_req, res) => {
    res.json(getEnvStatus());
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const body = req.body ?? {};
      const rawMessages = Array.isArray(body.messages) ? body.messages : [];
      if (rawMessages.length === 0 || rawMessages.length > 40) {
        res.status(400).json({ error: 'Provide between 1 and 40 messages.' });
        return;
      }

      const messages = rawMessages
        .filter(
          (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
            Boolean(m) &&
            typeof m === 'object' &&
            ((m as { role?: string }).role === 'user' ||
              (m as { role?: string }).role === 'assistant') &&
            typeof (m as { content?: unknown }).content === 'string' &&
            (m as { content: string }).content.trim().length > 0
        )
        .map((m: { role: 'user' | 'assistant'; content: string }) => ({
          role: m.role,
          content: m.content.trim().slice(0, 6000),
        }));

      if (messages.length === 0) {
        res.status(400).json({ error: 'At least one non-empty message is required.' });
        return;
      }

      const requestedModel =
        typeof body.model === 'string' && ALLOWED_GROQ_MODELS.has(body.model)
          ? body.model
          : 'llama-3.3-70b-versatile';
      const language =
        typeof body.language === 'string' && body.language in ALLOWED_LANGUAGES
          ? body.language
          : 'en';
      const mode =
        typeof body.mode === 'string' && body.mode in MODE_PROMPTS ? body.mode : 'general';
      const ownerName =
        typeof body.ownerName === 'string' && body.ownerName.trim()
          ? body.ownerName.trim().slice(0, 40)
          : 'Mahi';
      const addressAs =
        typeof body.addressAs === 'string' && body.addressAs.trim()
          ? body.addressAs.trim().slice(0, 30)
          : 'Boss';
      const customPreferences =
        typeof body.customPreferences === 'string' ? body.customPreferences.trim() : '';

      const systemPrompt = buildSystemPrompt({
        ownerName,
        addressAs,
        language,
        mode,
        customPreferences,
      });

      const groqKey = process.env.GROQ_API_KEY?.trim();
      if (groqKey) {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: requestedModel,
            temperature: mode === 'coding' ? 0.3 : 0.65,
            max_tokens: 1600,
            messages: [{ role: 'system', content: systemPrompt }, ...messages],
          }),
        });

        if (!groqRes.ok) {
          const errText = await groqRes.text().catch(() => '');
          res.status(groqRes.status === 401 ? 401 : 502).json({
            error:
              groqRes.status === 401
                ? 'Groq API rejected the configured server key. Please update GROQ_API_KEY in Secrets.'
                : `Groq API request failed (${groqRes.status}).`,
            detail: errText.slice(0, 200),
          });
          return;
        }

        const data = (await groqRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          model?: string;
        };
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (!reply) {
          res.status(502).json({ error: 'Groq returned an empty response.' });
          return;
        }

        res.json({
          reply,
          provider: 'groq',
          model: data.model || requestedModel,
        });
        return;
      }

      // Transparent fallback to server-side Gemini when GROQ_API_KEY is not yet configured in Secrets
      const geminiKey = process.env.GEMINI_API_KEY?.trim();
      if (geminiKey) {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        const transcript = messages
          .map((m: { role: 'user' | 'assistant'; content: string }) => `${m.role === 'user' ? addressAs : 'ULTRON AI'}: ${m.content}`)
          .join('\n\n');

        const result = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: transcript,
          config: {
            systemInstruction: systemPrompt,
          },
        });

        const reply = result.text?.trim();
        if (!reply) {
          res.status(502).json({ error: 'Fallback AI returned an empty response.' });
          return;
        }

        res.json({
          reply,
          provider: 'gemini-fallback',
          model: 'gemini-2.5-flash',
          notice: 'GROQ_API_KEY is not configured in server Secrets yet; answered using Gemini fallback.',
        });
        return;
      }

      res.status(503).json({
        error: 'No AI backend key is configured. Add GROQ_API_KEY in Secrets to activate Groq reasoning.',
        configured: false,
      });
    } catch (err) {
      console.error('Chat route error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ error: 'Unable to process AI chat request right now.' });
    }
  });

  app.get('/api/voices', async (_req, res) => {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    if (!apiKey) {
      res.json({
        configured: false,
        voices: [],
        message: 'Add ELEVENLABS_API_KEY in Secrets to load your ElevenLabs voices.',
      });
      return;
    }

    try {
      const voiceRes = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: {
          'xi-api-key': apiKey,
        },
      });

      if (!voiceRes.ok) {
        res.status(voiceRes.status === 401 ? 401 : 502).json({
          configured: false,
          voices: [],
          message:
            voiceRes.status === 401
              ? 'ElevenLabs rejected the configured server key. Update ELEVENLABS_API_KEY in Secrets.'
              : `ElevenLabs voices request failed (${voiceRes.status}).`,
        });
        return;
      }

      const data = (await voiceRes.json()) as {
        voices?: Array<{
          voice_id: string;
          name: string;
          category?: string;
          labels?: Record<string, string>;
          preview_url?: string;
        }>;
      };

      const voices = (data.voices || []).map((v) => ({
        voiceId: v.voice_id,
        name: v.name,
        category: v.category || 'premade',
        accent: v.labels?.accent || '',
        gender: v.labels?.gender || '',
        description: v.labels?.description || v.labels?.use_case || '',
        previewUrl: v.preview_url || '',
      }));

      res.json({ configured: true, voices });
    } catch (err) {
      console.error('Voices route error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ configured: false, voices: [], message: 'Failed to load voices.' });
    }
  });

  app.post('/api/tts', async (req, res) => {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        configured: false,
        fallback: 'browser-tts',
        error: 'ELEVENLABS_API_KEY is not configured in server Secrets.',
      });
      return;
    }

    try {
      const body = req.body ?? {};
      const text = typeof body.text === 'string' ? body.text.trim().slice(0, 2000) : '';
      if (!text) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const rawVoiceId =
        typeof body.voiceId === 'string' && body.voiceId.trim()
          ? body.voiceId.trim()
          : process.env.ELEVENLABS_DEFAULT_VOICE_ID?.trim() || '21m00Tcm4TlvDq8ikWAM';

      if (!SAFE_VOICE_ID_RE.test(rawVoiceId)) {
        res.status(400).json({ error: 'Invalid voice ID format.' });
        return;
      }

      const rawSpeed = Number(body.speed);
      const speed = Number.isFinite(rawSpeed) ? Math.min(1.2, Math.max(0.7, rawSpeed)) : 1.0;

      const ttsRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(rawVoiceId)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': apiKey,
            Accept: 'audio/mpeg',
          },
          body: JSON.stringify({
            text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: 0.48,
              similarity_boost: 0.78,
              style: 0.25,
              use_speaker_boost: true,
              speed,
            },
          }),
        }
      );

      if (!ttsRes.ok) {
        res.status(ttsRes.status === 401 ? 401 : 502).json({
          fallback: 'browser-tts',
          error:
            ttsRes.status === 401
              ? 'ElevenLabs rejected the configured server key.'
              : `ElevenLabs synthesis failed (${ttsRes.status}).`,
        });
        return;
      }

      const audioBuffer = Buffer.from(await ttsRes.arrayBuffer());
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      res.send(audioBuffer);
    } catch (err) {
      console.error('TTS route error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ fallback: 'browser-tts', error: 'Unable to synthesize speech.' });
    }
  });

  app.post('/api/voice-clone', async (req, res) => {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        configured: false,
        error: 'Configure ELEVENLABS_API_KEY in server Secrets before submitting voice samples.',
      });
      return;
    }

    try {
      const body = req.body ?? {};
      if (body.consent !== true) {
        res.status(400).json({ error: 'Explicit owner voice-cloning consent is required.' });
        return;
      }

      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
      const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.split(';')[0].trim() : 'audio/webm';
      const description =
        typeof body.description === 'string'
          ? body.description.trim().slice(0, 240)
          : 'Authorized owner voice sample recorded in ULTRON AI Voice Studio';

      if (!name || !audioBase64) {
        res.status(400).json({ error: 'Voice name and recorded audio sample are required.' });
        return;
      }
      if (!ALLOWED_AUDIO_MIMES.has(mimeType)) {
        res.status(400).json({ error: 'Unsupported audio MIME type.' });
        return;
      }

      const audioBytes = Buffer.from(audioBase64, 'base64');
      if (audioBytes.length < 1024 || audioBytes.length > 8 * 1024 * 1024) {
        res.status(400).json({ error: 'Audio sample must be between 1 KB and 8 MB.' });
        return;
      }

      const form = new FormData();
      form.append('name', name);
      form.append('description', description);
      const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('mpeg') ? 'mp3' : 'webm';
      form.append('files', new Blob([audioBytes], { type: mimeType }), `ultron-sample.${ext}`);

      const cloneRes = await fetch('https://api.elevenlabs.io/v1/voices/add', {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
        },
        body: form,
      });

      if (!cloneRes.ok) {
        const text = await cloneRes.text().catch(() => '');
        res.status(cloneRes.status === 401 ? 401 : 502).json({
          error: `ElevenLabs voice clone request failed (${cloneRes.status}).`,
          detail: text.slice(0, 200),
        });
        return;
      }

      const data = (await cloneRes.json()) as { voice_id?: string };
      res.json({
        success: true,
        voiceId: data.voice_id || '',
        name,
      });
    } catch (err) {
      console.error('Voice clone route error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ error: 'Failed to submit voice clone sample.' });
    }
  });

  app.get('/api/android-kit/manifest', (_req, res) => {
    const baseUrl = process.env.APP_URL || `http://localhost:${PORT}`;
    const files = getAndroidKitFiles(baseUrl).map(({ path: filePath, title, category, content }) => ({
      path: filePath,
      title,
      category,
      content,
    }));
    res.json({ files });
  });

  app.get('/api/android-kit/download', async (_req, res) => {
    try {
      const baseUrl = process.env.APP_URL || 'https://YOUR_ULTRON_BACKEND_URL';
      const zipBuffer = await buildAndroidKitZip(baseUrl);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="UltronAI-Android-Kotlin-Kit.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuffer);
    } catch (err) {
      console.error('Android kit zip error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ error: 'Unable to build Android source kit ZIP.' });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ULTRON AI server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
