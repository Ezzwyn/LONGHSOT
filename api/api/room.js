/* ==========================================================================
   Longshot — Live Multiplayer Rooms API (Up to 12 Players, Zero Extra Deps)
   Endpoints:
     GET  /api/room?health=1              -> { configured: true/false }
     GET  /api/room?code=ABC123&pid=...   -> sanitized room state (answers hidden until reveal!)
     POST /api/room                       -> create | join | settings | start | submit | advance | rematch | leave

   Storage: Upstash Redis REST API (same free database as api/judge.js!).
   Reads UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
   (or KV_REST_API_URL / KV_REST_API_TOKEN fallback).
   Every room auto-expires after 2 hours (EX 7200) so storage stays tiny.
   ========================================================================== */

const ROOM_PREFIX = "ls:room:v1:";
const ROOM_TTL_SEC = 7200;
const MAX_PLAYERS = 12;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I confusion
const TIER_DISTANCES = {
  practice: 10,
  meadow: 100,
  glade: 200,
  ridge: 300,
  cloud: 600,
  horizon: 1000,
};
const VALID_THEMES = [
  "Sports",
  "Geography",
  "Science",
  "General Knowledge",
  "Politics",
  "Wildlife",
  "Mixed Range",
];
const VALID_DIFFS = ["easy", "medium", "hard"];
const VALID_STREAKS = ["fire", "sparkles", "bubbles", "lightning", "void", "frost"];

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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commandArray),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data && "result" in data ? data.result : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadRoom(code) {
  const raw = await redisCmd(["GET", `${ROOM_PREFIX}${code}`]);
  if (typeof raw !== "string" || !raw) return null;
  return safeJsonParse(raw);
}

async function saveRoom(room) {
  room.updatedAt = Date.now();
  await redisCmd(["SET", `${ROOM_PREFIX}${room.code}`, JSON.stringify(room), "EX", ROOM_TTL_SEC]);
}

function safeJsonParse(str) {
  if (typeof str !== "string") return null;
  try { return JSON.parse(str); } catch { return null; }
}

