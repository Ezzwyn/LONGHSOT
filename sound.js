/* ==========================================================================
   Longshot — Full Procedural Web Audio Engine (Multi-Section 32-48s Loops)
   100% offline, zero external MP3 downloads, zero network requests.
   Every theme features a distinct 12-16 chord A/B/C/D progression (~32-48s),
   gentle breathing melodies (32-48 notes), warm bass/harp counter-voice,
   dynamic sky-depth ambience, streak-matched flight SFX, combos, & sliders.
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
  let depthAmbGain = null;
  let noiseBufLong = null;

  let muted = false;
  let musicMuted = false;
  let sfxVol = 0.85;
  let musicVol = 0.70;
  let currentTheme = "menu";
  let currentDepthDist = 0;
  let schedulerTimer = null;
  let ambientNodes = [];
  let depthNodes = [];
  let stepIdx = 0;
  let chordIdx = 0;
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

  // 8 rich, distinct, multi-section soundtracks (12-16 chords each -> 32-49 seconds per loop!)
  // 0 in melody = breathing rest (gives phrasing calm, human musicality)
  const TRACKS = {
    menu: {
      // Golden Horizon — F major ambient harp (~46 s loop)
      bpm: 62, padWave: "sine", padCutoff: 500, padVol: 0.052, leadWave: "triangle", leadVol: 0.052, leadDecay: 2.1, bassVol: 0.042,
      chords: [
        [53,57,60,64], [50,53,57,60], [46,50,53,57], [48,52,55,60], // A: Fmaj7 Dm7 Bbmaj7 C
        [53,57,60,67], [52,55,59,62], [50,53,57,62], [48,52,55,59], // B: Fadd9 Em7 Dm9 Cmaj7
        [46,50,53,60], [50,53,57,60], [45,48,52,55], [48,52,55,60], // C: Bbadd9 Dm7 Am7 C
      ],
      melody: [
        69,0,72,76, 74,0,72,69, 65,67,69,0, 72,0,67,64,
        69,72,77,0, 76,74,71,0, 74,72,69,65, 67,0,72,0,
        74,72,69,65, 69,72,74,0, 76,0,72,69, 67,69,72,0,
      ],
      ambience: null,
    },
    "Sports": {
      // Warm Stadium Breeze — C major sunlit marimba (~33 s loop)
      bpm: 86, padWave: "triangle", padCutoff: 680, padVol: 0.040, leadWave: "sine", leadVol: 0.066, leadDecay: 0.72, bassVol: 0.040,
      chords: [
        [48,55,60,64], [55,59,62,67], [57,60,64,67], [53,57,60,64], // A: C G Am7 Fmaj7
        [48,52,55,60], [50,53,57,62], [55,59,62,65], [52,55,59,64], // B: C Dm9 G7 Em7
        [53,57,60,67], [55,59,62,67], [57,60,64,69], [55,59,62,67], // C: Fadd9 G Am G
      ],
      melody: [
        72,76,79,0, 74,79,74,71, 72,76,81,79, 77,0,76,72,
        76,79,84,0, 81,77,74,0, 79,77,74,71, 72,0,76,79,
        81,79,77,76, 79,0,74,71, 76,79,81,84, 83,79,74,0,
      ],
      ambience: null,
    },
    "Geography": {
      // World Atlas Drift — D Dorian flute & breeze (~43 s loop)
      bpm: 66, padWave: "sine", padCutoff: 470, padVol: 0.050, leadWave: "sine", leadVol: 0.052, leadDecay: 2.3, bassVol: 0.040,
      chords: [
        [50,57,62,65], [55,59,62,69], [53,57,60,67], [48,55,60,64], // A: Dm7 Gadd9 Fadd9 C
        [45,52,57,60], [50,53,57,64], [55,59,62,67], [50,57,62,65], // B: Am7 Dm9 G Dm7
        [46,50,53,58], [48,52,55,60], [50,57,62,67], [45,52,57,62], // C: Bb C Dm11 Asus4
      ],
      melody: [
        74,0,76,79, 76,74,0,72, 69,72,74,0, 76,74,72,67,
        72,74,76,0, 81,79,76,74, 71,74,79,0, 77,76,74,0,
        70,74,77,0, 72,76,79,0, 81,77,74,72, 74,0,69,0,
      ],
      ambience: "breeze",
    },
    "Science": {
      // Starlight Observatory — E Lydian cosmic celesta (~49 s loop)
      bpm: 58, padWave: "sine", padCutoff: 620, padVol: 0.046, leadWave: "sine", leadVol: 0.046, leadDecay: 2.8, bassVol: 0.036,
      chords: [
        [52,59,64,68], [54,61,66,71], [49,56,61,64], [47,54,59,63], // A: E F#m/E C#m7 B
        [45,52,57,61], [52,56,59,66], [49,56,61,68], [47,54,59,64], // B: Amaj7 Eadd9 C#m9 Bsus4
        [44,47,51,56], [45,52,57,64], [47,54,59,63], [52,59,64,68], // C: G#m Aadd9 B E
      ],
      melody: [
        76,0,78,80, 83,0,80,78, 76,0,75,78, 80,83,0,76,
        80,81,85,0, 83,80,78,0, 76,80,83,0, 78,75,71,0,
        75,78,80,0, 81,80,76,73, 75,0,78,83, 80,78,76,0,
      ],
      ambience: "shimmer",
    },
    "General Knowledge": {
      // Cozy Fireside Library — G major warm Rhodes (~40 s loop)
      bpm: 72, padWave: "triangle", padCutoff: 490, padVol: 0.044, leadWave: "triangle", leadVol: 0.056, leadDecay: 1.55, bassVol: 0.038,
      chords: [
        [55,59,62,66], [52,55,59,62], [48,52,55,59], [50,54,57,60], // A: Gmaj7 Em7 Cmaj7 D7
        [47,50,54,59], [52,55,59,62], [45,48,52,55], [50,54,57,62], // B: Bm7 Em7 Am7 D9
        [48,52,55,59], [50,54,57,60], [55,59,62,66], [52,55,59,64], // C: Cmaj7 D7 Gmaj7 Em9
      ],
      melody: [
        74,71,74,0, 78,76,74,71, 67,72,74,0, 76,74,71,69,
        71,74,78,0, 79,76,74,71, 72,74,76,0, 78,74,71,69,
        76,74,72,71, 74,0,69,72, 74,78,83,0, 79,76,74,0,
      ],
      ambience: null,
    },
    "Politics": {
      // Marble Courtyard — A minor chamber strings & harp (~45 s loop)
      bpm: 64, padWave: "sawtooth", padCutoff: 350, padVol: 0.030, leadWave: "triangle", leadVol: 0.050, leadDecay: 1.9, bassVol: 0.038,
      chords: [
        [45,52,57,60], [41,48,53,57], [48,55,60,64], [43,50,55,59], // A: Am F C G
        [50,53,57,60], [45,52,57,60], [40,47,52,56], [45,52,57,60], // B: Dm7 Am E Am
        [41,48,53,57], [43,50,55,59], [48,55,60,64], [43,50,55,62], // C: F G C Gsus4
      ],
      melody: [
        69,0,72,76, 72,69,0,65, 72,76,79,0, 76,74,71,67,
        74,72,69,65, 72,69,64,0, 68,71,76,0, 72,69,64,0,
        69,72,77,0, 74,71,74,79, 76,74,72,69, 71,67,69,0,
      ],
      ambience: null,
    },
    "Wildlife": {
      // Deep Forest Glade — D major pentatonic + breeze & birds (~43 s loop)
      bpm: 66, padWave: "sine", padCutoff: 440, padVol: 0.048, leadWave: "sine", leadVol: 0.056, leadDecay: 1.85, bassVol: 0.038,
      chords: [
        [50,54,57,62], [47,50,54,57], [43,47,50,54], [45,49,52,57], // A: D Bm7 Gmaj7 A
        [43,47,50,57], [50,54,57,64], [49,52,57,61], [47,50,54,57], // B: Gadd9 Dadd9 A/C# Bm7
        [43,47,50,54], [45,49,52,59], [50,54,57,62], [45,49,52,57], // C: Gmaj7 Aadd9 D A
      ],
      melody: [
        74,0,76,78, 81,78,76,0, 74,71,74,78, 81,0,76,73,
        79,78,74,0, 81,78,76,74, 73,76,81,0, 78,74,71,0,
        74,78,83,0, 81,78,76,74, 78,81,86,0, 81,76,74,0,
      ],
      ambience: "forest",
    },
    "Mixed Range": {
      // Wanderer's Sky — F major drifting blend (~41 s loop)
      bpm: 70, padWave: "sine", padCutoff: 540, padVol: 0.048, leadWave: "triangle", leadVol: 0.054, leadDecay: 1.85, bassVol: 0.038,
      chords: [
        [53,57,60,65], [48,52,55,60], [50,53,57,62], [46,50,53,58], // A: F C Dm Bb
        [50,53,57,60], [45,48,52,55], [46,50,53,57], [48,52,55,60], // B: Dm7 Am7 Bbmaj7 C
        [53,57,60,67], [50,53,57,62], [46,50,53,60], [48,52,55,59], // C: Fadd9 Dm9 Bbadd9 Cmaj7
      ],
      melody: [
        72,0,74,77, 79,77,74,0, 72,69,74,77, 81,79,77,72,
        74,77,81,0, 76,72,69,0, 74,72,69,65, 67,72,76,0,
        77,74,72,69, 74,77,81,0, 79,77,74,70, 72,0,67,0,
      ],
      ambience: "breeze",
    },
  };

  let activeMp3 = null;
  let activeMp3Theme = null;
  let mp3FadeTimer = null;

  // Optional real recorded MP3 tracks (0 network requests & 0 404s unless listed here
  // or assigned to window.LONGSHOT_MP3_FILES before sound.js loads).
  // Example: { menu: "./audio/menu.mp3", Sports: "./audio/sports.mp3" }
  const MP3_FILES = Object.assign({}, window.LONGSHOT_MP3_FILES || {});

  function getMp3Src(themeName) {
    return MP3_FILES[themeName] || null;
  }

  function fadeOutMp3() {
    if (mp3FadeTimer !== null) { window.clearInterval(mp3FadeTimer); mp3FadeTimer = null; }
    if (!activeMp3) return;
    const el = activeMp3;
    activeMp3 = null;
    activeMp3Theme = null;
    const startVol = el.volume;
    const steps = 10;
    let i = 0;
    mp3FadeTimer = window.setInterval(() => {
      i += 1;
      el.volume = Math.max(0, startVol * (1 - i / steps));
      if (i >= steps) {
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
      el.loop = true;
      el.preload = "auto";
      el.volume = 0;
      activeMp3 = el;
      activeMp3Theme = themeName;
      el.addEventListener("error", () => {
        if (activeMp3 === el) {
          activeMp3 = null;
          activeMp3Theme = null;
          if (!musicMuted && !document.hidden) startSynthScheduler();
        }
      }, { once: true });
      const targetVol = musicVol;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.then(() => {
          if (activeMp3 !== el || musicMuted) return;
          let i = 0;
          const fadeIn = window.setInterval(() => {
            i += 1;
            if (activeMp3 !== el || musicMuted) { window.clearInterval(fadeIn); return; }
            el.volume = Math.min(musicVol, (targetVol * i) / 10);
            if (i >= 10) window.clearInterval(fadeIn);
          }, 40);
        }).catch(() => {
          if (activeMp3 === el) {
            activeMp3 = null;
            activeMp3Theme = null;
            if (!musicMuted && !document.hidden) startSynthScheduler();
          }
        });
      }
      return true;
    } catch {
      return false;
    }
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

      depthAmbGain = ctx.createGain();
      depthAmbGain.gain.value = 1;
      depthAmbGain.connect(musicGain);

      const len = Math.floor(ctx.sampleRate * 2.5);
      noiseBufLong = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBufLong.getChannelData(0);
      for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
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

  function startAmbience(kind) {
    stopNodes(ambientNodes);
    if (!kind || !ctx || !themeGain || !noiseBufLong) return;
    if (kind === "breeze" || kind === "forest") {
      const src = ctx.createBufferSource();
      src.buffer = noiseBufLong; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass"; filter.frequency.value = kind === "forest" ? 420 : 340;
      const g = ctx.createGain();
      g.gain.value = kind === "forest" ? 0.018 : 0.014;
      src.connect(filter); filter.connect(g); g.connect(themeGain);
      src.start();
      ambientNodes.push(src, filter, g);
    } else if (kind === "shimmer") {
      const osc = ctx.createOscillator();
      osc.type = "sine"; osc.frequency.value = m2f(76);
      const g = ctx.createGain(); g.gain.value = 0.008;
      osc.connect(g); g.connect(themeGain);
      osc.start();
      ambientNodes.push(osc, g);
    }
  }

  function updateDepthAmbience() {
    stopNodes(depthNodes);
    if (!unlocked || musicMuted || !ctx || !depthAmbGain || !noiseBufLong) return;
    if (currentTheme === "menu") return;
    if (currentDepthDist >= 1800) {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = "sine"; osc1.frequency.value = m2f(48);
      osc2.type = "sine"; osc2.frequency.value = m2f(72);
      const g = ctx.createGain(); g.gain.value = 0.014;
      osc1.connect(g); osc2.connect(g); g.connect(depthAmbGain);
      osc1.start(); osc2.start();
      depthNodes.push(osc1, osc2, g);
    } else if (currentDepthDist >= 600) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBufLong; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass"; filter.frequency.value = 540; filter.Q.value = 1.6;
      const g = ctx.createGain(); g.gain.value = 0.014;
      src.connect(filter); filter.connect(g); g.connect(depthAmbGain);
      src.start();
      depthNodes.push(src, filter, g);
    }
  }

  function playSoftBirdChirp() {
    if (!ctx || !themeGain || musicMuted || document.hidden) return;
    const now = ctx.currentTime;
    const base = 1850 + Math.random() * 900;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(base * 0.94, now + 0.16);
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.014, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
    osc.connect(g); g.connect(themeGain);
    osc.start(now); osc.stop(now + 0.19);
  }

  function playPadChord(track, midiNotes, durationSec) {
    if (!ctx || !themeGain) return;
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(track.padCutoff, now);
    filter.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(track.padVol, now + durationSec * 0.28);
    g.gain.setValueAtTime(track.padVol * 0.85, now + durationSec * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0005, now + durationSec * 1.08);
    filter.connect(g); g.connect(themeGain);

    for (const m of midiNotes) {
      const osc = ctx.createOscillator();
      osc.type = track.padWave;
      osc.frequency.setValueAtTime(m2f(m), now);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 7, now);
      osc.connect(filter);
      osc.start(now); osc.stop(now + durationSec * 1.12);
    }

    // Soft warm bass root note for fuller, richer composition feel
    const root = midiNotes[0] - 12;
    const bass = ctx.createOscillator();
    const bg = ctx.createGain();
    bass.type = "sine";
    bass.frequency.setValueAtTime(m2f(root), now);
    bg.gain.setValueAtTime(0.0005, now);
    bg.gain.linearRampToValueAtTime(track.bassVol || 0.036, now + 0.16);
    bg.gain.exponentialRampToValueAtTime(0.0005, now + durationSec * 0.96);
    bass.connect(bg); bg.connect(themeGain);
    bass.start(now); bass.stop(now + durationSec);
  }

  function playCounterPluck(track, chord, beatInBar) {
    if (!ctx || !themeGain || !chord || chord.length < 3) return;
    const now = ctx.currentTime;
    const note = chord[(beatInBar + 1) % chord.length] + 12;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(m2f(note), now);
    g.gain.setValueAtTime(0.0004, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 1.15);
    osc.connect(g); g.connect(themeGain);
    osc.start(now); osc.stop(now + 1.2);
  }

  function playLeadNote(track, midiNote, beatInBar) {
    if (!ctx || !themeGain || !midiNote) return;
    const now = ctx.currentTime;
    // Gentle phrasing dynamics (downbeats slightly fuller, offbeats softer)
    const accent = beatInBar === 0 ? 1.0 : (beatInBar === 2 ? 0.88 : 0.72);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = track.leadWave;
    osc.frequency.setValueAtTime(m2f(midiNote), now);

    if (track.ambience === "shimmer" || track === TRACKS.menu || currentDepthDist >= 1800) {
      const ov = ctx.createOscillator();
      ov.type = "sine"; ov.frequency.setValueAtTime(m2f(midiNote + 12), now);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0004, now);
      og.gain.linearRampToValueAtTime(track.leadVol * 0.22 * accent, now + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0004, now + track.leadDecay * 0.65);
      ov.connect(og); og.connect(themeGain);
      ov.start(now); ov.stop(now + track.leadDecay * 0.7);
    }

    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(track.leadVol * accent, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, now + track.leadDecay);
    osc.connect(g); g.connect(themeGain);
    osc.start(now); osc.stop(now + track.leadDecay + 0.05);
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
    const track = TRACKS[currentTheme] || TRACKS.menu;
    const beatMs = Math.round((60 / track.bpm) * 1000);
    const barBeats = 4;

    startAmbience(track.ambience);
    updateDepthAmbience();
    playPadChord(track, track.chords[chordIdx % track.chords.length], (beatMs * barBeats) / 1000);

    schedulerTimer = window.setInterval(() => {
      if (!ctx || musicMuted || document.hidden) return;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const t = TRACKS[currentTheme] || TRACKS.menu;
      const beatInBar = stepIdx % barBeats;
      if (stepIdx > 0 && beatInBar === 0) {
        chordIdx = (chordIdx + 1) % t.chords.length;
        playPadChord(t, t.chords[chordIdx], (beatMs * barBeats) / 1000);
      }
      const mNote = t.melody[stepIdx % t.melody.length];
      if (mNote) {
        playLeadNote(t, mNote, beatInBar);
      } else if (beatInBar === 1 || beatInBar === 3) {
        // Fill breathing pauses with delicate harp counter-notes
        playCounterPluck(t, t.chords[chordIdx % t.chords.length], beatInBar);
      }
      if ((t.ambience === "forest" || currentTheme === "Geography") && currentDepthDist < 1200 && stepIdx % 9 === 5 && Math.random() < 0.48) {
        playSoftBirdChirp();
      }
      stepIdx += 1;
    }, beatMs);
  }

  function startScheduler() {
    if (!unlocked || musicMuted || document.hidden) return;
    if (startMp3IfAvailable(currentTheme)) {
      stopScheduler();
      stopNodes(ambientNodes);
      updateDepthAmbience();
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
    musicGain.gain.setTargetAtTime(musicMuted ? 0 : musicVol, now, 0.12);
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
      // Sound-effects toggle ONLY — never stops background music!
      muted = Boolean(val);
      try { window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch { /* ignore */ }
      if (!muted) sfx.unlock();
      syncGains();
      if (!muted) sfx.click();
      return muted;
    },

    toggleMute() { return sfx.setMuted(!muted); },

    setMusicMuted(val) {
      // Background-music toggle ONLY — never mutes sound effects!
      musicMuted = Boolean(val);
      try { window.localStorage.setItem(MUSIC_MUTE_KEY, musicMuted ? "1" : "0"); } catch { /* ignore */ }
      if (!musicMuted) sfx.unlock();
      syncGains();
      if (musicMuted) { fadeOutMp3(); stopScheduler(); stopNodes(ambientNodes); stopNodes(depthNodes); }
      else { startScheduler(); }
      return musicMuted;
    },

    toggleMusicMute() { return sfx.setMusicMuted(!musicMuted); },

    setSkyDepth(totalDistance) {
      const prevBand = currentDepthDist >= 1800 ? 2 : (currentDepthDist >= 600 ? 1 : 0);
      currentDepthDist = Math.max(0, Number(totalDistance) || 0);
      const nextBand = currentDepthDist >= 1800 ? 2 : (currentDepthDist >= 600 ? 1 : 0);
      if (nextBand !== prevBand) updateDepthAmbience();
    },

    setMusicTheme(themeName) {
      const next = TRACKS[themeName] ? themeName : "menu";
      if (next === currentTheme && (schedulerTimer !== null || (activeMp3 && activeMp3Theme === next))) return;
      currentTheme = next;
      stepIdx = 0; chordIdx = 0;
      if (!unlocked || musicMuted || !ctx || !themeGain) return;
      const now = ctx.currentTime;
      themeGain.gain.cancelScheduledValues(now);
      themeGain.gain.setTargetAtTime(0.01, now, 0.12);
      fadeOutMp3();
      stopScheduler();
      stopNodes(ambientNodes);
      stopNodes(depthNodes);
      window.setTimeout(() => {
        if (currentTheme !== next || musicMuted || document.hidden) return;
        const t = ctx.currentTime;
        themeGain.gain.cancelScheduledValues(t);
        themeGain.gain.setTargetAtTime(1, t, 0.25);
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
      // Scale bowstring creak/tension duration with shot rarity!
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

      // Rising heroic tension hum on rare draws (Ridge 300 m, Cloud 600 m, Horizon 1000 m)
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

      // 1. Deep target body "THUMP" (straw / foam bale absorbing arrow momentum)
      const th = ac.createOscillator(); const thg = ac.createGain();
      th.type = "sine";
      th.frequency.setValueAtTime(175 + lvl * 10, now);
      th.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      thg.gain.setValueAtTime(0.001, now);
      thg.gain.linearRampToValueAtTime(0.46, now + 0.005);
      thg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      th.connect(thg); thg.connect(sfxGain); th.start(now); th.stop(now + 0.20);

      // 2. Crisp "THWACK" slap on target face
      const cr = ac.createBufferSource(); cr.buffer = makeNoiseBuffer(ac, 0.08);
      const cf = ac.createBiquadFilter(); cf.type = "bandpass";
      cf.frequency.setValueAtTime(1350 + lvl * 75, now);
      cf.Q.value = 1.4;
      const cg = ac.createGain();
      cg.gain.setValueAtTime(0.001, now);
      cg.gain.linearRampToValueAtTime(0.32, now + 0.003);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
      cr.connect(cf); cf.connect(cg); cg.connect(sfxGain); cr.start(now); cr.stop(now + 0.08);

      // 3. Sharp tip-pierce snap (wood/straw fibers splitting)
      const sn = ac.createBufferSource(); sn.buffer = makeNoiseBuffer(ac, 0.04);
      const sf = ac.createBiquadFilter(); sf.type = "highpass";
      sf.frequency.setValueAtTime(2400, now);
      const sg = ac.createGain();
      sg.gain.setValueAtTime(0.20, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      sn.connect(sf); sf.connect(sg); sg.connect(sfxGain); sn.start(now); sn.stop(now + 0.04);

      // 4. Embedded arrow-shaft "TWANG" / vibration wobble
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
      stopNodes(depthNodes);
    } else if (unlocked && !musicMuted) {
      startScheduler();
    }
  });

  window.LONGSHOT_SFX = sfx;
})();
