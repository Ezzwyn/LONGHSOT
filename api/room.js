/* ==========================================================================
   Longshot — Live Multiplayer Rooms API v2 (Up to 12 Players, Atomic & Synced)
   Endpoints:
     GET  /api/room?health=1              -> { configured: true/false }
     GET  /api/room?code=ABC123&pid=...   -> sanitized room state (answers hidden until reveal!)
     POST /api/room                       -> create | join | settings | start | submit | advance | rematch | leave

   Key v2 fixes:
   - Atomic Redis Hash per round (HSET ls:room:v1:CODE:sub:EPOCH:QIDX pid json)
     so two players submitting at the exact same millisecond NEVER overwrite each other!
   - Synchronized start buffer (roundStartsAt = now + 2500 ms) so every phone
     shows the exact same question and starts counting down at the exact same second!
   - Generous +5.0 s server grace window after roundEndsAt so mobile latency or
     an in-flight AI check never turns a valid hit into "Time's up"!
   - Single round-trip room creation with SET ... NX EX 7200!
   - Supports AI-First Referee room setting (aiMode: "ai-first" | "offline").
   ========================================================================== */

const ROOM_PREFIX = "ls:room:v1:";
const SEEN_PREFIX = "ls:seen:v1:";
const ROOM_TTL_SEC = 7200;
const START_SYNC_MS = 2500;
const SUBMIT_GRACE_MS = 12000;
const MAX_PLAYERS = 12;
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

function subHashKey(room, qIdx) {
  const epoch = room.roundEpoch || 1;
  return `${ROOM_PREFIX}${room.code}:sub:${epoch}:${qIdx}`;
}

function parseRedisHash(raw) {
  const out = {};
  if (!Array.isArray(raw)) return out;
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const k = String(raw[i]);
    const parsed = safeJsonParse(raw[i + 1]);
    if (parsed && typeof parsed === "object") out[k] = parsed;
  }
  return out;
}

async function loadSubmissions(room, qIdx = room.qIndex) {
  const raw = await redisCmd(["HGETALL", subHashKey(room, qIdx)]);
  const hashSubs = parseRedisHash(raw);
  // Merge any legacy embedded submissions just in case an older room is still alive
  const legacy = (room.submissions && room.submissions[qIdx]) || {};
  return { ...legacy, ...hashSubs };
}

async function saveSubmissionAtomic(room, qIdx, pid, sub) {
  const key = subHashKey(room, qIdx);
  // HSETNX ensures a player's first valid submission locks cleanly with zero overwrite!
  await redisCmd(["HSETNX", key, pid, JSON.stringify(sub)]);
  await redisCmd(["EXPIRE", key, ROOM_TTL_SEC]);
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
  return String(raw || "").replace(/[^0-9]/g, "").slice(0, 6);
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
  return String(100000 + Math.floor(Math.random() * 900000));
}

