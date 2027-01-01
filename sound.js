/* ==========================================================================
   Longshot — Evolving Generative Web Audio Engine (Zero Repetitive Loops!)
   100% offline, zero external MP3 downloads, zero vibrating sine hums.
   - 4 distinct chord progressions (A/B/C/D) per theme, rotated dynamically
   - Fresh motif-based melodies generated live with breathing rests & phrasing
   - Warm low-pass filtered echo delay for lush, soothing, non-fatiguing sound
   - Smooth biome mood evolution (Meadow -> Forest -> Glacier -> Deep Space)
   - Attempts immediate start for the active scene; preserves ALL archery SFX
   ========================================================================== */
(function () {
  "use strict";

  const MUTE_KEY = "longshot-sound-muted-v1";
  const MUSIC_MUTE_KEY = "longshot-music-muted-v1";
  const SFX_VOL_KEY = "longshot-sfx-vol-v1";
  const MUSIC_VOL_KEY = "longshot-music-vol-v1";

  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let musicGain = null;
  let themeGain = null;
  let echoSend = null;
  let echoNode = null;
  let echoFilter = null;
  let echoFeedback = null;
  let noiseBufLong = null;

  let muted = false;
  let musicMuted = false;
  let sfxVol = 0.85;
  let musicVol = 0.65;
  let currentTheme = "menu";
  let currentDepthDist = 0;
  let schedulerTimer = null;
  let ambientNodes = [];
  let unlocked = false;

  // Generative state (evolves continuously — never repeats identically!)
  let beatCount = 0;
  let barInSection = 0;
  let sectionIdx = 0;
  let lastSectionIdx = -1;
  let currentChord = null;
  let motif = [];
  let motifCursor = 0;
  let lastMelodyMidi = 0;

  try {
    muted = window.localStorage.getItem(MUTE_KEY) === "1";
    musicMuted = window.localStorage.getItem(MUSIC_MUTE_KEY) === "1";
    const sv = parseFloat(window.localStorage.getItem(SFX_VOL_KEY));
    if (Number.isFinite(sv) && sv >= 0 && sv <= 1) sfxVol = sv;
    const mv = parseFloat(window.localStorage.getItem(MUSIC_VOL_KEY));
    if (Number.isFinite(mv) && mv >= 0 && mv <= 1) musicVol = mv;
  } catch { /* ignore */ }

  function m2f(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // 8 distinct musical worlds, each with its own scale, tempo, tone & 4 rotating chord progressions!
  const WORLDS = {
    menu: {
      // Sunlit Horizon — F Lydian/Major airy harp & felt piano
      bpm: 64, voice: "harp", padWave: "sine", padCutoff: 460, padVol: 0.036, leadVol: 0.048, leadDecay: 2.3, bassVol: 0.032, echo: 0.34,
      scale: [65, 67, 69, 72, 74, 76, 77, 79, 81],
      sections: [
        [[53,57,60,64], [50,53,57,60], [46,50,53,57], [48,52,55,60]],
        [[53,57,60,67], [52,55,59,62], [50,53,57,62], [48,52,55,59]],
        [[46,50,53,60], [48,52,55,60], [45,48,52,55], [50,53,57,60]],
        [[45,52,57,60], [46,50,53,57], [53,57,60,64], [48,52,55,60]],
      ],
      ambience: "breeze",
    },
    "Sports": {
      // Morning Field — C Major bright acoustic marimba & pluck
      bpm: 84, voice: "marimba", padWave: "triangle", padCutoff: 620, padVol: 0.028, leadVol: 0.056, leadDecay: 0.85, bassVol: 0.034, echo: 0.24,
      scale: [60, 62, 64, 67, 69, 72, 74, 76, 79],
      sections: [
        [[48,55,60,64], [55,59,62,67], [57,60,64,67], [53,57,60,64]],
        [[53,57,60,67], [48,52,55,60], [50,53,57,62], [55,59,62,65]],
        [[57,60,64,69], [53,57,60,64], [48,55,60,64], [55,59,62,67]],
        [[50,53,57,62], [55,59,62,67], [52,55,59,64], [53,57,60,64]],
      ],
      ambience: null,
    },
    "Geography": {
      // Atlas Breeze — D Dorian warm wooden flute & breeze
      bpm: 68, voice: "flute", padWave: "sine", padCutoff: 440, padVol: 0.036, leadVol: 0.044, leadDecay: 2.0, bassVol: 0.032, echo: 0.36,
      scale: [62, 64, 65, 67, 69, 71, 72, 74, 76, 79],
      sections: [
        [[50,57,62,65], [55,59,62,69], [53,57,60,67], [48,55,60,64]],
        [[45,52,57,60], [50,53,57,64], [55,59,62,67], [50,57,62,65]],
        [[46,50,53,58], [48,52,55,60], [50,57,62,67], [45,52,57,62]],
        [[53,57,60,64], [48,52,55,60], [45,48,52,55], [50,57,62,65]],
      ],
      ambience: "breeze",
    },
    "Science": {
      // Observatory — E Lydian soft cosmic piano & gentle celesta (ZERO buzzing sine hum!)
      bpm: 60, voice: "celesta", padWave: "sine", padCutoff: 500, padVol: 0.030, leadVol: 0.042, leadDecay: 2.6, bassVol: 0.028, echo: 0.42,
      scale: [64, 66, 68, 71, 73, 75, 76, 78, 80, 83],
      sections: [
        [[52,59,64,68], [54,61,66,71], [49,56,61,64], [47,54,59,63]],
        [[45,52,57,61], [52,56,59,66], [49,56,61,68], [47,54,59,64]],
        [[44,47,51,56], [45,52,57,64], [47,54,59,63], [52,59,64,68]],
        [[49,56,61,64], [45,52,57,61], [47,54,59,63], [52,59,64,68]],
      ],
      ambience: "breeze",
    },
    "General Knowledge": {
      // Cozy Library — G Major warm felt electric piano
      bpm: 72, voice: "epiano", padWave: "triangle", padCutoff: 450, padVol: 0.030, leadVol: 0.048, leadDecay: 1.75, bassVol: 0.032, echo: 0.30,
      scale: [62, 64, 67, 69, 71, 74, 76, 79, 81],
      sections: [
        [[55,59,62,66], [52,55,59,62], [48,52,55,59], [50,54,57,60]],
        [[47,50,54,59], [52,55,59,62], [45,48,52,55], [50,54,57,62]],
        [[48,52,55,59], [50,54,57,60], [55,59,62,66], [52,55,59,64]],
        [[45,48,52,55], [47,50,54,59], [48,52,55,59], [50,54,57,62]],
      ],
      ambience: null,
    },
    "Politics": {
      // Marble Courtyard — A Minor serene harp & soft chamber pulse
      bpm: 64, voice: "harp", padWave: "triangle", padCutoff: 380, padVol: 0.028, leadVol: 0.044, leadDecay: 2.0, bassVol: 0.032, echo: 0.34,
      scale: [60, 62, 64, 67, 69, 72, 74, 76],
      sections: [
        [[45,52,57,60], [41,48,53,57], [48,55,60,64], [43,50,55,59]],
        [[50,53,57,60], [45,52,57,60], [40,47,52,56], [45,52,57,60]],
        [[41,48,53,57], [43,50,55,59], [48,55,60,64], [43,50,55,62]],
        [[50,53,57,60], [43,50,55,59], [41,48,53,57], [45,52,57,60]],
      ],
      ambience: null,
    },
    "Wildlife": {
      // Deep Forest Glade — D Major Pentatonic kalimba & gentle forest breeze
      bpm: 66, voice: "marimba", padWave: "sine", padCutoff: 420, padVol: 0.034, leadVol: 0.046, leadDecay: 1.9, bassVol: 0.030, echo: 0.36,
      scale: [62, 64, 66, 69, 71, 74, 76, 78, 81],
      sections: [
        [[50,54,57,62], [47,50,54,57], [43,47,50,54], [45,49,52,57]],
        [[43,47,50,57], [50,54,57,64], [49,52,57,61], [47,50,54,57]],
        [[43,47,50,54], [45,49,52,59], [50,54,57,62], [45,49,52,57]],
        [[47,50,54,57], [43,47,50,54], [45,49,52,57], [50,54,57,62]],
      ],
      ambience: "forest",
    },
    "Mixed Range": {
      // Wanderer's Sky — F Major gentle evolving piano & wind
      bpm: 70, voice: "epiano", padWave: "sine", padCutoff: 480, padVol: 0.032, leadVol: 0.046, leadDecay: 2.0, bassVol: 0.032, echo: 0.34,
      scale: [60, 62, 65, 67, 69, 72, 74, 77, 79],
      sections: [
        [[53,57,60,65], [48,52,55,60], [50,53,57,62], [46,50,53,58]],
        [[50,53,57,60], [45,48,52,55], [46,50,53,57], [48,52,55,60]],
        [[53,57,60,67], [50,53,57,62], [46,50,53,60], [48,52,55,59]],
        [[46,50,53,57], [53,57,60,64], [50,53,57,62], [48,52,55,60]],
      ],
      ambience: "breeze",
    },
  };

  let activeMp3 = null;
  let activeMp3Theme = null;
  let mp3FadeTimer = null;
  const MP3_FILES = Object.assign({}, window.LONGSHOT_MP3_FILES || {});

  function getMp3Src(themeName) { return MP3_FILES[themeName] || null; }

  function fadeOutMp3() {
    if (mp3FadeTimer !== null) { window.clearInterval(mp3FadeTimer); mp3FadeTimer = null; }
    if (!activeMp3) return;
    const el = activeMp3;
    activeMp3 = null;
    activeMp3Theme = null;
    const startVol = el.volume;
    let i = 0;
    mp3FadeTimer = window.setInterval(() => {
      i += 1;
      el.volume = Math.max(0, startVol * (1 - i / 10));
      if (i >= 10) {
        window.clearInterval(mp3FadeTimer);
        mp3FadeTimer = null;
        try { el.pause(); el.currentTime = 0; } catch { /* ignore */ }
      }
    }, 35);
  }

  function startMp3IfAvailable(themeName) {
    const src = getMp3Src(themeName);
    if (!src || !unlocked || musicMuted || document.hidden) return false;
    if (activeMp3 && activeMp3Theme === themeName) {
      activeMp3.volume = musicVol;
      if (activeMp3.paused) activeMp3.play().catch(() => {});
      return true;
    }
    fadeOutMp3();
    try {
      const el = new Audio(src);
      el.loop = true; el.preload = "auto"; el.volume = 0;
      activeMp3 = el; activeMp3Theme = themeName;
      el.addEventListener("error", () => {
        if (activeMp3 === el) {
          activeMp3 = null; activeMp3Theme = null;
          if (!musicMuted && !document.hidden) startSynthScheduler();
        }
      }, { once: true });
      const targetVol = musicVol;
      const pp = el.play();
      if (pp && typeof pp.then === "function") {
        pp.then(() => {
          if (activeMp3 !== el || musicMuted) return;
          let i = 0;
          const fi = window.setInterval(() => {
            i += 1;
            if (activeMp3 !== el || musicMuted) { window.clearInterval(fi); return; }
            el.volume = Math.min(musicVol, (targetVol * i) / 10);
            if (i >= 10) window.clearInterval(fi);
          }, 40);
        }).catch(() => {
          if (activeMp3 === el) {
            activeMp3 = null; activeMp3Theme = null;
            if (!musicMuted && !document.hidden) startSynthScheduler();
          }
        });
      }
      return true;
    } catch { return false; }
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      masterGain = ctx.createGain();
      masterGain.gain.value = 1;
      masterGain.connect(ctx.destination);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = muted ? 0 : sfxVol;
      sfxGain.connect(masterGain);

      musicGain = ctx.createGain();
      musicGain.gain.value = musicMuted ? 0 : musicVol;
      musicGain.connect(masterGain);

      themeGain = ctx.createGain();
      themeGain.gain.value = 1;
      themeGain.connect(musicGain);

      // Lush warm echo bus (gives notes organic studio bloom instead of dry loops!)
      echoNode = ctx.createDelay(1.0);
      echoNode.delayTime.value = 0.42;
      echoFilter = ctx.createBiquadFilter();
      echoFilter.type = "lowpass";
      echoFilter.frequency.value = 1350;
      echoFeedback = ctx.createGain();
      echoFeedback.gain.value = 0.30;
      echoSend = ctx.createGain();
      echoSend.gain.value = 0.32;

      echoSend.connect(echoNode);
      echoNode.connect(echoFilter);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(echoNode);
      echoFilter.connect(themeGain);

      const len = Math.floor(ctx.sampleRate * 3.0);
      noiseBufLong = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBufLong.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < len; i += 1) {
        // Gentle pink-tinted noise (softer & warmer than harsh white noise!)
        const w = Math.random() * 2 - 1;
        b0 = 0.94 * b0 + w * 0.06;
        d[i] = b0 * 3.2;
      }
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function makeNoiseBuffer(ac, seconds) {
    const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function stopNodes(list) {
    for (const n of list) {
      try { n.stop(); } catch { /* ignore */ }
      try { n.disconnect(); } catch { /* ignore */ }
    }
    list.length = 0;
  }

  // Ultra-gentle breathing wind/forest wash (NO constant buzzing sine oscillators!)
  function startAmbience(kind) {
    stopNodes(ambientNodes);
    if (!kind || !ctx || !themeGain || !noiseBufLong) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBufLong;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = kind === "forest" ? 390 : 300;
    const g = ctx.createGain();
    g.gain.value = kind === "forest" ? 0.022 : 0.016;
    // Slow 10-second breathing LFO so air swells naturally
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.value = 0.095;
    lfoG.gain.value = 0.008;
    lfo.connect(lfoG);
    lfoG.connect(g.gain);
    src.connect(filter);
    filter.connect(g);
    g.connect(themeGain);
    src.start();
    lfo.start();
    ambientNodes.push(src, filter, g, lfo, lfoG);
  }

  function playSoftBirdChirp() {
    if (!ctx || !themeGain || musicMuted || document.hidden) return;
    const now = ctx.currentTime;
    const base = 1800 + Math.random() * 950;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.16);
    g.gain.setValueAtTime(0.0004, now);
    g.gain.linearRampToValueAtTime(0.011, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 0.19);
    osc.connect(g); g.connect(echoSend || themeGain);
    osc.start(now); osc.stop(now + 0.21);
  }

  function playSoftPad(world, midiNotes, durationSec) {
    if (!ctx || !themeGain || !midiNotes) return;
    const now = ctx.currentTime;
    // Smoothly darken filter in deep space / forest, brighten slightly in sunny meadow
    const biomeCutOffset = currentDepthDist >= 1800 ? -120 : currentDepthDist >= 700 ? -60 : 40;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.max(240, world.padCutoff + biomeCutOffset), now);
    filter.Q.value = 0.55;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0004, now);
    g.gain.linearRampToValueAtTime(world.padVol, now + durationSec * 0.34);
    g.gain.setValueAtTime(world.padVol * 0.72, now + durationSec * 0.74);
    g.gain.exponentialRampToValueAtTime(0.0004, now + durationSec * 1.15);
    filter.connect(g); g.connect(themeGain);

    for (let i = 0; i < midiNotes.length; i += 1) {
      const m = midiNotes[i];
      const osc = ctx.createOscillator();
      osc.type = world.padWave;
      osc.frequency.setValueAtTime(m2f(m), now);
      // Tiny organic pitch drift without beating/vibration!
      osc.detune.setValueAtTime((i - 1.5) * 2.2, now);
      osc.connect(filter);
      osc.start(now); osc.stop(now + durationSec * 1.2);
    }

    // Soft warm bass root note
    const root = midiNotes[0] - 12;
    const bass = ctx.createOscillator();
    const bg = ctx.createGain();
    bass.type = "sine";
    bass.frequency.setValueAtTime(m2f(root), now);
    bg.gain.setValueAtTime(0.0004, now);
    bg.gain.linearRampToValueAtTime(world.bassVol, now + 0.22);
    bg.gain.exponentialRampToValueAtTime(0.0004, now + durationSec * 0.94);
    bass.connect(bg); bg.connect(themeGain);
    bass.start(now); bass.stop(now + durationSec);
  }

  function playVoiceNote(world, midiNote, velocity = 1.0, decayScale = 1.0) {
    if (!ctx || !themeGain || !midiNote) return;
    const now = ctx.currentTime;
    const decay = world.leadDecay * decayScale;
    const peak = world.leadVol * velocity;
    const destDry = themeGain;
    const destWet = echoSend || themeGain;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";

    if (world.voice === "marimba") {
      osc.type = "sine";
      filt.frequency.value = 1800;
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, now + Math.min(1.2, decay));
    } else if (world.voice === "flute") {
      osc.type = "triangle";
      filt.frequency.value = 1250;
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(peak * 0.85, now + 0.14);
      g.gain.setValueAtTime(peak * 0.72, now + Math.max(0.2, decay * 0.45));
      g.gain.exponentialRampToValueAtTime(0.0004, now + decay);
    } else if (world.voice === "celesta") {
      osc.type = "sine";
      filt.frequency.value = 2600;
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(peak * 0.9, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0004, now + decay);
      // Soft octave sparkle overtone (short, never drones!)
      const ov = ctx.createOscillator();
      const og = ctx.createGain();
      ov.type = "sine"; ov.frequency.setValueAtTime(m2f(midiNote + 12), now);
      og.gain.setValueAtTime(0.0003, now);
      og.gain.linearRampToValueAtTime(peak * 0.16, now + 0.015);
      og.gain.exponentialRampToValueAtTime(0.0003, now + decay * 0.52);
      ov.connect(og); og.connect(destWet);
      ov.start(now); ov.stop(now + decay * 0.55);
    } else {
      // harp / epiano — warm organic felt pluck
      osc.type = world.voice === "epiano" ? "triangle" : "sine";
      filt.frequency.value = 1480;
      g.gain.setValueAtTime(0.0004, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.028);
      g.gain.exponentialRampToValueAtTime(0.0004, now + decay);
    }

    osc.frequency.setValueAtTime(m2f(midiNote), now);
    osc.connect(filt);
    filt.connect(g);
    g.connect(destDry);
    g.connect(destWet);
    osc.start(now);
    osc.stop(now + decay + 0.06);
  }

  // Generate a fresh 8-beat musical motif with smooth stepwise motion & breathing rests!
  function buildFreshMotif(world, chord) {
    const scale = world.scale;
    const out = [];
    const chordPcs = new Set((chord || []).map((m) => m % 12));
    // Start cleanly on a chord tone in the middle of the scale
    let idx = Math.floor(scale.length * 0.35 + Math.random() * 2.5);
    for (let step = 0; step < 8; step += 1) {
      const restChance = step === 3 || step === 7 ? 0.58 : (step === 0 ? 0.18 : 0.36);
      if (Math.random() < restChance) {
        out.push(0);
        continue;
      }
      // Stepwise contour (feels human & lyrical, never random jumping!)
      const delta = pick([-2, -1, -1, 0, 1, 1, 2]);
      idx = Math.max(0, Math.min(scale.length - 1, idx + delta));
      let note = scale[idx];
      // Nudge downbeat gently onto a chord tone for pleasing harmony
      if (step === 0 && !chordPcs.has(note % 12)) {
        const match = scale.find((n) => chordPcs.has(n % 12) && Math.abs(n - note) <= 3);
        if (match) note = match;
      }
      if (note === lastMelodyMidi && Math.random() < 0.65) {
        idx = Math.max(0, Math.min(scale.length - 1, idx + (Math.random() < 0.5 ? 1 : -1)));
        note = scale[idx];
      }
      lastMelodyMidi = note;
      // Gently lift melody by an octave inside high sky / space biomes!
      if (currentDepthDist >= 2200 && note < 74) note += 12;
      out.push(note);
    }
    return out;
  }

  function pickNextSection(world) {
    const count = world.sections.length;
    if (count <= 1) return 0;
    let next = Math.floor(Math.random() * count);
    if (next === lastSectionIdx) next = (next + 1 + Math.floor(Math.random() * (count - 1))) % count;
    lastSectionIdx = next;
    return next;
  }

  function stopScheduler() {
    if (schedulerTimer !== null) {
      window.clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  }

  function startSynthScheduler() {
    stopScheduler();
    if (!unlocked || musicMuted || document.hidden) return;
    const ac = ensureCtx();
    if (!ac) return;
    const world = WORLDS[currentTheme] || WORLDS.menu;
    const beatMs = Math.round((60 / world.bpm) * 1000);
    const barBeats = 4;

    if (echoSend) echoSend.gain.setTargetAtTime(world.echo || 0.30, ac.currentTime, 0.25);
    startAmbience(world.ambience);

    sectionIdx = pickNextSection(world);
    barInSection = 0;
    beatCount = 0;
    const startSec = world.sections[sectionIdx];
    currentChord = startSec[0];
    motif = buildFreshMotif(world, currentChord);
    motifCursor = 0;

    playSoftPad(world, currentChord, (beatMs * barBeats) / 1000);
    // Warm immediate opening note for the displayed scene!
    playVoiceNote(world, currentChord[2] + 12, 0.72, 1.15);

    schedulerTimer = window.setInterval(() => {
      if (!ctx || musicMuted || document.hidden) return;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const w = WORLDS[currentTheme] || WORLDS.menu;
      const beatInBar = beatCount % barBeats;

      if (beatCount > 0 && beatInBar === 0) {
        barInSection += 1;
        if (barInSection >= w.sections[sectionIdx].length) {
          barInSection = 0;
          sectionIdx = pickNextSection(w);
        }
        currentChord = w.sections[sectionIdx][barInSection];
        // Slight organic bar-duration breathing
        playSoftPad(w, currentChord, (beatMs * barBeats) / 1000);
      }

      if (motifCursor >= motif.length) {
        motif = buildFreshMotif(w, currentChord);
        motifCursor = 0;
      }

      const mNote = motif[motifCursor++];
      const dyn = (beatInBar === 0 ? 0.92 : beatInBar === 2 ? 0.78 : 0.58) * (0.88 + Math.random() * 0.22);
      if (mNote) {
        playVoiceNote(w, mNote, dyn, 0.95 + Math.random() * 0.3);
      } else if (beatInBar === 2 && currentChord && Math.random() < 0.45) {
        // Occasional gentle chord-tone arpeggio whisper during pauses
        playVoiceNote(w, pick(currentChord) + 12, 0.36, 0.85);
      }

      // Rare natural forest birdsong in Wildlife / Geography below the clouds
      if ((w.ambience === "forest" || currentTheme === "Geography") && currentDepthDist < 1200 && Math.random() < 0.045) {
        playSoftBirdChirp();
      }
      beatCount += 1;
    }, beatMs);
  }

  function startScheduler() {
    if (!unlocked || musicMuted || document.hidden) return;
    if (startMp3IfAvailable(currentTheme)) {
      stopScheduler();
      stopNodes(ambientNodes);
      return;
    }
    fadeOutMp3();
    startSynthScheduler();
  }

  function syncGains() {
    if (activeMp3) activeMp3.volume = musicMuted ? 0 : musicVol;
    if (!ctx) return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(1, now, 0.04);
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setTargetAtTime(musicMuted ? 0 : musicVol, now, 0.14);
    sfxGain.gain.cancelScheduledValues(now);
    sfxGain.gain.setTargetAtTime(muted ? 0 : sfxVol, now, 0.05);
  }

  function tierLevel(tierKey) {
    return { practice: 0, meadow: 1, glade: 2, ridge: 3, cloud: 4, horizon: 5 }[tierKey] ?? 1;
  }

  function playStreakFlightFlavor(streakId, dur) {
    if (!ctx || !sfxGain) return;
    const now = ctx.currentTime;
    if (streakId === "sparkles") {
      [1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
        const t = now + 0.05 + i * (dur / 5.5);
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.25);
      });
    } else if (streakId === "bubbles") {
      for (let i = 0; i < 4; i += 1) {
        const t = now + 0.06 + i * (dur / 5.2);
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(340 + i * 70, t);
        o.frequency.exponentialRampToValueAtTime(760 + i * 110, t + 0.07);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.08, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.10);
      }
    } else if (streakId === "lightning") {
      const n = ctx.createBufferSource(); n.buffer = makeNoiseBuffer(ctx, 0.16);
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now + 0.02); g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      n.connect(hp); hp.connect(g); g.connect(sfxGain); n.start(now + 0.02); n.stop(now + 0.18);
      const z = ctx.createOscillator(); const zg = ctx.createGain();
      z.type = "sawtooth"; z.frequency.setValueAtTime(1400, now); z.frequency.exponentialRampToValueAtTime(220, now + 0.15);
      zg.gain.setValueAtTime(0.065, now); zg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      z.connect(zg); zg.connect(sfxGain); z.start(now); z.stop(now + 0.17);
    } else if (streakId === "void") {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(135, now); o.frequency.exponentialRampToValueAtTime(52, now + dur);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.14, now + 0.10); g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.1);
      o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + dur + 0.12);
    } else if (streakId === "frost") {
      [1396.9, 1760.0, 2217.5].forEach((f, i) => {
        const t = now + 0.04 + i * (dur / 5.0);
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.055, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.32);
      });
    } else if (streakId === "fire") {
      const n = ctx.createBufferSource(); n.buffer = makeNoiseBuffer(ctx, Math.min(0.65, dur));
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.setValueAtTime(620, now); bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.09, now + 0.06); g.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.65, dur));
      n.connect(bp); bp.connect(g); g.connect(sfxGain); n.start(now); n.stop(now + Math.min(0.67, dur + 0.02));
    }
  }

  const sfx = {
    unlock() {
      if (!unlocked) {
        unlocked = true;
        ensureCtx();
        syncGains();
        startScheduler();
      } else if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    },

    isMuted() { return muted; },
    isMusicMuted() { return musicMuted; },
    getSfxVolume() { return sfxVol; },
    getMusicVolume() { return musicVol; },

    setSfxVolume(val) {
      sfxVol = Math.max(0, Math.min(1, Number(val)));
      try { window.localStorage.setItem(SFX_VOL_KEY, String(sfxVol)); } catch { /* ignore */ }
      syncGains();
      return sfxVol;
    },

    setMusicVolume(val) {
      musicVol = Math.max(0, Math.min(1, Number(val)));
      try { window.localStorage.setItem(MUSIC_VOL_KEY, String(musicVol)); } catch { /* ignore */ }
      syncGains();
      return musicVol;
    },

    setMuted(val) {
      muted = Boolean(val);
      try { window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch { /* ignore */ }
      if (!muted) sfx.unlock();
      syncGains();
      if (!muted) sfx.click();
      return muted;
    },

    toggleMute() { return sfx.setMuted(!muted); },

    setMusicMuted(val) {
      musicMuted = Boolean(val);
      try { window.localStorage.setItem(MUSIC_MUTE_KEY, musicMuted ? "1" : "0"); } catch { /* ignore */ }
      if (!musicMuted) sfx.unlock();
      syncGains();
      if (musicMuted) { fadeOutMp3(); stopScheduler(); stopNodes(ambientNodes); }
      else { startScheduler(); }
      return musicMuted;
    },

    toggleMusicMute() { return sfx.setMusicMuted(!musicMuted); },

    setSkyDepth(totalDistance) {
      currentDepthDist = Math.max(0, Number(totalDistance) || 0);
    },

    setMusicTheme(themeName) {
      const next = WORLDS[themeName] ? themeName : "menu";
      if (next === currentTheme && (schedulerTimer !== null || (activeMp3 && activeMp3Theme === next))) return;
      currentTheme = next;
      if (!unlocked || musicMuted || !ctx || !themeGain) return;
      const now = ctx.currentTime;
      themeGain.gain.cancelScheduledValues(now);
      themeGain.gain.setTargetAtTime(0.01, now, 0.14);
      fadeOutMp3();
      stopScheduler();
      stopNodes(ambientNodes);
      window.setTimeout(() => {
        if (currentTheme !== next || musicMuted || document.hidden) return;
        const t = ctx.currentTime;
        themeGain.gain.cancelScheduledValues(t);
        themeGain.gain.setTargetAtTime(1, t, 0.28);
        startScheduler();
      }, 360);
    },

    click() {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(620, now); o.frequency.exponentialRampToValueAtTime(340, now + 0.045);
      g.gain.setValueAtTime(0.075, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.055);
    },

    select() {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const t = now + i * 0.04;
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.12);
      });
    },

    suggest() {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(587.33, now); o.frequency.exponentialRampToValueAtTime(783.99, now + 0.09);
      g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.15);
    },

    tick(secLeft) {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(secLeft <= 2 ? 880 : 660, now);
      g.gain.setValueAtTime(secLeft <= 2 ? 0.09 : 0.055, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.05);
    },

    draw(tierKey) {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const lvl = tierLevel(tierKey);
      const dur = lvl >= 5 ? 1.38 : lvl === 4 ? 1.06 : lvl === 3 ? 0.78 : 0.34;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(100, now);
      o.frequency.exponentialRampToValueAtTime(195 + lvl * 28, now + dur);
      const f = ac.createBiquadFilter(); f.type = "bandpass";
      f.frequency.setValueAtTime(380, now);
      f.frequency.exponentialRampToValueAtTime(640 + lvl * 120, now + dur);
      f.Q.value = 3.2;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.05 + lvl * 0.008, now + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);
      o.connect(f); f.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + dur + 0.05);

      if (lvl >= 3) {
        const hum = ac.createOscillator(); const hg = ac.createGain();
        hum.type = "triangle";
        hum.frequency.setValueAtTime(130, now);
        hum.frequency.exponentialRampToValueAtTime(220 + lvl * 42, now + dur);
        hg.gain.setValueAtTime(0.001, now);
        hg.gain.linearRampToValueAtTime(0.032 + (lvl - 2) * 0.014, now + dur * 0.85);
        hg.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.05);
        hum.connect(hg); hg.connect(sfxGain); hum.start(now); hum.stop(now + dur + 0.06);
      }
    },

    release(tierKey, streakId) {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const lvl = tierLevel(tierKey);
      const whooshDur = 0.34 + lvl * 0.15;

      const tw = ac.createOscillator(); const tg = ac.createGain();
      tw.type = "triangle"; tw.frequency.setValueAtTime(240 + lvl * 18, now); tw.frequency.exponentialRampToValueAtTime(78, now + 0.16);
      tg.gain.setValueAtTime(0.22, now); tg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      tw.connect(tg); tg.connect(sfxGain); tw.start(now); tw.stop(now + 0.19);

      const n = ac.createBufferSource(); n.buffer = makeNoiseBuffer(ac, whooshDur);
      const f = ac.createBiquadFilter(); f.type = "bandpass";
      f.frequency.setValueAtTime(900 + lvl * 120, now + 0.02);
      f.frequency.exponentialRampToValueAtTime(2600 + lvl * 280, now + whooshDur * 0.45);
      f.frequency.exponentialRampToValueAtTime(520, now + whooshDur);
      f.Q.value = 2.0;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.001, now); ng.gain.linearRampToValueAtTime(0.11, now + 0.07); ng.gain.exponentialRampToValueAtTime(0.001, now + whooshDur);
      n.connect(f); f.connect(ng); ng.connect(sfxGain); n.start(now); n.stop(now + whooshDur + 0.02);

      if (streakId) playStreakFlightFlavor(streakId, whooshDur);
    },

    hit(tierKey) {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const lvl = tierLevel(tierKey);

      const th = ac.createOscillator(); const thg = ac.createGain();
      th.type = "sine";
      th.frequency.setValueAtTime(175 + lvl * 10, now);
      th.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      thg.gain.setValueAtTime(0.001, now);
      thg.gain.linearRampToValueAtTime(0.46, now + 0.005);
      thg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      th.connect(thg); thg.connect(sfxGain); th.start(now); th.stop(now + 0.20);

      const cr = ac.createBufferSource(); cr.buffer = makeNoiseBuffer(ac, 0.08);
      const cf = ac.createBiquadFilter(); cf.type = "bandpass";
      cf.frequency.setValueAtTime(1350 + lvl * 75, now);
      cf.Q.value = 1.4;
      const cg = ac.createGain();
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.linearRampToValueAtTime(0.32, now + 0.003);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
      cr.connect(cf); cf.connect(cg); cg.connect(sfxGain); cr.start(now); cr.stop(now + 0.08);

      const sn = ac.createBufferSource(); sn.buffer = makeNoiseBuffer(ac, 0.04);
      const sf = ac.createBiquadFilter(); sf.type = "highpass";
      sf.frequency.setValueAtTime(2400, now);
      const sg = ac.createGain();
      sg.gain.setValueAtTime(0.20, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      sn.connect(sf); sf.connect(sg); sg.connect(sfxGain); sn.start(now); sn.stop(now + 0.04);

      const tw = ac.createOscillator(); const twg = ac.createGain();
      tw.type = "triangle";
      tw.frequency.setValueAtTime(270 + lvl * 14, now + 0.012);
      tw.frequency.exponentialRampToValueAtTime(195 + lvl * 8, now + 0.075);
      tw.frequency.exponentialRampToValueAtTime(235 + lvl * 10, now + 0.14);
      tw.frequency.exponentialRampToValueAtTime(165, now + 0.24);
      twg.gain.setValueAtTime(0.001, now + 0.01);
      twg.gain.linearRampToValueAtTime(0.13, now + 0.022);
      twg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      tw.connect(twg); twg.connect(sfxGain); tw.start(now + 0.01); tw.stop(now + 0.26);

      if (lvl >= 2) sfx.cheer(tierKey, 0.11);
    },

    cheer(tierKey, delay = 0) {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const lvl = tierLevel(tierKey);
      const chords = {
        2: [523.25, 659.25],
        3: [523.25, 659.25, 783.99],
        4: [587.33, 739.99, 880.0, 1174.66],
        5: [523.25, 659.25, 783.99, 1046.5, 1318.5],
      };
      const notes = chords[lvl] || chords[2];
      const base = ac.currentTime + delay;
      notes.forEach((freq, i) => {
        const t = base + i * 0.065;
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = lvl >= 4 ? "triangle" : "sine"; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(lvl >= 5 ? 0.13 : 0.10, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + (lvl >= 5 ? 0.48 : 0.32));
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.50);
      });
    },

    combo(count = 3) {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const base = ac.currentTime + 0.36;
      const shift = Math.min(4, Math.max(0, count - 3)) * 2;
      [64, 68, 71, 76].forEach((m, i) => {
        const t = base + i * 0.055;
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(m2f(m + shift), t);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.095, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.34);
      });
    },

    rowZip(tierKey, idx = 0) {
      if (muted || idx > 14) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const lvl = tierLevel(tierKey);
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(320 + lvl * 55 + (idx % 6) * 18, now);
      o.frequency.exponentialRampToValueAtTime(520 + lvl * 95 + (idx % 6) * 18, now + 0.08);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.032, now + 0.015); g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.10);
    },

    fanfare(scoreRatio = 0.5, isPersonalBest = false) {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const base = ac.currentTime + 0.08;
      const notes = isPersonalBest
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : (scoreRatio >= 0.45 ? [523.25, 659.25, 783.99, 987.77, 1046.5] : [392.0, 493.88, 587.33, 783.99]);
      notes.forEach((freq, i) => {
        const t = base + i * (isPersonalBest ? 0.08 : 0.095);
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = isPersonalBest ? "sine" : "triangle"; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(isPersonalBest ? 0.12 : 0.10, t + 0.025); g.gain.exponentialRampToValueAtTime(0.001, t + 0.80);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.84);
      });
    },

    miss() {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(190, now); o.frequency.linearRampToValueAtTime(125, now + 0.14);
      g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.17);
    },

    skip() {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(340, now); o.frequency.exponentialRampToValueAtTime(210, now + 0.11);
      g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      o.connect(g); g.connect(sfxGain); o.start(now); o.stop(now + 0.13);
    },

    timeout() {
      if (muted) return;
      const ac = ensureCtx(); if (!ac) return;
      const now = ac.currentTime;
      [392.0, 293.66].forEach((freq, i) => {
        const t = now + i * 0.12;
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = "triangle"; o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.24);
      });
    },
  };

  // Attempt immediate scene music playback on load (works in installed PWAs / permissive browsers),
  // and cleanly catch/unlock on the very first user tap or key press where autoplay is blocked!
  if (!musicMuted) {
    try {
      const testAc = ensureCtx();
      if (testAc && testAc.state === "running") {
        unlocked = true;
        syncGains();
        startScheduler();
      }
    } catch { /* fallback to gesture unlock */ }
  }

  const unlockOnce = () => {
    sfx.unlock();
    document.removeEventListener("pointerdown", unlockOnce, true);
    document.removeEventListener("keydown", unlockOnce, true);
  };
  document.addEventListener("pointerdown", unlockOnce, true);
  document.addEventListener("keydown", unlockOnce, true);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (activeMp3) { try { activeMp3.pause(); } catch { /* ignore */ } }
      stopScheduler();
      stopNodes(ambientNodes);
    } else if (unlocked && !musicMuted) {
      startScheduler();
    }
  });

  window.LONGSHOT_SFX = sfx;
})();
