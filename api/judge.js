/* ==========================================================================
   Longshot — Vercel Serverless AI Referee (POST /api/judge, GET /api/judge?stats=1)
   Uses official @google/genai SDK (Interactions API + structured JSON output)
   with gemini-3.5-flash-lite. Keeps GEMINI_API_KEY strictly server-side.

   Global Permanent Shared Memory (Zero extra npm packages!):
   - If UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set in Vercel:
     Every Gemini verdict (accepted or rejected) is saved PERMANENTLY in Upstash
     Redis so EVERY player worldwide immediately shares it without hitting Gemini again!
   - Also keeps fast in-memory cache + 30-day Vercel CDN cache headers.
   - Without GEMINI_API_KEY, returns 503 and the game runs 100% offline.
   ========================================================================== */

import { GoogleGenAI } from "@google/genai";

const MODEL = "gemini-3.5-flash-lite";
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PLAYER_REQ = 45; // per playerId per minute (generous for AI-first play)
const RATE_MAX_IP_REQ = 180;    // high ceiling so 12 friends on the same Wi-Fi never block each other
const MAX_CACHE_ENTRIES = 5000;
const JUDGE_TIMEOUT_MS = 6500;
const TIER_DISTANCES = {
  practice: 10,
  meadow: 100,
  glade: 200,
  ridge: 300,
  cloud: 600,
  horizon: 1000,
};
const VALID_TIERS = Object.keys(TIER_DISTANCES);
const REDIS_PREFIX = "ls:v1:";
const REDIS_LEARNED_SET = "ls:learned:ids";

const verdictCache = new Map();
const rateBuckets = new Map();

function normalizeKey(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length) return fwd.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

function checkBucket(key, maxReq) {
  const now = Date.now();
  const recent = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= maxReq) {
    rateBuckets.set(key, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  if (rateBuckets.size > 6000) {
    const firstKey = rateBuckets.keys().next().value;
    if (firstKey) rateBuckets.delete(firstKey);
  }
  return true;
}

function checkRateLimit(ip, playerId) {
  // Always guard total IP ceiling (generous for shared home Wi-Fi / parties)
  if (!checkBucket(`ip:${ip}`, RATE_MAX_IP_REQ)) return false;
  // Per-player limit so one person spamming never affects friends beside them
  if (playerId) return checkBucket(`pid:${playerId}`, RATE_MAX_PLAYER_REQ);
  return true;
}

function cacheSet(key, value) {
  if (verdictCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = verdictCache.keys().next().value;
    if (firstKey) verdictCache.delete(firstKey);
  }
  verdictCache.set(key, value);
}

/* ------------------------------------------------------------------
   Upstash Redis REST helpers (permanent global shared memory!)
------------------------------------------------------------------ */
function getRedisConfig() {
  const url = String(
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || ""
  ).trim().replace(/\/+$/, "");
  const token = String(
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || ""
  ).trim();
  return url && token ? { url, token } : null;
}

async function redisCmd(commandArray) {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commandArray),
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const data = await res.json();
    return data && "result" in data ? data.result : null;
  } catch {
    return null;
  }
}

async function redisGetVerdict(cacheKey) {
  const raw = await redisCmd(["GET", `${REDIS_PREFIX}${cacheKey}`]);
  if (typeof raw !== "string" || !raw) return null;
  return safeJsonParse(raw);
}