function scoreRound(room, subs) {
  const qIdx = room.qIndex;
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

async function maybeAutoReveal(room, subs) {
  if (room.phase !== "playing") return false;
  if (room.history && room.history[room.qIndex]) return false;
  const allSubmitted = room.players.length > 0 && room.players.every((p) => Boolean(subs[p.id]));
  const expired = room.roundEndsAt && Date.now() >= room.roundEndsAt + SUBMIT_GRACE_MS;
  if (allSubmitted || expired) {
    scoreRound(room, subs);
    return true;
  }
  return false;
}

function themeSlug(theme) {
  return String(theme || "general-knowledge").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "general-knowledge";
}

function seenKey(pid, theme) {
  return `${SEEN_PREFIX}${pid}:${themeSlug(theme)}`;
}

const PREFIX_THEME = {
  sp: "Sports",
  ge: "Geography",
  sc: "Science",
  gk: "General Knowledge",
  po: "Politics",
  wi: "Wildlife",
};

function resolveIdTheme(id, fallbackTheme) {
  const pref = String(id || "").slice(0, 2).toLowerCase();
  return PREFIX_THEME[pref] || (fallbackTheme && fallbackTheme !== "Mixed Range" ? fallbackTheme : "General Knowledge");
}

async function savePlayerSeenIds(pid, fallbackTheme, ids) {
  if (!pid || !Array.isArray(ids) || !ids.length) return;
  const grouped = new Map();
  for (const raw of ids.slice(0, 800)) {
    const id = cleanId(raw);
    if (!id) continue;
    const t = resolveIdTheme(id, fallbackTheme);
    if (!grouped.has(t)) grouped.set(t, []);
    grouped.get(t).push(id);
  }
  const tasks = [];
  for (const [t, list] of grouped.entries()) {
    tasks.push(redisCmd(["SADD", seenKey(pid, t), ...list]));
  }
  await Promise.all(tasks);
}

async function getGroupAvoidIds(room) {
  const players = Array.isArray(room.players) ? room.players : [];
  if (!players.length) return [];
  const theme = room.settings?.theme || "General Knowledge";
  const keys = theme === "Mixed Range"
    ? VALID_THEMES.filter((t) => t !== "Mixed Range").flatMap((t) => players.map((p) => seenKey(p.id, t)))
    : players.map((p) => seenKey(p.id, theme));
  if (!keys.length) return [];
  const union = await redisCmd(["SUNION", ...keys.slice(0, 80)]);
  return Array.isArray(union) ? union.map((x) => String(x)) : [];
}

async function recordRoundSeenForRoom(room, qIds) {
  const players = Array.isArray(room.players) ? room.players : [];
  const theme = room.settings?.theme || "General Knowledge";
  const cleanIds = (qIds || []).map((x) => cleanId(x)).filter(Boolean);
  if (!players.length || !cleanIds.length) return;
  const grouped = new Map();
  for (const id of cleanIds) {
    const t = resolveIdTheme(id, theme);
    if (!grouped.has(t)) grouped.set(t, []);
    grouped.get(t).push(id);
  }
  const tasks = [];
  for (const [t, ids] of grouped.entries()) {
    for (const p of players) {
      tasks.push(redisCmd(["SADD", seenKey(p.id, t), ...ids]));
    }
  }
  await Promise.all(tasks);
}

function sanitizeRoom(room, viewerPid, subs = {}, avoidIds = undefined) {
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
    roundEpoch: room.roundEpoch || 1,
    settings: {
      ...room.settings,
      aiMode: room.settings.aiMode === "offline" ? "offline" : "ai-first",
    },
    qIndex: room.qIndex,
    totalQuestions: room.questionIds.length,
    questionIds: canSeeAnswers || room.phase === "playing" ? room.questionIds : [],
    currentQuestionId: room.questionIds[room.qIndex] || null,
    roundStartsAt: room.roundStartsAt || 0,
    roundEndsAt: room.roundEndsAt || 0,
    graceEndsAt: room.roundEndsAt ? room.roundEndsAt + SUBMIT_GRACE_MS : 0,
    serverNow: Date.now(),
    players,
    standings: canSeeAnswers ? standings : undefined,
    lockedCount: players.filter((p) => p.locked).length,
    reveal: lastReveal,
    historyCount: (room.history || []).filter(Boolean).length,
    avoidIds: Array.isArray(avoidIds) ? avoidIds : undefined,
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
    if (code.length !== 6) return res.status(400).json({ error: "Enter a valid 6-digit room code." });
    const room = await loadRoom(code);
    if (!room) return res.status(404).json({ error: "Room not found or expired." });
    const subs = room.phase === "playing" ? await loadSubmissions(room, room.qIndex) : {};
    if (await maybeAutoReveal(room, subs)) {
      await saveRoom(room);
    }
    const wantAvoid = pid === room.hostId && (room.phase === "lobby" || room.phase === "finished");
    const avoidIds = wantAvoid ? await getGroupAvoidIds(room) : undefined;
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, subs, avoidIds) });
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
    const s = body.settings || {};
    const settings = {
      theme: VALID_THEMES.includes(s.theme) ? s.theme : "General Knowledge",
      difficulty: VALID_DIFFS.includes(s.difficulty) ? s.difficulty : "easy",
      questionCount: Math.max(5, Math.min(20, Number(s.questionCount) || 10)),
      timerSec: Math.max(15, Math.min(45, Number(s.timerSec) || 25)),
      dupRule: s.dupRule === "split" ? "split" : "equal",
      aiMode: s.aiMode === "offline" ? "offline" : "ai-first",
    };

    // Single atomic round-trip with SET ... NX EX 7200 (tiny collision retry just in case)
    let room = null;
    for (let i = 0; i < 3; i += 1) {
      const code = genCode();
      const candidate = {
        code,
        phase: "lobby",
        hostId: pid,
        roundEpoch: 1,
        settings,
        questionIds: [],
        qIndex: 0,
        roundStartsAt: 0,
        roundEndsAt: 0,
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
      const ok = await redisCmd(["SET", `${ROOM_PREFIX}${code}`, JSON.stringify(candidate), "EX", ROOM_TTL_SEC, "NX"]);
      if (ok === "OK") {
        room = candidate;
        break;
      }
    }
    if (!room) return res.status(503).json({ error: "Could not allocate room code — please retry." });
    if (Array.isArray(body.seenIds) && body.seenIds.length) {
      await savePlayerSeenIds(pid, settings.theme, body.seenIds);
    }
    const avoidIds = await getGroupAvoidIds(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, {}, avoidIds) });
  }

  const code = cleanCode(body.code);
  if (code.length !== 6) return res.status(400).json({ error: "Invalid 6-digit room code." });
  const room = await loadRoom(code);
  if (!room) return res.status(404).json({ error: "Room not found or expired." });

  if (action === "join") {
    const existing = room.players.find((p) => p.id === pid);
    if (existing) {
      existing.name = cleanName(body.name);
      existing.avatar = cleanId(body.avatar) || existing.avatar;
      existing.streak = VALID_STREAKS.includes(body.streak) ? body.streak : existing.streak;
      await saveRoom(room);
      const subs = room.phase === "playing" ? await loadSubmissions(room, room.qIndex) : {};
      return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, subs) });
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
    if (Array.isArray(body.seenIds) && body.seenIds.length) {
      await savePlayerSeenIds(pid, room.settings.theme, body.seenIds);
    }
    const avoidIds = pid === room.hostId ? await getGroupAvoidIds(room) : undefined;
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, {}, avoidIds) });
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
    if (s.aiMode === "offline" || s.aiMode === "ai-first") room.settings.aiMode = s.aiMode;
    await saveRoom(room);
    const avoidIds = await getGroupAvoidIds(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, {}, avoidIds) });
  }

  if (action === "start" || action === "rematch") {
    if (room.hostId !== pid) return res.status(403).json({ error: "Only the host can start the match." });
    const qIds = Array.isArray(body.questionIds)
      ? body.questionIds.map((x) => cleanId(x)).filter(Boolean).slice(0, 20)
      : [];
    if (qIds.length < 1) return res.status(400).json({ error: "No questions provided." });
    const now = Date.now();
    room.roundEpoch = (room.roundEpoch || 1) + 1;
    room.questionIds = qIds;
    room.qIndex = 0;
    room.submissions = {};
    room.history = [];
    room.phase = "playing";
    room.roundStartsAt = now + START_SYNC_MS;
    room.roundEndsAt = room.roundStartsAt + (room.settings.timerSec * 1000);
    for (const p of room.players) {
      p.score = 0;
      p.bestShot = 0;
      p.bestAnswer = "";
    }
    await saveRoom(room);
    // Permanently save played IDs for EVERY player in the room so nobody gets repeats even after closing the app!
    await recordRoundSeenForRoom(room, qIds);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, {}) });
  }

  if (action === "submit") {
    if (!room.players.some((p) => p.id === pid)) {
      return res.status(403).json({ error: "You are not in this room." });
    }
    const qIdx = Number(body.qIndex);
    if (room.phase !== "playing" || qIdx !== room.qIndex) {
      const curSubs = room.phase === "playing" ? await loadSubmissions(room, room.qIndex) : {};
      return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, curSubs) });
    }
    const mode = body.mode === "hit" ? "hit" : (body.mode === "skip" ? "skip" : "timeout");
    const tier = mode === "hit" && TIER_DISTANCES[body.tier] ? body.tier : null;
    const baseDistance = tier ? TIER_DISTANCES[tier] : 0;
    const display = mode === "hit" ? String(body.display || "").trim().slice(0, 60) : "";
    const sub = {
      mode,
      display,
      normKey: mode === "hit" ? normalizeAnswerKey(display) : "",
      tier,
      baseDistance,
      at: Date.now(),
    };
    await saveSubmissionAtomic(room, qIdx, pid, sub);

    // Reload room + atomic hash so concurrent submissions from other players are ALL preserved!
    const freshRoom = (await loadRoom(code)) || room;
    const subs = await loadSubmissions(freshRoom, qIdx);
    if (await maybeAutoReveal(freshRoom, subs)) {
      await saveRoom(freshRoom);
    }
    return res.status(200).json({ ok: true, room: sanitizeRoom(freshRoom, pid, subs) });
  }

  if (action === "advance") {
    if (room.phase !== "reveal") {
      const subs = room.phase === "playing" ? await loadSubmissions(room, room.qIndex) : {};
      return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, subs) });
    }
    const isHost = room.hostId === pid;
    const gracePassed = room.revealAt && Date.now() - room.revealAt > 12000;
    if (!isHost && !gracePassed) {
      return res.status(403).json({ error: "Waiting for host to advance." });
    }
    if (room.qIndex + 1 >= room.questionIds.length) {
      room.phase = "finished";
      room.roundStartsAt = 0;
      room.roundEndsAt = 0;
    } else {
      const now = Date.now();
      room.qIndex += 1;
      room.phase = "playing";
      room.roundStartsAt = now + START_SYNC_MS;
      room.roundEndsAt = room.roundStartsAt + (room.settings.timerSec * 1000);
    }
    await saveRoom(room);
    return res.status(200).json({ ok: true, room: sanitizeRoom(room, pid, {}) });
  }

  if (action === "leave") {
    room.players = room.players.filter((p) => p.id !== pid);
    if (room.players.length === 0) {
      await redisCmd(["DEL", `${ROOM_PREFIX}${room.code}`]);
      return res.status(200).json({ ok: true, deleted: true });
    }
    if (room.hostId === pid) room.hostId = room.players[0].id;
    const subs = room.phase === "playing" ? await loadSubmissions(room, room.qIndex) : {};
    await maybeAutoReveal(room, subs);
    await saveRoom(room);
    return res.status(200).json({ ok: true, left: true });
  }

  return res.status(400).json({ error: "Unknown action." });
}