function cleanCode(raw) {
  return String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

function cleanName(raw) {
  const cleaned = String(raw || "").replace(/[^\p{L}\p{N}\s._'-]/gu, "").trim().slice(0, 18);
  return cleaned || "Archer";
}

function cleanId(raw) {
  return String(raw || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 36);
}

function normalizeAnswerKey(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function genCode() {
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

function scoreRound(room) {
  const qIdx = room.qIndex;
  if (!room.submissions) room.submissions = {};
  const subs = room.submissions[qIdx] || {};
  const dupRule = room.settings.dupRule === "split" ? "split" : "equal";

  // Count how many players gave each normalized valid answer
  const counts = {};
  for (const p of room.players) {
    const s = subs[p.id];
    if (s && s.mode === "hit" && s.normKey) {
      counts[s.normKey] = (counts[s.normKey] || 0) + 1;
    }
  }

  const results = [];
  for (const p of room.players) {
    const s = subs[p.id] || { mode: "timeout", display: "", normKey: "", tier: null, baseDistance: 0 };
    let awarded = 0;
    let sharedBy = 1;
    if (s.mode === "hit" && s.baseDistance > 0) {
      sharedBy = counts[s.normKey] || 1;
      awarded = dupRule === "split" && sharedBy > 1
        ? Math.max(1, Math.round(s.baseDistance / sharedBy))
        : s.baseDistance;
      p.score = (p.score || 0) + awarded;
      if (awarded > (p.bestShot || 0)) {
        p.bestShot = awarded;
        p.bestAnswer = s.display || "";
      }
    }
    results.push({
      playerId: p.id,
      name: p.name,
      avatar: p.avatar,
      streak: p.streak,
      mode: s.mode,
      display: s.display || (s.mode === "skip" ? "Skipped" : "Time's up"),
      tier: s.tier || null,
      baseDistance: s.baseDistance || 0,
      awarded,
      sharedBy,
      totalAfter: p.score || 0,
    });
  }

  results.sort((a, b) => b.awarded - a.awarded || b.totalAfter - a.totalAfter);
  if (!room.history) room.history = [];
  room.history[qIdx] = {
    qIndex: qIdx,
    questionId: room.questionIds[qIdx] || "",
    dupRule,
    results,
  };
  room.phase = "reveal";
  room.revealAt = Date.now();
}

function maybeAutoReveal(room) {
  if (room.phase !== "playing") return false;
  const subs = (room.submissions && room.submissions[room.qIndex]) || {};
  const allSubmitted = room.players.length > 0 && room.players.every((p) => Boolean(subs[p.id]));
  const expired = room.roundEndsAt && Date.now() >= room.roundEndsAt + 600;
  if (allSubmitted || expired) {
    scoreRound(room);
    return true;
  }
  return false;
}

function sanitizeRoom(room, viewerPid) {
  const subs = (room.submissions && room.submissions[room.qIndex]) || {};
  const canSeeAnswers = room.phase === "reveal" || room.phase === "finished";
  const lastReveal = canSeeAnswers && room.history && room.history[room.qIndex] ? room.history[room.qIndex] : null;

  const players = room.players.map((p) => {
    const s = subs[p.id];
    return {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      streak: p.streak,
      isHost: p.id === room.hostId,
      score: p.score || 0,
      bestShot: p.bestShot || 0,
      bestAnswer: p.bestAnswer || "",
      locked: Boolean(s),
      mySubmission: p.id === viewerPid && s ? {
        mode: s.mode,
        display: s.display,
        tier: s.tier,
        baseDistance: s.baseDistance,
      } : null,
    };
  });

  const standings = [...players].sort((a, b) => b.score - a.score || b.bestShot - a.bestShot);

  return {
    code: room.code,
    phase: room.phase,
    hostId: room.hostId,
    maxPlayers: MAX_PLAYERS,
    settings: room.settings,
    qIndex: room.qIndex,
    totalQuestions: room.questionIds.length,
    questionIds: canSeeAnswers || room.phase === "playing" ? room.questionIds : [],
    currentQuestionId: room.questionIds[room.qIndex] || null,
    roundEndsAt: room.roundEndsAt || 0,
    serverNow: Date.now(),
    players,
    standings: canSeeAnswers ? standings : undefined,
    lockedCount: players.filter((p) => p.locked).length,
    reveal: lastReveal,
    historyCount: (room.history || []).filter(Boolean).length,
  };
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  const redisCfg = getRedisConfig();

  if (req.method === "GET") {
    if (req.query?.health === "1") {
      return res.status(200).json({ configured: Boolean(redisCfg), maxPlayers: MAX_PLAYERS });
    }
    if (!redisCfg) {
      return res.status(503).json({
        configured: false,
        error: "Multiplayer database is not connected yet. Add Upstash Redis in Vercel Storage.",
      });
    }
    const code = cleanCode(req.query?.code);
    const pid = cleanId(req.query?.pid);
    if (code.length < 4) return res.status(400).json({ error: "Enter a valid room code." });
    const room = await loadRoom(code);
    if (!room) return res.status(404).json({ error: "Room not found or expired." });
    if (maybeAutoReveal(room)) await saveRoom(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!redisCfg) {
    return res.status(503).json({
      configured: false,
      error: "Multiplayer database is not connected yet. Add Upstash Redis in Vercel Storage.",
    });
  }

  const body = typeof req.body === "string" ? safeJsonParse(req.body) : (req.body || {});
  const action = String(body.action || "").trim();
  const pid = cleanId(body.playerId);
  if (!pid || pid.length < 4) return res.status(400).json({ error: "Missing player ID." });

  if (action === "create") {
    let code = genCode();
    for (let i = 0; i < 4; i += 1) {
      const exists = await loadRoom(code);
      if (!exists) break;
      code = genCode();
    }
    const s = body.settings || {};
    const settings = {
      theme: VALID_THEMES.includes(s.theme) ? s.theme : "General Knowledge",
      difficulty: VALID_DIFFS.includes(s.difficulty) ? s.difficulty : "easy",
      questionCount: Math.max(5, Math.min(20, Number(s.questionCount) || 10)),
      timerSec: Math.max(15, Math.min(45, Number(s.timerSec) || 25)),
      dupRule: s.dupRule === "split" ? "split" : "equal",
    };
    const room = {
      code,
      phase: "lobby",
      hostId: pid,
      settings,
      questionIds: [],
      qIndex: 0,
      roundEndsAt: 0,
      submissions: {},
      history: [],
      players: [{
        id: pid,
        name: cleanName(body.name),
        avatar: cleanId(body.avatar) || "ranger",
        streak: VALID_STREAKS.includes(body.streak) ? body.streak : "fire",
        score: 0,
        bestShot: 0,
        bestAnswer: "",
        joinedAt: Date.now(),
      }],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveRoom(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
  }

  const code = cleanCode(body.code);
  if (code.length < 4) return res.status(400).json({ error: "Invalid room code." });
  const room = await loadRoom(code);
  if (!room) return res.status(404).json({ error: "Room not found or expired." });

  if (action === "join") {
    const existing = room.players.find((p) => p.id === pid);
    if (existing) {
      existing.name = cleanName(body.name);
      existing.avatar = cleanId(body.avatar) || existing.avatar;
      existing.streak = VALID_STREAKS.includes(body.streak) ? body.streak : existing.streak;
      await saveRoom(room);
      return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
    }
    if (room.phase !== "lobby") {
      return res.status(409).json({ error: "Match already started — ask host for a rematch or create a new room." });
    }
    if (room.players.length >= MAX_PLAYERS) {
      return res.status(409).json({ error: `Room is full (${MAX_PLAYERS}/${MAX_PLAYERS} players).` });
    }
    room.players.push({
      id: pid,
      name: cleanName(body.name),
      avatar: cleanId(body.avatar) || "ranger",
      streak: VALID_STREAKS.includes(body.streak) ? body.streak : "fire",
      score: 0,
      bestShot: 0,
      bestAnswer: "",
      joinedAt: Date.now(),
    });
    await saveRoom(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
  }

  if (action === "settings") {
    if (room.hostId !== pid) return res.status(403).json({ error: "Only the host can change room settings." });
    if (room.phase !== "lobby") return res.status(409).json({ error: "Cannot edit settings mid-match." });
    const s = body.settings || {};
    if (VALID_THEMES.includes(s.theme)) room.settings.theme = s.theme;
    if (VALID_DIFFS.includes(s.difficulty)) room.settings.difficulty = s.difficulty;
    if (s.questionCount !== undefined) room.settings.questionCount = Math.max(5, Math.min(20, Number(s.questionCount) || 10));
    if (s.timerSec !== undefined) room.settings.timerSec = Math.max(15, Math.min(45, Number(s.timerSec) || 25));
    if (s.dupRule === "split" || s.dupRule === "equal") room.settings.dupRule = s.dupRule;
    await saveRoom(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
  }

  if (action === "start" || action === "rematch") {
    if (room.hostId !== pid) return res.status(403).json({ error: "Only the host can start the match." });
    const qIds = Array.isArray(body.questionIds)
      ? body.questionIds.map((x) => cleanId(x)).filter(Boolean).slice(0, 20)
      : [];
    if (qIds.length < 1) return res.status(400).json({ error: "No questions provided." });
    room.questionIds = qIds;
    room.qIndex = 0;
    room.submissions = {};
    room.history = [];
    room.phase = "playing";
    room.roundEndsAt = Date.now() + (room.settings.timerSec * 1000);
    for (const p of room.players) {
      p.score = 0;
      p.bestShot = 0;
      p.bestAnswer = "";
    }
    await saveRoom(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
  }

  if (action === "submit") {
    if (room.phase !== "playing") {
      maybeAutoReveal(room);
      return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
    }
    const qIdx = Number(body.qIndex);
    if (qIdx !== room.qIndex) {
      return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
    }
    if (!room.players.some((p) => p.id === pid)) {
      return res.status(403).json({ error: "You are not in this room." });
    }
    if (!room.submissions) room.submissions = {};
    if (!room.submissions[qIdx]) room.submissions[qIdx] = {};
    if (!room.submissions[qIdx][pid]) {
      const mode = body.mode === "hit" ? "hit" : (body.mode === "skip" ? "skip" : "timeout");
      const tier = mode === "hit" && TIER_DISTANCES[body.tier] ? body.tier : null;
      const baseDistance = tier ? TIER_DISTANCES[tier] : 0;
      const display = mode === "hit" ? String(body.display || "").trim().slice(0, 60) : "";
      room.submissions[qIdx][pid] = {
        mode,
        display,
        normKey: mode === "hit" ? normalizeAnswerKey(display) : "",
        tier,
        baseDistance,
        at: Date.now(),
      };
    }
    maybeAutoReveal(room);
    await saveRoom(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
  }

  if (action === "advance") {
    if (room.phase !== "reveal") return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
    const isHost = room.hostId === pid;
    const gracePassed = room.revealAt && Date.now() - room.revealAt > 12000;
    if (!isHost && !gracePassed) {
      return res.status(403).json({ error: "Waiting for host to advance." });
    }
    if (room.qIndex + 1 >= room.questionIds.length) {
      room.phase = "finished";
      room.roundEndsAt = 0;
    } else {
      room.qIndex += 1;
      room.phase = "playing";
      room.roundEndsAt = Date.now() + (room.settings.timerSec * 1000);
    }
    await saveRoom(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid) });
  }

  if (action === "leave") {
    room.players = room.players.filter((p) => p.id !== pid);
    if (room.players.length === 0) {
      await redisCmd(["DEL", `${ROOM_PREFIX}${room.code}`]);
      return res.status(200).json({ ok: true, deleted: true });
    }
    if (room.hostId === pid) room.hostId = room.players[0].id;
    maybeAutoReveal(room);
    await saveRoom(room);
    return res.status(200).json({ ok: true, left: true });
  }

  return res.status(400).json({ error: "Unknown room action." });
}