async function redisSaveVerdict(cacheKey, canonicalKey, verdict) {
  const cfg = getRedisConfig();
  if (!cfg) return false;
  const payload = JSON.stringify(verdict);
  // Permanent storage (no EX expiry) so every player worldwide shares learned answers forever!
  await redisCmd(["SET", `${REDIS_PREFIX}${cacheKey}`, payload]);
  if (canonicalKey && canonicalKey !== cacheKey) {
    await redisCmd(["SET", `${REDIS_PREFIX}${canonicalKey}`, payload]);
  }
  if (verdict.accepted) {
    await redisCmd(["SADD", REDIS_LEARNED_SET, canonicalKey || cacheKey]);
  }
  return true;
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  // Optional health/stats endpoint: GET /api/judge?stats=1
  if (req.method === "GET") {
    const redisCfg = getRedisConfig();
    const learnedCount = redisCfg ? Number((await redisCmd(["SCARD", REDIS_LEARNED_SET])) || 0) : 0;
    return res.status(200).json({
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      sharedDbConfigured: Boolean(redisCfg),
      memoryCacheEntries: verdictCache.size,
      sharedLearnedCount: learnedCount,
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      available: false,
      unconfigured: true,
      accepted: false,
      reason: "AI referee is not configured on this server.",
    });
  }

  const body = typeof req.body === "string" ? safeJsonParse(req.body) : (req.body || {});
  const questionId = String(body.questionId || "").trim().slice(0, 40);
  const prompt = String(body.prompt || "").trim().slice(0, 220);
  const condition = String(body.condition || "").trim().slice(0, 320);
  const answer = String(body.answer || "").trim().slice(0, 60);

  const normAnswer = normalizeKey(answer);
  if (!questionId || !prompt || !normAnswer || normAnswer.length < 2) {
    return res.status(400).json({ error: "Invalid question or answer input." });
  }

  const cacheKey = `${questionId}::${normAnswer}`;

  // 1) Fast in-memory cache check (does NOT consume player rate limit!)
  if (verdictCache.has(cacheKey)) {
    res.setHeader("Cache-Control", "public, s-maxage=2592000, stale-while-revalidate=86400");
    return res.status(200).json({ ...verdictCache.get(cacheKey), cached: true, source: "memory" });
  }

  // 2) Permanent global Upstash Redis check (shared across ALL players worldwide, does NOT consume rate limit!)
  const sharedHit = await redisGetVerdict(cacheKey);
  if (sharedHit && typeof sharedHit.accepted === "boolean") {
    cacheSet(cacheKey, sharedHit);
    res.setHeader("Cache-Control", "public, s-maxage=2592000, stale-while-revalidate=86400");
    return res.status(200).json({ ...sharedHit, cached: true, source: "shared-db" });
  }

  // 3) Only apply rate limiting when we actually have to call Google Gemini
  const ip = getClientIp(req);
  const playerId = String(body.playerId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 36);
  if (!checkRateLimit(ip, playerId)) {
    return res.status(429).json({
      available: true,
      accepted: false,
      rateLimited: true,
      reason: "Too many AI checks — please wait a moment.",
    });
  }

  const ai = new GoogleGenAI({ apiKey });
  const refereePrompt = [
    "You are a strict, accurate trivia referee for Longshot, a rare-answer archery trivia game.",
    `Question: ${prompt}`,
    condition ? `Exact inclusion condition: ${condition}` : "",
    `Player answer: ${answer}`,
    "",
    "1) Decide if the player's answer is factually valid and satisfies the exact question condition.",
    "   Accept natural English names, common shorthand (e.g. 'hubble' for Hubble Space Telescope, 'butterfly' for butterfly stroke, 'helicopter' for aircraft), and minor typos.",
    "   Be strict about category boundaries (reject vague words, jokes, wrong types, or gibberish).",
    "2) If valid, return its clean canonical English name in canonicalName (capitalize properly).",
    "3) If valid, rate how famous/common this answer is for an average player using tier:",
    "   - practice (Yard, 10 m): extremely famous, top 1-3 most obvious answers (e.g. Airplane, Helicopter, Queen, Beatles, Earth, Lion, Pizza).",
    "   - meadow (Field, 100 m): very well-known, everyday pick most people know (e.g. Drone, Fighter jet, Coldplay, Nirvana, Cheddar, Tiger).",
    "   - glade (Canopy, 200 m): common but takes a moment of thought (e.g. Seaplane, Paramore, Foo Fighters, Brie, Aardwolf).",
    "   - ridge (Summit, 300 m): solid trivia knowledge, moderately familiar.",
    "   - cloud (Orbit, 600 m): obscure or specialist answer few casual players name.",
    "   - horizon (Beyond, 1000 m): genuinely rare, deep-cut, expert-level valid answer.",
    "   If rejected, set tier to 'ridge'.",
    "4) Keep reason to one short sentence (max 15 words).",
  ].filter(Boolean).join("\n");

  const schema = {
    type: "object",
    properties: {
      accepted: { type: "boolean", description: "True only if factually valid and matches exact condition." },
      canonicalName: { type: "string", description: "Clean canonical name if accepted, otherwise empty string." },
      tier: { type: "string", enum: VALID_TIERS, description: "Rarity/fame tier of the accepted answer." },
      reason: { type: "string", description: "Short factual reason (max 15 words)." },
    },
    required: ["accepted", "canonicalName", "tier", "reason"],
  };

  try {
    const call = ai.interactions.create({
      model: MODEL,
      input: refereePrompt,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema,
      },
    });

    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("AI referee timeout")), JUDGE_TIMEOUT_MS)
    );

    const interaction = await Promise.race([call, timeout]);
    const parsed = safeJsonParse(interaction?.output_text);

    if (!parsed || typeof parsed.accepted !== "boolean") {
      return res.status(502).json({ available: true, accepted: false, reason: "Invalid AI response." });
    }

    const tier = parsed.accepted && VALID_TIERS.includes(parsed.tier) ? parsed.tier : (parsed.accepted ? "ridge" : null);
    const distance = tier ? TIER_DISTANCES[tier] : 0;
    const canonicalName = parsed.accepted ? String(parsed.canonicalName || answer).trim().slice(0, 60) : "";

    const result = {
      available: true,
      accepted: parsed.accepted,
      canonicalName,
      reason: String(parsed.reason || "").trim().slice(0, 140),
      distance,
      tier,
      learnedAt: new Date().toISOString(),
    };

    const normCanonical = normalizeKey(canonicalName);
    const canonicalKey = parsed.accepted && normCanonical ? `${questionId}::${normCanonical}` : null;

    cacheSet(cacheKey, result);
    if (canonicalKey && canonicalKey !== cacheKey) cacheSet(canonicalKey, result);
    await redisSaveVerdict(cacheKey, canonicalKey, result);

    res.setHeader("Cache-Control", "public, s-maxage=2592000, stale-while-revalidate=86400");
    return res.status(200).json({ ...result, cached: false, source: "gemini" });
  } catch (err) {
    const isTimeout = err?.message === "AI referee timeout";
    return res.status(503).json({
      available: true,
      transient: true,
      accepted: false,
      reason: isTimeout
        ? "AI check timed out — please try again."
        : "AI referee is busy — please try again.",
    });
  }
}

function safeJsonParse(str) {
  if (typeof str !== "string") return null;
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}
