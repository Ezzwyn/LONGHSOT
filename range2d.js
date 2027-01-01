/* ==========================================================================
   Longshot — 2D Horizontal Side-Scrolling Archery Canvas Engine
   Pure HTML5 Canvas 2D — zero 3D, zero WebGL, zero external dependencies.
   Stages change every 120 m across unique hand-crafted biomes:
   Meadow -> Blossom Orchard -> Bamboo Sanctuary -> Deep Forest (god-rays &
   glowing mushrooms) -> Lantern Glade -> Waterfall Gorge -> Ember Ridge ->
   Plum Twilight -> Frozen Glacier -> Floating Sky Islands -> Orbit -> Moon ->
   Mars -> Asteroid Belt -> Jupiter -> Saturn -> Ice Giants -> Deep Nebula ->
   Black Hole (accretion disk!) -> Cosmic Prism!
   ========================================================================== */

(() => {
  "use strict";

  const TIER_CONFIG = {
    practice: { key: "practice", label: "Yard",   distance: 10,   worldLen: 470,  durationMs: 1350, color: "#5A9D92", glow: "#8CE0CE" },
    meadow:   { key: "meadow",   label: "Field",  distance: 100,  worldLen: 880,  durationMs: 1800, color: "#3FA67C", glow: "#72EFDD" },
    glade:    { key: "glade",    label: "Canopy", distance: 200,  worldLen: 1180, durationMs: 2100, color: "#1F8A9C", glow: "#56CFE1" },
    ridge:    { key: "ridge",    label: "Summit", distance: 300,  worldLen: 1500, durationMs: 2420, color: "#E88B48", glow: "#FFD166" },
    cloud:    { key: "cloud",    label: "Orbit",  distance: 600,  worldLen: 2150, durationMs: 2950, color: "#9B87F5", glow: "#D8C9FF" },
    horizon:  { key: "horizon",  label: "Beyond", distance: 1000, worldLen: 2950, durationMs: 3600, color: "#FFD166", glow: "#FFF3C4" },
  };

  // Every 120 m milestone! (Reaches 2,400 m+ quickly, continues across cosmic wonders through 9,600+ m!)
  const STAGES = [
    { dist: 0,    label: "Dawn Mist",          biome: "meadow",    top:[194,228,230], bot:[249,243,230], sun:[255,244,198], sunY:0.24, far:[146,184,182], mid:[100,144,136], near:[62,100,94],  ground:[46,78,74],   stars:0.00, aurora:0.00, glow:0.00, cloudOp:0.70, objs:["birds","petals"] },
    { dist: 120,  label: "Dewdrop Hollow",     biome: "meadow",    top:[174,218,224], bot:[244,240,220], sun:[255,242,190], sunY:0.23, far:[134,176,170], mid:[90,136,126],  near:[54,92,84],   ground:[40,72,66],   stars:0.00, aurora:0.00, glow:0.05, cloudOp:0.68, objs:["birds","rain"] },
    { dist: 240,  label: "Blossom Orchard",    biome: "sakura",    top:[244,206,218], bot:[255,238,232], sun:[255,236,204], sunY:0.26, far:[192,148,162], mid:[148,98,118],  near:[98,60,78],   ground:[70,44,58],   stars:0.00, aurora:0.00, glow:0.10, cloudOp:0.64, objs:["sakura","birds"] },
    { dist: 360,  label: "Kite Valley",        biome: "meadow",    top:[142,202,222], bot:[250,236,194], sun:[255,232,158], sunY:0.24, far:[122,164,152], mid:[78,122,104],  near:[48,84,70],   ground:[34,64,54],   stars:0.00, aurora:0.00, glow:0.14, cloudOp:0.60, objs:["kites","butterflies"] },
    { dist: 480,  label: "Bamboo Sanctuary",   biome: "bamboo",    top:[132,188,168], bot:[226,238,214], sun:[248,246,198], sunY:0.22, far:[78,130,108],  mid:[50,96,76],    near:[32,68,52],   ground:[24,50,38],   stars:0.00, aurora:0.00, glow:0.18, cloudOp:0.46, objs:["jadeLeaves","birds"] },
    { dist: 600,  label: "Pine Edge",          biome: "forest",    top:[96,144,140],  bot:[188,210,196], sun:[242,238,196], sunY:0.26, far:[56,96,90],    mid:[38,70,66],    near:[24,48,44],   ground:[18,36,34],   stars:0.00, aurora:0.00, glow:0.24, cloudOp:0.38, objs:["birds","spores"] },
    { dist: 720,  label: "Whispering Woods",   biome: "forest",    top:[58,98,98],    bot:[142,174,156], sun:[232,232,184], sunY:0.22, far:[36,68,66],    mid:[24,50,48],    near:[16,36,34],   ground:[12,26,26],   stars:0.06, aurora:0.00, glow:0.40, cloudOp:0.22, objs:["spores","fireflies"] },
    { dist: 840,  label: "Deep Forest",        biome: "mushroom",  top:[26,56,64],    bot:[62,110,102],  sun:[196,244,228], sunY:0.20, far:[20,44,48],    mid:[14,32,36],    near:[10,22,26],   ground:[8,16,20],    stars:0.18, aurora:0.08, glow:0.68, cloudOp:0.10, objs:["fireflies","spores"] },
    { dist: 960,  label: "Mushroom Grove",     biome: "mushroom",  top:[22,36,62],    bot:[48,88,96],    sun:[174,242,236], sunY:0.19, far:[18,34,54],    mid:[14,24,42],    near:[10,18,30],   ground:[8,12,22],    stars:0.34, aurora:0.18, glow:0.86, cloudOp:0.06, objs:["fireflies","owls"] },
    { dist: 1080, label: "Lantern Glade",      biome: "forest",    top:[30,28,58],    bot:[88,68,94],    sun:[255,220,152], sunY:0.28, far:[26,24,48],    mid:[18,18,36],    near:[12,12,26],   ground:[8,10,20],    stars:0.48, aurora:0.10, glow:0.94, cloudOp:0.08, objs:["lanterns","fireflies"] },
    { dist: 1200, label: "Waterfall Gorge",    biome: "waterfall", top:[56,96,128],   bot:[164,198,214], sun:[255,244,218], sunY:0.26, far:[42,74,100],   mid:[32,56,78],    near:[22,40,56],   ground:[16,28,42],   stars:0.16, aurora:0.00, glow:0.48, cloudOp:0.32, objs:["mist","birds"] },
    { dist: 1320, label: "Amber Ridge",        biome: "earth",     top:[208,136,102], bot:[248,204,158], sun:[255,204,122], sunY:0.38, far:[142,88,96],   mid:[94,58,76],    near:[56,34,52],   ground:[38,24,38],   stars:0.14, aurora:0.00, glow:0.52, cloudOp:0.34, objs:["hawks","leaves"] },
    { dist: 1440, label: "Ember Ridge",        biome: "volcano",   top:[64,22,28],    bot:[192,74,42],   sun:[255,168,84],  sunY:0.44, far:[56,22,24],    mid:[38,16,18],    near:[24,10,14],   ground:[16,8,10],    stars:0.38, aurora:0.00, glow:0.86, cloudOp:0.10, objs:["embers","hawks"] },
    { dist: 1560, label: "Rose Horizon",       biome: "earth",     top:[148,74,108],  bot:[234,154,158], sun:[255,198,168], sunY:0.48, far:[112,60,96],   mid:[74,42,76],    near:[44,24,50],   ground:[30,16,36],   stars:0.42, aurora:0.08, glow:0.72, cloudOp:0.24, objs:["petals","lanterns"] },
    { dist: 1680, label: "Plum Twilight",      biome: "earth",     top:[76,48,108],   bot:[176,112,146], sun:[255,212,188], sunY:0.46, far:[64,44,94],    mid:[44,30,68],    near:[28,18,46],   ground:[20,12,34],   stars:0.62, aurora:0.24, glow:0.82, cloudOp:0.16, objs:["owls","lanterns"] },
    { dist: 1800, label: "Frozen Glacier",     biome: "glacier",   top:[28,62,98],    bot:[126,196,224], sun:[232,250,255], sunY:0.24, far:[68,122,158],  mid:[48,96,132],   near:[30,66,98],   ground:[20,48,74],   stars:0.56, aurora:0.62, glow:0.88, cloudOp:0.14, objs:["snow","wisps"] },
    { dist: 1920, label: "Aurora Peak",        biome: "glacier",   top:[14,24,56],    bot:[34,68,96],    sun:[242,252,255], sunY:0.22, far:[28,48,78],    mid:[20,34,58],    near:[14,22,40],   ground:[10,16,28],   stars:0.88, aurora:0.92, glow:0.96, cloudOp:0.06, objs:["snow","meteors"] },
    { dist: 2040, label: "Cloud Break",        biome: "sky",       top:[22,34,76],    bot:[76,94,142],   sun:[255,232,192], sunY:0.32, far:[40,56,100],   mid:[30,42,78],    near:[20,28,56],   ground:[14,20,40],   stars:0.78, aurora:0.46, glow:0.92, cloudOp:0.34, objs:["lanterns","wisps"] },
    { dist: 2160, label: "Sky Islands",        biome: "islands",   top:[18,28,66],    bot:[54,78,128],   sun:[255,236,198], sunY:0.26, far:[32,48,90],    mid:[24,38,72],    near:[16,26,52],   ground:[12,18,38],   stars:0.86, aurora:0.42, glow:0.96, cloudOp:0.22, objs:["islands","wisps"] },
    { dist: 2280, label: "Stratosphere",       biome: "orbit",     top:[8,14,38],     bot:[24,48,98],    sun:[255,250,234], sunY:0.20, far:[20,42,88],    mid:[16,32,68],    near:[12,22,48],   ground:[8,16,34],    stars:0.96, aurora:0.36, glow:1.00, cloudOp:0.04, objs:["satellites","meteors"] },
    { dist: 2400, label: "Upper Orbit",        biome: "orbit",     top:[6,10,28],     bot:[16,34,74],    sun:[255,250,232], sunY:0.20, far:[20,42,88],    mid:[16,30,62],    near:[12,20,42],   ground:[8,14,28],    stars:1.00, aurora:0.28, glow:1.00, cloudOp:0.00, objs:["satellites","meteors"] },
    { dist: 2760, label: "The Moon",           biome: "moon",      top:[5,7,18],      bot:[18,22,38],    sun:[255,252,238], sunY:0.18, far:[98,104,116],  mid:[76,82,94],    near:[56,60,70],   ground:[42,46,54],   stars:1.00, aurora:0.00, glow:1.00, cloudOp:0.00, objs:["dust","meteors"] },
    { dist: 3360, label: "Mars Canyon",        biome: "mars",      top:[34,14,16],    bot:[138,62,42],   sun:[255,220,178], sunY:0.28, far:[124,52,38],   mid:[94,40,30],    near:[68,28,22],   ground:[52,22,18],   stars:0.86, aurora:0.00, glow:1.00, cloudOp:0.00, objs:["redDust","meteors"] },
    { dist: 4200, label: "Asteroid Belt",      biome: "asteroids", top:[6,8,20],      bot:[20,24,46],    sun:[255,244,218], sunY:0.20, far:[46,48,64],    mid:[36,38,54],    near:[28,30,44],   ground:[20,22,32],   stars:1.00, aurora:0.00, glow:1.00, cloudOp:0.00, objs:["asteroids","wisps"] },
    { dist: 4800, label: "Jupiter Storm",      biome: "jupiter",   top:[8,8,22],      bot:[42,30,46],    sun:[255,244,214], sunY:0.18, far:[72,54,50],    mid:[50,38,40],    near:[32,24,30],   ground:[22,16,24],   stars:1.00, aurora:0.10, glow:1.00, cloudOp:0.00, objs:["comets","wisps"] },
    { dist: 5880, label: "Saturn Rings",       biome: "saturn",    top:[6,8,24],      bot:[34,32,58],    sun:[255,242,202], sunY:0.18, far:[58,52,72],    mid:[40,36,56],    near:[26,24,40],   ground:[18,16,30],   stars:1.00, aurora:0.14, glow:1.00, cloudOp:0.00, objs:["comets","asteroids"] },
    { dist: 7080, label: "Ice Giants",         biome: "ice",       top:[4,10,28],     bot:[16,46,82],    sun:[232,248,255], sunY:0.20, far:[24,52,88],    mid:[18,38,68],    near:[12,26,48],   ground:[8,18,34],    stars:1.00, aurora:0.42, glow:1.00, cloudOp:0.00, objs:["comets","wisps"] },
    { dist: 8160, label: "Deep Nebula",        biome: "nebula",    top:[10,6,26],     bot:[44,20,68],    sun:[255,228,248], sunY:0.20, far:[54,28,82],    mid:[36,20,60],    near:[22,12,40],   ground:[14,8,28],    stars:1.00, aurora:0.92, glow:1.00, cloudOp:0.00, objs:["meteors","comets","wisps"] },
    { dist: 9000, label: "Black Hole",         biome: "blackhole", top:[4,4,14],      bot:[24,14,38],    sun:[255,212,128], sunY:0.26, far:[24,14,38],    mid:[16,10,28],    near:[10,6,18],    ground:[6,4,12],     stars:1.00, aurora:0.45, glow:1.00, cloudOp:0.00, objs:["comets","embers"] },
    { dist: 9720, label: "Cosmic Prism",       biome: "prism",     top:[8,8,26],      bot:[34,24,62],    sun:[255,248,220], sunY:0.22, far:[42,26,70],    mid:[28,18,48],    near:[16,10,32],   ground:[10,6,22],    stars:1.00, aurora:1.00, glow:1.00, cloudOp:0.00, objs:["meteors","comets","lanterns"] },
  ];

  const STREAK_PALETTES = {
    fire:      { core: "#FFF3B0", mid: "#FF8C3B", outer: "#D9381E", arrowTip: "#FFD166" },
    sparkles:  { core: "#FFFFFF", mid: "#FFE89E", outer: "#F2B84B", arrowTip: "#FFF2B2" },
    bubbles:   { core: "#FFFFFF", mid: "#8CECF7", outer: "#4DA8DA", arrowTip: "#A8F5FF" },
    lightning: { core: "#FFFFFF", mid: "#7CE8FF", outer: "#6C8CFF", arrowTip: "#7CE8FF" },
    void:      { core: "#0F071E", mid: "#8B5CF6", outer: "#EC4899", arrowTip: "#C084FC" },
    frost:     { core: "#FFFFFF", mid: "#B9F3FC", outer: "#5DA9E9", arrowTip: "#D8FAFF" },
  };

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { const c = clamp(t, 0, 1); return 1 - Math.pow(1 - c, 3); }
  function easeInOutCubic(t) { const c = clamp(t, 0, 1); return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2; }
  function lerpRgb(a, b, t) { return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`; }
  function lerpRgba(a, b, t, alpha) { return `rgba(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))}, ${alpha})`; }
  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function sampleStage(dist) {
    const d = Math.max(0, dist);
    if (d >= STAGES[STAGES.length - 1].dist) {
      const last = STAGES[STAGES.length - 1];
      return { a: last, b: last, t: 0, active: last };
    }
    let idx = 0;
    while (idx < STAGES.length - 2 && d >= STAGES[idx + 1].dist) idx += 1;
    const a = STAGES[idx];
    const b = STAGES[idx + 1];
    const t = clamp((d - a.dist) / (b.dist - a.dist || 1), 0, 1);
    return { a, b, t, active: t >= 0.55 ? b : a };
  }

  window.LONGSHOT_STAGES = STAGES;
  window.LONGSHOT_STREAK_PALETTES = STREAK_PALETTES;

  window.createLongshot2D = function createLongshot2D(dom) {
    const canvas = dom.canvas;
    const ctx = canvas.getContext("2d");

    let width = 1280, height = 720, dpr = 1;
    let cameraX = 0, cameraZoom = 1.0, zoomFocusX = 0, zoomFocusY = 0;
    let targetDist = 0, displayDist = 0, archerX = 0;
    let activeStreak = "fire", activeAvatarId = "ranger", bowDraw = 0, idleTime = 0;
    let aimAngle = 0, releaseRecoil = 0, stringVibTime = 99, walkPhase = 0, isWalking = false;
    let drawPower = 0, strainShake = 0, chargeGlow = 0, releaseRing = 0, screenKickX = 0, screenKickY = 0;
    let releaseRingX = 0, releaseRingY = 0;
    let archerShowsNockedArrow = true;
    let quiverCount = 4, lastCounterThreshold = 0;
    let hitStopTimer = 0, speedLineAlpha = 0, lightningArcTimer = 0, breathTimer = 0, dustTimer = 0;
    let lastBiomeCssMs = 0;
    let isPaused = false, rafId = null, lastMs = 0;
    let activeAnim = null, activeResolve = null;
    let currentTarget = null;
    const pastTargets = [];
    const windLines = Array.from({ length: 14 }, (_, i) => ({
      x: (i / 14) * 1.2,
      y: 0.08 + ((i * 29) % 82) / 100,
      len: 70 + (i % 4) * 38,
      spd: 2.2 + (i % 3) * 0.9,
      a: 0.14 + (i % 3) * 0.08,
    }));
    const dustMotes = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 173.1) % 1000) / 1000,
      y: 0.14 + ((i * 61.3) % 62) / 100,
      r: 1.4 + (i % 3) * 0.9,
      phase: (i * 1.9) % (Math.PI * 2),
    }));
    let arrow = { visible: false, x: 0, y: 0, angle: 0, stuck: false, vibTime: 0, vibAmp: 0 };
    let emitAccumPx = 0;

    const stars = Array.from({ length: 140 }, (_, i) => ({
      x: ((i * 197.3) % 1000) / 1000, y: ((i * 83.7) % 620) / 1000,
      r: 0.8 + (i % 3) * 0.65, tw: (i * 1.37) % (Math.PI * 2),
    }));
    const clouds = Array.from({ length: 6 }, (_, i) => ({
      x: i * 260 + (i % 2) * 60, y: 0.14 + (i % 3) * 0.085,
      w: 112 + (i % 3) * 44, h: 26 + (i % 2) * 14, spd: 6 + (i % 3) * 4,
    }));
    const ambientPool = Array.from({ length: 16 }, (_, i) => ({
      seed: i, x: (i / 16) * 1.15, y: 0.12 + ((i * 37) % 50) / 100,
      spd: 0.02 + (i % 4) * 0.013, phase: (i * 1.7) % (Math.PI * 2), scale: 0.72 + (i % 3) * 0.25,
    }));

    const trailPoints = [];
    const particles = [];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!activeAnim && !arrow.stuck) { arrow.visible = false; archerShowsNockedArrow = true; }
      render(0);
    }

    function groundY() { return height * 0.78; }
    function archerAnchorOffset() { return Math.min(width * 0.16, 190); }
    function targetPostH(tier) { return tier === "horizon" ? 132 : tier === "cloud" ? 114 : tier === "ridge" ? 94 : tier === "glade" ? 84 : 74; }
    function targetRadius(tier) { return tier === "horizon" ? 32 : 27; }
    function setStreak(id) { activeStreak = STREAK_PALETTES[id] ? id : "fire"; }
    function setAvatar(id) { activeAvatarId = id || "ranger"; }
    function setQuiver(remaining, total = 10) {
      const rem = Math.max(0, Number(remaining) || 0);
      const tot = Math.max(1, Number(total) || 1);
      quiverCount = rem <= 0 ? 0 : Math.max(1, Math.min(4, Math.ceil((rem / tot) * 4)));
    }
    function setJourneyProgress(totalDistance) { targetDist = Math.max(0, totalDistance); }
    function setCounter(visible, metres, tierLabel) {
      if (!dom.counterWrap) return;
      dom.counterWrap.classList.toggle("hidden", !visible);
      if (!visible) {
        lastCounterThreshold = 0;
        dom.counterWrap.classList.remove("is-pop");
        dom.counterWrap.removeAttribute("data-tier");
        return;
      }
      const m = Math.round(metres);
      if (dom.counterValue) dom.counterValue.textContent = m.toLocaleString("en-US");
      if (dom.counterTier && tierLabel !== undefined) {
        dom.counterTier.textContent = tierLabel;
        dom.counterWrap.setAttribute("data-tier", String(tierLabel).toLowerCase());
      }
      const thresh = m >= 1000 ? 1000 : m >= 600 ? 600 : m >= 300 ? 300 : m >= 200 ? 200 : 0;
      if (thresh > lastCounterThreshold) {
        lastCounterThreshold = thresh;
        dom.counterWrap.classList.remove("is-pop");
        void dom.counterWrap.offsetWidth;
        dom.counterWrap.classList.add("is-pop");
      }
    }

    /* ------------------------------------------------------------------
       Sliding World-Parallax Biome Landmarks
       Every landmark enters smoothly from the RIGHT edge as displayDist
       approaches it, glides across the sky WITH the arrow, and exits LEFT.
       Zero popping! Zero teleporting!
    ------------------------------------------------------------------ */
    const LANDMARKS = [
      { id: "forest",    enter: 380,  peak: 820,  exit: 1320, margin: 220 },
      { id: "waterfall", enter: 920,  peak: 1220, exit: 1580, margin: 160 },
      { id: "islands",   enter: 1820, peak: 2180, exit: 2620, margin: 220 },
      { id: "orbit",     enter: 2040, peak: 2380, exit: 2780, margin: 160 },
      { id: "moon",      enter: 2360, peak: 2760, exit: 3280, margin: 180 },
      { id: "mars",      enter: 2900, peak: 3360, exit: 3960, margin: 180 },
      { id: "jupiter",   enter: 4280, peak: 4840, exit: 5560, margin: 220 },
      { id: "saturn",    enter: 5280, peak: 5880, exit: 6680, margin: 260 },
      { id: "ice",       enter: 6420, peak: 7080, exit: 7860, margin: 210 },
      { id: "nebula",    enter: 7480, peak: 8160, exit: 8880, margin: 340 },
      { id: "blackhole", enter: 8380, peak: 9000, exit: 9660, margin: 220 },
      { id: "prism",     enter: 9120, peak: 9720, exit: 12000, margin: 340, stay: true },
    ];

    function landmarkProgress(lm) {
      if (lm.stay && displayDist >= lm.peak) return { u: 0.5, alpha: 1 };
      const span = lm.exit - lm.enter;
      const u = (displayDist - lm.enter) / (span || 1);
      if (u <= -0.04 || u >= 1.04) return null;
      const fadeIn = clamp((u + 0.04) / 0.16, 0, 1);
      const fadeOut = lm.stay ? 1 : clamp((1.04 - u) / 0.16, 0, 1);
      return { u, alpha: Math.min(fadeIn, fadeOut) };
    }

    function drawSlidingLandmarks() {
      const minDim = Math.min(width, height);
      for (const lm of LANDMARKS) {
        const st = landmarkProgress(lm);
        if (!st || st.alpha <= 0.01) continue;
        const { u, alpha } = st;
        // Enters from right edge (width + margin), glides steadily to left edge (-margin)
        const lx = lerp(width + lm.margin, -lm.margin, lm.stay ? Math.min(u, 0.5) : u);
        const cy = height * 0.30;

        ctx.save();
        ctx.globalAlpha = alpha;

        if (lm.id === "forest") {
          const isMush = displayDist >= 800;
          const col = isMush ? "114,239,221" : "255,244,198";
          for (let i = 0; i < 4; i += 1) {
            const rx = lx - 260 + i * 170 + Math.sin(idleTime * 0.4 + i) * 14;
            const rg = ctx.createLinearGradient(rx, 0, rx + 90, height * 0.8);
            rg.addColorStop(0, `rgba(${col}, 0.12)`);
            rg.addColorStop(0.7, `rgba(${col}, 0.04)`);
            rg.addColorStop(1, `rgba(${col}, 0)`);
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.moveTo(rx, 0); ctx.lineTo(rx + 64, 0); ctx.lineTo(rx + 185, height * 0.82); ctx.lineTo(rx + 85, height * 0.82);
            ctx.closePath(); ctx.fill();
          }
        } else if (lm.id === "waterfall") {
          const wg = ctx.createLinearGradient(lx, height * 0.36, lx, height * 0.78);
          wg.addColorStop(0, "rgba(218, 244, 255, 0.72)");
          wg.addColorStop(1, "rgba(182, 232, 250, 0.18)");
          ctx.fillStyle = wg;
          ctx.fillRect(lx - 22, height * 0.38, 44, height * 0.42);
          ctx.strokeStyle = "rgba(255, 224, 152, 0.28)"; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(lx - 36, height * 0.76, 86, Math.PI, Math.PI * 1.65); ctx.stroke();
          ctx.strokeStyle = "rgba(114, 239, 221, 0.24)"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(lx - 36, height * 0.76, 78, Math.PI, Math.PI * 1.65); ctx.stroke();
        } else if (lm.id === "islands") {
          for (let i = 0; i < 3; i += 1) {
            const ix = lx + (i - 1) * 195 + Math.sin(idleTime * 0.45 + i * 2) * 12;
            const iy = height * (0.27 + (i % 2) * 0.13) + Math.cos(idleTime * 0.7 + i) * 7;
            ctx.fillStyle = "#2E3A5E";
            ctx.beginPath(); ctx.moveTo(ix - 54, iy); ctx.lineTo(ix + 54, iy); ctx.lineTo(ix + 18, iy + 38); ctx.lineTo(ix - 12, iy + 46); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#3E7A74";
            ctx.fillRect(ix - 54, iy - 6, 108, 10);
            ctx.strokeStyle = "rgba(114,239,221,0.35)"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(ix - 30, iy + 4); ctx.lineTo(ix - 32, iy + 28); ctx.moveTo(ix + 24, iy + 4); ctx.lineTo(ix + 20, iy + 24); ctx.stroke();
          }
        } else if (lm.id === "orbit") {
          // Earth horizon smoothly rises from below as you enter orbit, then sinks behind!
          const rise = Math.sin(clamp(u, 0, 1) * Math.PI);
          const er = Math.max(width * 1.15, 780);
          const ey = height + er - height * (0.04 + rise * 0.25);
          const glow = ctx.createRadialGradient(width * 0.5, ey, er - 30, width * 0.5, ey, er + 75);
          glow.addColorStop(0, "rgba(72,168,255,0.55)"); glow.addColorStop(0.55, "rgba(114,239,221,0.25)"); glow.addColorStop(1, "rgba(72,168,255,0)");
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(width * 0.5, ey, er + 75, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#163B6E"; ctx.beginPath(); ctx.arc(width * 0.5, ey, er, 0, Math.PI * 2); ctx.fill();
        } else if (lm.id === "moon") {
          // Moon enters smoothly from right, distant blue Earth trails beside it!
          const mr = Math.max(58, minDim * 0.13);
          const mg = ctx.createRadialGradient(lx, cy + 16, mr * 0.7, lx, cy + 16, mr * 1.75);
          mg.addColorStop(0, "rgba(218,228,244,0.32)"); mg.addColorStop(1, "rgba(218,228,244,0)");
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(lx, cy + 16, mr * 1.75, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#C9CFD8"; ctx.beginPath(); ctx.arc(lx, cy + 16, mr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(92,98,112,0.36)";
          for (const [dx, dy, cr] of [[-0.35,-0.2,0.18],[0.22,0.15,0.22],[0.1,-0.38,0.12],[-0.18,0.34,0.14]]) {
            ctx.beginPath(); ctx.arc(lx + dx * mr, cy + 16 + dy * mr, cr * mr, 0, Math.PI * 2); ctx.fill();
          }
          const ex = lx + mr * 2.55, ey = height * 0.22, er = Math.max(22, minDim * 0.05);
          const eg = ctx.createRadialGradient(ex, ey, er * 0.6, ex, ey, er * 1.8);
          eg.addColorStop(0, "rgba(96,186,255,0.5)"); eg.addColorStop(1, "rgba(96,186,255,0)");
          ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, er * 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#3E8EDE"; ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
        } else if (lm.id === "mars") {
          const mr = Math.max(52, minDim * 0.12);
          const mg = ctx.createRadialGradient(lx, cy + 12, mr * 0.7, lx, cy + 12, mr * 1.9);
          mg.addColorStop(0, "rgba(232,112,74,0.48)"); mg.addColorStop(1, "rgba(232,112,74,0)");
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(lx, cy + 12, mr * 1.9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#C95A3A"; ctx.beginPath(); ctx.arc(lx, cy + 12, mr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#B8A59C";
          ctx.beginPath(); ctx.arc(lx - mr * 1.45, cy - mr * 0.55, 5.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(lx + mr * 1.55, cy - mr * 0.25, 3.8, 0, Math.PI * 2); ctx.fill();
        } else if (lm.id === "jupiter") {
          const jr = Math.max(76, minDim * 0.17);
          ctx.save(); ctx.beginPath(); ctx.arc(lx, cy + 20, jr, 0, Math.PI * 2); ctx.clip();
          ctx.fillStyle = "#D8B38A"; ctx.fillRect(lx - jr, cy + 20 - jr, jr * 2, jr * 2);
          for (const [ry, rh, col] of [[-0.72,0.14,"#A77A5D"],[-0.46,0.18,"#EBD7B7"],[-0.20,0.16,"#B97D56"],[0.06,0.20,"#F2E2C8"],[0.34,0.18,"#9F6547"],[0.62,0.16,"#DFC29E"]]) {
            ctx.fillStyle = col; ctx.fillRect(lx - jr, cy + 20 + ry * jr, jr * 2, rh * jr);
          }
          ctx.fillStyle = "#C14D3B";
          ctx.beginPath(); ctx.ellipse(lx + jr * 0.24, cy + 20 + jr * 0.24, jr * 0.22, jr * 0.11, -0.06, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (lm.id === "saturn") {
          const sr = Math.max(54, minDim * 0.125);
          ctx.save(); ctx.translate(lx, cy + 16); ctx.rotate(-0.26);
          ctx.strokeStyle = "rgba(232,206,154,0.6)"; ctx.lineWidth = sr * 0.28;
          ctx.beginPath(); ctx.ellipse(0, 0, sr * 2.15, sr * 0.52, 0, Math.PI, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#E6CD9A"; ctx.beginPath(); ctx.arc(0, 0, sr, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(244,224,178,0.85)"; ctx.lineWidth = sr * 0.28;
          ctx.beginPath(); ctx.ellipse(0, 0, sr * 2.15, sr * 0.52, 0, 0, Math.PI); ctx.stroke();
          ctx.restore();
        } else if (lm.id === "ice") {
          const ur = Math.max(38, minDim * 0.088);
          ctx.save(); ctx.translate(lx - 90, cy + 4); ctx.rotate(1.18);
          ctx.strokeStyle = "rgba(188,240,255,0.55)"; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.ellipse(0, 0, ur * 1.75, ur * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#7CE0EC"; ctx.beginPath(); ctx.arc(0, 0, ur, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          const nr = Math.max(46, minDim * 0.105);
          ctx.fillStyle = "#3664D8"; ctx.beginPath(); ctx.arc(lx + 110, cy + 28, nr, 0, Math.PI * 2); ctx.fill();
        } else if (lm.id === "nebula" || lm.id === "prism") {
          const blobs = lm.id === "prism"
            ? [[-210,-25,width*0.28,"rgba(114,239,221,0.28)"],[-20,30,width*0.30,"rgba(255,209,102,0.24)"],[190,-15,width*0.28,"rgba(236,72,153,0.28)"],[70,95,width*0.22,"rgba(139,92,246,0.26)"]]
            : [[-180,-10,width*0.30,"rgba(155,102,245,0.28)"],[150,-30,width*0.32,"rgba(114,239,221,0.22)"],[0,65,width*0.26,"rgba(236,72,153,0.24)"]];
          for (const [dx, dy, br, col] of blobs) {
            const g = ctx.createRadialGradient(lx + dx, cy + dy, 10, lx + dx, cy + dy, br);
            g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx + dx, cy + dy, br, 0, Math.PI * 2); ctx.fill();
          }
        } else if (lm.id === "blackhole") {
          const br = Math.max(46, minDim * 0.11);
          ctx.save(); ctx.translate(lx, cy + 16);
          const halo = ctx.createRadialGradient(0, 0, br * 0.85, 0, 0, br * 2.6);
          halo.addColorStop(0, "rgba(255, 198, 102, 0.85)");
          halo.addColorStop(0.32, "rgba(236, 72, 153, 0.36)");
          halo.addColorStop(0.65, "rgba(114, 72, 245, 0.16)");
          halo.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, br * 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.rotate(-0.18 + Math.sin(idleTime * 0.4) * 0.03);
          ctx.strokeStyle = "rgba(255, 224, 150, 0.9)"; ctx.lineWidth = br * 0.24;
          ctx.beginPath(); ctx.ellipse(0, 0, br * 2.2, br * 0.34, 0, Math.PI, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#040308"; ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(255, 214, 128, 0.95)"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, br + 1, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = "rgba(255, 184, 96, 0.92)"; ctx.lineWidth = br * 0.22;
          ctx.beginPath(); ctx.ellipse(0, 0, br * 2.2, br * 0.34, 0, 0, Math.PI); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }

    function drawForegroundLayer(gy, biome, glowOp) {
      const scroll = cameraX * 1.24;
      const isSpace = ["orbit","moon","mars","asteroids","jupiter","saturn","ice","nebula","blackhole","prism"].includes(biome);
      const step = isSpace ? 210 : 120;
      const first = Math.floor((scroll - 80) / step);
      const last = Math.ceil((scroll + width + 80) / step);
      ctx.save();
      for (let i = first; i <= last; i += 1) {
        const hSeed = Math.abs(i * 97 + 13);
        const sx = i * step + (hSeed % 44) - 22 - scroll;
        const h = isSpace ? (10 + (hSeed % 18)) : (18 + (hSeed % 30));
        const sway = Math.sin(idleTime * 2.1 + i * 1.3) * 4;
        if (isSpace) {
          ctx.fillStyle = "rgba(18, 18, 36, 0.55)";
          ctx.beginPath();
          ctx.moveTo(sx - 12, height + 6); ctx.lineTo(sx - 4, height - h * 0.65); ctx.lineTo(sx + 8, height - h * 0.45); ctx.lineTo(sx + 16, height + 6);
          ctx.closePath(); ctx.fill();
        } else if (biome === "glacier") {
          ctx.fillStyle = "rgba(186, 234, 252, 0.22)";
          ctx.beginPath(); ctx.moveTo(sx - 8, height + 6); ctx.lineTo(sx, height - h * 1.15); ctx.lineTo(sx + 8, height + 6); ctx.closePath(); ctx.fill();
        } else {
          ctx.strokeStyle = glowOp > 0.45 ? "rgba(114, 239, 221, 0.20)" : (biome === "sakura" ? "rgba(255, 194, 214, 0.26)" : "rgba(18, 36, 32, 0.34)");
          ctx.lineWidth = biome === "bamboo" ? 5 : 2.8; ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(sx, height + 6);
          ctx.quadraticCurveTo(sx + sway * 0.5, height - h * 0.5, sx + sway, height - h);
          ctx.stroke();
          if (biome === "mushroom" && hSeed % 3 === 0) {
            ctx.fillStyle = "rgba(114,239,221,0.55)";
            ctx.beginPath(); ctx.arc(sx + sway, height - h, 3, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    function drawMilestonePosts(gy, inSpace) {
      const pxPerM = 3.2;
      const minM = Math.max(200, Math.floor((cameraX - 120) / pxPerM / 200) * 200);
      const maxM = Math.ceil((cameraX + width + 120) / pxPerM / 200) * 200;
      ctx.save();
      for (let m = minM; m <= maxM; m += 200) {
        if (m <= 0) continue;
        const sx = m * pxPerM - cameraX;
        const isMajor = m % 1000 === 0;
        if (inSpace || m >= 2200) {
          ctx.strokeStyle = isMajor ? "rgba(255,209,102,0.55)" : "rgba(114,239,221,0.34)";
          ctx.lineWidth = isMajor ? 2.5 : 1.6;
          ctx.beginPath(); ctx.moveTo(sx, gy + 2); ctx.lineTo(sx, gy - (isMajor ? 34 : 22)); ctx.stroke();
          ctx.fillStyle = isMajor ? "#FFD166" : "#72EFDD";
          ctx.beginPath(); ctx.arc(sx, gy - (isMajor ? 36 : 24), isMajor ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = isMajor ? "#5D4037" : "#6D5446";
          ctx.fillRect(sx - 2, gy - (isMajor ? 28 : 18), 4, isMajor ? 30 : 20);
          ctx.fillStyle = isMajor ? "#FFF3C4" : "rgba(255,248,232,0.65)";
          ctx.fillRect(sx - (isMajor ? 14 : 9), gy - (isMajor ? 30 : 20), isMajor ? 28 : 18, isMajor ? 12 : 9);
        }
        ctx.font = `700 ${isMajor ? 10 : 9}px "Pixelify Sans", monospace`;
        ctx.textAlign = "center";
        ctx.fillStyle = (inSpace || m >= 2200) ? "rgba(255,250,232,0.72)" : "rgba(32,48,46,0.72)";
        ctx.fillText(`${m}m`, sx, gy - (isMajor ? 40 : 26));
      }
      ctx.restore();
    }

    function drawAmbientObjects(stageInfo, dt) {
      const types = stageInfo.active.objs || ["birds"];
      const dark = stageInfo.active.glow;

      for (let i = 0; i < ambientPool.length; i += 1) {
        const obj = ambientPool[i];
        const kind = types[i % types.length];
        const spdMult = (kind === "meteors" || kind === "comets" || kind === "rain" || kind === "snow") ? 3.2 : (kind === "lanterns" || kind === "fireflies") ? 0.38 : (kind === "satellites" || kind === "asteroids") ? 0.5 : 1.0;
        obj.x -= obj.spd * dt * spdMult;
        if (obj.x < -0.14) obj.x = 1.14;
        const sx = obj.x * width;
        let sy = obj.y * height + Math.sin(idleTime * 2.0 + obj.phase) * 12;
        const sc = obj.scale;

        ctx.save();
        if (kind === "birds" || kind === "hawks") {
          const span = kind === "hawks" ? 18 * sc : 11 * sc;
          const flap = Math.sin(idleTime * (kind === "hawks" ? 3.6 : 7.8) + obj.phase) * (kind === "hawks" ? 5 : 6);
          ctx.strokeStyle = dark > 0.5 ? "rgba(235,224,255,0.65)" : "rgba(32,48,52,0.65)";
          ctx.lineWidth = kind === "hawks" ? 2.6 : 2; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(sx-span,sy+flap); ctx.quadraticCurveTo(sx-span*0.4,sy-span*0.35,sx,sy); ctx.quadraticCurveTo(sx+span*0.4,sy-span*0.35,sx+span,sy+flap); ctx.stroke();
        } else if (kind === "owls") {
          const span = 14 * sc, flap = Math.sin(idleTime * 5.2 + obj.phase) * 6;
          ctx.fillStyle = "rgba(24,18,38,0.74)";
          ctx.beginPath(); ctx.ellipse(sx, sy, span * 0.25, span * 0.28, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(sx-span,sy+flap); ctx.lineTo(sx,sy); ctx.lineTo(sx+span,sy+flap); ctx.stroke();
        } else if (kind === "petals" || kind === "sakura" || kind === "leaves" || kind === "jadeLeaves") {
          ctx.translate(sx, sy + Math.sin(idleTime * 1.4 + obj.phase) * 18); ctx.rotate(idleTime * 2.1 + obj.phase);
          ctx.fillStyle = kind === "sakura" ? "rgba(255,186,208,0.88)" : kind === "jadeLeaves" ? "rgba(116,208,154,0.82)" : kind === "leaves" ? "rgba(238,152,68,0.82)" : "rgba(255,224,232,0.85)";
          ctx.beginPath(); ctx.ellipse(0, 0, 6.5 * sc, 3 * sc, 0, 0, Math.PI * 2); ctx.fill();
        } else if (kind === "rain") {
          const ry = ((idleTime * 290 + i * 95) % (height * 0.92));
          ctx.strokeStyle = "rgba(218, 240, 250, 0.42)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(sx, ry); ctx.lineTo(sx - 6, ry + 18); ctx.stroke();
        } else if (kind === "snow") {
          const ry = ((idleTime * 52 + i * 80) % (height * 0.85));
          ctx.fillStyle = "rgba(235, 250, 255, 0.78)";
          ctx.beginPath(); ctx.arc(sx, ry, 2.8 * sc, 0, Math.PI * 2); ctx.fill();
        } else if (kind === "butterflies") {
          const flap = Math.abs(Math.sin(idleTime * 9 + obj.phase));
          ctx.translate(sx, sy); ctx.fillStyle = i % 2 === 0 ? "#FFD166" : "#FF9B85";
          ctx.beginPath(); ctx.ellipse(-4*sc,-2,6*sc*flap,4*sc,-0.4,0,Math.PI*2); ctx.ellipse(4*sc,-2,6*sc*flap,4*sc,0.4,0,Math.PI*2); ctx.fill();
        } else if (kind === "kites") {
          sy = (0.16 + (i % 3) * 0.08) * height + Math.sin(idleTime * 1.8 + obj.phase) * 8;
          ctx.translate(sx, sy); ctx.rotate(Math.sin(idleTime * 1.6 + obj.phase) * 0.14);
          ctx.fillStyle = i % 2 === 0 ? "#E76F51" : "#F4C95D";
          ctx.beginPath(); ctx.moveTo(0,-14*sc); ctx.lineTo(10*sc,0); ctx.lineTo(0,14*sc); ctx.lineTo(-10*sc,0); ctx.closePath(); ctx.fill();
        } else if (kind === "lanterns") {
          const rise = (idleTime * 14 + i * 70) % (height * 0.72);
          sy = height * 0.74 - rise;
          const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 20 * sc);
          g.addColorStop(0, "rgba(255,230,150,0.92)"); g.addColorStop(1, "rgba(255,166,78,0)");
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 20 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#FFE08A"; ctx.fillRect(sx - 5*sc, sy - 7*sc, 10*sc, 13*sc);
        } else if (kind === "fireflies" || kind === "wisps" || kind === "spores" || kind === "embers" || kind === "mist") {
          const pulse = 0.45 + 0.55 * Math.sin(idleTime * 3.8 + obj.phase);
          const col = kind === "wisps" || kind === "spores" ? "114,239,221" : kind === "embers" ? "255,134,64" : kind === "mist" ? "220,244,255" : "255,232,128";
          const r = kind === "mist" ? 24 * sc : 11 * sc;
          const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
          g.addColorStop(0, `rgba(${col},${pulse * (kind === "mist" ? 0.25 : 0.9)})`); g.addColorStop(1, `rgba(${col},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
        } else if (kind === "dust" || kind === "redDust") {
          ctx.fillStyle = kind === "redDust" ? "rgba(244,152,114,0.45)" : "rgba(220,226,238,0.4)";
          ctx.beginPath(); ctx.arc(sx, sy, 2.2 * sc, 0, Math.PI * 2); ctx.fill();
        } else if (kind === "satellites") {
          if (i % 4 !== 0) { ctx.restore(); continue; }
          ctx.translate(sx, sy * 0.72 + 24); ctx.rotate(-0.18);
          ctx.fillStyle = "#4DA8DA"; ctx.fillRect(-16*sc,-3*sc,10*sc,6*sc); ctx.fillRect(6*sc,-3*sc,10*sc,6*sc);
          ctx.fillStyle = "#E8EEF5"; ctx.fillRect(-5*sc,-5*sc,10*sc,10*sc);
        } else if (kind === "asteroids") {
          if (i % 2 !== 0) { ctx.restore(); continue; }
          ctx.translate(sx, sy); ctx.rotate(idleTime * 0.5 + obj.phase); ctx.fillStyle = "#5B5F73";
          const ar = 8 + (i % 4) * 4;
          ctx.beginPath(); ctx.moveTo(-ar,-ar*0.3); ctx.lineTo(-ar*0.2,-ar); ctx.lineTo(ar*0.85,-ar*0.6); ctx.lineTo(ar,ar*0.4); ctx.lineTo(ar*0.15,ar*0.9); ctx.lineTo(-ar*0.75,ar*0.55); ctx.closePath(); ctx.fill();
        } else if (kind === "meteors" || kind === "comets") {
          if (i % 3 !== 0) { ctx.restore(); continue; }
          const tail = kind === "comets" ? 86 * sc : 56 * sc;
          const grad = ctx.createLinearGradient(sx, sy, sx + tail, sy - tail * 0.35);
          grad.addColorStop(0, kind === "comets" ? "rgba(114,239,221,0.95)" : "rgba(255,248,220,0.95)");
          grad.addColorStop(1, "rgba(255,248,220,0)");
          ctx.strokeStyle = grad; ctx.lineWidth = kind === "comets" ? 3 : 2;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + tail, sy - tail * 0.35); ctx.stroke();
          ctx.fillStyle = "#FFFFFF"; ctx.beginPath(); ctx.arc(sx, sy, kind === "comets" ? 3.2 : 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    function emitSingleStreakParticle(x, y, angle, streak) {
      if (particles.length >= 26) return;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const tailX = x - cos * 42, tailY = y - sin * 42, spread = Math.random() - 0.5;
      if (streak === "fire") particles.push({ kind:"fire", x:tailX+spread*8, y:tailY+spread*8, vx:-cos*30+spread*18, vy:-22-Math.random()*24, life:1, decay:2.3, size:5+Math.random()*6 });
      else if (streak === "sparkles") particles.push({ kind:"sparkle", x:tailX+spread*18, y:tailY+spread*18, vx:-cos*14+spread*24, vy:spread*24, life:1, decay:1.7, size:4.5+Math.random()*4.5, rot:Math.random()*Math.PI });
      else if (streak === "bubbles") particles.push({ kind:"bubble", x:tailX+spread*16, y:tailY+spread*16, vx:-cos*12+spread*16, vy:-16-Math.random()*22, life:1, decay:1.15, size:5.5+Math.random()*7.5 });
      else if (streak === "lightning") particles.push({ kind:"bolt", x:tailX+spread*18, y:tailY+spread*18, vx:spread*48, vy:(Math.random()-0.5)*60, life:1, decay:4.4, size:2.8+Math.random()*2.4 });
      else if (streak === "void") particles.push({ kind:"void", x:tailX+spread*16, y:tailY+spread*16, vx:-cos*12+spread*18, vy:spread*20, life:1, decay:1.65, size:7+Math.random()*7 });
      else if (streak === "frost") particles.push({ kind:"frost", x:tailX+spread*18, y:tailY+spread*18, vx:-cos*16+spread*20, vy:8+Math.random()*18, life:1, decay:1.35, size:5+Math.random()*5, rot:Math.random()*Math.PI });
    }

    function emitImpactBurst(x, y, color, count = 14, withSplinters = false) {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const spd = 60 + Math.random() * 145;
        particles.push({ kind:"burst", color, x, y, vx:Math.cos(ang)*spd, vy:Math.sin(ang)*spd-30, life:1, decay:1.8+Math.random()*0.7, size:2.6+Math.random()*4 });
      }
      if (withSplinters) {
        const woodCol = displayDist >= 2200 ? "#9BE7FF" : "#C9A26B";
        for (let i = 0; i < 6; i += 1) {
          const ang = Math.PI + (Math.random() - 0.5) * 1.4;
          const spd = 95 + Math.random() * 115;
          particles.push({ kind:"splinter", color: i % 2 === 0 ? woodCol : "#FFF4DE", x, y, vx:Math.cos(ang)*spd, vy:Math.sin(ang)*spd-55, life:1, decay:2.1+Math.random()*0.6, size:5+Math.random()*4, rot:Math.random()*Math.PI, vrot:(Math.random()-0.5)*14 });
        }
      }
    }

    function emitStreakReleaseFx(x, y, angle, streak, power) {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      if (streak === "lightning") {
        lightningArcTimer = 0.24;
        for (let i = 0; i < 7; i += 1) {
          particles.push({ kind:"bolt", x:x+(Math.random()-0.5)*22, y:y+(Math.random()-0.5)*22, vx:(Math.random()-0.5)*180, vy:(Math.random()-0.5)*180, life:1, decay:4.2, size:2.8+Math.random()*2.5 });
        }
      } else if (streak === "void") {
        for (let i = 0; i < 9; i += 1) {
          const ang = (Math.PI * 2 * i) / 9;
          particles.push({ kind:"void", x:x+Math.cos(ang)*22, y:y+Math.sin(ang)*22, vx:-Math.cos(ang)*55, vy:-Math.sin(ang)*55, life:1, decay:2.1, size:6+Math.random()*5 });
        }
      } else if (streak === "frost") {
        for (let i = 0; i < 8; i += 1) {
          const spread = (Math.random() - 0.5) * 1.3;
          particles.push({ kind:"frost", x, y, vx:Math.cos(angle+spread)*(70+Math.random()*90), vy:Math.sin(angle+spread)*(70+Math.random()*90), life:1, decay:1.6, size:5+Math.random()*4, rot:Math.random()*Math.PI });
        }
      } else if (streak === "bubbles") {
        for (let i = 0; i < 7; i += 1) {
          particles.push({ kind:"bubble", x:x+(Math.random()-0.5)*14, y:y+(Math.random()-0.5)*14, vx:-cos*35+(Math.random()-0.5)*60, vy:-35-Math.random()*65, life:1, decay:1.3, size:5+Math.random()*7 });
        }
      } else if (streak === "sparkles") {
        for (let i = 0; i < Math.round(7 + power * 6); i += 1) {
          const ang = angle + (Math.random() - 0.5) * 1.6;
          particles.push({ kind:"sparkle", x, y, vx:Math.cos(ang)*(65+Math.random()*95), vy:Math.sin(ang)*(65+Math.random()*95), life:1, decay:1.9, size:4.5+Math.random()*4.5, rot:Math.random()*Math.PI });
        }
      } else {
        for (let i = 0; i < Math.round(8 + power * 7); i += 1) {
          const ang = angle + (Math.random() - 0.5) * 1.3;
          particles.push({ kind:"fire", x, y, vx:Math.cos(ang)*(60+Math.random()*90), vy:Math.sin(ang)*(60+Math.random()*90)-25, life:1, decay:2.4, size:4.5+Math.random()*5.5 });
        }
      }
    }

    function emitDustPuff(x, y) {
      if (particles.length >= 44) return;
      particles.push({ kind:"dust", color: displayDist >= 2200 ? "rgba(180,210,240,0.45)" : "rgba(232,214,186,0.52)", x, y, vx:-24-Math.random()*28, vy:-12-Math.random()*18, life:1, decay:2.2, size:4+Math.random()*5 });
    }

    function emitBreathMist(x, y) {
      if (particles.length >= 44) return;
      particles.push({ kind:"mist", color:"rgba(235,248,255,0.48)", x, y, vx:14+Math.random()*12, vy:-10-Math.random()*12, life:1, decay:1.25, size:4.5+Math.random()*4 });
    }

    function updateParticles(dt) {
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i]; p.life -= p.decay * dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === "burst") p.vy += 260 * dt;
        else if (p.kind === "splinter") { p.vy += 320 * dt; p.rot += p.vrot * dt; }
        else if (p.kind === "fire") p.size *= 0.97;
        else if (p.kind === "dust" || p.kind === "mist") p.size += dt * 7;
      }
      for (let i = trailPoints.length - 1; i >= 0; i -= 1) {
        trailPoints[i].life -= dt * 1.9;
        if (trailPoints[i].life <= 0) trailPoints.splice(i, 1);
      }
    }

    function drawTrailAndParticles() {
      const pal = STREAK_PALETTES[activeStreak] || STREAK_PALETTES.fire;
      if (trailPoints.length > 1) {
        ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
        if (activeStreak === "lightning") {
          ctx.beginPath();
          trailPoints.forEach((pt, idx) => {
            const j = idx < trailPoints.length - 1 ? Math.sin(idleTime * 55 + idx * 3.1) * 7 * pt.life : 0;
            if (idx === 0) ctx.moveTo(pt.x, pt.y + j); else ctx.lineTo(pt.x, pt.y + j);
          });
          ctx.strokeStyle = pal.outer; ctx.lineWidth = 7; ctx.globalAlpha = 0.4; ctx.stroke();
          ctx.strokeStyle = pal.core; ctx.lineWidth = 2.4; ctx.globalAlpha = 0.95; ctx.stroke();
        } else if (activeStreak === "void") {
          ctx.beginPath();
          trailPoints.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
          ctx.strokeStyle = pal.outer; ctx.lineWidth = 14; ctx.globalAlpha = 0.28; ctx.stroke();
          ctx.strokeStyle = pal.mid; ctx.lineWidth = 9; ctx.globalAlpha = 0.6; ctx.stroke();
          ctx.strokeStyle = pal.core; ctx.lineWidth = 5; ctx.globalAlpha = 0.95; ctx.stroke();
        } else {
          for (let i = 1; i < trailPoints.length; i += 1) {
            const prev = trailPoints[i - 1], curr = trailPoints[i], a = Math.max(0, curr.life);
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(curr.x, curr.y);
            ctx.strokeStyle = pal.mid; ctx.globalAlpha = a * 0.46; ctx.lineWidth = 7 * a; ctx.stroke();
            ctx.strokeStyle = pal.core; ctx.globalAlpha = a * 0.78; ctx.lineWidth = 2.8 * a; ctx.stroke();
          }
        }
        ctx.restore();
      }
      for (const p of particles) {
        const alpha = clamp(p.life, 0, 1); ctx.save(); ctx.globalAlpha = alpha;
        if (p.kind === "fire") { ctx.fillStyle = alpha > 0.6 ? "#FFF3B0" : alpha > 0.3 ? "#FF8C3B" : "#D9381E"; ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(1,p.size),0,Math.PI*2); ctx.fill(); }
        else if (p.kind === "sparkle") { ctx.translate(p.x,p.y); ctx.rotate(p.rot+idleTime*2); ctx.fillStyle = alpha>0.5?"#FFFFFF":"#FFE082"; const r=p.size; ctx.beginPath(); ctx.moveTo(0,-r); ctx.lineTo(r*0.28,-r*0.28); ctx.lineTo(r,0); ctx.lineTo(r*0.28,r*0.28); ctx.lineTo(0,r); ctx.lineTo(-r*0.28,r*0.28); ctx.lineTo(-r,0); ctx.lineTo(-r*0.28,-r*0.28); ctx.closePath(); ctx.fill(); }
        else if (p.kind === "bubble") { ctx.strokeStyle="#A8F5FF"; ctx.fillStyle="rgba(180,245,255,0.22)"; ctx.lineWidth=1.6; ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill(); ctx.stroke(); ctx.fillStyle="rgba(255,255,255,0.88)"; ctx.beginPath(); ctx.arc(p.x-p.size*0.3,p.y-p.size*0.3,Math.max(1,p.size*0.24),0,Math.PI*2); ctx.fill(); }
        else if (p.kind === "bolt") { ctx.fillStyle="#E0FBFF"; ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill(); }
        else if (p.kind === "void") { ctx.strokeStyle=alpha>0.5?"#C084FC":"#EC4899"; ctx.lineWidth=2.2; ctx.fillStyle="#0F071E"; ctx.beginPath(); ctx.arc(p.x,p.y,p.size*(0.65+(1-alpha)*0.4),0,Math.PI*2); ctx.fill(); ctx.stroke(); }
        else if (p.kind === "frost") { ctx.translate(p.x,p.y); ctx.rotate(p.rot+idleTime*1.4); ctx.strokeStyle="#E6FBFF"; ctx.lineWidth=1.6; const r=p.size; ctx.beginPath(); ctx.moveTo(-r,0); ctx.lineTo(r,0); ctx.moveTo(0,-r); ctx.lineTo(0,r); ctx.moveTo(-r*0.65,-r*0.65); ctx.lineTo(r*0.65,r*0.65); ctx.moveTo(-r*0.65,r*0.65); ctx.lineTo(r*0.65,-r*0.65); ctx.stroke(); }
        else if (p.kind === "burst") { ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.size*alpha,0,Math.PI*2); ctx.fill(); }
        else if (p.kind === "splinter") { ctx.translate(p.x,p.y); ctx.rotate(p.rot); ctx.strokeStyle=p.color; ctx.lineWidth=2.2; ctx.lineCap="round"; ctx.beginPath(); ctx.moveTo(-p.size*0.5,0); ctx.lineTo(p.size*0.5,0); ctx.stroke(); }
        else if (p.kind === "dust" || p.kind === "mist") { ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill(); }
        ctx.restore();
      }
    }

    function drawHillLayer(parallax, baseYRatio, amp, freq, color, treesEvery, glowOp, biome) {
      const baseY = height * baseYRatio, scroll = cameraX * parallax, step = 48;
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-step, height);
      for (let sx = -step; sx <= width + step; sx += step) {
        const wx = sx + scroll;
        const y = baseY - Math.sin(wx * freq) * amp - Math.cos(wx * freq * 0.47 + 1.2) * (amp * 0.55);
        ctx.lineTo(sx, y);
      }
      ctx.lineTo(width + step, height); ctx.closePath(); ctx.fill();

      const isSpace = ["orbit","moon","mars","asteroids","jupiter","saturn","ice","nebula","blackhole","prism"].includes(biome);
      if (treesEvery > 0 && !isSpace) {
        const firstIdx = Math.floor((scroll - 120) / treesEvery);
        const lastIdx = Math.ceil((scroll + width + 120) / treesEvery);
        for (let idx = firstIdx; idx <= lastIdx; idx += 1) {
          const wx = idx * treesEvery + ((Math.abs(idx * 53) % 30) - 15);
          const sx = wx - scroll;
          const gy = baseY - Math.sin(wx * freq) * amp - Math.cos(wx * freq * 0.47 + 1.2) * (amp * 0.55);

          if (biome === "bamboo") {
            ctx.strokeStyle = color; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(sx, gy + 4); ctx.lineTo(sx + Math.sin(idleTime + idx) * 4, gy - 78); ctx.stroke();
          } else if (biome === "mushroom" && Math.abs(idx) % 2 === 0) {
            const gCol = Math.abs(idx) % 4 === 0 ? "114,239,221" : "192,132,252";
            const g = ctx.createRadialGradient(sx, gy - 14, 2, sx, gy - 14, 20);
            g.addColorStop(0, `rgba(${gCol},0.85)`); g.addColorStop(1, `rgba(${gCol},0)`);
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, gy - 14, 20, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgb(${gCol})`;
            ctx.beginPath(); ctx.arc(sx, gy - 12, 9, Math.PI, 0); ctx.fill();
            ctx.fillStyle = color; ctx.fillRect(sx - 2, gy - 12, 4, 14);
          } else if (biome === "sakura") {
            ctx.fillStyle = color; ctx.fillRect(sx - 3, gy - 26, 6, 30);
            ctx.fillStyle = "rgba(255, 194, 214, 0.72)";
            ctx.beginPath(); ctx.arc(sx, gy - 34, 18, 0, Math.PI * 2); ctx.fill();
          } else if (Math.abs(idx) % 5 === 3 && glowOp > 0.25) {
            ctx.fillStyle = color; ctx.fillRect(sx - 2, gy - 32, 4, 34);
            const lg = ctx.createRadialGradient(sx, gy - 34, 2, sx, gy - 34, 24);
            lg.addColorStop(0, `rgba(255,224,130,${glowOp * 0.9})`); lg.addColorStop(1, "rgba(255,196,98,0)");
            ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(sx, gy - 34, 24, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#FFF4CE"; ctx.beginPath(); ctx.arc(sx, gy - 34, 4, 0, Math.PI * 2); ctx.fill();
          } else {
            const th = (biome === "forest" ? 56 : 28) + (Math.abs(idx * 29) % 28);
            ctx.fillStyle = color;
            ctx.beginPath(); ctx.moveTo(sx, gy - th); ctx.lineTo(sx - th * 0.34, gy + 4); ctx.lineTo(sx + th * 0.34, gy + 4); ctx.closePath(); ctx.fill();
          }
        }
      }
    }

    const TIER_POWER = { practice: 0.0, meadow: 0.12, glade: 0.25, ridge: 0.55, cloud: 0.80, horizon: 1.0 };
    // Natural ballistic launch angles (radians) scaled by shot distance & rarity tier!
    const TIER_LAUNCH_DEG = { practice: 18, meadow: 24, glade: 29, ridge: 34, cloud: 39, horizon: 44 };

    function computeBallisticShot(x0, y0, x1, y1, tierKey, durationSec) {
      const dx = Math.max(80, x1 - x0);
      const dy = y1 - y0; // canvas Y grows downward (negative = target higher than bow)
      // Pythagorean slant distance from bow tip to target bullseye
      const slantDist = Math.hypot(dx, dy);
      const T = Math.max(0.6, durationSec);

      // Base elevation angle from tier + slight distance boost for longer shots
      const baseDeg = TIER_LAUNCH_DEG[tierKey] ?? 22;
      let theta = (baseDeg * Math.PI) / 180;

      // Ensure arrow actually rises cleanly above straight line (dx*tan(theta) + dy > 0)
      const minTheta = Math.atan2(Math.max(40, -dy + dx * 0.18), dx);
      if (theta < minTheta) theta = minTheta;

      // Cap apex so even a 1,000 m Horizon lob stays gracefully framed inside the sky!
      const safeTopY = height * 0.09;
      const maxAllowedRise = Math.max(90, y0 - safeTopY);
      // For y(t)=y0 - dx*tan(theta)*u + 0.5*g*T^2*u^2, approximate apex above y0 is ~(dx*tan(theta))^2 / (2*(dx*tan(theta)+dy)*2)
      // Solve exact safe theta iteratively (fast, exact, handles any screen aspect ratio!)
      for (let iter = 0; iter < 6; iter += 1) {
        const tanT = Math.tan(theta);
        const vyT = -dx * tanT;
        const gT2 = 2 * (dy - vyT);
        if (gT2 <= 1) break;
        const apexRise = (vyT * vyT) / (2 * gT2);
        if (apexRise <= maxAllowedRise) break;
        theta *= 0.88;
      }

      const vx = dx / T;
      const vy = (-dx * Math.tan(theta)) / T;
      const g = (2 * (dy - vy * T)) / (T * T);
      // Initial launch speed magnitude (Pythagoras!)
      const v0 = Math.hypot(vx, vy);
      const apexT = clamp(-vy / Math.max(0.0001, g), 0, T);
      const apexY = y0 + vy * apexT + 0.5 * g * apexT * apexT;

      return { x0, y0, x1, y1, dx, dy, slantDist, theta, vx, vy, g, v0, T, apexY };
    }

    function getBowTipWorld(drawAmt, aimAng, power = drawPower) {
      const gy = groundY();
      const effDraw = drawAmt * (1 + power * 0.42);
      const lean = -drawAmt * (0.08 + power * 0.14);
      const kneeDrop = drawAmt * power * 2.5;
      const cosL = Math.cos(lean), sinL = Math.sin(lean);
      const bob = Math.sin(idleTime * 2.2) * 0.9;
      const gripDist = 36 + drawAmt * power * 4.5;
      const gripX = 2 + Math.cos(aimAng) * gripDist;
      const gripY = -55 + Math.sin(aimAng) * gripDist;
      const bend = effDraw * 7.0;
      const pull = Math.min(20, effDraw * 16.5);
      const stringX = -3 - bend - pull;
      // Match drawArcher's exact 50px shaft length so release transition is seamless (0 px jump!)
      const tipLocalX = gripX + Math.cos(aimAng) * (stringX + 50);
      const tipLocalY = gripY + Math.sin(aimAng) * (stringX + 50);
      const relY = tipLocalY + 22;
      return {
        x: archerX + tipLocalX * cosL - relY * sinL,
        y: gy - 22 + bob + kneeDrop + tipLocalX * sinL + relY * cosL,
        gripX: archerX + gripX * cosL - (gripY + 22) * sinL,
        gripY: gy - 22 + bob + kneeDrop + gripX * sinL + (gripY + 22) * cosL,
        worldAngle: aimAng + lean,
      };
    }

    function drawAvatarHeadgear(av, skinShown) {
      if (av.head === "astronaut") {
        ctx.fillStyle = "#EEF3F8"; ctx.strokeStyle = "#A6B4C8"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, -69, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#1E293B"; ctx.strokeStyle = av.accent; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(1, -75, 11, 11, 4.5); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#FFD166"; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.78;
        ctx.beginPath(); ctx.moveTo(4, -72.5); ctx.lineTo(8, -72.5); ctx.stroke(); ctx.globalAlpha = 1;
        return;
      }
      if (av.head === "diver") {
        ctx.fillStyle = "#B57E43"; ctx.strokeStyle = "#6B441C"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, -69, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#1D4E5F"; ctx.strokeStyle = "#E0B06A"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(5.5, -69, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(168,245,255,0.85)";
        ctx.beginPath(); ctx.arc(4, -71, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#E0B06A"; ctx.fillRect(-3, -84, 6, 3);
        return;
      }
      // Side-profile face facing right toward target
      ctx.fillStyle = av.skin;
      ctx.beginPath(); ctx.arc(0, -68, 10.6, 0, Math.PI * 2); ctx.fill();
      if (skinShown) {
        // Subtle nose profile + focused eye with natural occasional blink!
        ctx.fillStyle = av.skin;
        ctx.beginPath(); ctx.moveTo(9, -70); ctx.lineTo(13, -66.5); ctx.lineTo(8.8, -64.5); ctx.closePath(); ctx.fill();
        if (av.head !== "visor" && av.head !== "wrap") {
          const isBlinking = bowDraw < 0.05 && (idleTime % 4.3) > 4.16;
          if (isBlinking) {
            ctx.strokeStyle = "#1C1917"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(4.4, -69.5); ctx.lineTo(7.3, -69.5); ctx.stroke();
          } else {
            ctx.fillStyle = "#1C1917";
            ctx.beginPath(); ctx.arc(5.8, -69.5, 1.6, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      switch (av.head) {
        case "hood":
        case "furhood":
        case "cosmichood":
          ctx.fillStyle = av.cloak;
          ctx.beginPath();
          ctx.moveTo(-12.5, -62);
          ctx.quadraticCurveTo(-13, -82, 0, -81.5);
          ctx.quadraticCurveTo(10.5, -80, 12, -71);
          ctx.quadraticCurveTo(1, -74, -2, -62);
          ctx.closePath(); ctx.fill();
          if (av.head === "furhood") {
            ctx.strokeStyle = av.accent; ctx.lineWidth = 3.2; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(-1, -63); ctx.quadraticCurveTo(1, -74, 11.5, -71.5); ctx.stroke();
          } else if (av.head === "cosmichood") {
            ctx.strokeStyle = av.accent; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(-11, -64); ctx.quadraticCurveTo(-12, -82, 0, -81.5); ctx.quadraticCurveTo(10, -80, 11.8, -71); ctx.stroke();
            ctx.fillStyle = "#FFF"; ctx.beginPath(); ctx.arc(-6, -74, 1.1, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#72EFDD"; ctx.beginPath(); ctx.arc(2, -77, 1.0, 0, Math.PI * 2); ctx.fill();
          }
          break;
        case "headband":
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11, Math.PI * 0.82, Math.PI * 2.02); ctx.fill();
          ctx.fillStyle = av.accent; ctx.fillRect(-10.8, -74.5, 22, 4);
          ctx.beginPath(); ctx.moveTo(-10.5, -73); ctx.lineTo(-22 - Math.sin(idleTime * 5) * 3, -76); ctx.lineTo(-19, -69); ctx.closePath(); ctx.fill();
          break;
        case "ironband":
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11, Math.PI * 0.82, Math.PI * 2.02); ctx.fill();
          ctx.fillStyle = "#5B5F6B"; ctx.strokeStyle = "#2B2E36"; ctx.lineWidth = 1;
          ctx.fillRect(-11, -75, 22.5, 5); ctx.strokeRect(-11, -75, 22.5, 5);
          ctx.fillStyle = av.accent; ctx.beginPath(); ctx.arc(6.5, -72.5, 1.9, 0, Math.PI * 2); ctx.fill();
          break;
        case "wrap":
          ctx.fillStyle = av.scarf;
          ctx.beginPath(); ctx.arc(0, -71, 11.5, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
          ctx.fillStyle = av.cloak;
          ctx.beginPath(); ctx.moveTo(-9, -66); ctx.lineTo(11, -66); ctx.lineTo(9, -57); ctx.lineTo(-9, -57); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#1C1917"; ctx.beginPath(); ctx.arc(5.8, -69.5, 1.5, 0, Math.PI * 2); ctx.fill();
          break;
        case "goggles":
        case "brassgoggles":
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11, Math.PI * 0.85, Math.PI * 2.02); ctx.fill();
          ctx.fillStyle = "#3B2B20"; ctx.fillRect(-11, -75, 22.5, 3);
          ctx.fillStyle = av.head === "brassgoggles" ? "#72EFDD" : av.accent;
          ctx.strokeStyle = av.head === "brassgoggles" ? av.accent : "#3B2B20"; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(7, -73.5, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          break;
        case "kasa":
          ctx.fillStyle = "#D8B36A"; ctx.strokeStyle = "#7A5622"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(-22, -71); ctx.quadraticCurveTo(0, -92, 22, -71); ctx.closePath(); ctx.fill(); ctx.stroke();
          break;
        case "helm":
          ctx.fillStyle = av.accent; ctx.strokeStyle = "#8C6200"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(0, -69, 12.2, Math.PI * 0.85, Math.PI * 2.1); ctx.fill(); ctx.stroke();
          ctx.fillStyle = av.scarf;
          ctx.beginPath(); ctx.moveTo(-2, -81); ctx.lineTo(-10, -90); ctx.lineTo(5, -80); ctx.closePath(); ctx.fill();
          break;
        case "leafcrown":
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11, Math.PI * 0.82, Math.PI * 2.02); ctx.fill();
          ctx.strokeStyle = "#52B788"; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(-10, -72); ctx.quadraticCurveTo(0, -76, 11, -72); ctx.stroke();
          ctx.fillStyle = av.accent;
          ctx.beginPath(); ctx.ellipse(-4, -77, 4.5, 2.1, -0.5, 0, Math.PI * 2); ctx.ellipse(5, -77, 4.5, 2.1, 0.5, 0, Math.PI * 2); ctx.fill();
          break;
        case "magehat":
          ctx.fillStyle = av.cloak; ctx.strokeStyle = av.accent; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.ellipse(0, -75, 19, 4.2, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-11, -75); ctx.lineTo(-3, -99); ctx.lineTo(11, -75); ctx.closePath(); ctx.fill();
          ctx.fillStyle = av.accent; ctx.fillRect(-10, -77, 20, 2.5);
          break;
        case "aviator":
          ctx.fillStyle = "#5F3B24"; ctx.beginPath(); ctx.arc(-1, -69, 11.8, Math.PI * 0.65, Math.PI * 2.08); ctx.fill();
          ctx.fillStyle = "#B9E6FF"; ctx.strokeStyle = "#E0B06A"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(3, -76, 8, 5.5, 2.2); ctx.fill(); ctx.stroke();
          break;
        case "bandana":
          ctx.fillStyle = av.scarf; ctx.beginPath(); ctx.arc(-1, -70, 11.5, Math.PI * 0.88, Math.PI * 2.04); ctx.fill();
          ctx.strokeStyle = av.accent; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-11, -74); ctx.lineTo(11, -74); ctx.stroke();
          ctx.strokeStyle = av.accent; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-2, -62, 2.2, 0, Math.PI * 2); ctx.stroke();
          break;
        case "visor":
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11.2, Math.PI * 0.82, Math.PI * 2.02); ctx.fill();
          ctx.fillStyle = av.accent; ctx.strokeStyle = "#0F172A"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(0.5, -72.5, 11.5, 5.2, 2.4); ctx.fill(); ctx.stroke();
          break;
        case "nemes":
          ctx.fillStyle = av.accent;
          ctx.beginPath(); ctx.moveTo(-13.5, -56); ctx.lineTo(-11, -79); ctx.quadraticCurveTo(0, -84, 11.5, -77); ctx.lineTo(12, -71); ctx.lineTo(-1, -72); ctx.lineTo(-5, -56); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = av.scarf; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-11.5, -72); ctx.lineTo(11.5, -72); ctx.moveTo(-12.5, -65); ctx.lineTo(-4, -65); ctx.stroke();
          ctx.fillStyle = "#FFD166"; ctx.beginPath(); ctx.arc(9.5, -76, 2.1, 0, Math.PI * 2); ctx.fill();
          break;
        case "beret":
          ctx.fillStyle = av.cloak; ctx.beginPath(); ctx.ellipse(-2, -77, 13.5, 6.2, -0.22, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = av.accent; ctx.lineWidth = 2.6; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(-9, -78); ctx.lineTo(-18, -89); ctx.stroke();
          break;
        case "shawl":
          ctx.fillStyle = av.cloak; ctx.beginPath(); ctx.arc(-1, -70, 12, Math.PI * 0.78, Math.PI * 2.04); ctx.fill();
          ctx.strokeStyle = av.accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-11, -74); ctx.quadraticCurveTo(0, -78, 11, -73); ctx.stroke();
          break;
        case "lotus":
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11, Math.PI * 0.82, Math.PI * 2.02); ctx.fill();
          ctx.fillStyle = av.accent; ctx.beginPath(); ctx.moveTo(-3, -76); ctx.quadraticCurveTo(3, -88, 9, -76); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#F4A3C4"; ctx.beginPath(); ctx.moveTo(-8, -74); ctx.quadraticCurveTo(-3, -82, 2, -75); ctx.closePath(); ctx.fill();
          break;
        case "turban":
          ctx.fillStyle = av.accent; ctx.beginPath(); ctx.ellipse(0, -75, 13.5, 9.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = av.cloak; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-12, -74); ctx.quadraticCurveTo(0, -80, 12, -74); ctx.stroke();
          ctx.fillStyle = av.scarf; ctx.beginPath(); ctx.arc(6.5, -76, 2.7, 0, Math.PI * 2); ctx.fill();
          break;
        case "circlet":
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11.2, Math.PI * 0.8, Math.PI * 2.02); ctx.fill();
          ctx.strokeStyle = av.accent; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-10, -74); ctx.lineTo(10.5, -74); ctx.stroke();
          ctx.fillStyle = "#E6F4F1"; ctx.beginPath(); ctx.moveTo(-7, -74); ctx.lineTo(-18, -86); ctx.lineTo(-2, -77); ctx.closePath(); ctx.fill();
          break;
        case "collar":
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11, Math.PI * 0.82, Math.PI * 2.02); ctx.fill();
          break;
        default:
          ctx.fillStyle = av.hair; ctx.beginPath(); ctx.arc(-1, -70, 11, Math.PI * 0.82, Math.PI * 2.02); ctx.fill();
          ctx.fillStyle = av.accent; ctx.fillRect(-10, -74, 21, 3.8);
          break;
      }
    }

    function drawArcher(x, y, dark, inSpace) {
      const av = (window.LONGSHOT_AVATARS && window.LONGSHOT_AVATARS.getAvatar)
        ? window.LONGSHOT_AVATARS.getAvatar(activeAvatarId)
        : { cloak: "#3E5B61", scarf: "#C8603C", accent: "#FFD166", skin: "#E5B996", hair: "#2B1B14", head: "hood" };
      const pal = STREAK_PALETTES[activeStreak] || STREAK_PALETTES.fire;
      const sway = Math.sin(idleTime * 2.8) * 3;
      const bob = isWalking ? Math.abs(Math.sin(walkPhase)) * -3.5 : Math.sin(idleTime * 2.2) * 0.9;
      const stride = isWalking ? Math.sin(walkPhase) * 13 : 0;
      const effDraw = bowDraw * (1 + drawPower * 0.42);
      const shakeX = strainShake > 0.01 ? Math.sin(idleTime * 64) * strainShake : 0;
      const shakeY = strainShake > 0.01 ? Math.cos(idleTime * 53) * strainShake * 0.75 : 0;
      const lean = -bowDraw * (0.08 + drawPower * 0.14) + releaseRecoil * (0.055 + drawPower * 0.085);
      const effAim = isWalking ? 0.34 : aimAngle - releaseRecoil * (0.045 + drawPower * 0.065);
      const bend = effDraw * 7.0;
      const pull = Math.min(20, effDraw * 16.5);
      const stringRestX = -3 - bend;
      const stringX = stringRestX - pull;
      const stringTwang = stringVibTime < 0.75 ? Math.sin(stringVibTime * 82) * (8.5 + drawPower * 5.5) * Math.exp(-stringVibTime * 7.4) : 0;
      const arrowShown = archerShowsNockedArrow && !isWalking;

      ctx.save();
      ctx.translate(x, y);

      // Aura in space / cosmic avatars / rare-shot charge aura
      if (inSpace || av.head === "cosmic" || av.head === "cosmichood" || av.head === "astronaut" || chargeGlow > 0.05) {
        const rad = 48 + chargeGlow * 28;
        const aura = ctx.createRadialGradient(0, -48, 8, 0, -48, rad);
        const col = chargeGlow > 0.1 ? pal.mid : "rgba(114,239,221,0.28)";
        ctx.save();
        ctx.globalAlpha = chargeGlow > 0.1 ? Math.min(0.45, chargeGlow * 0.45) : 1;
        aura.addColorStop(0, col); aura.addColorStop(1, "rgba(114,239,221,0)");
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -48, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Ground shadow
      ctx.fillStyle = "rgba(0,0,0,0.24)";
      ctx.beginPath(); ctx.ellipse(0, 4, 24 + bowDraw * (3 + drawPower * 7), 6, 0, 0, Math.PI * 2); ctx.fill();

      // Legs (braces noticeably wider on rare overdraw shots!)
      ctx.strokeStyle = "#1B2229"; ctx.lineWidth = 7; ctx.lineCap = "round";
      const backFootX = isWalking ? -stride : (-13 - bowDraw * (3 + drawPower * 7));
      const frontFootX = isWalking ? stride : (13 + bowDraw * (3 + drawPower * 5));
      ctx.beginPath();
      ctx.moveTo(-4, -22 + bob + bowDraw * drawPower * 2.5); ctx.lineTo(backFootX, 2);
      ctx.moveTo(4, -22 + bob + bowDraw * drawPower * 2.5); ctx.lineTo(frontFootX, 2);
      ctx.stroke();

      // Upper body pivots at hip for realistic draw lean, struggle tremor & release follow-through
      ctx.save();
      ctx.translate(shakeX * 0.45, -22 + bob + bowDraw * drawPower * 2.5 + shakeY * 0.35);
      ctx.rotate(lean);
      ctx.translate(0, 22);

      // Flowing scarf (billows wildly on rare shots + gently floats upward in zero-G space!)
      const zeroGLift = inSpace ? -12 + Math.sin(idleTime * 1.9) * 5 : 0;
      const scarfWhip = sway + zeroGLift + releaseRecoil * (9 + drawPower * 10) + bowDraw * drawPower * 5 + (isWalking ? Math.sin(walkPhase * 2) * 3 : 0);
      ctx.fillStyle = av.scarf;
      ctx.beginPath();
      ctx.moveTo(-4, -58);
      ctx.quadraticCurveTo(-24, -62 + scarfWhip, -42 - releaseRecoil * (8 + drawPower * 14) - bowDraw * drawPower * 8, -48 + scarfWhip * 1.3);
      ctx.quadraticCurveTo(-24, -42 + scarfWhip * 0.7, -8, -51);
      ctx.closePath(); ctx.fill();

      // Quiver on back (empties realistically arrow-by-arrow across the round!)
      ctx.save();
      ctx.translate(-13, -46); ctx.rotate(-0.36);
      ctx.fillStyle = "#5F3B24"; ctx.fillRect(-4.5, -14, 9, 28);
      ctx.strokeStyle = "#F5EAD6"; ctx.lineWidth = 1.9;
      const qArrows = Math.max(0, Math.min(4, quiverCount));
      for (let qa = 0; qa < qArrows; qa += 1) {
        const qx = -3 + qa * 2.1;
        ctx.beginPath(); ctx.moveTo(qx, -14); ctx.lineTo(qx - 1.5, -22 - (qa % 2) * 2); ctx.stroke();
      }
      ctx.restore();

      // Cloak / Torso
      ctx.fillStyle = av.cloak;
      ctx.beginPath();
      ctx.moveTo(-10.5, -56); ctx.lineTo(9.5, -56); ctx.lineTo(14.5, -20); ctx.lineTo(-14.5, -20);
      ctx.closePath(); ctx.fill();
      // Accent sash
      ctx.strokeStyle = av.accent; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-9, -53); ctx.lineTo(10, -28); ctx.stroke();

      // Noble high collar (behind face)
      if (av.head === "collar") {
        ctx.fillStyle = av.cloak; ctx.strokeStyle = av.accent; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-10, -56); ctx.lineTo(-18, -71); ctx.lineTo(-3, -61); ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      // Compute bow grip & string anchor in torso-local space (reaches bolder on rare overdraw!)
      const shX = 2, shY = -55, gripDist = 36 + bowDraw * drawPower * 4.5;
      const gripX = shX + Math.cos(effAim) * gripDist + shakeX;
      const gripY = shY + Math.sin(effAim) * gripDist + shakeY;
      const cosA = Math.cos(effAim), sinA = Math.sin(effAim);
      const stringWorldX = gripX + cosA * stringX;
      const stringWorldY = gripY + sinA * stringX;

      // Head + Exact Avatar Headgear (faces forward toward target)
      drawAvatarHeadgear(av, true);

      // Front bow arm (firmly extended to grip the bow riser)
      ctx.strokeStyle = av.cloak; ctx.lineWidth = 6.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(shX + 3, shY); ctx.lineTo(gripX, gripY); ctx.stroke();
      // Front gloved hand
      ctx.fillStyle = av.skin;
      ctx.beginPath(); ctx.arc(gripX, gripY, 3.8, 0, Math.PI * 2); ctx.fill();

      // Recurve Bow + Bowstring + Nocked Arrow (in bow-local coordinates!)
      ctx.save();
      ctx.translate(gripX, gripY);
      ctx.rotate(effAim);

      // Signature Bow per Avatar Archetype (curved flexing limbs!)
      let bowColor = "#6B3F22", bowTrim = av.accent, bowGlow = null;
      if (av.head === "visor") { bowColor = "#0F172A"; bowTrim = "#00F5D4"; bowGlow = "#00F5D4"; }
      else if (av.head === "cosmichood" || av.head === "magehat" || av.head === "circlet") { bowColor = "#3B2668"; bowTrim = av.accent; bowGlow = av.accent; }
      else if (av.head === "helm" || av.head === "nemes" || av.head === "collar") { bowColor = "#C9962B"; bowTrim = "#FFF3B0"; }
      else if (av.head === "astronaut" || av.head === "brassgoggles" || av.head === "diver") { bowColor = "#7A8CA3"; bowTrim = av.accent; }
      else if (av.head === "kasa" || av.head === "leafcrown") { bowColor = "#4C7C53"; bowTrim = "#D8B36A"; }
      if (bowGlow) {
        ctx.save(); ctx.strokeStyle = bowGlow; ctx.globalAlpha = 0.28 + bowDraw * 0.28; ctx.lineWidth = 9.5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(stringRestX, -31 + bend * 0.25); ctx.quadraticCurveTo(9, -15, 0, 0); ctx.quadraticCurveTo(9, 15, stringRestX, 31 - bend * 0.25); ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = bowColor; ctx.lineWidth = 4.6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(stringRestX, -31 + bend * 0.25);
      ctx.quadraticCurveTo(9, -15, 0, 0);
      ctx.quadraticCurveTo(9, 15, stringRestX, 31 - bend * 0.25);
      ctx.stroke();
      ctx.strokeStyle = bowTrim; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(0, 6.5); ctx.stroke();

      // Lightning forked arcs across the bow right after release!
      if (lightningArcTimer > 0.01) {
        ctx.save();
        ctx.strokeStyle = "#7CE8FF"; ctx.lineWidth = 2; ctx.globalAlpha = Math.min(1, lightningArcTimer * 4);
        ctx.beginPath();
        ctx.moveTo(stringRestX, -28); ctx.lineTo(6 + Math.sin(idleTime * 90) * 6, -12); ctx.lineTo(-2, 0);
        ctx.lineTo(8 + Math.cos(idleTime * 80) * 6, 14); ctx.lineTo(stringRestX, 28);
        ctx.stroke();
        ctx.restore();
      }

      // Bowstring (tracks drawn hand during draw, physically twangs after release!)
      const curStrX = stringX + (bowDraw < 0.05 ? stringTwang : 0);
      ctx.strokeStyle = "rgba(255,248,232,0.92)"; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(stringRestX, -31 + bend * 0.25);
      ctx.lineTo(curStrX, 0);
      ctx.lineTo(stringRestX, 31 - bend * 0.25);
      ctx.stroke();

      // Nocked Arrow (ONLY from string notch forward — exact 50px shaft matching flying arrow!)
      if (arrowShown) {
        const shaftLen = 50;
        ctx.strokeStyle = displayDist >= 720 ? "#F5EFE6" : "#2B1F17";
        ctx.lineWidth = 3.0; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(curStrX, 0); ctx.lineTo(curStrX + shaftLen, 0); ctx.stroke();
        // Fletching feathers right at the drawing hand
        ctx.strokeStyle = pal.core; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(curStrX + 5, 0); ctx.lineTo(curStrX - 3, -5);
        ctx.moveTo(curStrX + 5, 0); ctx.lineTo(curStrX - 3, 5);
        ctx.moveTo(curStrX + 10, 0); ctx.lineTo(curStrX + 3, -4.5);
        ctx.moveTo(curStrX + 10, 0); ctx.lineTo(curStrX + 3, 4.5);
        ctx.stroke();
        // Glowing broadhead arrowhead resting cleanly ahead of the bow
        if (chargeGlow > 0.08) {
          const tipX = curStrX + shaftLen + 2;
          const gr = 14 + chargeGlow * 20;
          const cg = ctx.createRadialGradient(tipX, 0, 2, tipX, 0, gr);
          cg.addColorStop(0, pal.core);
          cg.addColorStop(0.45, pal.mid);
          cg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.save();
          ctx.globalAlpha = Math.min(0.85, chargeGlow * 0.85);
          ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(tipX, 0, gr, 0, Math.PI * 2); ctx.fill();
          // Orbiting energy sparks on rare overdraws
          ctx.fillStyle = pal.core;
          for (let sp = 0; sp < 4; sp += 1) {
            const ang = idleTime * 11 + sp * (Math.PI * 0.5);
            const sr = 7 + chargeGlow * 10;
            ctx.beginPath(); ctx.arc(tipX + Math.cos(ang) * sr, Math.sin(ang) * sr, 1.8 + chargeGlow * 1.4, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
        ctx.fillStyle = pal.arrowTip;
        ctx.beginPath();
        ctx.moveTo(curStrX + shaftLen + 8, 0);
        ctx.lineTo(curStrX + shaftLen - 4, -5);
        ctx.lineTo(curStrX + shaftLen - 1, 0);
        ctx.lineTo(curStrX + shaftLen - 4, 5);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      // Back drawing arm (reaches out to grip string, pulls back to cheek, snaps open on release!)
      let drawHandX, drawHandY, elbowX, elbowY;
      if (isWalking) {
        drawHandX = -6 + Math.sin(walkPhase) * 8; drawHandY = -36;
        elbowX = -10; elbowY = -47;
      } else if (releaseRecoil > 0.04) {
        // Authentic archery release follow-through: hand snaps cleanly behind the jaw/ear!
        drawHandX = -6 - releaseRecoil * 9; drawHandY = -58 - releaseRecoil * 5;
        elbowX = -20 - releaseRecoil * 6; elbowY = -56 - releaseRecoil * 6;
      } else {
        drawHandX = stringWorldX; drawHandY = stringWorldY;
        elbowX = -6 - bowDraw * 14; elbowY = -53 - bowDraw * 6;
      }
      ctx.strokeStyle = av.cloak; ctx.lineWidth = 6.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(-2, -55);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(drawHandX, drawHandY);
      ctx.stroke();
      ctx.fillStyle = av.skin;
      ctx.beginPath(); ctx.arc(drawHandX, drawHandY, 3.6, 0, Math.PI * 2); ctx.fill();

      ctx.restore();
      ctx.restore();
    }

    function drawArrow(x, y, angle, vibOffset = 0, stuck = false) {
      const pal = STREAK_PALETTES[activeStreak] || STREAK_PALETTES.fire;
      ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
      if (!stuck && activeAnim && (activeAnim.type === "flight" || activeAnim.type === "wrong")) {
        const g = ctx.createRadialGradient(-20, 0, 2, -20, 0, 22);
        g.addColorStop(0, pal.mid); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 0.36; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-20, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
      const shaftLen = stuck ? 46 : 50;
      ctx.strokeStyle = displayDist >= 720 ? "#F5EFE6" : "#2B1F17";
      ctx.lineWidth = 3.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-shaftLen * 0.5, vibOffset * 0.35, -shaftLen, vibOffset); ctx.stroke();
      ctx.strokeStyle = pal.core; ctx.lineWidth = 2.6;
      const fx = -shaftLen + 6, fy = vibOffset * 0.88;
      ctx.beginPath(); ctx.moveTo(fx,fy); ctx.lineTo(fx-10,fy-6); ctx.moveTo(fx,fy); ctx.lineTo(fx-10,fy+6); ctx.moveTo(fx+6,fy*0.85); ctx.lineTo(fx-3,fy*0.85-5); ctx.moveTo(fx+6,fy*0.85); ctx.lineTo(fx-3,fy*0.85+5); ctx.stroke();
      if (!stuck) { ctx.fillStyle = pal.arrowTip; ctx.beginPath(); ctx.moveTo(9,0); ctx.lineTo(-4,-5.5); ctx.lineTo(-1,0); ctx.lineTo(-4,5.5); ctx.closePath(); ctx.fill(); }
      else { ctx.fillStyle = "rgba(18,12,10,0.72)"; ctx.beginPath(); ctx.ellipse(0,0,2.5,4,0,0,Math.PI*2); ctx.fill(); }
      ctx.restore();
    }

    function drawTarget(t) {
      const gy = groundY(); ctx.save(); ctx.translate(t.x, gy); ctx.rotate(t.tilt || 0);
      if (t.isDud) {
        ctx.fillStyle="#5F432C"; ctx.fillRect(-3,-36,6,40);
        ctx.fillStyle="#C5B082"; ctx.beginPath(); ctx.ellipse(0,-34,15,22,0,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle="#8C7450"; ctx.lineWidth=3; ctx.stroke();
        ctx.fillStyle="#8C7450"; ctx.beginPath(); ctx.ellipse(0,-34,6,9,0,0,Math.PI*2); ctx.fill();
      } else {
        const cfg = TIER_CONFIG[t.tier] || TIER_CONFIG.practice, postH = targetPostH(t.tier), r = targetRadius(t.tier);
        if (t.tier === "horizon" || displayDist >= 840) {
          const halo = ctx.createRadialGradient(0,-postH,4,0,-postH,r*2.5);
          halo.addColorStop(0,cfg.glow); halo.addColorStop(1,"rgba(0,0,0,0)");
          ctx.globalAlpha=0.36; ctx.fillStyle=halo; ctx.beginPath(); ctx.arc(0,-postH,r*2.5,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
        }
        ctx.fillStyle="#4B382C"; ctx.fillRect(-5,-postH,10,postH+8);
        ctx.fillStyle="#A98F63"; ctx.beginPath(); ctx.ellipse(4,-postH,r*0.56,r,0,0,Math.PI*2); ctx.fill();
        if (t.ringAlpha > 0.01) { ctx.save(); ctx.strokeStyle=cfg.glow; ctx.globalAlpha=t.ringAlpha; ctx.lineWidth=4; ctx.beginPath(); ctx.arc(0,-postH,r*(1.1+(1-t.ringAlpha)*1.15),0,Math.PI*2); ctx.stroke(); ctx.restore(); }
        ctx.fillStyle=cfg.color; ctx.beginPath(); ctx.ellipse(-2,-postH,r*0.56,r,0,0,Math.PI*2); ctx.fill(); ctx.strokeStyle="#FFF7E8"; ctx.lineWidth=2.5; ctx.stroke();
        ctx.fillStyle="#FFF7E8"; ctx.beginPath(); ctx.ellipse(-2,-postH,r*0.36,r*0.64,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle=t.tier==="horizon"?"#72EFDD":cfg.color; ctx.beginPath(); ctx.ellipse(-2,-postH,r*0.16,r*0.3,0,0,Math.PI*2); ctx.fill();
      }
      ctx.restore();
    }

    function render(dt = 0) {
      const stageInfo = sampleStage(displayDist);
      const { a, b, t, active } = stageInfo;
      const glowOp = lerp(a.glow, b.glow, t), starOp = lerp(a.stars, b.stars, t), auroraOp = lerp(a.aurora, b.aurora, t), cloudOp = lerp(a.cloudOp, b.cloudOp, t);
      const inSpace = ["orbit","moon","mars","asteroids","jupiter","saturn","ice","nebula","blackhole","prism"].includes(active.biome);

      const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.85);
      skyGrad.addColorStop(0, lerpRgb(a.top, b.top, t));
      skyGrad.addColorStop(1, lerpRgb(a.bot, b.bot, t));
      ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, width, height);

      if (starOp > 0.02) {
        for (const s of stars) {
          const tw = 0.65 + 0.35 * Math.sin(idleTime * 2.1 + s.tw);
          ctx.fillStyle = `rgba(255,250,232,${starOp * tw})`;
          ctx.beginPath(); ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2); ctx.fill();
        }
      }

      const sunFade = clamp(1 - (displayDist - 1250) / 520, 0, 1);
      if (sunFade > 0.02) {
        const sunX = width * lerp(0.78, 0.22, clamp(displayDist / 1800, 0, 1));
        const sunY = height * lerp(a.sunY, b.sunY, t);
        ctx.save(); ctx.globalAlpha = sunFade;
        const sunHalo = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 122);
        sunHalo.addColorStop(0, lerpRgba(a.sun, b.sun, t, 0.52)); sunHalo.addColorStop(1, lerpRgba(a.sun, b.sun, t, 0));
        ctx.fillStyle = sunHalo; ctx.beginPath(); ctx.arc(sunX, sunY, 122, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = lerpRgb(a.sun, b.sun, t); ctx.beginPath(); ctx.arc(sunX, sunY, Math.min(44, Math.max(26, width * 0.036)), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      drawSlidingLandmarks();

      // Subtle floating dust motes / glowing spores in the air
      if (!inSpace) {
        ctx.save();
        for (const dm of dustMotes) {
          const dx = (((dm.x - cameraX * 0.00025 + idleTime * 0.008) % 1) + 1) % 1;
          const dy = dm.y + Math.sin(idleTime * 1.1 + dm.phase) * 0.02;
          const pulse = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(idleTime * 2.2 + dm.phase));
          ctx.fillStyle = glowOp > 0.4 ? `rgba(114,239,221,${pulse * 0.42})` : `rgba(255,248,220,${pulse * 0.35})`;
          ctx.beginPath(); ctx.arc(dx * width, dy * height, dm.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Smoothly tint UI glass CSS vars to match live biome atmosphere (throttled)
      const nowPerf = performance.now();
      if (nowPerf - lastBiomeCssMs > 160 && document.body) {
        lastBiomeCssMs = nowPerf;
        const tr = Math.round(lerp(a.top[0], b.top[0], t));
        const tg = Math.round(lerp(a.top[1], b.top[1], t));
        const tb = Math.round(lerp(a.top[2], b.top[2], t));
        document.body.style.setProperty("--biome-tint", `rgba(${tr}, ${tg}, ${tb}, 0.20)`);
      }

      if (auroraOp > 0.04) {
        ctx.save(); const drift = Math.sin(idleTime * 0.35) * 42;
        const g1 = ctx.createLinearGradient(0, height * 0.05, width, height * 0.4);
        g1.addColorStop(0, "rgba(114,239,221,0)"); g1.addColorStop(0.35, `rgba(114,239,221,${auroraOp*0.25})`); g1.addColorStop(0.7, `rgba(155,135,245,${auroraOp*0.23})`); g1.addColorStop(1, "rgba(155,135,245,0)");
        ctx.fillStyle = g1; ctx.beginPath(); ctx.moveTo(0, height*0.26);
        ctx.bezierCurveTo(width*0.3+drift,height*0.05,width*0.68-drift,height*0.34,width,height*0.14);
        ctx.lineTo(width,height*0.36); ctx.bezierCurveTo(width*0.68-drift,height*0.46,width*0.3+drift,height*0.22,0,height*0.38); ctx.closePath(); ctx.fill(); ctx.restore();
      }

      if (cloudOp > 0.03) {
        ctx.fillStyle = `rgba(255,252,246,${cloudOp})`;
        for (const c of clouds) {
          const totalW = width + 360, sx = (((c.x - cameraX * 0.08 + idleTime * c.spd) % totalW) + totalW) % totalW - 180, sy = c.y * height;
          ctx.beginPath(); ctx.ellipse(sx,sy,c.w*0.5,c.h*0.5,0,0,Math.PI*2); ctx.ellipse(sx-c.w*0.28,sy+6,c.w*0.34,c.h*0.4,0,0,Math.PI*2); ctx.ellipse(sx+c.w*0.26,sy+8,c.w*0.32,c.h*0.36,0,0,Math.PI*2); ctx.fill();
        }
      }

      drawAmbientObjects(stageInfo, dt);

      ctx.save();
      if (Math.abs(screenKickX) > 0.1 || Math.abs(screenKickY) > 0.1) {
        ctx.translate(screenKickX, screenKickY);
      }
      if (Math.abs(cameraZoom - 1.0) > 0.001) {
        ctx.translate(zoomFocusX, zoomFocusY); ctx.scale(cameraZoom, cameraZoom); ctx.translate(-zoomFocusX, -zoomFocusY);
      }

      drawHillLayer(0.08, 0.62, 42, 0.0024, lerpRgb(a.far, b.far, t), 0, 0, active.biome);
      drawHillLayer(0.28, 0.70, 30, 0.0042, lerpRgb(a.mid, b.mid, t), 220, glowOp * 0.6, active.biome);
      drawHillLayer(0.62, 0.77, 18, 0.0068, lerpRgb(a.near, b.near, t), 150, glowOp, active.biome);

      const gy = groundY();
      ctx.fillStyle = lerpRgb(a.ground, b.ground, t); ctx.fillRect(-120, gy, width + 240, height - gy + 120);
      ctx.fillStyle = `rgba(255,240,210,${lerp(0.14, 0.08, glowOp)})`; ctx.fillRect(-120, gy + 2, width + 240, 4);

      const tickStep = 140, startTick = Math.floor((cameraX - 180) / tickStep), endTick = Math.ceil((cameraX + width + 180) / tickStep);
      ctx.fillStyle = `rgba(255,244,214,${lerp(0.32, 0.24, glowOp)})`;
      for (let i = startTick; i <= endTick; i += 1) ctx.fillRect(i * tickStep - cameraX - 1.5, gy - 4, 3, 12);

      drawMilestonePosts(gy, inSpace);

      ctx.save(); ctx.translate(-cameraX, 0);
      // Previously landed targets with their embedded arrows stay planted behind you!
      for (const pt of pastTargets) {
        if (pt.x < cameraX - 180 || pt.x > cameraX + width + 180) continue;
        drawTarget(pt);
        drawArrow(pt.embedX, gy - pt.targetH, pt.entryAng ?? 0.12, 0, true);
      }
      if (currentTarget) drawTarget(currentTarget);
      drawArcher(archerX, gy, glowOp, inSpace);
      if (releaseRing > 0.02) {
        const palR = STREAK_PALETTES[activeStreak] || STREAK_PALETTES.fire;
        ctx.save();
        ctx.strokeStyle = palR.core;
        ctx.globalAlpha = releaseRing * 0.85;
        ctx.lineWidth = 2 + releaseRing * 5;
        ctx.beginPath();
        ctx.arc(releaseRingX, releaseRingY, 14 + (1 - releaseRing) * 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      drawTrailAndParticles();
      if (arrow.visible) {
        const vib = arrow.stuck ? Math.sin(arrow.vibTime * 46) * arrow.vibAmp * Math.exp(-arrow.vibTime * 5.2) : 0;
        drawArrow(arrow.x, arrow.y, arrow.angle, vib, arrow.stuck);
      }
      ctx.restore();

      // Foreground silhouette parallax layer whipping past quickly
      drawForegroundLayer(gy, active.biome, glowOp);
      ctx.restore();

      // Horizontal wind ribbons / speed lines during fast flight (300 m+)
      if (speedLineAlpha > 0.02) {
        ctx.save();
        ctx.strokeStyle = "rgba(255,252,244,0.65)";
        ctx.lineCap = "round";
        for (const wl of windLines) {
          wl.x -= dt * wl.spd;
          if (wl.x < -0.2) wl.x = 1.15;
          const wy = wl.y * height;
          const wx = wl.x * width;
          ctx.globalAlpha = speedLineAlpha * wl.a;
          ctx.lineWidth = wl.len > 110 ? 2.1 : 1.4;
          ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + wl.len, wy); ctx.stroke();
        }
        ctx.restore();
      }

      // Subtle cinematic edge vignette (deepens slightly during rare draws & space biomes)
      const vigStrength = 0.08 + glowOp * 0.16 + bowDraw * drawPower * 0.14;
      if (vigStrength > 0.08) {
        const vg = ctx.createRadialGradient(width * 0.5, height * 0.48, Math.min(width, height) * 0.32, width * 0.5, height * 0.5, Math.max(width, height) * 0.72);
        vg.addColorStop(0, "rgba(0,0,0,0)");
        vg.addColorStop(1, `rgba(6,8,20,${Math.min(0.42, vigStrength)})`);
        ctx.fillStyle = vg; ctx.fillRect(0, 0, width, height);
      }
    }

    function finishAnim() { const res = activeResolve; activeResolve = null; activeAnim = null; if (res) res(); }

    function stepAnim(dt) {
      const a = activeAnim; a.tMs += dt * 1000; const gy = groundY();
      if (a.type === "flight") {
        const pwr = TIER_POWER[a.cfg.key] ?? 0;
        const drawEnd = pwr >= 0.9 ? 1450 : pwr >= 0.7 ? 1120 : pwr >= 0.5 ? 820 : 520;
        const flyEnd = drawEnd + a.cfg.durationMs, settleEnd = flyEnd + 650;
        // Pre-match the bow aim angle to the true trigonometric ballistic launch angle!
        const estTip = getBowTipWorld(1, -((TIER_LAUNCH_DEG[a.cfg.key] ?? 22) * Math.PI) / 180, pwr);
        const estShot = computeBallisticShot(estTip.x, estTip.y, a.embedX, gy - a.targetH, a.cfg.key, a.cfg.durationMs / 1000);
        const targetAim = -estShot.theta;
        if (a.tMs <= drawEnd) {
          const rawD = clamp(a.tMs / drawEnd, 0, 1);
          // Rare shots use a 3-beat hero tension curve: heave -> struggle shake -> aim lock!
          let p;
          if (pwr >= 0.5) {
            if (rawD < 0.62) p = easeOutCubic(rawD / 0.62) * 0.88;
            else if (rawD < 0.92) p = 0.88 + ((rawD - 0.62) / 0.30) * 0.12;
            else p = 1.0;
            strainShake = rawD > 0.45 ? clamp((rawD - 0.45) / 0.40, 0, 1) * (1.2 + pwr * 2.2) : 0;
            chargeGlow = rawD > 0.25 ? clamp((rawD - 0.25) / 0.65, 0, 1) * pwr : 0;
          } else {
            p = easeInOutCubic(rawD);
            strainShake = 0;
            chargeGlow = 0;
          }
          isWalking = false;
          drawPower = pwr;
          bowDraw = p;
          aimAngle = lerp(0, targetAim, p);
          releaseRecoil = 0;
          releaseRing = 0;
          speedLineAlpha = Math.max(0, speedLineAlpha - dt * 4);
          // Dynamic camera pullback on Cloud (600 m) & Horizon (1000 m) hero draws!
          if (pwr >= 0.7) {
            const targetPullZoom = pwr >= 0.9 ? 0.86 : 0.91;
            cameraZoom = lerp(cameraZoom, lerp(1.0, targetPullZoom, p), Math.min(1, dt * 6));
            zoomFocusX = archerX - cameraX + 40;
            zoomFocusY = gy - 55;
          }
          archerShowsNockedArrow = true;
          arrow.visible = false;
          arrow.stuck = false;
          setCounter(true, 0, a.cfg.label);
        } else if (a.tMs <= flyEnd) {
          if (!a.released) {
            a.released = true;
            const tip = getBowTipWorld(1, targetAim, pwr);
            // Exact Pythagorean + Trigonometric ballistic solution from real bow tip to bullseye!
            const shot = computeBallisticShot(tip.x, tip.y, a.embedX, gy - a.targetH, a.cfg.key, a.cfg.durationMs / 1000);
            a.shot = shot;
            a.launchX = shot.x0;
            a.launchY = shot.y0;
            a.launchAng = -shot.theta;
            // Smooth visual launch release
            bowDraw = 0;
            strainShake = 0;
            chargeGlow = 0;
            releaseRecoil = 0.85;
            stringVibTime = 0;
            emitStreakReleaseFx(tip.x, tip.y, a.launchAng, activeStreak, pwr);
            if (pwr >= 0.5) {
              releaseRing = 1.0;
              releaseRingX = tip.gripX;
              releaseRingY = tip.gripY;
              screenKickX = -(3 + pwr * 4.5);
              screenKickY = 0;
            }
            archerShowsNockedArrow = false;
            arrow.visible = true;
            arrow.stuck = false;
            arrow.x = shot.x0;
            arrow.y = shot.y0;
            arrow.angle = a.launchAng;
            if (typeof a.onRelease === "function") a.onRelease();
          }
          releaseRecoil = Math.max(0, releaseRecoil - dt * (pwr >= 0.5 ? 1.55 : 2.1));
          releaseRing = Math.max(0, releaseRing - dt * 2.2);
          screenKickX *= Math.pow(0.002, dt);
          screenKickY *= Math.pow(0.002, dt);
          stringVibTime += dt;
          aimAngle = lerp(aimAngle, targetAim * 0.72, Math.min(1, dt * 5));

          const rawP = clamp((a.tMs - drawEnd) / a.cfg.durationMs, 0, 1);
          speedLineAlpha = pwr >= 0.5 ? Math.sin(rawP * Math.PI) * (0.45 + pwr * 0.55) : 0;

          // True kinematic projectile equations (constant gravity, exact velocity tangent!)
          const shot = a.shot;
          const tFlight = rawP * shot.T;
          const prevX = arrow.x, prevY = arrow.y;
          arrow.x = shot.x0 + shot.vx * tFlight;
          arrow.y = shot.y0 + shot.vy * tFlight + 0.5 * shot.g * tFlight * tFlight;
          const instVy = shot.vy + shot.g * tFlight;
          // Trigonometry atan2(dy/dt, dx/dt) aligns arrow shaft strictly tangent to its parabola!
          arrow.angle = Math.atan2(instVy, shot.vx);
          a.lastEntryAng = arrow.angle;

          // Track the airborne arrow horizontally & smoothly ZOOM IN on the arrow in mid-air!
          const desiredCamX = Math.max(a.startCamX, arrow.x - width * 0.46);
          cameraX = lerp(cameraX, desiredCamX, Math.min(1, dt * 7.8));
          const peakZoom = 1.22 + pwr * 0.30; // Yard 1.22x -> Beyond 1.52x!
          // Smooth bell curve: zooms in strongly after release, peaks mid-flight, eases down approaching impact!
          const zoomEnv = Math.pow(Math.sin(rawP * Math.PI), 0.70);
          const targetAirZoom = 1.0 + (peakZoom - 1.0) * zoomEnv;
          cameraZoom = lerp(cameraZoom, targetAirZoom, Math.min(1, dt * 8.5));
          zoomFocusX = clamp(arrow.x - cameraX, width * 0.18, width * 0.82);
          zoomFocusY = clamp(arrow.y, height * 0.16, gy - 36);

          emitAccumPx += Math.hypot(arrow.x - prevX, arrow.y - prevY);
          if (emitAccumPx >= 95) { emitAccumPx = 0; emitSingleStreakParticle(arrow.x, arrow.y, arrow.angle, activeStreak); }
          trailPoints.push({ x: arrow.x - Math.cos(arrow.angle) * 44, y: arrow.y - Math.sin(arrow.angle) * 44, life: 1 });
          if (trailPoints.length > 26) trailPoints.shift();
          setCounter(true, rawP * a.cfg.distance, a.cfg.label);
        } else if (a.tMs <= settleEnd) {
          releaseRecoil = Math.max(0, releaseRecoil - dt * 2.5);
          releaseRing = Math.max(0, releaseRing - dt * 2.5);
          speedLineAlpha = Math.max(0, speedLineAlpha - dt * 5);
          screenKickX *= Math.pow(0.002, dt);
          screenKickY *= Math.pow(0.002, dt);
          stringVibTime += dt;
          if (!a.hit) {
            const targetY = gy - a.targetH;
            const entryAng = clamp(a.lastEntryAng ?? 0.25, 0.08, 0.82);
            a.hit = true; a.hitStartZoom = cameraZoom;
            arrow.stuck = true; arrow.x = a.embedX; arrow.y = targetY; arrow.angle = entryAng;
            arrow.vibTime = 0; arrow.vibAmp = 14; if (currentTarget) currentTarget.ringAlpha = 1;
            emitImpactBurst(a.embedX, targetY, a.cfg.glow, 16, true);
            setCounter(true, a.cfg.distance, a.cfg.label);
            if (pwr >= 0.7) { hitStopTimer = 0.042; screenKickX = 5 + pwr * 4; }
            if (typeof a.onImpact === "function") a.onImpact();
          }
          arrow.vibTime += dt; const lp = clamp((a.tMs - flyEnd) / 650, 0, 1);
          // Smoothly ZOOM OUT back to the original 1.0x frame as soon as the arrow strikes the target!
          cameraX = lerp(cameraX, a.embedX - width * 0.56, Math.min(1, dt * 6.5));
          cameraZoom = lerp(a.hitStartZoom || cameraZoom, 1.0, easeOutCubic(lp));
          zoomFocusX = lerp(zoomFocusX, a.embedX - cameraX, Math.min(1, dt * 8));
          zoomFocusY = lerp(zoomFocusY, gy - a.targetH, Math.min(1, dt * 8));
          if (currentTarget) { currentTarget.ringAlpha = Math.max(0, 1 - lp * 1.4); currentTarget.tilt = Math.sin(lp * Math.PI * 5) * 0.09 * Math.exp(-lp * 3.8); }
        } else {
          cameraZoom = 1.0;
          if (currentTarget) { currentTarget.ringAlpha = 0; currentTarget.tilt = 0; }
          finishAnim();
        }
      } else if (a.type === "relocate") {
        const shouldWalk = Math.abs(a.toX - a.fromX) >= 8;
        const p = easeInOutCubic(clamp(a.tMs / 680, 0, 1));
        isWalking = shouldWalk;
        if (shouldWalk) {
          walkPhase += dt * 15;
          dustTimer += dt;
          if (dustTimer >= 0.14) { dustTimer = 0; emitDustPuff(archerX - 10, gy + 2); }
        }
        bowDraw = 0;
        releaseRecoil = 0;
        aimAngle = lerp(aimAngle, 0, Math.min(1, dt * 8));
        archerShowsNockedArrow = !shouldWalk;
        archerX = lerp(a.fromX, a.toX, p); cameraX = lerp(a.fromCamX, archerX - archerAnchorOffset(), p); cameraZoom = lerp(a.fromZoom, 1.0, p); arrow.visible = false;
        if (a.tMs >= (shouldWalk ? 680 : 220)) {
          isWalking = false; drawPower = 0; strainShake = 0; chargeGlow = 0; aimAngle = 0; bowDraw = 0; releaseRecoil = 0; speedLineAlpha = 0; cameraZoom = 1.0;
          if (currentTarget && !currentTarget.isDud && a.savedEmbedX) {
            pastTargets.push({ x: currentTarget.x, tier: currentTarget.tier, ringAlpha: 0, isDud: false, tilt: 0, embedX: a.savedEmbedX, targetH: targetPostH(currentTarget.tier), entryAng: arrow.angle || 0.22 });
            if (pastTargets.length > 8) pastTargets.shift();
          }
          currentTarget = null; archerShowsNockedArrow = true; arrow.visible = false; arrow.stuck = false; arrow.vibAmp = 0; setCounter(false, 0, ""); finishAnim();
        }
      } else if (a.type === "wrong") {
        const drawEnd = 240, dropEnd = drawEnd + 820, holdEnd = dropEnd + 320;
        if (a.tMs <= drawEnd) { const p = easeInOutCubic(a.tMs / drawEnd); bowDraw = p * 0.65; arrow.stuck = false; arrow.x = archerX + 58 - p * 12; arrow.y = gy - 54; arrow.angle = 0; }
        else if (a.tMs <= dropEnd) {
          bowDraw = 0; const p = clamp((a.tMs - drawEnd) / 820, 0, 1), endX = archerX + 212;
          arrow.x = lerp(archerX + 46, endX, easeOutCubic(p)); arrow.y = (gy - 54) - Math.sin(p * Math.PI) * 30 + p * p * 22;
          arrow.angle = Math.sin(p * Math.PI * 8) * 0.25 * (1 - p * 0.2) + p * 0.44;
          if (p >= 0.96 && !a.hitDud) { a.hitDud = true; arrow.stuck = true; arrow.x = endX; arrow.y = gy - 34; arrow.vibTime = 0; arrow.vibAmp = 10; if (currentTarget) currentTarget.tilt = 0.34; emitImpactBurst(endX, gy - 34, "#C5B082", 9); }
        } else if (a.tMs <= holdEnd) { arrow.vibTime += dt; if (currentTarget) currentTarget.tilt = 0.34 + Math.sin((a.tMs - dropEnd) * 0.04) * 0.05; }
        else { currentTarget = null; bowDraw = 0; arrow.stuck = false; arrow.vibAmp = 0; arrow.x = archerX + 58; arrow.y = gy - 54; arrow.angle = 0; finishAnim(); }
      }
    }

    function tick(now) {
      if (isPaused) { rafId = null; return; }
      const rawDt = lastMs ? (now - lastMs) / 1000 : 1 / 60;
      const dt = Math.min(rawDt, 0.05); lastMs = now;
      if (hitStopTimer > 0) {
        hitStopTimer -= dt;
        render(0); rafId = requestAnimationFrame(tick); return;
      }
      idleTime += dt;
      lightningArcTimer = Math.max(0, lightningArcTimer - dt);
      displayDist = lerp(displayDist, targetDist, Math.min(1, dt * 1.45));
      // Cold breath puffs in Frozen Glacier / Aurora Peak biomes!
      if (displayDist >= 1740 && displayDist <= 2060 && !isWalking) {
        breathTimer += dt;
        if (breathTimer >= 1.75) { breathTimer = 0; emitBreathMist(archerX + 12, groundY() - 64); }
      }
      updateParticles(dt);
      if (activeAnim) stepAnim(dt);
      else if (arrow.stuck) { arrow.vibTime += dt; stringVibTime += dt; releaseRecoil = Math.max(0, releaseRecoil - dt * 2.5); speedLineAlpha = Math.max(0, speedLineAlpha - dt * 4); zoomFocusX = arrow.x - cameraX; zoomFocusY = arrow.y; }
      else { arrow.visible = false; archerShowsNockedArrow = true; isWalking = false; stringVibTime += dt; releaseRecoil = Math.max(0, releaseRecoil - dt * 2.5); speedLineAlpha = Math.max(0, speedLineAlpha - dt * 4); aimAngle = lerp(aimAngle, 0, Math.min(1, dt * 6)); }
      render(dt); rafId = requestAnimationFrame(tick);
    }

    function ensureLoop() { if (!isPaused && rafId === null) { lastMs = 0; rafId = requestAnimationFrame(tick); } }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { isPaused = true; if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } }
      else { isPaused = false; ensureLoop(); }
    });
    window.addEventListener("resize", resize);

    function resetAll() {
      activeAnim = null; activeResolve = null; particles.length = 0; trailPoints.length = 0; pastTargets.length = 0; emitAccumPx = 0;
      archerX = 0; cameraX = -archerAnchorOffset(); cameraZoom = 1.0; targetDist = 0; displayDist = 0;
      bowDraw = 0; aimAngle = 0; releaseRecoil = 0; stringVibTime = 99; walkPhase = 0; isWalking = false;
      drawPower = 0; strainShake = 0; chargeGlow = 0; releaseRing = 0; screenKickX = 0; screenKickY = 0;
      hitStopTimer = 0; speedLineAlpha = 0; lightningArcTimer = 0; quiverCount = 4; lastCounterThreshold = 0;
      archerShowsNockedArrow = true;
      currentTarget = null; arrow.visible = false; arrow.stuck = false; arrow.vibAmp = 0; arrow.angle = 0;
      setCounter(false, 0, ""); resize(); ensureLoop();
    }

    function playShot({ tierKey, totalAfter, onRelease, onImpact }) {
      const cfg = TIER_CONFIG[tierKey] || TIER_CONFIG.practice, tH = targetPostH(tierKey), r = targetRadius(tierKey);
      const targetX = archerX + cfg.worldLen, embedX = targetX - r * 0.42;
      setJourneyProgress(totalAfter); trailPoints.length = 0; emitAccumPx = 0;
      currentTarget = { x: targetX, tier: tierKey, ringAlpha: 0, isDud: false, tilt: 0 };
      if (prefersReducedMotion()) {
        displayDist = targetDist; cameraX = embedX - width * 0.54; cameraZoom = 1.0;
        arrow.visible = true; arrow.stuck = true; arrow.vibAmp = 0; arrow.x = embedX; arrow.y = groundY() - tH; arrow.angle = 0.08;
        setCounter(true, cfg.distance, cfg.label); render(0);
        if (typeof onImpact === "function") onImpact();
        return Promise.resolve();
      }
      ensureLoop();
      return new Promise((resolve) => { activeResolve = resolve; activeAnim = { type: "flight", cfg, targetH: tH, embedX, startCamX: cameraX, tMs: 0, released: false, hit: false, onRelease, onImpact }; });
    }

    function relocateArcher() {
      setCounter(false, 0, "");
      const hasValidTarget = Boolean(currentTarget && !currentTarget.isDud);
      const destX = hasValidTarget ? currentTarget.x + 58 : archerX;
      const savedEmbedX = hasValidTarget ? currentTarget.x - targetRadius(currentTarget.tier) * 0.42 : 0;
      const moveDist = Math.abs(destX - archerX);
      // On Skip or Time's Up there is no target ahead — NEVER run in place!
      if (moveDist < 8) {
        isWalking = false; bowDraw = 0; aimAngle = 0; releaseRecoil = 0;
        drawPower = 0; strainShake = 0; chargeGlow = 0; speedLineAlpha = 0;
        currentTarget = null; archerShowsNockedArrow = true;
        arrow.visible = false; arrow.stuck = false; arrow.vibAmp = 0;
        cameraZoom = 1.0; cameraX = archerX - archerAnchorOffset();
        render(0);
        return Promise.resolve();
      }
      if (prefersReducedMotion()) {
        if (hasValidTarget && savedEmbedX) {
          pastTargets.push({ x: currentTarget.x, tier: currentTarget.tier, ringAlpha: 0, isDud: false, tilt: 0, embedX: savedEmbedX, targetH: targetPostH(currentTarget.tier), entryAng: arrow.angle || 0.22 });
          if (pastTargets.length > 8) pastTargets.shift();
        }
        archerX = destX; cameraX = archerX - archerAnchorOffset(); cameraZoom = 1.0; currentTarget = null;
        isWalking = false; bowDraw = 0; aimAngle = 0; releaseRecoil = 0; archerShowsNockedArrow = true;
        arrow.visible = false; arrow.stuck = false; render(0); return Promise.resolve();
      }
      ensureLoop();
      return new Promise((resolve) => { activeResolve = resolve; activeAnim = { type: "relocate", fromX: archerX, toX: destX, fromCamX: cameraX, fromZoom: cameraZoom, savedEmbedX, tMs: 0 }; });
    }

    function playWrongShot() {
      trailPoints.length = 0; currentTarget = { x: archerX + 225, tier: "practice", isDud: true, tilt: 0.12, ringAlpha: 0 };
      if (prefersReducedMotion()) { currentTarget = null; setCounter(false, 0, ""); render(0); return Promise.resolve(); }
      ensureLoop();
      return new Promise((resolve) => { activeResolve = resolve; activeAnim = { type: "wrong", tMs: 0, hitDud: false }; });
    }

    resetAll();
    return { resetAll, setStreak, setAvatar, setQuiver, setJourneyProgress, playShot, playWrongShot, relocateArcher, resize };
  };
})();
