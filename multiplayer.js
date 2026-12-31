/* ==========================================================================
   Longshot — Live Multiplayer Rooms Client v2 (Up to 12 Players)
   - Preloads tiny 125 KB questions-lite.json on modal open / lobby entry
   - Exact-second server-clock sync (serverNow / roundStartsAt / roundEndsAt)
   - Adaptive polling (1.0 s in lobby/countdown/waiting, 2.2 s while thinking)
   - Lets your own arrow animation finish before popping the Reveal modal!
   - Supports host-selectable Equal vs Split AND AI-First vs Offline Referee!
   ========================================================================== */

(() => {
  "use strict";

  const PID_KEY = "longshot-mp-pid-v1";
  const POLL_FAST_MS = 1000;
  const POLL_NORMAL_MS = 2200;

  let playerId = "";
  try {
    playerId = window.localStorage.getItem(PID_KEY) || "";
    if (!playerId) {
      playerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
      window.localStorage.setItem(PID_KEY, playerId);
    }
  } catch {
    playerId = `p_${Math.random().toString(36).slice(2, 11)}`;
  }

  let currentRoom = null;
  let pollTimeout = null;
  let activeCreateDupRule = "equal";
  let activeCreateAiMode = "ai-first";
  let lastStartedKey = "";
  let lastShownQIdx = -1;
  let lastRevealKey = "";
  let lastFinishedKey = "";
  let pendingRevealWait = false;
  let lastClockOffsetMs = 0;

  const els = {
    btnOpen: document.getElementById("btn-open-mp"),
    modal: document.getElementById("mp-modal"),
    btnClose: document.getElementById("btn-close-mp"),
    statusBanner: document.getElementById("mp-status-banner"),
    entryView: document.getElementById("mp-entry-view"),
    lobbyView: document.getElementById("mp-lobby-view"),
    tabCreate: document.getElementById("mp-tab-create"),
    tabJoin: document.getElementById("mp-tab-join"),
    paneCreate: document.getElementById("mp-pane-create"),
    paneJoin: document.getElementById("mp-pane-join"),
    createTheme: document.getElementById("mp-create-theme"),
    createDiff: document.getElementById("mp-create-diff"),
    createCount: document.getElementById("mp-create-count"),
    createTimer: document.getElementById("mp-create-timer"),
    ruleBtns: Array.from(document.querySelectorAll(".mp-rule-btn")),
    aiBtns: Array.from(document.querySelectorAll(".mp-ai-btn")),
    lobbyRuleRow: document.getElementById("mp-host-rule-row"),
    lobbyRuleBtns: Array.from(document.querySelectorAll(".mp-lobby-rule-btn")),
    btnCreate: document.getElementById("btn-mp-create"),
    joinCode: document.getElementById("mp-join-code"),
    btnJoin: document.getElementById("btn-mp-join"),
    lobbyCode: document.getElementById("mp-lobby-code"),
    lobbySummary: document.getElementById("mp-lobby-summary"),
    btnCopyLink: document.getElementById("btn-mp-copy-link"),
    btnWa: document.getElementById("btn-mp-wa"),
    playerCount: document.getElementById("mp-player-count"),
    playerGrid: document.getElementById("mp-player-grid"),
    btnLeaveLobby: document.getElementById("btn-mp-leave-lobby"),
    btnStart: document.getElementById("btn-mp-start"),
    waitHost: document.getElementById("mp-wait-host"),
    hudBar: document.getElementById("mp-hud-bar"),
    hudCode: document.getElementById("mp-hud-code"),
    hudRule: document.getElementById("mp-hud-rule"),
    hudLocked: document.getElementById("mp-hud-locked"),
    btnLeaveGame: document.getElementById("btn-mp-leave-game"),
    revealModal: document.getElementById("mp-reveal-modal"),
    revealPrompt: document.getElementById("mp-reveal-prompt"),
    revealRuleBadge: document.getElementById("mp-reveal-rule-badge"),
    revealList: document.getElementById("mp-reveal-list"),
    revealWait: document.getElementById("mp-reveal-wait"),
    btnNext: document.getElementById("btn-mp-next"),
    podiumModal: document.getElementById("mp-podium-modal"),
    podiumSub: document.getElementById("mp-podium-sub"),
    podiumList: document.getElementById("mp-podium-list"),
    btnPodiumLeave: document.getElementById("btn-mp-podium-leave"),
    btnRematch: document.getElementById("btn-mp-rematch"),
    rematchWait: document.getElementById("mp-rematch-wait"),
  };

  function bridge() { return window.LONGSHOT_MP_BRIDGE; }
  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }
  function avatarSvg(id) {
    return window.LONGSHOT_AVATARS && window.LONGSHOT_AVATARS.renderAvatarSvg
      ? window.LONGSHOT_AVATARS.renderAvatarSvg(id)
      : "";
  }
  function setBanner(msg) {
    if (!els.statusBanner) return;
    if (!msg) { els.statusBanner.textContent = ""; els.statusBanner.classList.add("hidden"); }
    else { els.statusBanner.textContent = msg; els.statusBanner.classList.remove("hidden"); }
  }
  function ruleText(rule) {
    return rule === "split" ? "Split points" : "Equal points";
  }
  function aiText(aiMode) {
    return aiMode === "offline" ? "Offline list" : "Offline + AI";
  }
  function switchTab(which) {
    const isCreate = which === "create";
    els.tabCreate.classList.toggle("is-active", isCreate);
    els.tabCreate.setAttribute("aria-selected", String(isCreate));
    els.tabJoin.classList.toggle("is-active", !isCreate);
    els.tabJoin.setAttribute("aria-selected", String(!isCreate));
    els.paneCreate.classList.toggle("hidden", !isCreate);
    els.paneJoin.classList.toggle("hidden", isCreate);
    setBanner("");
  }

  async function apiGet(qs) {
    const res = await fetch(`/api/room?${qs}`, { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }
  async function apiPost(payload) {
    const res = await fetch("/api/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, playerId }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  function nextPollDelay(room) {
    if (!room) return POLL_NORMAL_MS;
    if (room.phase === "lobby") return POLL_FAST_MS;
    if (room.phase === "reveal") return POLL_FAST_MS;
    if (room.phase === "playing") {
      const me = room.players.find((p) => p.id === playerId);
      if (me && me.locked) return POLL_FAST_MS;
      const endsAt = room.roundEndsAt || 0;
      if (endsAt && (Date.now() + lastClockOffsetMs) >= endsAt - 4000) return POLL_FAST_MS;
      return POLL_NORMAL_MS;
    }
    return 3500;
  }

  function stopPolling() {
    if (pollTimeout !== null) {
      window.clearTimeout(pollTimeout);
      pollTimeout = null;
    }
  }

  function scheduleNextPoll() {
    stopPolling();
    if (!currentRoom) return;
    const delay = nextPollDelay(currentRoom);
    pollTimeout = window.setTimeout(async () => {
      if (!currentRoom) return;
      if (document.hidden) {
        scheduleNextPoll();
        return;
      }
      const r = await apiGet(`code=${encodeURIComponent(currentRoom.code)}&pid=${encodeURIComponent(playerId)}`);
      if (r.ok && r.data && r.data.room) {
        await applyRoomState(r.data.room);
      }
      scheduleNextPoll();
    }, delay);
  }

  function startPolling() {
    scheduleNextPoll();
  }

  document.addEventListener("visibilitychange", async () => {
    if (!document.hidden && currentRoom) {
      const r = await apiGet(`code=${encodeURIComponent(currentRoom.code)}&pid=${encodeURIComponent(playerId)}`);
      if (r.ok && r.data && r.data.room) await applyRoomState(r.data.room);
      scheduleNextPoll();
    }
  });

  function renderLobby(room) {
    const isHost = room.hostId === playerId;
    els.entryView.classList.add("hidden");
    els.lobbyView.classList.remove("hidden");
    els.modal.classList.remove("hidden");
    els.lobbyCode.textContent = room.code;
    const s = room.settings;
    els.lobbySummary.textContent = `${s.theme} · ${s.difficulty.toUpperCase()} · ${s.questionCount} Q · ${s.timerSec}s · ${ruleText(s.dupRule)} · ${aiText(s.aiMode)}`;
    els.playerCount.textContent = `${room.players.length} / ${room.maxPlayers || 12}`;

    els.lobbyRuleRow.classList.toggle("hidden", !isHost);
    els.lobbyRuleBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.dup === s.dupRule));

    els.playerGrid.innerHTML = room.players.map((p) => `
      <div class="mp-player-chip ${p.isHost ? "is-host" : ""}">
        <span class="mp-player-avatar">${avatarSvg(p.avatar)}</span>
        <div style="min-width:0">
          <div class="mp-player-name">${escapeHtml(p.name)}</div>
          ${p.isHost ? `<span class="mp-host-tag">HOST</span>` : ""}
        </div>
      </div>
    `).join("");

    els.btnStart.classList.toggle("hidden", !isHost);
    els.waitHost.classList.toggle("hidden", isHost);

    // Preload compact question list AND selected theme's offline answers silently in lobby!
    if (bridge() && bridge().preloadLite) bridge().preloadLite();
    if (bridge() && bridge().preloadTheme) bridge().preloadTheme(s.theme);
  }

  function updateHudBar(room) {
    if (!room || room.phase === "lobby") {
      els.hudBar.classList.add("hidden");
      return;
    }
    els.hudBar.classList.remove("hidden");
    els.hudCode.textContent = `ROOM · ${room.code}`;
    els.hudRule.textContent = `${ruleText(room.settings.dupRule)} · ${aiText(room.settings.aiMode)}`;
    els.hudLocked.textContent = `${room.lockedCount} / ${room.players.length} locked in`;
  }

  function showRevealNow(room) {
    const rev = room.reveal;
    if (!rev) return;
    const isHost = room.hostId === playerId;
    const soloRes = document.getElementById("result-panel");
    if (soloRes) soloRes.classList.add("hidden");
    els.revealModal.classList.remove("hidden");
    els.revealPrompt.textContent = bridge() ? bridge().getCurrentPrompt() : "";
    els.revealRuleBadge.textContent = ruleText(rev.dupRule);

    els.revealList.innerHTML = rev.results.map((r) => {
      const pct = r.awarded > 0 ? Math.max(8, Math.min(100, Math.round((r.awarded / 1000) * 100))) : 0;
      const tierLabel = r.tier && bridge() ? bridge().getTierLabel(r.tier) : (r.mode === "skip" ? "Skipped" : "Time's up");
      const splitBadge = r.sharedBy > 1 && rev.dupRule === "split"
        ? `<span class="mp-split-tag">÷${r.sharedBy} shared</span>`
        : (r.sharedBy > 1 ? `<span class="mp-split-tag">same answer · full</span>` : "");
      const arrowSvg = r.awarded > 0 && bridge() ? bridge().buildMiniArrowSvg(r.streak || "fire") : "";
      return `
        <li class="mp-reveal-row">
          <div class="mp-row-top">
            <div class="mp-row-who">
              <span class="mp-player-avatar">${avatarSvg(r.avatar)}</span>
              <div>
                <div class="mp-row-name">${escapeHtml(r.name)}</div>
                <div class="mp-row-ans">${escapeHtml(r.display)} <small style="opacity:0.7">(${escapeHtml(tierLabel)})</small>${splitBadge}</div>
              </div>
            </div>
            <span class="mp-row-pts">+${r.awarded.toLocaleString("en-US")} m</span>
          </div>
          ${r.awarded > 0 ? `<div class="mp-arrow-track"><div class="mp-arrow-fill" style="width:${pct}%">${arrowSvg}</div></div>` : ""}
        </li>
      `;
    }).join("");

    const isLast = room.qIndex + 1 >= room.totalQuestions;
    els.btnNext.textContent = isLast ? "Show Final Podium →" : "Next Question →";
    els.btnNext.classList.toggle("hidden", !isHost);
    els.revealWait.classList.toggle("hidden", isHost);
  }

  function renderRevealPolitely(room) {
    // Let the player finish watching their own arrow hit the target before popping Reveal!
    if (bridge() && bridge().isAnimatingShot && bridge().isAnimatingShot()) {
      if (pendingRevealWait) return;
      pendingRevealWait = true;
      const started = Date.now();
      const waitTimer = window.setInterval(() => {
        const stillFlying = bridge() && bridge().isAnimatingShot && bridge().isAnimatingShot();
        if (!stillFlying || Date.now() - started > 3800 || !currentRoom || currentRoom.phase !== "reveal") {
          window.clearInterval(waitTimer);
          pendingRevealWait = false;
          if (currentRoom && currentRoom.phase === "reveal") showRevealNow(currentRoom);
        }
      }, 120);
      return;
    }
    showRevealNow(room);
  }

  function renderPodium(room) {
    const isHost = room.hostId === playerId;
    els.revealModal.classList.add("hidden");
    els.podiumModal.classList.remove("hidden");
    els.podiumSub.textContent = `${room.settings.theme} · ${room.settings.difficulty.toUpperCase()} · ${room.totalQuestions} Q · ${ruleText(room.settings.dupRule)}`;
    const list = room.standings || [...room.players].sort((a, b) => b.score - a.score);
    const medals = ["🥇", "🥈", "🥉"];
    els.podiumList.innerHTML = list.map((p, idx) => {
      const rankClass = idx < 3 ? `rank-${idx + 1}` : "";
      const medal = idx < 3 ? medals[idx] : `#${idx + 1}`;
      const bestText = p.bestShot > 0 ? `Longest: ${p.bestAnswer || "—"} (${p.bestShot.toLocaleString("en-US")} m)` : "No hits scored";
      return `
        <li class="mp-podium-row ${rankClass}">
          <div class="mp-row-top" style="margin-bottom:0">
            <div class="mp-row-who">
              <span class="mp-rank-medal">${medal}</span>
              <span class="mp-player-avatar">${avatarSvg(p.avatar)}</span>
              <div>
                <div class="mp-row-name">${escapeHtml(p.name)}</div>
                <div class="mp-podium-best">${escapeHtml(bestText)}</div>
              </div>
            </div>
            <span class="mp-podium-total">${(p.score || 0).toLocaleString("en-US")} m</span>
          </div>
        </li>
      `;
    }).join("");

    els.btnRematch.classList.toggle("hidden", !isHost);
    els.rematchWait.classList.toggle("hidden", isHost);
  }

  async function applyRoomState(room) {
    currentRoom = room;
    if (typeof room.serverNow === "number" && room.serverNow > 0) {
      lastClockOffsetMs = room.serverNow - Date.now();
    }
    updateHudBar(room);
    if (bridge() && bridge().syncClockAndBounds) {
      bridge().syncClockAndBounds(room.serverNow, room.roundStartsAt, room.roundEndsAt);
    }
    const me = room.players.find((p) => p.id === playerId);
    const myScore = me ? me.score : 0;

    if (room.phase === "lobby") {
      els.revealModal.classList.add("hidden");
      els.podiumModal.classList.add("hidden");
      renderLobby(room);
      return;
    }

    if (room.phase === "playing") {
      els.modal.classList.add("hidden");
      els.revealModal.classList.add("hidden");
      els.podiumModal.classList.add("hidden");

      const startKey = `${room.code}:${room.roundEpoch || 1}:${(room.questionIds || []).join(",")}`;
      if (lastStartedKey !== startKey) {
        lastStartedKey = startKey;
        lastShownQIdx = room.qIndex;
        lastRevealKey = "";
        lastFinishedKey = "";
        if (bridge() && Array.isArray(room.questionIds) && room.questionIds.length > 0) {
          await bridge().startMultiplayerRound({
            theme: room.settings.theme,
            difficulty: room.settings.difficulty,
            timerSec: room.settings.timerSec,
            aiMode: room.settings.aiMode,
            questionIds: room.questionIds,
            qIndex: room.qIndex,
            totalScore: myScore,
            serverNow: room.serverNow,
            roundStartsAt: room.roundStartsAt,
            roundEndsAt: room.roundEndsAt,
          }).catch(() => {});
        }
      } else if (room.qIndex !== lastShownQIdx) {
        lastShownQIdx = room.qIndex;
        if (bridge()) {
          await bridge().syncMultiplayerQuestion({
            qIndex: room.qIndex,
            totalScore: myScore,
            serverNow: room.serverNow,
            roundStartsAt: room.roundStartsAt,
            roundEndsAt: room.roundEndsAt,
          });
        }
      }
      return;
    }

    if (room.phase === "reveal") {
      const rKey = `${room.code}:${room.roundEpoch || 1}:${room.qIndex}`;
      if (bridge()) bridge().setPlayerTotal(myScore);
      if (lastRevealKey !== rKey) {
        lastRevealKey = rKey;
        renderRevealPolitely(room);
      } else {
        const isHost = room.hostId === playerId;
        els.btnNext.classList.toggle("hidden", !isHost);
        els.revealWait.classList.toggle("hidden", isHost);
      }
      return;
    }

    if (room.phase === "finished") {
      const fKey = `${room.code}:${room.roundEpoch || 1}:${room.historyCount}`;
      if (lastFinishedKey !== fKey) {
        lastFinishedKey = fKey;
        renderPodium(room);
        if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.fanfare(0.8, true);
      }
    }
  }

  async function openModal(defaultTab = "create", prefillCode = "") {
    if (!els.modal) return;
    els.modal.classList.remove("hidden");
    els.entryView.classList.remove("hidden");
    els.lobbyView.classList.add("hidden");
    switchTab(defaultTab);
    if (prefillCode && els.joinCode) els.joinCode.value = prefillCode.toUpperCase();
    // Immediately warm up tiny question index in background
    if (bridge() && bridge().preloadLite) bridge().preloadLite();

    const h = await apiGet("health=1");
    if (!h.ok || !h.data || !h.data.configured) {
      setBanner("Live rooms need Upstash Redis connected in Vercel Storage (free tier). Solo play works anytime!");
    } else {
      setBanner("");
    }
  }

  async function createRoom() {
    setBanner("Creating room…");
    const prof = bridge() ? bridge().getProfile() : { name: "Archer", avatar: "ranger", streak: "fire" };
    els.btnCreate.disabled = true;
    try {
      const seenIds = bridge() && bridge().getSeenIds ? bridge().getSeenIds(els.createTheme.value) : [];
      const res = await apiPost({
        action: "create",
        name: prof.name,
        avatar: prof.avatar,
        streak: prof.streak,
        seenIds,
        settings: {
          theme: els.createTheme.value,
          difficulty: els.createDiff.value,
          questionCount: Number(els.createCount.value),
          timerSec: Number(els.createTimer.value),
          dupRule: activeCreateDupRule,
          aiMode: activeCreateAiMode,
        },
      });
      if (!res.ok) {
        setBanner(res.data?.error || "Could not create room.");
        return;
      }
      setBanner("");
      lastStartedKey = ""; lastShownQIdx = -1; lastRevealKey = ""; lastFinishedKey = "";
      currentRoom = res.data.room;
      renderLobby(currentRoom);
      startPolling();
    } finally {
      els.btnCreate.disabled = false;
    }
  }

  async function joinRoom() {
    setBanner("Entering room…");
    const code = (els.joinCode.value || "").replace(/[^0-9]/g, "").slice(0, 6);
    if (code.length !== 6) { setBanner("Please enter a valid 6-digit room code."); return; }
    const prof = bridge() ? bridge().getProfile() : { name: "Archer", avatar: "ranger", streak: "fire" };
    els.btnJoin.disabled = true;
    try {
      const seenIds = bridge() && bridge().getSeenIds ? bridge().getSeenIds("Mixed Range") : [];
      const res = await apiPost({
        action: "join",
        code,
        name: prof.name,
        avatar: prof.avatar,
        streak: prof.streak,
        seenIds,
      });
      if (!res.ok) {
        setBanner(res.data?.error || "Could not join room.");
        return;
      }
      setBanner("");
      lastStartedKey = ""; lastShownQIdx = -1; lastRevealKey = ""; lastFinishedKey = "";
      currentRoom = res.data.room;
      await applyRoomState(currentRoom);
      startPolling();
    } finally {
      els.btnJoin.disabled = false;
    }
  }

  async function updateLobbyDupRule(dupRule) {
    if (!currentRoom || currentRoom.hostId !== playerId) return;
    const res = await apiPost({ action: "settings", code: currentRoom.code, settings: { dupRule } });
    if (res.ok && res.data?.room) renderLobby(res.data.room);
  }

  async function startMatch(isRematch = false) {
    if (!currentRoom || !bridge()) return;
    const s = currentRoom.settings;
    const btn = isRematch ? els.btnRematch : els.btnStart;
    if (btn) { btn.disabled = true; btn.textContent = "Starting…"; }
    try {
      const avoidIds = Array.isArray(currentRoom.avoidIds) ? currentRoom.avoidIds : [];
      const qIds = await bridge().pickQuestionIds(s.theme, s.difficulty, s.questionCount, s.aiMode, avoidIds);
      const res = await apiPost({
        action: isRematch ? "rematch" : "start",
        code: currentRoom.code,
        questionIds: qIds,
      });
      if (!res.ok) {
        setBanner(res.data?.error || "Could not start match.");
        return;
      }
      currentRoom = res.data.room;
      lastStartedKey = `${currentRoom.code}:${currentRoom.roundEpoch || 1}:${(currentRoom.questionIds || qIds).join(",")}`;
      lastShownQIdx = 0;
      lastRevealKey = "";
      lastFinishedKey = "";
      els.modal.classList.add("hidden");
      els.podiumModal.classList.add("hidden");
      els.revealModal.classList.add("hidden");
      updateHudBar(currentRoom);
      await bridge().startMultiplayerRound({
        theme: s.theme,
        difficulty: s.difficulty,
        timerSec: s.timerSec,
        aiMode: s.aiMode,
        questionIds: qIds,
        qIndex: 0,
        totalScore: 0,
        serverNow: currentRoom.serverNow,
        roundStartsAt: currentRoom.roundStartsAt,
        roundEndsAt: currentRoom.roundEndsAt,
      });
      scheduleNextPoll();
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = isRematch ? "Play Again" : "Start Match"; }
    }
  }

  async function onLocalResult({ mode, tier, display, distance }) {
    if (!currentRoom) return;
    const res = await apiPost({
      action: "submit",
      code: currentRoom.code,
      qIndex: currentRoom.qIndex,
      mode,
      tier,
      display,
      distance,
    });
    if (res.ok && res.data?.room) {
      await applyRoomState(res.data.room);
      scheduleNextPoll();
    }
  }

  async function advanceRoom() {
    if (!currentRoom) return;
    els.btnNext.disabled = true;
    try {
      const res = await apiPost({ action: "advance", code: currentRoom.code });
      if (res.ok && res.data?.room) {
        await applyRoomState(res.data.room);
        scheduleNextPoll();
      }
    } finally {
      els.btnNext.disabled = false;
    }
  }

  async function leaveRoom() {
    stopPolling();
    const old = currentRoom;
    currentRoom = null;
    lastStartedKey = ""; lastShownQIdx = -1; lastRevealKey = ""; lastFinishedKey = "";
    pendingRevealWait = false;
    els.modal.classList.add("hidden");
    els.revealModal.classList.add("hidden");
    els.podiumModal.classList.add("hidden");
    els.hudBar.classList.add("hidden");
    if (old) apiPost({ action: "leave", code: old.code }).catch(() => {});
    if (bridge()) bridge().exitMultiplayerToMenu();
  }

  // Wire events
  if (els.btnOpen) els.btnOpen.addEventListener("click", () => openModal("create"));
  if (els.btnClose) els.btnClose.addEventListener("click", () => {
    if (currentRoom && currentRoom.phase === "lobby") leaveRoom();
    else els.modal.classList.add("hidden");
  });
  if (els.tabCreate) els.tabCreate.addEventListener("click", () => switchTab("create"));
  if (els.tabJoin) els.tabJoin.addEventListener("click", () => switchTab("join"));
  els.ruleBtns.forEach((b) => b.addEventListener("click", () => {
    activeCreateDupRule = b.dataset.dup === "split" ? "split" : "equal";
    els.ruleBtns.forEach((x) => x.classList.toggle("is-active", x === b));
  }));
  els.aiBtns.forEach((b) => b.addEventListener("click", () => {
    activeCreateAiMode = b.dataset.ai === "offline" ? "offline" : "ai-first";
    els.aiBtns.forEach((x) => x.classList.toggle("is-active", x === b));
  }));
  els.lobbyRuleBtns.forEach((b) => b.addEventListener("click", () => updateLobbyDupRule(b.dataset.dup)));
  if (els.joinCode) {
    els.joinCode.addEventListener("input", () => {
      const digits = els.joinCode.value.replace(/[^0-9]/g, "").slice(0, 6);
      if (els.joinCode.value !== digits) els.joinCode.value = digits;
    });
  }
  if (els.btnCreate) els.btnCreate.addEventListener("click", createRoom);
  if (els.btnJoin) els.btnJoin.addEventListener("click", joinRoom);
  if (els.btnStart) els.btnStart.addEventListener("click", () => startMatch(false));
  if (els.btnLeaveLobby) els.btnLeaveLobby.addEventListener("click", leaveRoom);
  if (els.btnLeaveGame) els.btnLeaveGame.addEventListener("click", leaveRoom);
  if (els.btnNext) els.btnNext.addEventListener("click", advanceRoom);
  if (els.btnRematch) els.btnRematch.addEventListener("click", () => startMatch(true));
  if (els.btnPodiumLeave) els.btnPodiumLeave.addEventListener("click", leaveRoom);
  if (els.btnCopyLink) els.btnCopyLink.addEventListener("click", async () => {
    if (!currentRoom) return;
    const url = `${window.location.origin}/?room=${currentRoom.code}`;
    try { await navigator.clipboard.writeText(url); els.btnCopyLink.textContent = "Copied!"; } catch { els.btnCopyLink.textContent = currentRoom.code; }
    window.setTimeout(() => { els.btnCopyLink.textContent = "Copy Link"; }, 1800);
  });
  if (els.btnWa) els.btnWa.addEventListener("click", () => {
    if (!currentRoom) return;
    const url = `${window.location.origin}/?room=${currentRoom.code}`;
    const text = `Join my Longshot archery trivia room! Code: ${currentRoom.code}\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  });

  // Expose minimal hook for app.js
  window.LONGSHOT_MP = { onLocalResult };

  // Auto-open Join tab if link contains ?room=CODE
  const params = new URLSearchParams(window.location.search);
  const inviteCode = params.get("room");
  if (inviteCode && /^\d{6}$/.test(inviteCode)) {
    window.setTimeout(() => openModal("join", inviteCode), 450);
  }
})();
