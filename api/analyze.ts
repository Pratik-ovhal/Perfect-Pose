import { GoogleGenAI } from '@google/genai';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  ALLOWED_GOALS,
  ALLOWED_SKILLS,
  DETAIL_MODEL,
  LIVE_MODEL,
  MAX_IMAGE_BYTES,
  type Goal,
  type SkillLevel,
} from './_lib/config.js';
import {
  buildCompareFallback,
  parseCoachingResponse,
  parseCompareResponse,
} from './_lib/parseResponse.js';
import { buildCoachPrompt, buildComparePrompt, type LocalMetricsInput } from './_lib/prompts.js';
import { checkIpRateLimit } from './_lib/rateLimit.js';

interface AnalyzeRequest extends IncomingMessage {
  body?: unknown;
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function setCorsHeaders(req: IncomingMessage, res: ServerResponse): void {
  const origin = req.headers.origin;
  const allowedEnv = process.env.ALLOWED_ORIGIN;
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';

  if (
    origin &&
    ((allowedEnv && origin === allowedEnv) ||
      (vercelUrl && origin === vercelUrl) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isValidBase64Size(base64: unknown): base64 is string {
  if (typeof base64 !== 'string' || base64.length < 32) return false;
  const approxBytes = Math.ceil((base64.length * 3) / 4);
  return approxBytes <= MAX_IMAGE_BYTES;
}

async function readJsonBody(req: AnalyzeRequest): Promise<Record<string, unknown> | null> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_IMAGE_BYTES * 3) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return JSON.parse(raw) as Record<string, unknown>;
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
}

export default async function handler(req: AnalyzeRequest, res: ServerResponse): Promise<void> {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const ip = getClientIp(req);
  const rateCheck = checkIpRateLimit(ip);
  if (!rateCheck.allowed) {
    res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
    sendJson(res, 429, {
      error: 'Analysis is taking a break, tap Analyze now to retry',
      retryAfterSec: rateCheck.retryAfterSec,
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    sendJson(res, 500, { error: 'Server configuration missing' });
    return;
  }

  let body: Record<string, unknown> | null;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const tooLarge = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE';
    sendJson(res, tooLarge ? 413 : 400, {
      error: tooLarge ? 'Image payload too large (max 1MB)' : 'Invalid JSON body',
    });
    return;
  }

  if (!body) {
    sendJson(res, 400, { error: 'Invalid request payload' });
    return;
  }

  const mode = body.mode === 'detail' || body.mode === 'compare' ? body.mode : 'live';
  const goal = body.goal as Goal;
  if (!ALLOWED_GOALS.includes(goal)) {
    sendJson(res, 400, { error: 'Invalid goal' });
    return;
  }

  // Validate skill_level enum, defaulting to "beginner" if omitted
  const rawSkill = body.skill_level;
  let skillLevel: SkillLevel = 'beginner';
  if (rawSkill !== undefined) {
    if (!ALLOWED_SKILLS.includes(rawSkill as SkillLevel)) {
      sendJson(res, 400, { error: 'Invalid skill_level' });
      return;
    }
    skillLevel = rawSkill as SkillLevel;
  }

  const ai = new GoogleGenAI({ apiKey });

  if (mode === 'compare') {
    const beforeImg = body.beforeImageBase64;
    const afterImg = body.afterImageBase64;
    if (!isValidBase64Size(beforeImg) || !isValidBase64Size(afterImg)) {
      sendJson(res, 400, { error: 'Invalid or oversized comparison images (max 1MB each)' });
      return;
    }

    const beforeMetrics = (body.beforeMetrics as LocalMetricsInput) || {};
    const afterMetrics = (body.afterMetrics as LocalMetricsInput) || {};
    const prompt = buildComparePrompt(
      goal,
      skillLevel,
      beforeMetrics,
      afterMetrics,
      body.beforeCoaching,
      body.afterCoaching
    );

    try {
      const response = await ai.models.generateContent({
        model: DETAIL_MODEL,
        contents: [
          { text: prompt },
          { inlineData: { mimeType: 'image/jpeg', data: beforeImg } },
          { inlineData: { mimeType: 'image/jpeg', data: afterImg } },
        ],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      });
      const result = parseCompareResponse(response.text || '', beforeMetrics, afterMetrics);
      sendJson(res, 200, result);
    } catch (err) {
      if (isRateLimitError(err)) {
        // Return measurement-grounded fallback so Before/After still works gracefully
        sendJson(res, 200, buildCompareFallback(beforeMetrics, afterMetrics));
        return;
      }
      sendJson(res, 502, { error: 'Analysis temporarily unavailable' });
    }
    return;
  }

  // Live or Detail coaching mode
  const imageBase64 = body.imageBase64;
  if (!isValidBase64Size(imageBase64)) {
    sendJson(res, 400, { error: 'Invalid or oversized image (max 1MB)' });
    return;
  }

  const metrics = (body.metrics as LocalMetricsInput) || {};
  const model = mode === 'detail' ? DETAIL_MODEL : LIVE_MODEL;
  const prompt = buildCoachPrompt(goal, skillLevel, metrics);

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        { text: prompt },
        { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
      ],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.35,
      },
    });
    const result = parseCoachingResponse(response.text || '', metrics, goal);
    sendJson(res, 200, result);
  } catch (err) {
    if (isRateLimitError(err)) {
      sendJson(res, 429, {
        error: 'Analysis is taking a break, tap Analyze now to retry',
        retryAfterSec: 15,
      });
      return;
    }
    sendJson(res, 502, { error: 'Analysis temporarily unavailable' });
  }
}
