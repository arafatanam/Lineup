import { CUTS, FACE_SHAPES, HAIR_TEXTURES, findCut } from '../shared/catalog.js';
import { fromBase64, jpegSize } from './util.js';

const DEFAULT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export class AIError extends Error {
  constructor(userMessage, status = 502) {
    super(userMessage);
    this.userMessage = userMessage;
    this.status = status;
  }
}

async function callGemini(env, model, body) {
  if (!env.GEMINI_API_KEY) throw new AIError('Server is missing GEMINI_API_KEY.', 500);
  const base = env.GEMINI_BASE_URL || DEFAULT_BASE; // override only for local mocks
  const res = await fetch(`${base}/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini error ${res.status}`;
    console.error('Gemini error', model, res.status, msg);
    if (res.status === 429 && JSON.stringify(data?.error?.details || '').includes('PerDay')) {
      throw new AIError('The AI has hit its daily limit. Try again tomorrow.', 503);
    }
    if (res.status === 429) throw new AIError('The AI is busy right now. Try again in a minute.', 503);
    throw new AIError('The AI request failed. Try again.', 502);
  }
  return data;
}

// ---------- Face analysis ----------

const FALLBACK_BY_TEXTURE = {
  straight: ['textured-crop', 'curtains', 'low-taper', 'long-layers'],
  wavy: ['curtains', 'wolf-cut', 'low-taper', 'long-layers'],
  curly: ['curly-taper', 'wolf-cut', 'mid-skin-fade', 'long-layers'],
  coily: ['curly-taper', 'mid-skin-fade', 'buzz-cut', 'pixie'],
};

function analysisPrompt() {
  const list = CUTS.map((c) => `${c.id} (${c.name})`).join(', ');
  return `You are a master barber and hairstylist. Study the person in this photo and return JSON only, in exactly this shape:
{"faceDetected": boolean, "faceShape": "${FACE_SHAPES.join('|')}", "hairTexture": "${HAIR_TEXTURES.join('|')}", "hairLength": "short|medium|long", "summary": "one sentence on what suits this face, max 22 words", "recommendations": [{"cutId": "string", "reason": "max 14 words, tied to this face shape, hairline or texture"}]}
Rules:
- Pick exactly 4 different cutIds from this list, best match first: ${list}.
- Base picks on face shape, hair texture, hairline and current length. Be direct and specific.
- If no single clear human face is visible, set faceDetected to false and leave recommendations empty.`;
}

export async function analyzeFace(env, b64, mimeType) {
  const data = await callGemini(env, env.GEMINI_TEXT_MODEL || 'gemini-3.5-flash-lite', {
    contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mimeType, data: b64 } }, { text: analysisPrompt() }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
  });

  const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  let raw;
  try {
    raw = JSON.parse(text.replace(/^```(?:json)?|```$/g, '').trim());
  } catch {
    throw new AIError('Face analysis came back unreadable. Try again.', 502);
  }
  return normalizeAnalysis(raw);
}

function normalizeAnalysis(raw) {
  const faceShape = FACE_SHAPES.includes(raw.faceShape) ? raw.faceShape : 'oval';
  const hairTexture = HAIR_TEXTURES.includes(raw.hairTexture) ? raw.hairTexture : 'straight';
  const seen = new Set();
  const recommendations = [];

  for (const r of Array.isArray(raw.recommendations) ? raw.recommendations : []) {
    if (recommendations.length === 4) break;
    if (!findCut(r?.cutId) || seen.has(r.cutId)) continue;
    seen.add(r.cutId);
    recommendations.push({ cutId: r.cutId, reason: String(r.reason || '').slice(0, 120) });
  }
  for (const id of FALLBACK_BY_TEXTURE[hairTexture]) {
    if (recommendations.length === 4) break;
    if (seen.has(id)) continue;
    seen.add(id);
    recommendations.push({ cutId: id, reason: `Works well with ${hairTexture} hair.` });
  }

  return {
    faceDetected: raw.faceDetected !== false,
    faceShape,
    hairTexture,
    hairLength: ['short', 'medium', 'long'].includes(raw.hairLength) ? raw.hairLength : 'medium',
    summary: String(raw.summary || '').slice(0, 200),
    recommendations,
  };
}

// ---------- Hair edit ----------

export function buildEditPrompt(cut, color, analysis = {}) {
  const texture = analysis.hairTexture ? `Keep the natural ${analysis.hairTexture} hair texture where the cut allows it.` : '';
  return `Edit this photo of a real person. Change ONLY the hair.
New haircut: ${cut.prompt}.
Hair color: ${color.prompt}.
${texture}
Keep everything else identical: face, identity, facial features, skin tone, expression, eyes, eyebrows, beard and facial hair, ears, clothing, background, lighting, camera angle and framing.
The result must look like an unedited photo taken right after a real haircut: natural hairline, realistic strands, believable volume, correct shadows. No text, no watermark, no filters.`;
}

// IMAGE_MODEL picks the provider: "@cf/..." runs on Cloudflare Workers AI, anything else on Gemini.
export async function editHair(env, b64, mimeType, prompt) {
  const model = env.IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';
  if (model.startsWith('@cf/')) return editHairWorkersAI(env, model, b64, mimeType, prompt);

  const data = await callGemini(env, model, {
    contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mimeType, data: b64 } }, { text: prompt }] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
  });

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const img = parts.find((p) => p.inlineData || p.inline_data);
  if (!img) {
    const reason = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason;
    console.error('Gemini returned no image', reason);
    throw new AIError('The AI could not edit this photo. Try a clearer, front-facing selfie.', 422);
  }
  const d = img.inlineData || img.inline_data;
  return { b64: d.data, mimeType: d.mimeType || d.mime_type || 'image/png' };
}

async function editHairWorkersAI(env, model, b64, mimeType, prompt) {
  if (!env.AI) throw new AIError('Server is missing the AI binding.', 500);
  const bytes = fromBase64(b64);
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('input_image_0', new Blob([bytes], { type: mimeType }), 'photo');

  // Without a size the model returns a square, which breaks the before/after slider.
  // shortcut: JPEG only (the app always uploads JPEG), other types come back square.
  const size = jpegSize(bytes);
  if (size) {
    const scale = Math.min(1, 1024 / Math.max(size.width, size.height));
    form.append('width', String(Math.round(size.width * scale)));
    form.append('height', String(Math.round(size.height * scale)));
  }

  const multipart = new Response(form);
  let out;
  try {
    out = await env.AI.run(model, {
      multipart: { body: multipart.body, contentType: multipart.headers.get('content-type') },
    });
  } catch (e) {
    const msg = String(e?.message || e);
    console.error('Workers AI error', model, msg);
    if (/daily free allocation/i.test(msg)) {
      throw new AIError('Free previews are used up for today. They reset at 00:00 UTC.', 503);
    }
    throw new AIError('The AI request failed. Try again.', 502);
  }
  if (!out?.image) throw new AIError('The AI could not edit this photo. Try a clearer, front-facing selfie.', 422);
  return { b64: out.image, mimeType: 'image/jpeg' };
}
