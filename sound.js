/* ==========================================================================
   Longshot — Multi-Engine Real Web Audio Soundtrack & Archery SFX
   100% offline, zero external downloads, zero flat organ drones!
   Exact user-selected soundtrack:
   - Landing Page (menu):   L4 — Archer's Handpan    (Handpan groove, 86 BPM)
   - Sports:                M03 — Stadium Pulse       (Drumline pulse, 116 BPM)
   - Geography:             M04 — Trailblazer Acoustic(Karplus-Strong guitar, 108 BPM)
   - Science:               M09 — Neon Orbit          (Synthwave arp, 108 BPM)
   - General Knowledge:     M01 — Rooftop Study Beat  (Lo-fi boom-bap, 82 BPM)
   - Politics:              M08 — Oasis Oud           (Hijaz oud + darbuka, 94 BPM)
   - Wildlife:              M16 — Parliament Waltz    (3/4 Waltz, 120 BPM)
   - Mixed Range:           M13 — Velvet Trio         (Jazz trio swing, 112 BPM)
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
  let verbNode = null;
  let verbSend = null;
  let noiseBuf = null;
  let crackleNode = null;

  let muted = false;
  let musicMuted = false;
  let sfxVol = 0.85;
  let musicVol = 0.65;
  let currentTheme = "menu";
  let schedulerTimer = null;
  let stepIdx = 0;
  let unlocked = false;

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

  const TRACKS = {
    menu: {
      // L4 — Archer's Handpan
      engine: "handpan", bpm: 86,
      prog: [[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,60]],
      mel:  [69,72,74,77,76,74,72,69],
    },
    "Sports": {
      // M03 — Stadium Pulse
      engine: "drumline", bpm: 116,
      prog: [[55,59,62,67],[48,52,55,60],[50,54,57,62],[52,55,59,64]],
      mel:  [74,79,78,74,76,79,83,79],
    },
    "Geography": {
      // M04 — Trailblazer Acoustic
      engine: "guitar", bpm: 108,
      prog: [[50,54,57,62],[45,49,52,57],[47,50,54,57],[43,47,50,54]],
      mel:  [74,78,81,78,76,74,71,74],
    },
    "Science": {
      // M09 — Neon Orbit
      engine: "synthwave", bpm: 108,
      prog: [[45,48,52,55],[41,45,48,53],[48,52,55,60],[43,47,50,55]],
      mel:  [76,72,69,72,77,72,74,71],
    },
    "General Knowledge": {
      // M01 — Rooftop Study Beat (cozy lo-fi default; easily swappable anytime!)
      engine: "lofi", bpm: 82,
      prog: [[53,57,60,64],[50,53,57,60],[48,52,55,58],[55,58,62,65]],
      mel:  [72,69,74,72,76,74,72,67],
    },
    "Politics": {
      // M08 — Oasis Oud
      engine: "desert", bpm: 94,
      prog: [[45,49,52,57],[46,50,53,58],[48,52,55,60],[45,49,52,57]],
      mel:  [69,70,73,74,76,74,73,70],
    },
    "Wildlife": {
      // M16 — Parliament Waltz
      engine: "waltz", bpm: 120,
      prog: [[45,48,52,57],[50,53,57,60],[48,52,55,60],[40,44,47,52]],
      mel:  [76,72,69,74,72,71,69,68],
    },
    "Mixed Range": {
      // M13 — Velvet Trio
      engine: "jazz", bpm: 112,
      prog: [[46,50,53,57],[51,55,58,62],[48,51,55,58],[53,57,60,63]],
      mel:  [74,72,70,74,77,75,74,70],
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

      // Procedural Concert-Hall Convolution Reverb for rich acoustic depth!
      verbNode = ctx.createConvolver();
      const rLen = Math.floor(ctx.sampleRate * 1.9);
      const ir = ctx.createBuffer(2, rLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch += 1) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < rLen; i += 1) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rLen, 2.8);
        }
      }
      verbNode.buffer = ir;
      verbSend = ctx.createGain();
      verbSend.gain.value = 0.28;
      const vFilt = ctx.createBiquadFilter();
      vFilt.type = "lowpass";
      vFilt.frequency.value = 2600;
      verbSend.connect(verbNode);
      verbNode.connect(vFilt);
      vFilt.connect(themeGain);

      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i += 1) nd[i] = Math.random() * 2 - 1;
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

  function stopCrackle() {
    if (crackleNode) {
      try { crackleNode.stop(); crackleNode.disconnect(); } catch { /* ignore */ }
      crackleNode = null;
    }
  }

  /* ------------------------------------------------------------------
     Real Instrument & Percussion Synthesis Helpers
  ------------------------------------------------------------------ */
  function kick(t, gain = 0.20, punch = 140) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(punch, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(themeGain); o.start(t); o.stop(t + 0.24);
  }
  function snare(t, gain = 0.075, freq = 1400) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 1.1;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    s.connect(f); f.connect(g); g.connect(themeGain); g.connect(verbSend);
    s.start(t); s.stop(t + 0.14);
  }
  function hat(t, gain = 0.032, open = false) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = open ? 5500 : 7500;
    const g = ctx.createGain(); const d = open ? 0.16 : 0.045;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f); f.connect(g); g.connect(themeGain); s.start(t); s.stop(t + d + 0.01);
  }
  function wood(t, freq = 620, gain = 0.08) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.78, t + 0.04);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g); g.connect(themeGain); g.connect(verbSend); o.start(t); o.stop(t + 0.07);
  }
  function taiko(t, gain = 0.20) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.28);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    o.connect(g); g.connect(themeGain); g.connect(verbSend); o.start(t); o.stop(t + 0.38);
  }

  function pianoKey(t, midi, gain = 0.08, dur = 1.4, bright = 1700) {
    const f0 = m2f(midi);
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass";
    filt.frequency.setValueAtTime(bright, t); filt.frequency.exponentialRampToValueAtTime(340, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(gain * 0.36, t + 0.16); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    filt.connect(g); g.connect(themeGain); g.connect(verbSend);
    [1, 2, 3].forEach((h, i) => {
      const o = ctx.createOscillator(); o.type = i === 0 ? "triangle" : "sine";
      o.frequency.value = f0 * h; o.detune.value = (i - 1) * 1.4;
      const hg = ctx.createGain(); hg.gain.value = [1, 0.34, 0.10][i];
      o.connect(hg); hg.connect(filt); o.start(t); o.stop(t + dur + 0.05);
    });
  }

  function pluckString(t, midi, gain = 0.11, dur = 1.1, brightness = 0.5) {
    const freq = m2f(midi);
    const period = Math.max(2, Math.floor(ctx.sampleRate / freq));
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = buf.getChannelData(0);
    for (let i = 0; i < period; i += 1) out[i] = Math.random() * 2 - 1;
    const damp = 0.992 - (1 - brightness) * 0.01;
    for (let i = period; i < len; i += 1) {
      out[i] = (out[i - period] + out[i - period + 1]) * 0.5 * damp;
    }
    const s = ctx.createBufferSource(); s.buffer = buf;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g); g.connect(themeGain); g.connect(verbSend);
    s.start(t);
  }

  function handpanNote(t, midi, gain = 0.095, dur = 1.35) {
    const f0 = m2f(midi);
    [[1, 1.0], [2, 0.42], [2.98, 0.18]].forEach(([mul, amp]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f0 * mul;
      g.gain.setValueAtTime(0.0006, t); g.gain.linearRampToValueAtTime(gain * amp, t + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0004, t + dur / Math.sqrt(mul));
      o.connect(g); g.connect(themeGain); g.connect(verbSend); o.start(t); o.stop(t + dur + 0.05);
    });
  }

  function chipNote(t, midi, gain = 0.04, dur = 0.16, wave = "sawtooth") {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = wave; o.frequency.value = m2f(midi);
    f.type = "lowpass"; f.frequency.value = 1800;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(f); f.connect(g); g.connect(themeGain); o.start(t); o.stop(t + dur + 0.02);
  }

  function uprightBass(t, midi, gain = 0.13, dur = 0.42) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.value = m2f(midi);
    f.type = "lowpass"; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(160, t + dur);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(gain, t + 0.014); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f); f.connect(g); g.connect(themeGain); o.start(t); o.stop(t + dur + 0.02);
  }

  function playMusicStep(w, sIdx) {
    const now = ctx.currentTime;
    const stepsPerBar = w.engine === "waltz" ? 6 : 8;
    const barTotal = Math.floor(sIdx / stepsPerBar);
    const bar = barTotal % w.prog.length;
    const pos = sIdx % stepsPerBar;
    const ch = w.prog[bar];
    const nextCh = w.prog[(bar + 1) % w.prog.length];
    // Subtle phrasing evolution every 2nd cycle so long sessions stay fresh!
    const phraseShift = (Math.floor(barTotal / 4) % 2 === 1 && pos >= 6) ? 1 : 0;
    const mNote = w.mel[(bar * 2 + Math.floor(pos / 2) + phraseShift) % w.mel.length];
    const dyn = 0.9 + Math.random() * 0.18;

    if (w.engine === "handpan") {
      if (pos === 0 || pos === 3) kick(now, 0.14 * dyn, 110);
      if (pos === 2 || pos === 6) wood(now, 540, 0.045 * dyn);
      hat(now, (pos % 2 === 0 ? 0.016 : 0.028) * dyn);
      const pat = [0, 3, 1, 2, 3, 1, 2, 3];
      handpanNote(now, ch[pat[pos] % ch.length] + 12, (pos === 0 ? 0.105 : 0.07) * dyn, 1.4);
      if (pos === 0) uprightBass(now, ch[0] - 12, 0.12, 0.65);
    } else if (w.engine === "drumline") {
      if (pos === 0 || pos === 2 || pos === 4 || pos === 6) kick(now, 0.22 * dyn, 150);
      if (pos === 2 || pos === 6) snare(now, 0.085 * dyn, 1750);
      if (pos % 2 === 1) hat(now, 0.032 * dyn, pos === 7);
      if (pos === 0 || pos === 3 || pos === 6) {
        ch.forEach((n) => chipNote(now, n, 0.022 * dyn, 0.22, "sawtooth"));
      }
      uprightBass(now, ch[0] - 12, 0.13, 0.22);
      if (pos === 0 || pos === 4) pianoKey(now, mNote + 12, 0.055 * dyn, 0.35, 2400);
    } else if (w.engine === "guitar") {
      const pat = [0, 2, 1, 3, 2, 1, 3, 2];
      const note = ch[pat[pos] % ch.length] + (pos === 0 ? 0 : 12);
      pluckString(now, pos === 0 ? ch[0] : note, (pos === 0 ? 0.16 : 0.095) * dyn, 1.15, pos === 0 ? 0.35 : 0.6);
      if (pos === 3 || pos === 7) wood(now, 720, 0.026 * dyn);
    } else if (w.engine === "synthwave") {
      if (pos === 0 || pos === 4) kick(now, 0.21 * dyn, 155);
      if (pos === 4) snare(now, 0.072 * dyn, 1600);
      chipNote(now, ch[0] - 12, 0.068 * dyn, 0.18, "sawtooth");
      pianoKey(now, ch[pos % ch.length] + 12, 0.044 * dyn, 0.55, 2500);
    } else if (w.engine === "lofi") {
      if (pos === 0 || pos === 5) kick(now, 0.22 * dyn, 125);
      if (pos === 2 || pos === 6) snare(now, 0.065 * dyn, 1300);
      if (pos % 2 === 0) hat(now, 0.024 * dyn);
      else hat(now + 0.03, 0.016 * dyn);
      if (pos === 0) {
        ch.forEach((n, i) => pianoKey(now + i * 0.022, n, 0.052 * dyn, 2.2, 920));
        uprightBass(now, ch[0] - 12, 0.13, 0.8);
      }
      if (pos === 4) pianoKey(now, mNote, 0.055 * dyn, 0.9, 1100);
      if (pos === 7 && Math.random() < 0.7) pianoKey(now + 0.025, mNote - 2, 0.042 * dyn, 0.6, 1000);
    } else if (w.engine === "desert") {
      if (pos === 0 || pos === 3) taiko(now, 0.17 * dyn);
      if (pos === 2 || pos === 6) wood(now, 980, 0.048 * dyn);
      if (pos === 5 || pos === 7) snare(now, 0.036 * dyn, 2400);
      pluckString(now, mNote, 0.10 * dyn, 0.65, 0.65);
      if (pos === 0) pluckString(now, ch[0] - 12, 0.13 * dyn, 0.9, 0.4);
    } else if (w.engine === "waltz") {
      if (pos === 0) {
        uprightBass(now, ch[0] - 12, 0.14 * dyn, 0.55);
        pianoKey(now, mNote + 12, 0.06 * dyn, 1.1, 2300);
      } else if (pos === 2 || pos === 4) {
        ch.slice(1).forEach((n) => pianoKey(now, n, 0.036 * dyn, 0.5, 1400));
      } else if (pos === 3) {
        pianoKey(now, mNote + 12, 0.044 * dyn, 0.8, 2100);
      }
    } else if (w.engine === "jazz") {
      const walk = [ch[0], ch[1], ch[2], nextCh[0] - 1];
      if (pos % 2 === 0) uprightBass(now, walk[Math.floor(pos / 2)] - 12, 0.14 * dyn, 0.42);
      if (pos === 0 || pos === 2 || pos === 4 || pos === 6) hat(now, 0.022 * dyn, pos === 2);
      if (pos === 3 || pos === 7) hat(now + 0.02, 0.018 * dyn);
      if (pos === 0 || pos === 5) ch.forEach((n) => pianoKey(now, n, 0.042 * dyn, 0.9, 1300));
      if (pos === 2 || pos === 6) pianoKey(now, mNote, 0.046 * dyn, 0.55, 1600);
    }
  }

  function stopScheduler() {
    if (schedulerTimer !== null) {
      window.clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    stopCrackle();
  }

  function startSynthScheduler() {
    stopScheduler();
    if (!unlocked || musicMuted || document.hidden) return;
    const ac = ensureCtx();
    if (!ac) return;
    const w = TRACKS[currentTheme] || TRACKS.menu;

    if (w.engine === "lofi") {
      const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ac.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 3400;
      const g = ac.createGain(); g.gain.value = 0.0038;
      s.connect(f); f.connect(g); g.connect(themeGain); s.start();
      crackleNode = s;
    }

    stepIdx = 0;
    const stepMs = Math.round((60 / w.bpm / 2) * 1000);
    playMusicStep(w, stepIdx++);
    schedulerTimer = window.setInterval(() => {
      if (!ctx || musicMuted || document.hidden) return;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const cur = TRACKS[currentTheme] || TRACKS.menu;
      playMusicStep(cur, stepIdx++);
    }, stepMs);
  }

  function startScheduler() {
    if (!unlocked || musicMuted || document.hidden) return;
    if (startMp3IfAvailable(currentTheme)) {
      stopScheduler();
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
      if (musicMuted) { fadeOutMp3(); stopScheduler(); }
      else { startScheduler(); }
      return musicMuted;
    },

    toggleMusicMute() { return sfx.setMusicMuted(!musicMuted); },

    setSkyDepth() { /* each track keeps its chosen musical groove cleanly */ },

    setMusicTheme(themeName) {
      const next = TRACKS[themeName] ? themeName : "menu";
      if (next === currentTheme && (schedulerTimer !== null || (activeMp3 && activeMp3Theme === next))) return;
      currentTheme = next;
      if (!unlocked || musicMuted || !ctx || !themeGain) return;
      const now = ctx.currentTime;
      themeGain.gain.cancelScheduledValues(now);
      themeGain.gain.setTargetAtTime(0.01, now, 0.14);
      fadeOutMp3();
      stopScheduler();
      window.setTimeout(() => {
        if (currentTheme !== next || musicMuted || document.hidden) return;
        const t = ctx.currentTime;
        themeGain.gain.cancelScheduledValues(t);
        themeGain.gain.setTargetAtTime(1, t, 0.25);
        startScheduler();
      }, 320);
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

  // Attempt immediate scene music playback on load (gracefully unlocks on first tap/key if blocked)
  if (!musicMuted) {
    try {
      const testAc = ensureCtx();
      if (testAc && testAc.state === "running") {
        unlocked = true;
        syncGains();
        startScheduler();
      }
    } catch { /* fallback to first gesture */ }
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
    } else if (unlocked && !musicMuted) {
      startScheduler();
    }
  });

  window.LONGSHOT_SFX = sfx;
})();
