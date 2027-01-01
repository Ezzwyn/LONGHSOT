/* ==========================================================================
   Longshot — 2D Horizontal Rare-Answer Archery Trivia
   Plain ES6+, zero external dependencies, 25s timer, difficulty gating,
   6 custom arrow streaks, cumulative darkening sky, NO rarer-answer spoilers,
   animated horizontal End-screen flight rows.
   ========================================================================== */

(() => {
  "use strict";

  const DEFAULT_QUESTIONS = 10;
  const MIN_QUESTIONS = 5;
  const MAX_QUESTIONS = 30;
  const DEFAULT_TIMER_SEC = 25;
  const MIN_TIMER_SEC = 10;
  const MAX_TIMER_SEC = 60;
  const STORAGE_KEY = "archery-trivia-best-v2";
  const STREAK_STORAGE_KEY = "archery-trivia-streak-v1";
  const COUNT_STORAGE_KEY = "archery-trivia-count-v1";
  const TIMER_STORAGE_KEY = "archery-trivia-timer-v1";
  const UI_MODE_STORAGE_KEY = "archery-trivia-ui-mode-v1";
  const SEEN_STORAGE_KEY = "archery-trivia-seen-v2";
  const MISS_LOG_STORAGE_KEY = "longshot-missed-log-v1";
  const AI_CACHE_STORAGE_KEY = "longshot-ai-cache-v1";
  const AVATAR_STORAGE_KEY = "archery-trivia-avatar-v1";
  const PLAYER_NAME_STORAGE_KEY = "archery-trivia-player-v1";
  const MIXED_THEME = "Mixed Range";

  const TIERS = [
    { key: "practice", label: "Yard",   distance: 10,   barPct: 6,   emoji: "🎯" },
    { key: "meadow",   label: "Field",  distance: 100,  barPct: 15,  emoji: "🟩" },
    { key: "glade",    label: "Canopy", distance: 200,  barPct: 28,  emoji: "💠" },
    { key: "ridge",    label: "Summit", distance: 300,  barPct: 44,  emoji: "🟧" },
    { key: "cloud",    label: "Orbit",  distance: 600,  barPct: 70,  emoji: "🟪" },
    { key: "horizon",  label: "Beyond", distance: 1000, barPct: 100, emoji: "⭐" },
  ];
  const TIER_MAP = new Map(TIERS.map((t, idx) => [t.key, { ...t, index: idx }]));

  const TIER_CHEERS = {
    glade:   ["Nice catch!", "Good eye!", "Solid shot!", "Right on!"],
    ridge:   ["Sharp aim!", "Great pull!", "Impressive!", "Deep thinking!"],
    cloud:   ["Rare find!", "Way out there!", "Brilliant!", "Out of the crowd!"],
    horizon: ["Legendary shot!", "Unbelievable depth!", "Master archer!", "Into the Beyond!"],
  };
  function pickCheer(tierKey) {
    const list = TIER_CHEERS[tierKey];
    if (!list || !list.length) return "";
    return list[Math.floor(Math.random() * list.length)];
  }

  const DIFFICULTIES = [
    { id: "easy",   label: "Easy",   sub: "Broad prompts" },
    { id: "medium", label: "Medium", sub: "Classic trivia" },
    { id: "hard",   label: "Hard",   sub: "Deep knowledge" },
  ];

  const STREAKS = [
    {
      id: "fire",
      name: "Phoenix",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 44 C10 44 8 31 14 22 C16 26 20 26 19 18 C25 11 26 6 24 4 C34 10 40 21 36 33 C34 40 30 44 24 44 Z" fill="#FF7B29"/>
        <path d="M24 42 C17 42 15 34 19 27 C21 29 24 27 25 21 C31 26 32 34 29 39 C28 41 26 42 24 42 Z" fill="#FFE07D"/>
      </svg>`,
    },
    {
      id: "sparkles",
      name: "Stardust",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 6 L28 19 L41 23 L28 27 L24 40 L20 27 L7 23 L20 19 Z" fill="#FFD166"/>
        <path d="M36 6 L37.8 11.2 L43 13 L37.8 14.8 L36 20 L34.2 14.8 L29 13 L34.2 11.2 Z" fill="#FFF3C4"/>
        <circle cx="13" cy="36" r="3" fill="#FFF3C4"/>
      </svg>`,
    },
    {
      id: "bubbles",
      name: "Aurora Mist",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="21" cy="27" r="13" fill="#72E5F7" fill-opacity="0.35" stroke="#4DA8DA" stroke-width="2.5"/>
        <circle cx="16.5" cy="22.5" r="3.2" fill="#FFFFFF"/>
        <circle cx="35" cy="15" r="7" fill="#9BF6FF" fill-opacity="0.45" stroke="#4DA8DA" stroke-width="2"/>
        <circle cx="33" cy="13" r="1.8" fill="#FFFFFF"/>
        <circle cx="34" cy="36" r="4.5" fill="#A8F5FF" fill-opacity="0.5" stroke="#4DA8DA" stroke-width="1.8"/>
      </svg>`,
    },
    {
      id: "lightning",
      name: "Volt",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <polygon points="28,4 11,26 23,26 19,44 37,20 25,20" fill="#68E1FD" stroke="#4C6FFF" stroke-width="2.2" stroke-linejoin="round"/>
      </svg>`,
    },
    {
      id: "void",
      name: "Eclipse",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="17" fill="#EC4899" opacity="0.35"/>
        <circle cx="24" cy="24" r="13" fill="#8B5CF6" opacity="0.72"/>
        <circle cx="24" cy="24" r="8.5" fill="#0B0617" stroke="#C084FC" stroke-width="2"/>
        <ellipse cx="24" cy="24" rx="19" ry="6" transform="rotate(-24 24 24)" fill="none" stroke="#F472B6" stroke-width="2"/>
      </svg>`,
    },
    {
      id: "frost",
      name: "Crystal",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <g stroke="#5DA9E9" stroke-width="3" stroke-linecap="round">
          <line x1="24" y1="6" x2="24" y2="42"/>
          <line x1="6" y1="24" x2="42" y2="24"/>
          <line x1="11" y1="11" x2="37" y2="37"/>
          <line x1="37" y1="11" x2="11" y2="37"/>
        </g>
        <circle cx="24" cy="24" r="5" fill="#E6FBFF" stroke="#5DA9E9" stroke-width="2"/>
      </svg>`,
    },
  ];

  const THEME_META = {
    "Sports": {
      fontClass: "font-sports",
      accent: "#F4A261",
      bg: "linear-gradient(125deg, #C84B31 0%, #E76F51 55%, #F4A261 100%)",
      bgSvg: `<svg class="theme-row-bg" viewBox="0 0 520 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-10,72 Q180,38 530,68" fill="none" stroke="rgba(255,244,218,0.28)" stroke-width="4"/>
        <path d="M-10,84 Q180,50 530,80" fill="none" stroke="rgba(255,244,218,0.2)" stroke-width="3"/>
        <circle cx="445" cy="44" r="34" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="6"/>
        <circle cx="445" cy="44" r="16" fill="rgba(255,255,255,0.12)"/>
        <polygon points="340,0 358,0 349,18" fill="rgba(255,240,200,0.22)"/>
        <polygon points="368,0 386,0 377,18" fill="rgba(255,240,200,0.22)"/>
        <polygon points="396,0 414,0 405,18" fill="rgba(255,240,200,0.22)"/>
      </svg>`,
      desc: "Athletics, Olympic games & classics",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="32" cy="24" r="11" fill="none" stroke="#FFF2D6" stroke-width="3"/>
        <circle cx="32" cy="24" r="5" fill="#FFD166"/>
        <g class="svg-anim-bounce">
          <circle cx="15" cy="24" r="9" fill="#F4A261" stroke="#1E242B" stroke-width="2"/>
          <path d="M8 21 Q15 24 22 21 M15 15 L15 33" fill="none" stroke="#1E242B" stroke-width="1.6"/>
        </g>
      </svg>`,
    },
    "Geography": {
      fontClass: "font-geography",
      accent: "#52B788",
      bg: "linear-gradient(125deg, #1B4D3E 0%, #2D6A4F 55%, #40916C 100%)",
      bgSvg: `<svg class="theme-row-bg" viewBox="0 0 520 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M260,92 Q310,42 365,60 T490,34 L525,92 Z" fill="rgba(255,255,255,0.1)"/>
        <path d="M180,82 Q260,22 340,56 T530,22" fill="none" stroke="rgba(216,243,220,0.22)" stroke-width="2"/>
        <path d="M220,92 Q300,34 390,64 T530,42" fill="none" stroke="rgba(216,243,220,0.16)" stroke-width="2"/>
        <g transform="translate(455,44)" opacity="0.24" stroke="#FFF" fill="none" stroke-width="2">
          <circle r="24"/><path d="M0,-30 L0,30 M-30,0 L30,0"/>
        </g>
      </svg>`,
      desc: "Nations, rivers, peaks & wonders",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="17" fill="#4DA8DA"/>
        <g class="svg-anim-spin">
          <path d="M14 18 Q20 12 28 16 Q32 22 26 26 Q18 28 14 22 Z" fill="#52B788"/>
          <path d="M22 30 Q30 28 36 34 Q29 40 22 36 Z" fill="#52B788"/>
        </g>
        <circle cx="24" cy="24" r="17" fill="none" stroke="#1E242B" stroke-width="2" opacity="0.45"/>
        <ellipse cx="24" cy="24" rx="17" ry="6" fill="none" stroke="#FFFFFF" stroke-width="1.2" opacity="0.5"/>
      </svg>`,
    },
    "Science": {
      fontClass: "font-science",
      accent: "#72EFDD",
      bg: "linear-gradient(125deg, #24194A 0%, #3E2C78 55%, #2B6285 100%)",
      bgSvg: `<svg class="theme-row-bg" viewBox="0 0 520 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M0,24 H520 M0,54 H520 M90,0 V90 M210,0 V90 M330,0 V90 M450,0 V90" stroke="rgba(114,239,221,0.12)" stroke-width="1"/>
        <polygon points="415,18 438,31 438,57 415,70 392,57 392,31" fill="none" stroke="rgba(114,239,221,0.28)" stroke-width="2"/>
        <polygon points="462,4 485,17 485,43 462,56 439,43 439,17" fill="none" stroke="rgba(199,177,250,0.24)" stroke-width="2"/>
        <circle cx="348" cy="24" r="4" fill="rgba(255,209,102,0.55)"/>
        <circle cx="372" cy="64" r="3" fill="rgba(114,239,221,0.6)"/>
      </svg>`,
      desc: "Elements, space, body & physics",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="5" fill="#72EFDD" class="svg-anim-pulse"/>
        <g class="svg-anim-orbit">
          <ellipse cx="24" cy="24" rx="18" ry="7" fill="none" stroke="#C7B1FA" stroke-width="2.2"/>
          <circle cx="42" cy="24" r="3" fill="#FFD166"/>
        </g>
        <g class="svg-anim-orbit-rev">
          <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)" fill="none" stroke="#72EFDD" stroke-width="2.2"/>
          <circle cx="15" cy="8.5" r="3" fill="#FFF3B0"/>
        </g>
      </svg>`,
    },
    "General Knowledge": {
      fontClass: "font-gk",
      accent: "#FFD166",
      bg: "linear-gradient(125deg, #6B4200 0%, #A96B08 55%, #D49424 100%)",
      bgSvg: `<svg class="theme-row-bg" viewBox="0 0 520 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M350,82 Q400,56 445,76 Q490,56 520,76 L520,92 L350,92 Z" fill="rgba(255,244,210,0.18)"/>
        <polygon points="410,14 414,24 424,28 414,32 410,42 406,32 396,28 406,24" fill="rgba(255,246,200,0.34)"/>
        <polygon points="468,26 471,33 478,36 471,39 468,46 465,39 458,36 465,33" fill="rgba(255,246,200,0.28)"/>
        <circle cx="366" cy="26" r="3" fill="rgba(255,250,220,0.4)"/>
        <circle cx="496" cy="18" r="2.5" fill="rgba(255,250,220,0.35)"/>
      </svg>`,
      desc: "Culture, food, music, art & lore",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <g class="svg-anim-pulse">
          <path d="M24 6 L24 10 M11 11 L14 14 M37 11 L34 14 M7 24 L11 24 M37 24 L41 24" stroke="#FFF3B0" stroke-width="2.4" stroke-linecap="round"/>
        </g>
        <path d="M16 24 A8 8 0 1 1 32 24 C32 29 29 31 28 35 L20 35 C19 31 16 29 16 24 Z" fill="#FFE07D" stroke="#7A4F00" stroke-width="2"/>
        <rect x="20" y="36" width="8" height="4" rx="2" fill="#475569"/>
      </svg>`,
    },
    "Politics": {
      fontClass: "font-politics",
      accent: "#E9C46A",
      bg: "linear-gradient(125deg, #1E2746 0%, #313E6B 55%, #4A4E82 100%)",
      bgSvg: `<svg class="theme-row-bg" viewBox="0 0 520 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect x="382" y="34" width="12" height="58" fill="rgba(255,255,255,0.12)"/>
        <rect x="410" y="34" width="12" height="58" fill="rgba(255,255,255,0.12)"/>
        <rect x="438" y="34" width="12" height="58" fill="rgba(255,255,255,0.12)"/>
        <rect x="466" y="34" width="12" height="58" fill="rgba(255,255,255,0.12)"/>
        <polygon points="366,34 430,8 494,34" fill="rgba(233,196,106,0.22)"/>
        <rect x="366" y="80" width="128" height="10" fill="rgba(233,196,106,0.18)"/>
      </svg>`,
      desc: "Treaties, systems, nations & law",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="22" y="12" width="4" height="28" rx="1.5" fill="#E2E8F0"/>
        <rect x="14" y="38" width="20" height="4" rx="2" fill="#E2E8F0"/>
        <g class="svg-anim-sway">
          <line x1="9" y1="15" x2="39" y2="15" stroke="#FFD166" stroke-width="3" stroke-linecap="round"/>
          <path d="M9 15 L5 26 Q9 31 13 26 Z" fill="#FFE07D"/>
          <path d="M39 15 L35 26 Q39 31 43 26 Z" fill="#FFE07D"/>
        </g>
        <circle cx="24" cy="12" r="3.5" fill="#FFD166"/>
      </svg>`,
    },
    "Wildlife": {
      fontClass: "font-wildlife",
      accent: "#72EFDD",
      bg: "linear-gradient(125deg, #163A32 0%, #245B4D 55%, #377D65 100%)",
      bgSvg: `<svg class="theme-row-bg" viewBox="0 0 520 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <polygon points="365,90 385,26 405,90" fill="rgba(255,255,255,0.12)"/>
        <polygon points="402,90 430,10 458,90" fill="rgba(255,255,255,0.15)"/>
        <polygon points="452,90 478,24 504,90" fill="rgba(255,255,255,0.11)"/>
        <circle cx="342" cy="24" r="3" fill="rgba(255,244,180,0.45)"/>
        <circle cx="468" cy="18" r="2.5" fill="rgba(114,239,221,0.5)"/>
      </svg>`,
      desc: "Wild beasts, birds, reefs & rare life",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <g class="svg-anim-flap">
          <path d="M8 26 Q16 14 24 24 Q32 14 40 26 Q32 22 24 28 Q16 22 8 26 Z" fill="#86EFAC"/>
        </g>
        <circle cx="24" cy="24" r="5" fill="#1F5E48"/>
        <circle cx="24" cy="22" r="1.4" fill="#FFF8E8"/>
        <path d="M18 36 Q24 31 30 36" fill="none" stroke="#B7E4C7" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`,
    },
    "Mixed Range": {
      fontClass: "font-mixed",
      accent: "#FFD166",
      bg: "linear-gradient(125deg, #4C1D95 0%, #9D174D 52%, #0F766E 100%)",
      bgSvg: `<svg class="theme-row-bg" viewBox="0 0 520 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <polygon points="390,90 432,0 474,90" fill="rgba(255,255,255,0.1)"/>
        <polygon points="445,90 490,10 535,90" fill="rgba(114,239,221,0.12)"/>
        <circle cx="350" cy="28" r="4" fill="rgba(255,209,102,0.55)"/>
        <circle cx="420" cy="22" r="3" fill="rgba(114,239,221,0.65)"/>
        <circle cx="485" cy="34" r="4.5" fill="rgba(244,114,182,0.55)"/>
      </svg>`,
      desc: "Random mix across all 6 themes",
      svg: `<svg viewBox="0 0 48 48" aria-hidden="true">
        <g class="svg-anim-spin">
          <polygon points="24,4 29,19 44,24 29,29 24,44 19,29 4,24 19,19" fill="#EC4899" opacity="0.9"/>
          <polygon points="24,10 27,21 38,24 27,27 24,38 21,27 10,24 21,21" fill="#72EFDD"/>
        </g>
        <circle cx="24" cy="24" r="4" fill="#FFF8E8"/>
      </svg>`,
    },
  };

  const SKY_STAGES = [
    { min: 0,    label: "Morning Mist",    rank: "Morning Mist Archer",        meta: "#C1E2E3" },
    { min: 2000, label: "Sunlit Meadow",   rank: "Sunlit Meadow Marksman",     meta: "#88C6DE" },
    { min: 4000, label: "Golden Ridge",    rank: "Golden Ridge Sharpshooter",  meta: "#E88E56" },
    { min: 6000, label: "Lavender Dusk",   rank: "Lavender Dusk Fletcher",     meta: "#41306C" },
    { min: 8000, label: "Midnight Aurora", rank: "Aurora Horizon Legend",      meta: "#0E122A" },
  ];

  // State
  const state = {
    themes: [],
    manifest: null,
    themeFiles: new Map(),      // themeName -> relative JSON path
    themeCounts: new Map(),     // themeName -> declared question count
    questionsByTheme: new Map(),
    allQuestions: [],
    selectedStreak: "fire",
    selectedAvatar: "ranger",
    playerName: "Archer",
    questionCount: DEFAULT_QUESTIONS,
    timerSec: DEFAULT_TIMER_SEC,
    uiMode: "light",
    seenByTheme: {},            // { [themeName]: [permanentId, ...] }
    aiCache: {},                // { "qId::normAns": verdict }
    aiAvailable: null,          // null=unknown, true/false after probe
    aiFirst: false,             // Offline-First + AI Rescue Mode for every unlisted answer!
    aiPauseStartedMs: 0,
    aiPausedTotalMs: 0,
    liteQuestions: null,        // Compact 125 KB index for ALL 686 questions
    liteById: new Map(),
    liteByTheme: new Map(),
    mpActive: false,
    mpAiMode: "ai-first",
    mpClockOffsetMs: 0,
    mpRoundStartsAt: 0,
    mpRoundEndsAt: 0,
    mpHasSubmittedCurrent: false,
    mpSyncRaf: null,
    timerPausedForAi: false,
    pendingResetThemes: null,
    selectedTheme: null,      // Must pick theme before difficulty appears
    selectedDifficulty: null, // Must pick difficulty before Start enables
    roundQuestions: [],
    currentIndex: 0,
    totalDistance: 0,
    roundLog: [],
    awaitingNext: false,
    isAnimatingShot: false,
    isAdvancingTimeout: false,
    isCheckingAi: false,
    bestScores: {},
    engine: null,
    pendingSuggestion: null, // { rawInput, form, match }

    // 25s timer state
    timerActive: false,
    timerRemainingMs: DEFAULT_TIMER_SEC * 1000,
    timerLastTickMs: 0,
    timerRaf: null,
  };

  // DOM
  const els = {
    themeMeta: document.getElementById("theme-color-meta"),
    btnUiMode: document.getElementById("btn-ui-mode"),
    uiModeIcon: document.getElementById("ui-mode-icon"),
    btnSoundToggle: document.getElementById("btn-sound-toggle"),
    soundToggleIcon: document.getElementById("sound-toggle-icon"),
    btnMusicToggle: document.getElementById("btn-music-toggle"),
    musicToggleIcon: document.getElementById("music-toggle-icon"),
    sliderMusicVol: document.getElementById("slider-music-vol"),
    sliderSfxVol: document.getElementById("slider-sfx-vol"),
    ruleTimerPill: document.getElementById("rule-timer-pill"),
    timerSlider: document.getElementById("timer-slider"),
    timerSettingValue: document.getElementById("timer-setting-value"),
    btnTimerDec: document.getElementById("btn-timer-dec"),
    btnTimerInc: document.getElementById("btn-timer-inc"),
    timerPresetPills: Array.from(document.querySelectorAll(".timer-preset-pill")),
    rangeCanvas: document.getElementById("range-canvas"),
    flightCounter: document.getElementById("flight-counter"),
    flightCounterTier: document.getElementById("flight-counter-tier"),
    flightCounterValue: document.getElementById("flight-counter-value"),
    timeoutToast: document.getElementById("timeout-toast"),

    screenLoading: document.getElementById("screen-loading"),
    loadingText: document.getElementById("loading-text"),
    loadError: document.getElementById("load-error"),
    loadErrorMsg: document.getElementById("load-error-msg"),
    btnRetryLoad: document.getElementById("btn-retry-load"),

    btnOpenAvatars: document.getElementById("btn-open-avatars"),
    profileAvatarThumb: document.getElementById("profile-avatar-thumb"),
    profileNameLabel: document.getElementById("profile-name-label"),
    profileAvatarSub: document.getElementById("profile-avatar-sub"),
    endAvatarThumb: document.getElementById("end-avatar-thumb"),
    endPlayerName: document.getElementById("end-player-name"),
    avatarModal: document.getElementById("avatar-modal"),
    btnCloseAvatars: document.getElementById("btn-close-avatars"),
    btnSaveAvatar: document.getElementById("btn-save-avatar"),
    playerNameInput: document.getElementById("player-name-input"),
    avatarGrid: document.getElementById("avatar-grid"),
    avatarSelectedLabel: document.getElementById("avatar-selected-label"),
    btnExportMisses: document.getElementById("btn-export-misses"),
    btnExportLearned: document.getElementById("btn-export-learned"),
    resetPoolModal: document.getElementById("reset-pool-modal"),
    resetPoolTitle: document.getElementById("reset-pool-title"),
    resetPoolMsg: document.getElementById("reset-pool-msg"),
    btnResetCancel: document.getElementById("btn-reset-cancel"),
    btnResetConfirm: document.getElementById("btn-reset-confirm"),

    screenStart: document.getElementById("screen-start"),
    streakGrid: document.getElementById("streak-grid"),
    countSlider: document.getElementById("count-slider"),
    countValue: document.getElementById("count-value"),
    btnCountDec: document.getElementById("btn-count-dec"),
    btnCountInc: document.getElementById("btn-count-inc"),
    presetPills: Array.from(document.querySelectorAll(".preset-pill")),
    btnOpenThemes: document.getElementById("btn-open-themes"),
    themeTriggerIcon: document.getElementById("theme-trigger-icon"),
    themeTriggerName: document.getElementById("theme-trigger-name"),
    themeTriggerSub: document.getElementById("theme-trigger-sub"),
    themeModal: document.getElementById("theme-modal"),
    btnCloseThemes: document.getElementById("btn-close-themes"),
    themeModalList: document.getElementById("theme-modal-list"),
    difficultyFieldset: document.getElementById("difficulty-fieldset"),
    difficultyGrid: document.getElementById("difficulty-grid"),
    startPromptHint: document.getElementById("start-prompt-hint"),
    btnStart: document.getElementById("btn-start"),

    screenPlay: document.getElementById("screen-play"),
    btnQuitHome: document.getElementById("btn-quit-home"),
    hudTheme: document.getElementById("hud-theme"),
    hudProgress: document.getElementById("hud-progress"),
    hudStageName: document.getElementById("hud-stage-name"),
    hudScoreValue: document.getElementById("hud-score-value"),

    questionBox: document.getElementById("question-box"),
    promptBadge: document.getElementById("prompt-badge"),
    promptDiffBadge: document.getElementById("prompt-diff-badge"),
    timerBadge: document.getElementById("timer-badge"),
    timerText: document.getElementById("timer-text"),
    timerFill: document.getElementById("timer-fill"),
    questionText: document.getElementById("question-text"),
    answerForm: document.getElementById("answer-form"),
    answerInput: document.getElementById("answer-input"),
    btnShoot: document.getElementById("btn-shoot"),
    btnSkip: document.getElementById("btn-skip"),
    suggestionBox: document.getElementById("suggestion-box"),
    btnSuggestion: document.getElementById("btn-suggestion"),
    btnSuggestionDismiss: document.getElementById("btn-suggestion-dismiss"),
    feedbackMsg: document.getElementById("feedback-msg"),

    resultPanel: document.getElementById("result-panel"),
    resultTierBadge: document.getElementById("result-tier-badge"),
    resultDistance: document.getElementById("result-distance"),
    resultMatched: document.getElementById("result-matched"),
    btnNext: document.getElementById("btn-next"),
    btnNextLabel: document.getElementById("btn-next-label"),

    meterFill: document.getElementById("meter-fill"),
    meterReadout: document.getElementById("meter-readout"),
    distanceProgressbar: document.getElementById("distance-progressbar"),

    screenEnd: document.getElementById("screen-end"),
    endThemePill: document.getElementById("end-theme-pill"),
    endNewBest: document.getElementById("end-new-best"),
    endTotal: document.getElementById("end-total"),
    endTotalMax: document.getElementById("end-total-max"),
    endRank: document.getElementById("end-rank"),
    endBestNote: document.getElementById("end-best-note"),
    bestShotAnswer: document.getElementById("best-shot-answer"),
    bestShotDetail: document.getElementById("best-shot-detail"),
    weakShotAnswer: document.getElementById("weak-shot-answer"),
    weakShotDetail: document.getElementById("weak-shot-detail"),
    shotLogList: document.getElementById("shot-log-list"),
    btnPlayAgain: document.getElementById("btn-play-again"),
    btnChangeTheme: document.getElementById("btn-change-theme"),
    btnShare: document.getElementById("btn-share"),
    btnShareLabel: document.getElementById("btn-share-label"),
    shareStatus: document.getElementById("share-status"),

    shareModal: document.getElementById("share-modal"),
    btnCloseShare: document.getElementById("btn-close-share"),
    sharePosterCanvas: document.getElementById("share-poster-canvas"),
    btnScreenshot: document.getElementById("btn-screenshot"),
    btnCopyShare: document.getElementById("btn-copy-share"),
    btnCopyShareLabel: document.getElementById("btn-copy-share-label"),
    btnShareWhatsapp: document.getElementById("btn-share-whatsapp"),
    btnShareInstagram: document.getElementById("btn-share-instagram"),
    btnShareGmail: document.getElementById("btn-share-gmail"),
    shareModalStatus: document.getElementById("share-modal-status"),
  };

  /* ------------------------------------------------------------------
     Utilities (matching unchanged!)
  ------------------------------------------------------------------ */
  function normalizeText(raw) {
    if (typeof raw !== "string") return "";
    return raw
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ß/g, "ss")
      .replace(/[øö]/g, "o")
      .replace(/ł/g, "l")
      .replace(/æ/g, "ae")
      .replace(/œ/g, "oe")
      .replace(/đ/g, "d")
      .replace(/&/g, "and")
      .replace(/c\+\+/g, "cplusplus")
      .replace(/c#/g, "csharp")
      .replace(/[^a-z0-9]/g, "");
  }

  function formatMeters(num) { return `${num.toLocaleString("en-US")} m`; }
  function capitalize(str) { return str ? str[0].toUpperCase() + str.slice(1) : ""; }
  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function shuffle(array) {
    const arr = array.slice();
    const hasCrypto = typeof window !== "undefined" && window.crypto && window.crypto.getRandomValues;
    for (let i = arr.length - 1; i > 0; i -= 1) {
      let j;
      if (hasCrypto) {
        const buf = new Uint32Array(1);
        window.crypto.getRandomValues(buf);
        j = buf[0] % (i + 1);
      } else {
        j = Math.floor(Math.random() * (i + 1));
      }
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function scoreKey(theme, diff, count = state.questionCount) { return `${theme}__${diff}__${count}`; }

  function loadBestScores() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch { return {}; }
  }

  function saveBestScores() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.bestScores)); } catch { /* ignore */ }
  }

  function loadQuestionCount() {
    try {
      const saved = Number(window.localStorage.getItem(COUNT_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= MIN_QUESTIONS && saved <= MAX_QUESTIONS) return Math.round(saved);
    } catch { /* ignore */ }
    return DEFAULT_QUESTIONS;
  }

  function saveQuestionCount(val) {
    try { window.localStorage.setItem(COUNT_STORAGE_KEY, String(val)); } catch { /* ignore */ }
  }

  function setQuestionCount(rawVal) {
    const val = Math.max(MIN_QUESTIONS, Math.min(MAX_QUESTIONS, Math.round(Number(rawVal) || DEFAULT_QUESTIONS)));
    state.questionCount = val;
    if (els.countSlider) els.countSlider.value = String(val);
    if (els.countValue) els.countValue.textContent = String(val);
    if (els.presetPills) {
      els.presetPills.forEach((btn) => {
        btn.classList.toggle("is-active", Number(btn.dataset.count) === val);
      });
    }
    saveQuestionCount(val);
  }

  function loadSelectedStreak() {
    try {
      const saved = window.localStorage.getItem(STREAK_STORAGE_KEY);
      if (saved && STREAKS.some((s) => s.id === saved)) return saved;
    } catch { /* ignore */ }
    return STREAKS[0].id;
  }

  function saveSelectedStreak(id) {
    try { window.localStorage.setItem(STREAK_STORAGE_KEY, id); } catch { /* ignore */ }
  }

  function getBestForTheme(theme) {
    let best = null;
    for (const d of DIFFICULTIES) {
      const v = state.bestScores[scoreKey(theme, d.id, state.questionCount)];
      if (typeof v === "number" && (best === null || v > best)) best = v;
    }
    return best;
  }

  function getSkyStage(distance) {
    const stages = window.LONGSHOT_STAGES;
    if (Array.isArray(stages) && stages.length) {
      let chosen = stages[0];
      for (const s of stages) {
        if (distance >= s.dist) chosen = s;
      }
      const themeBucket = distance >= 1440 ? 4
        : distance >= 1200 ? 2
        : distance >= 840 ? 4
        : distance >= 720 ? 3
        : distance >= 360 ? 1
        : 0;
      const metaHex = `rgb(${chosen.top[0]}, ${chosen.top[1]}, ${chosen.top[2]})`;
      return { min: chosen.dist, label: chosen.label, rank: `${chosen.label} Archer`, meta: metaHex, index: themeBucket };
    }
    let chosen = SKY_STAGES[0];
    SKY_STAGES.forEach((stage, idx) => {
      if (distance >= stage.min) chosen = { ...stage, index: idx };
    });
    return chosen;
  }

  function applySkyStage(distance) {
    const stage = getSkyStage(distance);
    document.body.dataset.stage = String(stage.index);
    els.hudStageName.textContent = stage.label;
    if (els.themeMeta) els.themeMeta.setAttribute("content", stage.meta);
    if (state.engine) state.engine.setJourneyProgress(distance);
    return stage;
  }

  function applyStreak(id) {
    state.selectedStreak = id;
    document.body.dataset.streak = id;
    if (state.engine) state.engine.setStreak(id);
  }

  function loadSelectedAvatar() {
    try {
      const saved = window.localStorage.getItem(AVATAR_STORAGE_KEY);
      if (saved && window.LONGSHOT_AVATARS && window.LONGSHOT_AVATARS.AVATARS.some((a) => a.id === saved)) return saved;
    } catch { /* ignore */ }
    return "ranger";
  }

  function loadPlayerName() {
    try {
      const saved = window.localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
      if (saved && saved.trim()) return saved.trim().slice(0, 18);
    } catch { /* ignore */ }
    return "Archer";
  }

  function savePlayerName(raw) {
    const clean = (raw || "").trim().slice(0, 18) || "Archer";
    state.playerName = clean;
    try { window.localStorage.setItem(PLAYER_NAME_STORAGE_KEY, clean); } catch { /* ignore */ }
    renderProfileUi();
  }

  function applyAvatar(id) {
    const api = window.LONGSHOT_AVATARS;
    const valid = api ? api.getAvatar(id).id : "ranger";
    state.selectedAvatar = valid;
    try { window.localStorage.setItem(AVATAR_STORAGE_KEY, valid); } catch { /* ignore */ }
    if (state.engine && state.engine.setAvatar) state.engine.setAvatar(valid);
    renderProfileUi();
  }

  function renderProfileUi() {
    const api = window.LONGSHOT_AVATARS;
    if (!api) return;
    const av = api.getAvatar(state.selectedAvatar);
    const svg = api.renderAvatarSvg(av.id);
    if (els.profileAvatarThumb) els.profileAvatarThumb.innerHTML = svg;
    if (els.profileNameLabel) els.profileNameLabel.textContent = state.playerName;
    if (els.profileAvatarSub) els.profileAvatarSub.textContent = `${av.name} · Change`;
    if (els.endAvatarThumb) els.endAvatarThumb.innerHTML = svg;
    if (els.endPlayerName) els.endPlayerName.textContent = state.playerName;
    if (els.avatarSelectedLabel) els.avatarSelectedLabel.textContent = av.name;
  }

  function renderAvatarGrid() {
    const api = window.LONGSHOT_AVATARS;
    if (!api || !els.avatarGrid) return;
    els.avatarGrid.innerHTML = "";
    for (const av of api.AVATARS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `avatar-tile${av.id === state.selectedAvatar ? " is-active" : ""}`;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(av.id === state.selectedAvatar));
      btn.title = av.name;

      const img = document.createElement("span");
      img.className = "avatar-tile-img";
      img.innerHTML = api.renderAvatarSvg(av.id);

      const label = document.createElement("span");
      label.className = "avatar-tile-name";
      label.textContent = av.name.split(" ").pop();

      btn.appendChild(img);
      btn.appendChild(label);
      btn.addEventListener("click", () => {
        applyAvatar(av.id);
        renderAvatarGrid();
      });
      els.avatarGrid.appendChild(btn);
    }
  }

  function openAvatarModal() {
    if (els.playerNameInput) els.playerNameInput.value = state.playerName === "Archer" ? "" : state.playerName;
    renderAvatarGrid();
    els.avatarModal.classList.remove("hidden");
  }

  function closeAvatarModal() {
    if (els.playerNameInput) savePlayerName(els.playerNameInput.value);
    els.avatarModal.classList.add("hidden");
    if (els.btnOpenAvatars) els.btnOpenAvatars.focus();
  }

  function loadTimerSec() {
    try {
      const saved = Number(window.localStorage.getItem(TIMER_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= MIN_TIMER_SEC && saved <= MAX_TIMER_SEC) return Math.round(saved);
    } catch { /* ignore */ }
    return DEFAULT_TIMER_SEC;
  }

  function setTimerSec(rawVal) {
    const val = Math.max(MIN_TIMER_SEC, Math.min(MAX_TIMER_SEC, Math.round(Number(rawVal) || DEFAULT_TIMER_SEC)));
    state.timerSec = val;
    if (els.timerSlider) els.timerSlider.value = String(val);
    if (els.timerSettingValue) els.timerSettingValue.textContent = `${val}s`;
    if (els.ruleTimerPill) els.ruleTimerPill.textContent = `${val} s`;
    if (els.timerPresetPills) {
      els.timerPresetPills.forEach((b) => b.classList.toggle("is-active", Number(b.dataset.timer) === val));
    }
    try { window.localStorage.setItem(TIMER_STORAGE_KEY, String(val)); } catch { /* ignore */ }
  }

  function loadUiMode() {
    try {
      const saved = window.localStorage.getItem(UI_MODE_STORAGE_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch { /* ignore */ }
    return "light";
  }

  function applyUiMode(mode) {
    state.uiMode = mode === "dark" ? "dark" : "light";
    document.body.dataset.ui = state.uiMode;
    if (els.uiModeIcon) els.uiModeIcon.textContent = state.uiMode === "dark" ? "☀️" : "🌙";
    try { window.localStorage.setItem(UI_MODE_STORAGE_KEY, state.uiMode); } catch { /* ignore */ }
  }

  function loadSeenByTheme() {
    try {
      const saved = window.localStorage.getItem(SEEN_STORAGE_KEY);
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch { return {}; }
  }

  function saveSeenByTheme() {
    try { window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(state.seenByTheme)); } catch { /* ignore */ }
  }

  function getSeenSetForTheme(theme) {
    const arr = state.seenByTheme[theme];
    return Array.isArray(arr) ? new Set(arr) : new Set();
  }

  function loadAiCache() {
    try {
      const saved = window.localStorage.getItem(AI_CACHE_STORAGE_KEY);
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch { return {}; }
  }

  function saveAiCache() {
    try { window.localStorage.setItem(AI_CACHE_STORAGE_KEY, JSON.stringify(state.aiCache)); } catch { /* ignore */ }
  }

  function loadMissLog() {
    try {
      const saved = window.localStorage.getItem(MISS_LOG_STORAGE_KEY);
      if (!saved) return [];
      const arr = JSON.parse(saved);
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function logMissedAnswer(question, rawInput) {
    const norm = normalizeText(rawInput);
    if (!norm) return;
    const log = loadMissLog();
    const existing = log.find((e) => e.questionId === question.id && e.normalized === norm);
    const now = new Date().toISOString();
    if (existing) {
      existing.count = (existing.count || 1) + 1;
      existing.lastSeen = now;
    } else {
      log.push({
        questionId: question.id,
        theme: question.theme,
        prompt: question.prompt,
        answer: rawInput.trim().slice(0, 80),
        normalized: norm,
        count: 1,
        lastSeen: now,
      });
      if (log.length > 500) log.shift();
    }
    try { window.localStorage.setItem(MISS_LOG_STORAGE_KEY, JSON.stringify(log)); } catch { /* ignore */ }
  }

  function exportMissLog() {
    const log = loadMissLog();
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), count: log.length, misses: log }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "longshot-misses.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return log;
  }

  window.longshotExportMisses = exportMissLog;

  function exportLearnedAnswers() {
    const entries = Object.entries(state.aiCache || {})
      .filter(([, v]) => v && v.accepted === true && v.canonicalName)
      .map(([key, v]) => {
        const [questionId, norm] = key.split("::");
        return {
          questionId,
          normalized: norm,
          answer: v.canonicalName,
          tier: (v.tier && TIER_MAP.has(v.tier)) ? v.tier : "ridge",
          distance: TIER_MAP.get((v.tier && TIER_MAP.has(v.tier)) ? v.tier : "ridge").distance,
          reason: v.reason || "",
          learnedAt: v.learnedAt || null,
        };
      });
    // Deduplicate by questionId + canonical answer
    const seen = new Set();
    const unique = [];
    for (const e of entries) {
      const k = `${e.questionId}::${normalizeText(e.answer)}`;
      if (!seen.has(k)) { seen.add(k); unique.push(e); }
    }
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), count: unique.length, learned: unique }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "longshot-learned.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    return unique;
  }

  window.longshotExportLearned = exportLearnedAnswers;

  function showScreen(target) {
    els.screenLoading.classList.add("hidden");
    els.screenStart.classList.add("hidden");
    els.screenPlay.classList.add("hidden");
    els.screenEnd.classList.add("hidden");
    target.classList.remove("hidden");
    document.body.classList.toggle("in-play-screen", target === els.screenPlay);
  }

  /* ------------------------------------------------------------------
     Fuzzy Typo Matcher (auto-fix 1-edit typos + "Did you mean...?")
  ------------------------------------------------------------------ */
  function damerauLevenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i += 1) dp[i][0] = i;
    for (let j = 0; j <= n; j += 1) dp[0][j] = j;

    for (let i = 1; i <= m; i += 1) {
      for (let j = 1; j <= n; j += 1) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
        }
      }
    }
    return dp[m][n];
  }

  function cleanDisplayForm(form) {
    return form ? form[0].toUpperCase() + form.slice(1) : "";
  }

  function findTypoMatch(rawInput, question) {
    const norm = normalizeText(rawInput);
    if (norm.length < 3) return null;

    const rawWords = rawInput.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const candidates = [];

    for (const item of question.searchForms) {
      const targetNorm = item.norm;
      if (Math.abs(targetNorm.length - norm.length) > Math.max(3, Math.floor(targetNorm.length * 0.35))) continue;

      const dist = damerauLevenshtein(norm, targetNorm);
      const maxLen = Math.max(norm.length, targetNorm.length);
      const sim = 1 - dist / maxLen;

      // Also check word-aligned bonus (so "kooler whale" strongly matches "killer whale"!)
      let wordBonus = 0;
      const tWords = item.label.toLowerCase().split(/\s+/).filter(Boolean);
      if (rawWords.length > 1 && rawWords.length === tWords.length) {
        let exactOrNear = 0;
        for (let k = 0; k < rawWords.length; k += 1) {
          const w1 = normalizeText(rawWords[k]);
          const w2 = normalizeText(tWords[k]);
          if (w1 === w2) exactOrNear += 1;
          else if (damerauLevenshtein(w1, w2) <= 2 && Math.max(w1.length, w2.length) >= 4) exactOrNear += 0.65;
        }
        wordBonus = (exactOrNear / rawWords.length) * 0.14;
      }

      const score = sim + wordBonus;
      if (score >= 0.66) {
        candidates.push({ ...item, dist, sim, score });
      }
    }

    if (!candidates.length) return null;
    candidates.sort((a, b) => (a.dist - b.dist) || (b.score - a.score));
    const best = candidates[0];

    // Strict safety rule: never auto-rewrite a word into a different real answer!
    // Block auto-fix if short (<5), distance > 1, OR any other distinct answer is within distance <= 2.
    const competingClose = candidates.find((c) => c.match.display !== best.match.display && c.dist <= 2);
    const isSimpleAutoFix = best.dist === 1 && norm.length >= 5 && !competingClose;

    return {
      best,
      autoFix: isSimpleAutoFix,
    };
  }

  /* ------------------------------------------------------------------
     Question Loading & Indexing (Per-theme lazy loading + shortcuts!)
  ------------------------------------------------------------------ */
  function indexQuestion(rawQ, theme) {
    const lookup = new Map();
    const searchForms = [];
    const byTier = {};
    const primaryMatchByNorm = new Map();

    for (const tier of TIERS) {
      const entries = (rawQ.tiers && Array.isArray(rawQ.tiers[tier.key])) ? rawQ.tiers[tier.key] : [];
      byTier[tier.key] = [];

      for (const entry of entries) {
        const display = typeof entry === "string" ? entry : entry.answer;
        const aliases = typeof entry === "object" && Array.isArray(entry.aliases) ? entry.aliases : [];
        if (!display) continue;
        byTier[tier.key].push(display);
        const matchObj = { display, tier: tier.key, distance: tier.distance };
        const dispKey = normalizeText(display);
        if (dispKey) primaryMatchByNorm.set(dispKey, matchObj);
        for (const form of [display, ...aliases]) {
          const key = normalizeText(form);
          if (key && !lookup.has(key)) {
            lookup.set(key, matchObj);
            searchForms.push({
              norm: key,
              label: cleanDisplayForm(form),
              match: matchObj,
            });
          }
        }
      }
    }

    // Per-question shorthand shortcuts ONLY (never leaked across other questions!)
    const shortcuts = new Map();
    if (rawQ.shortcuts && typeof rawQ.shortcuts === "object") {
      for (const [shortKey, targetDisplay] of Object.entries(rawQ.shortcuts)) {
        const sk = normalizeText(shortKey);
        const tk = normalizeText(String(targetDisplay));
        const targetMatch = primaryMatchByNorm.get(tk);
        if (sk && targetMatch && !lookup.has(sk)) {
          shortcuts.set(sk, targetMatch);
        }
      }
    }

    return {
      id: rawQ.id,
      theme,
      difficulty: rawQ.difficulty || "medium",
      prompt: rawQ.prompt,
      condition: rawQ.condition || "",
      source: rawQ.source || "",
      byTier,
      lookup,
      shortcuts,
      searchForms,
    };
  }

  async function ensureLiteLoaded() {
    if (state.liteQuestions) return state.liteQuestions;
    const res = await fetch("./data/questions-lite.json", { cache: "default" });
    if (!res.ok) throw new Error(`HTTP ${res.status} loading questions-lite.json`);
    const data = await res.json();
    const list = Array.isArray(data.questions) ? data.questions : [];
    state.liteById.clear();
    state.liteByTheme.clear();
    state.liteQuestions = list.map((raw) => {
      const q = {
        id: raw.id,
        theme: raw.theme,
        difficulty: raw.difficulty || "medium",
        prompt: raw.prompt,
        condition: raw.condition || "",
        source: "ai-first",
        isLite: true,
        byTier: {},
        lookup: new Map(),
        shortcuts: new Map(),
        searchForms: [],
      };
      state.liteById.set(q.id, q);
      if (!state.liteByTheme.has(q.theme)) state.liteByTheme.set(q.theme, []);
      state.liteByTheme.get(q.theme).push(q);
      return q;
    });
    return state.liteQuestions;
  }

  async function ensureThemeLoaded(theme) {
    if (theme === MIXED_THEME) {
      await Promise.all(state.themes.map((t) => ensureThemeLoaded(t)));
      state.allQuestions = [];
      for (const t of state.themes) {
        state.allQuestions.push(...(state.questionsByTheme.get(t) || []));
      }
      return state.allQuestions;
    }
    if (state.questionsByTheme.has(theme)) return state.questionsByTheme.get(theme);
    const file = state.themeFiles.get(theme);
    if (!file) return [];
    const res = await fetch(`./${file}`, { cache: "default" });
    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${file}`);
    const data = await res.json();
    const list = Array.isArray(data.questions) ? data.questions : [];
    const indexed = list.map((q) => indexQuestion(q, theme));
    state.questionsByTheme.set(theme, indexed);
    return indexed;
  }

  async function ensureOfflineDataForQuestion(q) {
    if (!q || !q.isLite) return q;
    try {
      const fullList = await ensureThemeLoaded(q.theme);
      const found = fullList.find((x) => x.id === q.id);
      if (found) {
        state.roundQuestions[state.currentIndex] = found;
        return found;
      }
    } catch { /* ignore if offline load fails */ }
    return q;
  }

  async function loadQuestions() {
    els.loadError.classList.add("hidden");
    els.loadingText.classList.remove("hidden");
    showScreen(els.screenLoading);

    try {
      const res = await fetch("./data/manifest.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const manifest = await res.json();
      if (!manifest || !Array.isArray(manifest.themes)) {
        throw new Error("Invalid data/manifest.json format");
      }

      state.manifest = manifest;
      state.themes = [];
      state.themeFiles.clear();
      state.themeCounts.clear();
      state.questionsByTheme.clear();
      state.allQuestions = [];

      for (const entry of manifest.themes) {
        state.themes.push(entry.theme);
        state.themeFiles.set(entry.theme, entry.file);
        state.themeCounts.set(entry.theme, entry.count || 0);
      }

      if (window.createLongshot2D && !state.engine) {
        state.engine = window.createLongshot2D({
          canvas: els.rangeCanvas,
          counterWrap: els.flightCounter,
          counterTier: els.flightCounterTier,
          counterValue: els.flightCounterValue,
        });
        state.engine.setStreak(state.selectedStreak);
        if (state.engine.setAvatar) state.engine.setAvatar(state.selectedAvatar);
      }

      renderProfileUi();
      renderStreakSelector();
      renderThemeSelector();
      renderDifficultySelector();
      updateStartGate();
      applySkyStage(0);
      showScreen(els.screenStart);
      // Warm up tiny 125 KB question index in the background so solo & rooms start instantly!
      ensureLiteLoaded().catch(() => {});
    } catch (err) {
      els.loadingText.classList.add("hidden");
      els.loadErrorMsg.textContent = `Could not load data/manifest.json (${err.message}).`;
      els.loadError.classList.remove("hidden");
    }
  }

  /* ------------------------------------------------------------------
     Start Screen Selectors (Streak, Theme, Theme-Gated Difficulty)
  ------------------------------------------------------------------ */
  function renderStreakSelector() {
    els.streakGrid.innerHTML = "";
    for (const streak of STREAKS) {
      const label = document.createElement("label");
      label.className = "streak-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "streak";
      input.value = streak.id;
      input.checked = streak.id === state.selectedStreak;
      input.addEventListener("change", () => {
        applyStreak(streak.id);
        saveSelectedStreak(streak.id);
      });

      const tile = document.createElement("span");
      tile.className = "streak-tile";
      const icon = document.createElement("span");
      icon.className = "streak-icon";
      icon.innerHTML = streak.svg;
      const name = document.createElement("span");
      name.className = "streak-name";
      name.textContent = streak.name;

      tile.appendChild(icon);
      tile.appendChild(name);
      label.appendChild(input);
      label.appendChild(tile);
      els.streakGrid.appendChild(label);
    }
  }

  function renderThemeSelector() {
    // Update landing trigger button
    const meta = state.selectedTheme ? (THEME_META[state.selectedTheme] || THEME_META["Mixed Range"]) : null;
    if (els.btnOpenThemes) {
      els.btnOpenThemes.classList.toggle("is-selected", Boolean(state.selectedTheme));
    }
    if (els.themeTriggerName) {
      els.themeTriggerName.className = meta ? `theme-trigger-name ${meta.fontClass}` : "theme-trigger-name";
      els.themeTriggerName.textContent = state.selectedTheme || "Tap to choose a theme";
    }
    if (els.themeTriggerIcon) {
      els.themeTriggerIcon.innerHTML = meta ? meta.svg : THEME_META["Mixed Range"].svg;
    }
    if (els.themeTriggerSub) {
      if (state.selectedTheme) {
        const bestVal = getBestForTheme(state.selectedTheme);
        els.themeTriggerSub.textContent = bestVal !== null ? `Best (${state.questionCount} Q): ${formatMeters(bestVal)}` : meta.desc;
      } else {
        els.themeTriggerSub.textContent = "6 unique themes + Mixed Range";
      }
    }

    // Populate immersive 1-row-per-theme modal
    if (!els.themeModalList) return;
    els.themeModalList.innerHTML = "";
    const choices = [...state.themes, MIXED_THEME];

    for (const theme of choices) {
      const m = THEME_META[theme] || THEME_META["Mixed Range"];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `theme-row-btn${theme === state.selectedTheme ? " is-active" : ""}`;
      btn.style.setProperty("--row-accent", m.accent);
      btn.style.setProperty("--row-bg", m.bg);
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(theme === state.selectedTheme));

      const bgWrap = document.createElement("span");
      bgWrap.innerHTML = m.bgSvg || "";
      if (bgWrap.firstElementChild) btn.appendChild(bgWrap.firstElementChild);

      const icon = document.createElement("span");
      icon.className = "theme-row-icon";
      icon.innerHTML = m.svg;

      const info = document.createElement("span");
      info.className = "theme-row-info";
      const name = document.createElement("span");
      name.className = `theme-row-name ${m.fontClass}`;
      name.textContent = theme === MIXED_THEME ? "Mixed Range" : theme;
      const desc = document.createElement("span");
      desc.className = "theme-row-desc";
      desc.textContent = m.desc;
      info.appendChild(name);
      info.appendChild(desc);

      const bestVal = getBestForTheme(theme);
      const best = document.createElement("span");
      best.className = "theme-row-best";
      best.textContent = bestVal !== null ? `Best\n${formatMeters(bestVal)}` : "";

      btn.appendChild(icon);
      btn.appendChild(info);
      btn.appendChild(best);

      btn.addEventListener("click", () => {
        state.selectedTheme = theme;
        renderThemeSelector();
        renderDifficultySelector();
        updateStartGate();
        closeThemeModal();
      });

      els.themeModalList.appendChild(btn);
    }
  }

  function openThemeModal() {
    renderThemeSelector();
    els.themeModal.classList.remove("hidden");
    const first = els.themeModalList.querySelector("button");
    if (first) first.focus();
  }

  function closeThemeModal() {
    els.themeModal.classList.add("hidden");
    if (els.btnOpenThemes) els.btnOpenThemes.focus();
  }

  function renderDifficultySelector() {
    els.difficultyGrid.innerHTML = "";
    for (const diff of DIFFICULTIES) {
      const label = document.createElement("label");
      label.className = "diff-option";
      label.dataset.diff = diff.id;

      const input = document.createElement("input");
      input.type = "radio";
      input.name = "difficulty";
      input.value = diff.id;
      input.checked = diff.id === state.selectedDifficulty;
      input.addEventListener("change", () => {
        state.selectedDifficulty = diff.id;
        updateStartGate();
      });

      const tile = document.createElement("span");
      tile.className = "diff-tile";
      const name = document.createElement("span");
      name.className = "diff-name";
      name.textContent = diff.label.toUpperCase();

      const saved = state.selectedTheme ? state.bestScores[scoreKey(state.selectedTheme, diff.id)] : null;
      const sub = document.createElement("span");
      sub.className = "diff-sub";
      sub.textContent = typeof saved === "number" ? `Best: ${formatMeters(saved)}` : diff.sub;

      tile.appendChild(name);
      tile.appendChild(sub);
      label.appendChild(input);
      label.appendChild(tile);
      els.difficultyGrid.appendChild(label);
    }
  }

  function updateStartGate() {
    const hasTheme = Boolean(state.selectedTheme);
    const hasDiff = Boolean(state.selectedDifficulty);

    els.difficultyFieldset.classList.toggle("hidden", !hasTheme);
    els.btnStart.disabled = !(hasTheme && hasDiff);

    if (!hasTheme) {
      els.startPromptHint.textContent = "Select a theme above to unlock difficulty.";
      els.startPromptHint.classList.remove("hidden");
    } else if (!hasDiff) {
      els.startPromptHint.textContent = "Now choose Easy, Medium, or Hard to begin.";
      els.startPromptHint.classList.remove("hidden");
    } else {
      els.startPromptHint.classList.add("hidden");
    }
  }

  /* ------------------------------------------------------------------
     25-Second Countdown Timer (auto-advances scoring 0 on expiry)
  ------------------------------------------------------------------ */
  function updateTimerUI() {
    const secs = Math.max(0, Math.ceil(state.timerRemainingMs / 1000));
    const pct = Math.max(0, Math.min(100, (state.timerRemainingMs / (state.timerSec * 1000)) * 100));
    els.timerText.textContent = `${secs}s`;
    els.timerFill.style.width = `${pct}%`;

    const isUrgent = secs <= 5;
    const isWarn = !isUrgent && secs <= 10;
    els.timerBadge.classList.toggle("is-warn", isWarn);
    els.timerBadge.classList.toggle("is-urgent", isUrgent);
    els.timerFill.classList.toggle("is-warn", isWarn);
    els.timerFill.classList.toggle("is-urgent", isUrgent);
  }

  function stopTimer() {
    state.timerActive = false;
    state.timerPausedForAi = false;
    state.aiPauseStartedMs = 0;
    if (state.timerRaf !== null) {
      cancelAnimationFrame(state.timerRaf);
      state.timerRaf = null;
    }
  }

  function pauseTimerForAi() {
    if (!state.timerPausedForAi) {
      state.timerPausedForAi = true;
      state.aiPauseStartedMs = Date.now();
    }
  }

  function resumeTimerFromAi() {
    if (state.timerPausedForAi) {
      if (state.aiPauseStartedMs > 0) {
        const pausedDelta = Math.max(0, Date.now() - state.aiPauseStartedMs);
        state.aiPausedTotalMs += pausedDelta;
        state.aiPauseStartedMs = 0;
      }
      state.timerPausedForAi = false;
      state.timerLastTickMs = performance.now();
      updateTimerUI();
    }
  }

  function stopMpSyncCountdown() {
    if (state.mpSyncRaf !== null) {
      cancelAnimationFrame(state.mpSyncRaf);
      state.mpSyncRaf = null;
    }
    const ov = document.getElementById("mp-sync-overlay");
    if (ov) ov.classList.add("hidden");
  }

  function timerTick(now) {
    if (!state.timerActive) {
      state.timerRaf = null;
      return;
    }
    if (state.timerPausedForAi || document.hidden) {
      state.timerLastTickMs = now;
      state.timerRaf = requestAnimationFrame(timerTick);
      return;
    }

    const prevSec = Math.ceil(state.timerRemainingMs / 1000);
    if (state.mpActive && state.mpRoundEndsAt > 0) {
      const serverEst = Date.now() + state.mpClockOffsetMs;
      state.timerRemainingMs = Math.max(0, (state.mpRoundEndsAt + state.aiPausedTotalMs) - serverEst);
    } else {
      const dt = Math.min(now - state.timerLastTickMs, 250);
      state.timerRemainingMs = Math.max(0, state.timerRemainingMs - dt);
    }
    state.timerLastTickMs = now;
    const nextSec = Math.ceil(state.timerRemainingMs / 1000);
    if (nextSec < prevSec && nextSec >= 1 && nextSec <= 5 && window.LONGSHOT_SFX) {
      window.LONGSHOT_SFX.tick(nextSec);
    }
    updateTimerUI();

    if (state.timerRemainingMs <= 0) {
      stopTimer();
      handleTimeUp();
      return;
    }

    state.timerRaf = requestAnimationFrame(timerTick);
  }

  function startTimer() {
    stopTimer();
    state.aiPausedTotalMs = 0;
    state.aiPauseStartedMs = 0;
    state.timerRemainingMs = state.timerSec * 1000;
    state.timerActive = true;
    state.timerLastTickMs = performance.now();
    updateTimerUI();
    state.timerRaf = requestAnimationFrame(timerTick);
  }

  function resumeTimer() {
    if (state.timerRemainingMs <= 0 || state.awaitingNext || state.isAnimatingShot || state.isAdvancingTimeout) return;
    state.timerActive = true;
    state.timerLastTickMs = performance.now();
    if (state.timerRaf === null) {
      state.timerRaf = requestAnimationFrame(timerTick);
    }
  }

  /* ------------------------------------------------------------------
     Gameplay Loop
  ------------------------------------------------------------------ */
  function updateMeter() {
    els.hudScoreValue.textContent = state.totalDistance.toLocaleString("en-US");
    applySkyStage(state.totalDistance);
  }

  function clearFeedback() {
    els.feedbackMsg.textContent = "";
    els.feedbackMsg.classList.remove("is-visible", "is-checking");
    els.answerInput.classList.remove("is-error");
  }

  function showCheckingFeedback(message) {
    els.feedbackMsg.textContent = message;
    els.feedbackMsg.classList.remove("is-visible");
    els.feedbackMsg.classList.add("is-visible", "is-checking");
    els.answerInput.classList.remove("is-error");
  }

  function clearSuggestion() {
    state.pendingSuggestion = null;
    els.suggestionBox.classList.add("hidden");
  }

  function showSuggestion(rawInput, item) {
    state.pendingSuggestion = { rawInput, item };
    els.btnSuggestion.textContent = `“${item.label}”`;
    els.suggestionBox.classList.remove("hidden");
    if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.suggest();
  }

  function showInlineFeedback(message) {
    els.feedbackMsg.textContent = message;
    els.feedbackMsg.classList.remove("is-checking");
    els.feedbackMsg.classList.add("is-visible");
    els.answerInput.classList.remove("is-error");
    void els.answerInput.offsetWidth;
    els.answerInput.classList.add("is-error");
    if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.miss();
  }

  function getPoolExhaustedThemes(theme) {
    const targets = theme === MIXED_THEME ? state.themes : [theme];
    const exhausted = [];
    for (const t of targets) {
      const pool = state.questionsByTheme.get(t) || state.liteByTheme.get(t) || [];
      const seen = getSeenSetForTheme(t);
      if (pool.length > 0 && pool.every((q) => seen.has(q.id))) {
        exhausted.push(t);
      }
    }
    return exhausted;
  }

  function showResetPoolNotice(themeName, exhaustedThemes) {
    state.pendingResetThemes = exhaustedThemes;
    const totalCount = exhaustedThemes.reduce((acc, t) => acc + ((state.questionsByTheme.get(t) || []).length), 0);
    if (els.resetPoolTitle) els.resetPoolTitle.textContent = "All Questions Played!";
    if (els.resetPoolMsg) {
      els.resetPoolMsg.textContent = exhaustedThemes.length === 1
        ? `You've played all ${totalCount} questions in ${exhaustedThemes[0]}! Reset this theme to start a fresh cycle with zero repeats?`
        : `You've played every question in ${exhaustedThemes.join(", ")}! Reset those theme pools to start a fresh cycle?`;
    }
    if (els.resetPoolModal) els.resetPoolModal.classList.remove("hidden");
  }

  function pickRoundQuestions(theme, difficulty, count, useLite = false) {
    const basePool = useLite && state.liteQuestions
      ? (theme === MIXED_THEME ? state.liteQuestions : (state.liteByTheme.get(theme) || []))
      : (theme === MIXED_THEME ? state.allQuestions : (state.questionsByTheme.get(theme) || []));

    const order = difficulty === "easy"
      ? ["easy", "medium", "hard"]
      : difficulty === "hard"
        ? ["hard", "medium", "easy"]
        : ["medium", "easy", "hard"];

    const isUnseen = (q) => !getSeenSetForTheme(q.theme).has(q.id);

    // Strictly prefer UNSEEN permanent IDs within each theme!
    const picked = [];
    for (const d of order) {
      if (picked.length >= count) break;
      const bucket = basePool.filter((q) => q.difficulty === d);
      const unseen = shuffle(bucket.filter(isUnseen));
      for (const q of unseen) {
        if (picked.length >= count) break;
        picked.push(q);
      }
    }

    // If round size exceeds remaining unseen questions (but pool wasn't 100% empty yet),
    // top up with already-seen questions ONLY from the same round pool without wiping history.
    if (picked.length < count) {
      const pickedIds = new Set(picked.map((q) => q.id));
      for (const d of order) {
        if (picked.length >= count) break;
        const remainder = shuffle(basePool.filter((q) => q.difficulty === d && !pickedIds.has(q.id)));
        for (const q of remainder) {
          if (picked.length >= count) break;
          picked.push(q);
          pickedIds.add(q.id);
        }
      }
    }

    // Record seen permanent IDs per theme (never wipes until player confirms reset notice!)
    for (const q of picked) {
      const list = Array.isArray(state.seenByTheme[q.theme]) ? state.seenByTheme[q.theme] : [];
      if (!list.includes(q.id)) list.push(q.id);
      state.seenByTheme[q.theme] = list;
    }
    saveSeenByTheme();
    return picked;
  }

  async function startGame(skipResetPrompt = false) {
    if (!state.selectedTheme || !state.selectedDifficulty) return;

    try {
      els.btnStart.disabled = true;
      await ensureThemeLoaded(state.selectedTheme);
    } catch (err) {
      els.btnStart.disabled = false;
      els.startPromptHint.textContent = `Could not load ${state.selectedTheme} (${err.message}).`;
      els.startPromptHint.classList.remove("hidden");
      return;
    }
    els.btnStart.disabled = false;

    if (!skipResetPrompt) {
      const exhausted = getPoolExhaustedThemes(state.selectedTheme);
      if (exhausted.length > 0) {
        showResetPoolNotice(state.selectedTheme, exhausted);
        return;
      }
    }

    const chosen = pickRoundQuestions(
      state.selectedTheme,
      state.selectedDifficulty,
      state.questionCount,
      false
    );
    if (chosen.length === 0) return;

    state.roundQuestions = chosen;
    state.currentIndex = 0;
    state.totalDistance = 0;
    state.roundLog = [];
    state.awaitingNext = false;
    state.isAnimatingShot = false;
    state.isAdvancingTimeout = false;
    state.isCheckingAi = false;
    state.timerPausedForAi = false;
    state.aiPausedTotalMs = 0;
    state.aiPauseStartedMs = 0;
    state.mpActive = false;
    document.body.classList.remove("is-multiplayer");
    state.mpHasSubmittedCurrent = false;
    stopMpSyncCountdown();

    els.hudTheme.textContent = `${state.selectedTheme} · ${capitalize(state.selectedDifficulty)}`;
    els.shareStatus.textContent = "";
    state.comboCount = 0;
    document.body.classList.remove("has-combo");
    if (window.LONGSHOT_SFX) {
      window.LONGSHOT_SFX.setSkyDepth(0);
      window.LONGSHOT_SFX.setMusicTheme(state.selectedTheme);
    }
    if (state.engine) {
      state.engine.setStreak(state.selectedStreak);
      if (state.engine.setAvatar) state.engine.setAvatar(state.selectedAvatar);
      state.engine.resetAll();
      if (state.engine.setQuiver) state.engine.setQuiver(state.roundQuestions.length, state.roundQuestions.length);
    }
    updateMeter();
    renderCurrentQuestion();
    showScreen(els.screenPlay);
    els.answerInput.focus();
  }

  function renderCurrentQuestion() {
    const q = state.roundQuestions[state.currentIndex];
    state.awaitingNext = false;
    state.isAdvancingTimeout = false;
    state.isCheckingAi = false;
    state.timerPausedForAi = false;
    state.aiPausedTotalMs = 0;
    state.aiPauseStartedMs = 0;
    state.mpHasSubmittedCurrent = false;
    clearFeedback();
    clearSuggestion();
    els.timeoutToast.classList.add("hidden");

    els.hudProgress.textContent = `Arrow ${state.currentIndex + 1} of ${state.roundQuestions.length}`;
    els.promptBadge.textContent = q.theme;
    els.promptDiffBadge.textContent = capitalize(q.difficulty);
    els.questionText.textContent = q.prompt;

    els.answerInput.value = "";
    els.answerInput.disabled = false;
    els.btnShoot.disabled = false;
    els.btnShoot.textContent = "Launch";
    els.btnSkip.disabled = false;
    els.questionBox.classList.remove("hidden");
    els.resultPanel.classList.add("hidden");

    const isLast = state.currentIndex === state.roundQuestions.length - 1;
    els.btnNextLabel.textContent = isLast ? "See Final Score" : "Next Shot";
    startTimer();
  }

  function presentResult({ mode, tier, distance, matchedDisplay, rawInput, autoCorrectedFrom, shortcutFrom, aiVerified }) {
    // NO rarer-answer recommendations! Players discover rarer answers themselves.
    state.awaitingNext = true;
    els.questionBox.classList.add("hidden");
    els.resultPanel.classList.remove("hidden");
    els.resultTierBadge.className = "result-tier-badge";

    if (mode === "skip") {
      els.resultTierBadge.textContent = "Skipped";
      els.resultTierBadge.classList.add("tier-skip");
      els.resultDistance.textContent = "0 m";
      els.resultMatched.textContent = "Arrow held in the quiver — no distance scored.";
    } else {
      const tierInfo = TIER_MAP.get(tier);
      els.resultTierBadge.textContent = aiVerified ? `AI · ${tierInfo.label}` : tierInfo.label;
      els.resultTierBadge.classList.add(`tier-${tier}`);
      els.resultDistance.textContent = `+${formatMeters(distance)}`;
      const cheer = distance >= 200 ? pickCheer(tier) : "";
      const prefix = cheer ? `${cheer} ` : "Target hit! ";
      if (aiVerified) {
        els.resultMatched.textContent = `${cheer ? cheer + " " : ""}Verified by AI referee: “${matchedDisplay}”.`;
      } else if (shortcutFrom) {
        els.resultMatched.textContent = `${prefix}“${shortcutFrom}” → “${matchedDisplay}”.`;
      } else if (autoCorrectedFrom) {
        els.resultMatched.textContent = `${prefix}Auto-corrected “${autoCorrectedFrom}” → “${matchedDisplay}”.`;
      } else {
        const usedAlias = normalizeText(rawInput) !== normalizeText(matchedDisplay);
        els.resultMatched.textContent = usedAlias
          ? `${prefix}Matched “${matchedDisplay}”.`
          : `${prefix}${matchedDisplay}.`;
      }
    }

    els.btnNext.focus();
  }

  async function fireAcceptedShot(match, rawInput, autoCorrectedFrom = null, opts = {}) {
    const q = state.roundQuestions[state.currentIndex];
    stopTimer();
    clearFeedback();
    clearSuggestion();
    state.isAnimatingShot = true;
    els.answerInput.disabled = true;
    els.btnShoot.disabled = true;
    els.btnSkip.disabled = true;
    els.questionBox.classList.add("hidden");

    state.totalDistance += match.distance;
    state.comboCount = match.distance >= 200 ? (state.comboCount || 0) + 1 : 0;
    document.body.classList.toggle("has-combo", state.comboCount >= 3);
    if (state.engine && state.engine.setQuiver) {
      state.engine.setQuiver(Math.max(0, state.roundQuestions.length - state.currentIndex - 1), state.roundQuestions.length);
    }
    state.roundLog.push({
      prompt: q.prompt,
      answer: match.display,
      tier: match.tier,
      tierLabel: opts.aiVerified ? `AI · ${TIER_MAP.get(match.tier).label}` : TIER_MAP.get(match.tier).label,
      distance: match.distance,
      mode: "hit",
    });

    // CRITICAL MULTIPLAYER FIX: send the valid shot to /api/room IMMEDIATELY
    // BEFORE playing the 2-4 s bow-draw & flight animation, so the server never
    // marks a player as "Time's up" while their arrow is still in the air!
    if (state.mpActive && !state.mpHasSubmittedCurrent && window.LONGSHOT_MP && window.LONGSHOT_MP.onLocalResult) {
      state.mpHasSubmittedCurrent = true;
      els.btnNext.classList.add("hidden");
      window.LONGSHOT_MP.onLocalResult({
        mode: "hit",
        tier: match.tier,
        display: match.display,
        distance: match.distance,
      });
    }

    if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.draw(match.tier);

    let didImpactSound = false;
    const playImpactOnce = () => {
      if (didImpactSound) return;
      didImpactSound = true;
      if (window.LONGSHOT_SFX) {
        window.LONGSHOT_SFX.hit(match.tier);
        window.LONGSHOT_SFX.setSkyDepth(state.totalDistance);
        if (state.comboCount >= 3) window.LONGSHOT_SFX.combo(state.comboCount);
      }
    };

    if (state.engine) {
      await state.engine.playShot({
        tierKey: match.tier,
        totalAfter: state.totalDistance,
        onRelease: () => { if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.release(match.tier, state.selectedStreak); },
        onImpact: playImpactOnce,
      });
    } else if (window.LONGSHOT_SFX) {
      window.LONGSHOT_SFX.release(match.tier, state.selectedStreak);
    }

    playImpactOnce();

    state.isAnimatingShot = false;
    updateMeter();

    presentResult({
      mode: "hit",
      tier: match.tier,
      distance: match.distance,
      matchedDisplay: match.display,
      rawInput,
      autoCorrectedFrom,
      shortcutFrom: opts.shortcutFrom || null,
      aiVerified: Boolean(opts.aiVerified),
    });

    if (state.mpActive) {
      els.btnNext.classList.add("hidden");
    } else {
      els.btnNext.classList.remove("hidden");
    }
  }

  const PROMPT_SHORTHAND_AFFINITIES = [
    { re: /telescope|observatory/i, suffixes: ["spacetelescope", "radiotelescope", "solartelescope", "xrayobservatory", "gammarayspacetelescope", "gammarayobservatory", "infraredspacetelescope", "infraredtelescope", "telescope", "observatory"], prefixes: [] },
    { re: /river/i, suffixes: ["river"], prefixes: [] },
    { re: /\blake\b/i, suffixes: ["lake"], prefixes: ["lake"] },
    { re: /mountain|peak|summit|alps|himalaya/i, suffixes: ["mountains", "mountain", "peak", "summit"], prefixes: ["mount", "mt"] },
    { re: /desert/i, suffixes: ["desert"], prefixes: [] },
    { re: /national park/i, suffixes: ["nationalpark", "park"], prefixes: [] },
    { re: /waterfall/i, suffixes: ["waterfalls", "waterfall", "falls"], prefixes: [] },
    { re: /\bsea\b|gulf|\bbay\b|strait|canal|trench|glacier|cave|canyon|gorge|delta|reef|atoll|valley|plain|plateau|\bpass\b|forest|rainforest|lagoon|estuary|geyser|lighthouse|\bdam\b|bridge|tunnel|airport|station|stadium|arena|ground|circuit|castle|palace|cathedral|basilica|museum|gallery/i,
      suffixes: ["internationalairport", "railwaystation", "trainstation", "highdam", "lowdam", "dam", "bridge", "tunnel", "lighthouse", "rainforest", "forest", "iceshelf", "glacier", "cavern", "cave", "canyon", "gorge", "valley", "plains", "plain", "plateau", "delta", "lagoon", "estuary", "geyser", "sea", "ocean", "canal", "trench", "atoll", "reef", "strait", "island", "stadium", "arena", "cricketground", "ground", "circuit", "castle", "royalpalace", "palace", "cathedral", "basilica", "museum", "artgallery"],
      prefixes: ["mount", "gulfof", "bayof", "straitofthe", "straitof", "portof"] },
    { re: /stroke|diving|swimming/i, suffixes: ["swimmingstroke", "stroke", "style"], prefixes: [] },
    { re: /club|team|league|premier|laliga|seriea|bundesliga|ligue1|mls|nfl|nba|nhl|mlb|ipl|afl|rugby/i, suffixes: ["footballclub", "soccerclub", "fc", "cf", "sc", "afc", "bc", "club"], prefixes: ["fc", "cf", "ac", "ss", "as", "sc", "afc"] },
    { re: /jump|hold|submission|choke|pitch|shot|opening|defence|defense/i, suffixes: ["submission", "chokehold", "hold", "jump", "pitch", "defence", "defense", "attack", "opening"], prefixes: [] },
    { re: /marathon|race|tournament|championship|trophy|cup|award|medal/i, suffixes: ["marathon", "championship", "tournament", "grandprix", "trophy", "award", "medal", "cup"], prefixes: [] },
    { re: /nebula/i, suffixes: ["planetarynebula", "emissionnebula", "darknebula", "nebula"], prefixes: [] },
    { re: /galaxy/i, suffixes: ["spiralgalaxy", "galaxy"], prefixes: [] },
    { re: /comet/i, suffixes: ["comet", "scomet"], prefixes: ["comet"] },
    { re: /plate|fault/i, suffixes: ["tectonicplate", "seismicfault", "plate", "fault"], prefixes: [] },
    { re: /distribution|theorem|equation|function|\blaw\b|effect|paradox|bias|syndrome|disease|disorder|cancer|vaccine|virus|acid|scale|lens|mirror|prism|microscope|battery|muscle|ligament|joint|bone|protocol|algorithm|reaction/i,
      suffixes: ["probabilitydistribution", "distribution", "theorem", "differentialequation", "equation", "function", "gaslaw", "law", "cognitivebias", "effect", "paradox", "bias", "syndrome", "infectiousdisease", "autoimmunedisease", "disease", "disorder", "cancer", "vaccine", "virus", "acid", "temperaturescale", "scale", "opticalprism", "prism", "lens", "mirror", "microscope", "battery", "muscle", "ligament", "joint", "bone", "protocol", "algorithm", "reaction"],
      prefixes: [] },
    { re: /cheese|bread|soup|stew|sauce|cake|pie|tea|coffee|pasta|noodle|sausage|sandwich|salad|pudding|dessert|cookie|pastry|game|genre|dance|drum|knot|clock|watch|ballet|opera|musical|sword|armor|armour/i,
      suffixes: ["cheese", "bread", "soup", "stew", "sauce", "cake", "pie", "tea", "coffee", "noodles", "noodle", "sausage", "sandwich", "salad", "pudding", "dessert", "pastry", "cookie", "videogame", "game", "dance", "drum", "knot", "clock", "watch", "ballet", "opera", "musical", "sword", "armour", "armor"],
      prefixes: [] },
    { re: /dynasty|empire|revolution|treaty|agreement|pact|convention|conference|summit|tax|constitution|charter|state|province|oblast|county|prefecture|party|war|battle/i,
      suffixes: ["dynasty", "empire", "revolution", "treaty", "agreement", "accord", "pact", "convention", "conference", "summit", "tax", "constitution", "charter", "state", "province", "oblast", "county", "prefecture", "metropolis", "party", "war", "act"],
      prefixes: ["treatyof", "battleof"] },
    { re: /breed|species|shark|whale|dolphin|snake|spider|beetle|ant|wasp|bee|frog|toad|turtle|tortoise|lizard|owl|eagle|hawk|vulture|duck|goose|swan|heron|crane|stork|penguin|parrot|bat|seal|hyena|mongoose|civet|lemur|tree|flower|orchid|palm|cactus|fern|mushroom|coral|crab|lobster|shrimp|prawn|trout|salmon|tuna|mackerel|deer|antelope|bear|wolf|fox|monkey|squirrel|moth|butterfly|rabbit|chicken|pig|goat|sheep|horse|cattle|cow|dog|cat|ray|skate/i,
      suffixes: ["dog", "cat", "horse", "cattle", "cow", "pig", "hog", "sheep", "goat", "chicken", "rabbit", "shark", "whale", "dolphin", "snake", "spider", "beetle", "ant", "wasp", "bee", "frog", "toad", "turtle", "tortoise", "lizard", "owl", "eagle", "hawk", "vulture", "duck", "goose", "swan", "heron", "crane", "stork", "penguin", "parrot", "bat", "seal", "sealion", "hyena", "hyaena", "mongoose", "civet", "lemur", "tree", "palm", "orchid", "cactus", "fern", "mushroom", "coral", "crab", "lobster", "shrimp", "prawn", "trout", "salmon", "tuna", "mackerel", "deer", "antelope", "bear", "wolf", "fox", "squirrel", "moth", "butterfly", "ray", "skate"],
      prefixes: [] },
  ];

  function findPromptImpliedMatch(normalized, question) {
    if (!normalized || normalized.length < 3 || !question || !question.prompt) return null;
    const candidates = new Map();
    for (const rule of PROMPT_SHORTHAND_AFFINITIES) {
      if (!rule.re.test(question.prompt)) continue;
      for (const sfx of rule.suffixes) {
        const key = normalized + sfx;
        const hit = question.lookup.get(key);
        if (hit && !candidates.has(hit.display)) candidates.set(hit.display, hit);
      }
      for (const pfx of rule.prefixes) {
        const key = pfx + normalized;
        const hit = question.lookup.get(key);
        if (hit && !candidates.has(hit.display)) candidates.set(hit.display, hit);
      }
    }
    return candidates.size === 1 ? [...candidates.values()][0] : null;
  }

  async function queryAiReferee(question, rawInput) {
    const norm = normalizeText(rawInput);
    const cacheKey = `${question.id}::${norm}`;
    if (state.aiCache[cacheKey]) return state.aiCache[cacheKey];
    if (state.aiAvailable === false) return null;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8500);
    let pid = "";
    try { pid = window.localStorage.getItem("longshot-mp-pid-v1") || ""; } catch { pid = ""; }
    try {
      const res = await fetch("/api/judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          prompt: question.prompt,
          condition: question.condition || "",
          answer: rawInput.trim(),
          playerId: pid,
        }),
        signal: controller.signal,
      });
      window.clearTimeout(timer);

      // Only permanently disable AI if no serverless route exists (e.g. local static server)
      if (res.status === 404 || res.status === 405) {
        state.aiAvailable = false;
        return null;
      }

      const data = await res.json().catch(() => null);

      // Only permanently disable AI if the server explicitly reports GEMINI_API_KEY is missing
      if (data && data.unconfigured === true) {
        state.aiAvailable = false;
        return null;
      }

      // Rate limit or transient server/Gemini error: NEVER disable AI for future shots!
      if (res.status === 429) {
        return { transient: true, reason: (data && data.reason) || "Too many AI checks — please wait a moment." };
      }
      if (res.status === 503 || res.status === 502 || res.status >= 500 || (data && data.transient === true)) {
        return { transient: true, reason: (data && data.reason) || "AI check timed out — please try again." };
      }
      if (!res.ok || !data) {
        return { transient: true, reason: "AI referee was busy — please try again." };
      }
      if (data.available === false) {
        return { transient: true, reason: data.reason || "AI referee temporarily unavailable — try again." };
      }

      state.aiAvailable = true;
      if (typeof data.accepted === "boolean") {
        const validTier = data.tier && TIER_MAP.has(data.tier) ? data.tier : (data.accepted ? "ridge" : null);
        const stored = {
          accepted: data.accepted,
          canonicalName: data.accepted ? (data.canonicalName || rawInput.trim()) : "",
          tier: validTier,
          distance: validTier ? TIER_MAP.get(validTier).distance : 0,
          reason: data.reason || "",
          learnedAt: new Date().toISOString(),
        };
        state.aiCache[cacheKey] = stored;
        if (stored.accepted && stored.canonicalName) {
          const canonKey = `${question.id}::${normalizeText(stored.canonicalName)}`;
          if (canonKey && !state.aiCache[canonKey]) state.aiCache[canonKey] = stored;
          // Also promote into the live in-memory offline lookup immediately!
          const liveHit = { display: stored.canonicalName, tier: stored.tier, distance: stored.distance };
          question.lookup.set(norm, liveHit);
          const canonNorm = normalizeText(stored.canonicalName);
          if (canonNorm && !question.lookup.has(canonNorm)) question.lookup.set(canonNorm, liveHit);
        }
        saveAiCache();
        return stored;
      }
      return null;
    } catch {
      window.clearTimeout(timer);
      // Timeout or temporary mobile network blip — keep AI enabled for the next shot!
      return { transient: true, reason: "AI check took too long — please try again." };
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (state.awaitingNext || state.isAnimatingShot || state.isAdvancingTimeout || state.isCheckingAi) return;

    const raw = els.answerInput.value;
    const normalized = normalizeText(raw);

    if (!normalized) {
      clearSuggestion();
      showInlineFeedback("Nock an answer first before you shoot!");
      els.answerInput.focus();
      return;
    }

    let q = state.roundQuestions[state.currentIndex];
    const allowAiRescue = state.mpActive
      ? (state.mpAiMode !== "offline" && state.aiAvailable !== false)
      : (state.aiAvailable !== false);

    // 1. Check OFFLINE local data FIRST (0 ms!).
    //    If this question came from the fast-load lite index, load the full offline list now.
    if (q.isLite) {
      showCheckingFeedback("Checking answer…");
      q = await ensureOfflineDataForQuestion(q);
      clearFeedback();
    }

    // 1a. Exact match (canonical answers, aliases, plurals, spelling variants)
    const exactMatch = q.lookup.get(normalized);
    if (exactMatch) {
      await fireAcceptedShot(exactMatch, raw, null);
      return;
    }

    // 1b. Permanent client-side memory of previously verified Gemini answers (0 ms, never asks Gemini twice!)
    const cachedAi = state.aiCache[`${q.id}::${normalized}`];
    if (cachedAi && cachedAi.accepted) {
      const cTier = (cachedAi.tier && TIER_MAP.has(cachedAi.tier)) ? cachedAi.tier : "ridge";
      const cDist = TIER_MAP.get(cTier).distance;
      await fireAcceptedShot(
        { display: cachedAi.canonicalName || raw.trim(), tier: cTier, distance: cDist },
        raw,
        null,
        { aiVerified: true }
      );
      return;
    }

    // 1c. Per-question shorthand shortcut (e.g. "soprano" -> "Soprano saxophone" ONLY on gk-0001!)
    const shortcutMatch = q.shortcuts ? q.shortcuts.get(normalized) : null;
    if (shortcutMatch) {
      await fireAcceptedShot(shortcutMatch, raw, null, { shortcutFrom: raw.trim() });
      return;
    }

    // 1d. Natural shorthand implied by the prompt (e.g. "hubble" -> "Hubble Space Telescope")
    const impliedMatch = findPromptImpliedMatch(normalized, q);
    if (impliedMatch) {
      await fireAcceptedShot(impliedMatch, raw, null, { shortcutFrom: raw.trim() });
      return;
    }

    // 1e. Pressing Enter a second time while a suggestion is active accepts & shoots it
    const alreadyOfferedSame = state.pendingSuggestion && normalizeText(state.pendingSuggestion.rawInput) === normalized;
    if (alreadyOfferedSame) {
      const { item, rawInput } = state.pendingSuggestion;
      els.answerInput.value = item.label;
      await fireAcceptedShot(item.match, item.label, rawInput.trim());
      return;
    }

    // 1f. Safe fuzzy typo match (never turns one real answer into another!)
    const typo = findTypoMatch(raw, q);
    if (typo) {
      if (typo.autoFix) {
        els.answerInput.value = typo.best.label;
        await fireAcceptedShot(typo.best.match, typo.best.label, raw.trim());
        return;
      }
      clearFeedback();
      showSuggestion(raw, typo.best);
      els.answerInput.focus();
      return;
    }

    // 2. AI RESCUE MODE: not found offline -> send EVERY unlisted answer to Gemini AI Referee!
    //    Checks shared Upstash Redis (~60 ms) -> Gemini (~0.6-1.5 s) -> saved forever!
    //    Pauses timer AND credits the exact paused duration back so ZERO seconds are lost!
    if (cachedAi && cachedAi.accepted === false) {
      logMissedAnswer(q, raw);
      clearSuggestion();
      showInlineFeedback(cachedAi.reason || "Incorrect — try another answer, or Skip.");
      els.answerInput.focus();
      return;
    }
    if (allowAiRescue && normalized.length >= 2) {
      state.isCheckingAi = true;
      pauseTimerForAi();
      els.btnShoot.disabled = true;
      els.btnShoot.textContent = "Checking…";
      showCheckingFeedback("Not in offline list — checking with AI referee…");
      const verdict = await queryAiReferee(q, raw);
      const stale = state.awaitingNext
        || state.isAnimatingShot
        || state.isAdvancingTimeout
        || !state.roundQuestions[state.currentIndex]
        || state.roundQuestions[state.currentIndex].id !== q.id;
      state.isCheckingAi = false;
      resumeTimerFromAi();
      if (stale) return;
      els.btnShoot.disabled = false;
      els.btnShoot.textContent = "Launch";
      if (verdict && verdict.accepted) {
        clearFeedback();
        const vTier = (verdict.tier && TIER_MAP.has(verdict.tier)) ? verdict.tier : "ridge";
        const vDist = TIER_MAP.get(vTier).distance;
        await fireAcceptedShot(
          { display: verdict.canonicalName || raw.trim(), tier: vTier, distance: vDist },
          raw,
          null,
          { aiVerified: true }
        );
        return;
      }
      if (verdict && verdict.transient) {
        clearSuggestion();
        showInlineFeedback(verdict.reason || "AI check timed out — please try again.");
        els.answerInput.focus();
        return;
      }
      if (verdict && verdict.accepted === false && verdict.reason) {
        logMissedAnswer(q, raw);
        clearSuggestion();
        showInlineFeedback(verdict.reason);
        els.answerInput.focus();
        return;
      }
      clearFeedback();
    }

    // 3. Log miss locally for review + instant shake feedback (no dead-arrow animation)
    logMissedAnswer(q, raw);
    clearSuggestion();
    showInlineFeedback("Incorrect — try another answer, or Skip.");
    els.answerInput.focus();
  }

  function handleSkip() {
    if (state.awaitingNext || state.isAnimatingShot || state.isAdvancingTimeout) return;
    state.isCheckingAi = false;
    state.timerPausedForAi = false;
    els.btnShoot.textContent = "Launch";
    stopTimer();
    clearFeedback();
    clearSuggestion();
    if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.skip();

    const q = state.roundQuestions[state.currentIndex];
    state.roundLog.push({
      prompt: q.prompt,
      answer: "Skipped",
      tier: "skip",
      tierLabel: "Skipped",
      distance: 0,
      mode: "skip",
    });

    presentResult({ mode: "skip", tier: null, distance: 0, matchedDisplay: "", rawInput: "" });
    if (state.mpActive && !state.mpHasSubmittedCurrent && window.LONGSHOT_MP && window.LONGSHOT_MP.onLocalResult) {
      state.mpHasSubmittedCurrent = true;
      els.btnNext.classList.add("hidden");
      window.LONGSHOT_MP.onLocalResult({ mode: "skip", tier: null, display: "", distance: 0 });
    } else if (!state.mpActive) {
      els.btnNext.classList.remove("hidden");
    }
  }

  function handleTimeUp() {
    if (state.awaitingNext || state.isAnimatingShot || state.isAdvancingTimeout || state.mpHasSubmittedCurrent) return;
    if (state.isCheckingAi) {
      // Wait gently while Gemini finishes judging this player's last-second shot!
      window.setTimeout(() => {
        if (!state.awaitingNext && !state.isAnimatingShot && !state.mpHasSubmittedCurrent && state.timerRemainingMs <= 0) {
          handleTimeUp();
        }
      }, 350);
      return;
    }
    state.isAdvancingTimeout = true;
    state.isCheckingAi = false;
    state.timerPausedForAi = false;
    els.btnShoot.textContent = "Launch";
    clearFeedback();
    clearSuggestion();
    if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.timeout();

    const q = state.roundQuestions[state.currentIndex];
    state.roundLog.push({
      prompt: q.prompt,
      answer: "Time's up",
      tier: "timeout",
      tierLabel: "Time's up",
      distance: 0,
      mode: "timeout",
    });

    els.answerInput.disabled = true;
    els.btnShoot.disabled = true;
    els.btnSkip.disabled = true;
    els.questionBox.classList.add("hidden");
    els.timeoutToast.classList.remove("hidden");

    if (state.mpActive && window.LONGSHOT_MP && window.LONGSHOT_MP.onLocalResult) {
      state.mpHasSubmittedCurrent = true;
      els.btnNext.classList.add("hidden");
      window.setTimeout(() => els.timeoutToast.classList.add("hidden"), 950);
      window.LONGSHOT_MP.onLocalResult({ mode: "timeout", tier: null, display: "", distance: 0 });
      return;
    }

    window.setTimeout(async () => {
      els.timeoutToast.classList.add("hidden");
      state.currentIndex += 1;
      if (state.currentIndex >= state.roundQuestions.length) {
        finishGame();
      } else {
        renderCurrentQuestion();
        els.answerInput.focus();
      }
    }, 1150);
  }

  async function handleNext() {
    if (!state.awaitingNext || state.isAnimatingShot) return;
    state.currentIndex += 1;
    if (state.currentIndex >= state.roundQuestions.length) {
      finishGame();
    } else {
      els.resultPanel.classList.add("hidden");
      if (state.engine) {
        state.isAnimatingShot = true;
        await state.engine.relocateArcher();
        state.isAnimatingShot = false;
      }
      renderCurrentQuestion();
      els.answerInput.focus();
    }
  }

  /* ------------------------------------------------------------------
     Aesthetic End Screen with Animated Arrow-Flight Rows
  ------------------------------------------------------------------ */
  function finishGame() {
    stopTimer();
    document.body.classList.remove("has-combo");
    els.flightCounter.classList.add("hidden");
    const count = state.roundQuestions.length;
    const maxDist = count * 1000;
    const key = scoreKey(state.selectedTheme, state.selectedDifficulty, count);
    const prevBest = state.bestScores[key];
    const isNewBest = typeof prevBest !== "number" || state.totalDistance > prevBest;
    if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.fanfare(maxDist > 0 ? state.totalDistance / maxDist : 0, isNewBest && state.totalDistance > 0);
    if (isNewBest) {
      state.bestScores[key] = state.totalDistance;
      saveBestScores();
    }

    const stage = applySkyStage(state.totalDistance);
    els.endThemePill.textContent = `${state.selectedTheme} · ${capitalize(state.selectedDifficulty)} · ${count} Q`;
    els.endNewBest.classList.toggle("hidden", !isNewBest);
    els.endTotal.textContent = state.totalDistance.toLocaleString("en-US");
    if (els.endTotalMax) els.endTotalMax.textContent = "m";
    els.endRank.textContent = stage.rank;
    els.endBestNote.textContent = isNewBest
      ? `Personal best saved for ${state.selectedTheme} (${capitalize(state.selectedDifficulty)}, ${count} Q).`
      : `Best for ${state.selectedTheme} (${capitalize(state.selectedDifficulty)}, ${count} Q): ${formatMeters(prevBest)}.`;

    // Longest & Shortest ANSWERED shots ONLY (excludes Skipped & Time's Up!)
    const answeredHits = state.roundLog
      .filter((entry) => entry.mode === "hit" && entry.distance > 0)
      .sort((a, b) => b.distance - a.distance);
    const best = answeredHits[0] || null;
    const weak = answeredHits.length > 0 ? answeredHits[answeredHits.length - 1] : null;

    if (best) {
      els.bestShotAnswer.textContent = best.answer;
      els.bestShotDetail.textContent = `${best.tierLabel} (${formatMeters(best.distance)}) — ${best.prompt}`;
    } else {
      els.bestShotAnswer.textContent = "No hits this round";
      els.bestShotDetail.textContent = "Draw again and let the arrows fly!";
    }

    if (weak) {
      els.weakShotAnswer.textContent = weak.answer;
      els.weakShotDetail.textContent = `${weak.tierLabel} (${formatMeters(weak.distance)}) — ${weak.prompt}`;
    } else {
      els.weakShotAnswer.textContent = "No hits yet";
      els.weakShotDetail.textContent = "Skipped and timed-out shots are excluded.";
    }

    // Build animated horizontal arrow-range rows (one per question)
    els.shotLogList.innerHTML = "";
    const rowItems = [];

    state.roundLog.forEach((entry, idx) => {
      const li = document.createElement("li");
      li.className = entry.distance === 0 ? "shot-log-item shot-bar-item-zero" : "shot-log-item";

      const top = document.createElement("div");
      top.className = "shot-row-top";

      const left = document.createElement("div");
      left.style.minWidth = "0";
      const qEl = document.createElement("div");
      qEl.className = "shot-log-q";
      qEl.textContent = `${idx + 1}. ${entry.prompt}`;

      const ansLine = document.createElement("div");
      ansLine.className = "shot-log-ans-line";
      const aEl = document.createElement("span");
      aEl.className = "shot-log-a";
      aEl.textContent = entry.answer;
      const tag = document.createElement("span");
      tag.className = `shot-tier-tag tier-${entry.tier}`;
      tag.textContent = entry.tierLabel;
      ansLine.appendChild(aEl);
      ansLine.appendChild(tag);

      left.appendChild(qEl);
      left.appendChild(ansLine);

      const pts = document.createElement("span");
      pts.className = "shot-log-pts";
      pts.textContent = entry.distance === 0 ? "0 m" : `+${formatMeters(entry.distance)}`;

      top.appendChild(left);
      top.appendChild(pts);

      const track = document.createElement("div");
      track.className = "shot-bar-track";
      for (const pct of [15, 28, 44, 70]) {
        const tick = document.createElement("span");
        tick.className = "shot-bar-tick";
        tick.style.left = `${pct}%`;
        track.appendChild(tick);
      }

      const fill = document.createElement("div");
      fill.className = "shot-bar-fill";
      const arrowWrap = document.createElement("span");
      arrowWrap.className = "shot-mini-arrow";
      arrowWrap.setAttribute("aria-hidden", "true");
      arrowWrap.innerHTML = buildMiniArrowSvg(state.selectedStreak);
      fill.appendChild(arrowWrap);
      track.appendChild(fill);

      li.appendChild(top);
      li.appendChild(track);
      els.shotLogList.appendChild(li);

      const targetPct = entry.distance > 0 ? TIER_MAP.get(entry.tier).barPct : 2;
      rowItems.push({ li, fill, targetPct });
    });

    els.shareStatus.textContent = "";
    els.btnShareLabel.textContent = "Share";
    showScreen(els.screenEnd);

    // Animate each row's arrow shooting outward smoothly (staggered)
    if (prefersReducedMotion()) {
      rowItems.forEach(({ li, fill, targetPct }) => {
        fill.style.width = `${targetPct}%`;
        li.classList.add("is-revealed");
      });
    } else {
      rowItems.forEach(({ li, fill, targetPct }, idx) => {
        const entry = state.roundLog[idx];
        window.setTimeout(() => {
          fill.style.width = `${targetPct}%`;
          li.classList.add("is-revealed");
          if (entry && entry.distance > 0 && window.LONGSHOT_SFX) {
            window.LONGSHOT_SFX.rowZip(entry.tier, idx);
          }
        }, 120 + idx * 95);
      });
    }
  }

  function buildShareText() {
    const icons = state.roundLog
      .map((entry) => entry.distance === 0 ? "⚪" : TIER_MAP.get(entry.tier).emoji)
      .join("");
    return `Longshot — ${state.selectedTheme} (${capitalize(state.selectedDifficulty)}, ${state.roundQuestions.length} Q)\n🏹 ${state.totalDistance.toLocaleString("en-US")} m\n${icons}`;
  }

  function buildMiniArrowSvg(streakId) {
    const pal = (window.LONGSHOT_STREAK_PALETTES && window.LONGSHOT_STREAK_PALETTES[streakId]) || { core: "#FFF3B0", mid: "#FF8C3B", outer: "#D9381E" };
    return `<svg viewBox="0 0 40 20" width="36" height="18" aria-hidden="true">
      <path d="M2 5 L10 10 L2 15 L6 10 Z" fill="${pal.mid}"/>
      <path d="M5 6.5 L12 10 L5 13.5 L8.2 10 Z" fill="${pal.core}"/>
      <line x1="5" y1="10" x2="31" y2="10" stroke="#3B2B1E" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="6" y1="9.2" x2="29" y2="9.2" stroke="#8E6B47" stroke-width="1" stroke-linecap="round" opacity="0.85"/>
      <polygon points="39,10 27,4.2 30,10 27,15.8" fill="${pal.core}" stroke="${pal.outer}" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="32.5" cy="10" r="1.4" fill="#FFFFFF" opacity="0.9"/>
    </svg>`;
  }

  function drawMiniArrowCanvas(ctx, tipX, cy, pal) {
    ctx.save();
    // Fletching tail (colored with selected streak!)
    ctx.fillStyle = pal.mid;
    ctx.beginPath(); ctx.moveTo(tipX - 31, cy - 5.5); ctx.lineTo(tipX - 23, cy); ctx.lineTo(tipX - 31, cy + 5.5); ctx.lineTo(tipX - 27, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.core;
    ctx.beginPath(); ctx.moveTo(tipX - 28, cy - 3.8); ctx.lineTo(tipX - 21, cy); ctx.lineTo(tipX - 28, cy + 3.8); ctx.lineTo(tipX - 25, cy); ctx.closePath(); ctx.fill();
    // Wooden arrow shaft
    ctx.strokeStyle = "#3B2B1E"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(tipX - 27, cy); ctx.lineTo(tipX - 6, cy); ctx.stroke();
    ctx.strokeStyle = "#A47B50"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(tipX - 26, cy - 0.8); ctx.lineTo(tipX - 8, cy - 0.8); ctx.stroke();
    // Broadhead steel/streak tip
    ctx.fillStyle = pal.core; ctx.strokeStyle = pal.outer; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(tipX + 6, cy); ctx.lineTo(tipX - 8, cy - 5.8); ctx.lineTo(tipX - 5, cy); ctx.lineTo(tipX - 8, cy + 5.8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------
     Custom Share Modal + 2x Shareable PNG Poster Canvas (includes arrow flights!)
  ------------------------------------------------------------------ */
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderSharePosterCanvas() {
    const canvas = els.sharePosterCanvas;
    if (!canvas) return;
    const count = state.roundLog.length || 1;
    const useTwoCols = count > 12;
    const W = useTwoCols ? 1120 : 900;
    const cols = useTwoCols ? 2 : 1;
    const rowsPerCol = Math.ceil(count / cols);
    const rowH = useTwoCols ? 48 : 52;
    const H = Math.max(780, 456 + rowsPerCol * rowH + 66);
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const stage = getSkyStage(state.totalDistance);
    const stagesArr = window.LONGSHOT_STAGES || [];
    const stObj = stagesArr.find((s) => s.label === stage.label) || { top: [18, 28, 66], bot: [46, 30, 68] };
    const streakPal = (window.LONGSHOT_STREAK_PALETTES && window.LONGSHOT_STREAK_PALETTES[state.selectedStreak]) || { core: "#FFF3B0", mid: "#FF8C3B", outer: "#D9381E" };

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, `rgb(${stObj.top[0]},${stObj.top[1]},${stObj.top[2]})`);
    bg.addColorStop(1, `rgb(${Math.max(8, stObj.bot[0] * 0.5)},${Math.max(10, stObj.bot[1] * 0.5)},${Math.max(20, stObj.bot[2] * 0.6)})`);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 54; i += 1) {
      ctx.fillStyle = `rgba(255,250,232,${0.25 + (i % 4) * 0.14})`;
      ctx.beginPath(); ctx.arc(((i * 193) % W), ((i * 97) % (H * 0.5)), 1.5 + (i % 2), 0, Math.PI * 2); ctx.fill();
    }

    roundRectPath(ctx, 44, 44, W - 88, H - 88, 32);
    ctx.fillStyle = "rgba(15, 20, 38, 0.80)"; ctx.fill();
    ctx.strokeStyle = "rgba(255, 248, 232, 0.2)"; ctx.lineWidth = 2; ctx.stroke();

    roundRectPath(ctx, 44, 44, W - 88, 10, 6);
    const barGrad = ctx.createLinearGradient(44, 0, W - 44, 0);
    barGrad.addColorStop(0, streakPal.outer); barGrad.addColorStop(0.55, streakPal.mid); barGrad.addColorStop(1, streakPal.core);
    ctx.fillStyle = barGrad; ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,248,236,0.74)";
    ctx.font = '700 20px "Pixelify Sans", monospace';
    ctx.fillText(`LONGSHOT  •  ${state.selectedTheme.toUpperCase()}  •  ${state.selectedDifficulty.toUpperCase()}`, W / 2, 84);

    // Centered Player Avatar Badge + Display Name (never overlaps big score!)
    if (window.LONGSHOT_AVATARS && window.LONGSHOT_AVATARS.drawAvatarCanvas) {
      ctx.font = '700 22px "Pixelify Sans", monospace';
      const nameW = ctx.measureText(state.playerName).width;
      const groupW = 54 + 12 + nameW;
      const startX = W / 2 - groupW / 2;
      window.LONGSHOT_AVATARS.drawAvatarCanvas(ctx, startX + 27, 126, 25, state.selectedAvatar);
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(state.playerName, startX + 64, 133);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF"; ctx.font = '700 72px "Space Grotesk", sans-serif';
    ctx.fillText(`${state.totalDistance.toLocaleString("en-US")} m`, W / 2, 206);

    ctx.fillStyle = "#FFD166"; ctx.font = '700 24px "Pixelify Sans", monospace';
    ctx.fillText(stage.rank, W / 2, 248);

    const hits = state.roundLog.filter((e) => e.mode === "hit" && e.distance > 0).sort((a, b) => b.distance - a.distance);
    const longest = hits[0], shortest = hits.length ? hits[hits.length - 1] : null;
    const boxGap = 24, boxW = (W - 164 - boxGap) / 2;

    roundRectPath(ctx, 82, 274, boxW, 102, 18);
    ctx.fillStyle = "rgba(114, 239, 221, 0.12)"; ctx.fill();
    ctx.strokeStyle = "rgba(114, 239, 221, 0.45)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#72EFDD"; ctx.font = '700 16px "Pixelify Sans", monospace'; ctx.fillText("LONGEST SHOT", 104, 304);
    ctx.fillStyle = "#FFFFFF"; ctx.font = '700 24px "Space Grotesk", sans-serif'; ctx.fillText(longest ? longest.answer.slice(0, 22) : "—", 104, 338);
    ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.font = '500 15px "Space Grotesk", sans-serif'; ctx.fillText(longest ? `${longest.tierLabel} · ${formatMeters(longest.distance)}` : "No hits yet", 104, 362);

    const sBoxX = 82 + boxW + boxGap;
    roundRectPath(ctx, sBoxX, 274, boxW, 102, 18);
    ctx.fillStyle = "rgba(244, 162, 97, 0.12)"; ctx.fill();
    ctx.strokeStyle = "rgba(244, 162, 97, 0.45)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#F4A261"; ctx.font = '700 16px "Pixelify Sans", monospace'; ctx.fillText("SHORTEST SHOT", sBoxX + 22, 304);
    ctx.fillStyle = "#FFFFFF"; ctx.font = '700 24px "Space Grotesk", sans-serif'; ctx.fillText(shortest ? shortest.answer.slice(0, 22) : "—", sBoxX + 22, 338);
    ctx.fillStyle = "rgba(255,255,255,0.72)"; ctx.font = '500 15px "Space Grotesk", sans-serif'; ctx.fillText(shortest ? `${shortest.tierLabel} · ${formatMeters(shortest.distance)}` : "No hits yet", sBoxX + 22, 362);

    ctx.fillStyle = "rgba(255,248,236,0.75)"; ctx.font = '700 17px "Pixelify Sans", monospace';
    ctx.fillText(useTwoCols ? `ARROW FLIGHT LOG (${count} SHOTS • 2-COL)` : "ARROW FLIGHT LOG", 82, 418);
    ctx.textAlign = "right"; ctx.font = '500 15px "Space Grotesk", sans-serif'; ctx.fillText("0 m ────── 1,000 m", W - 82, 418);

    const colGap = 32;
    const colW = useTwoCols ? (W - 164 - colGap) / 2 : (W - 164);

    state.roundLog.forEach((entry, idx) => {
      const col = useTwoCols ? (idx >= rowsPerCol ? 1 : 0) : 0;
      const row = useTwoCols ? (idx % rowsPerCol) : idx;
      const rx = 82 + col * (colW + colGap);
      const ry = 442 + row * rowH;

      const labelW = useTwoCols ? 190 : 250;
      const ptsW = 74;
      const trackX = rx + labelW;
      const trackW = colW - labelW - ptsW;

      ctx.textAlign = "left";
      ctx.fillStyle = entry.distance > 0 ? "#FFFFFF" : "rgba(255,255,255,0.45)";
      ctx.font = `600 ${useTwoCols ? 15 : 18}px "Space Grotesk", sans-serif`;
      ctx.fillText(`${idx + 1}. ${entry.answer}`.slice(0, useTwoCols ? 18 : 22), rx, ry + 20);

      roundRectPath(ctx, trackX, ry + 8, trackW, 13, 6.5);
      ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.fill();

      if (entry.distance > 0) {
        const fw = Math.max(16, trackW * (TIER_MAP.get(entry.tier).barPct / 100));
        roundRectPath(ctx, trackX, ry + 8, fw, 13, 6.5);
        const fg = ctx.createLinearGradient(trackX, 0, trackX + fw, 0);
        fg.addColorStop(0, streakPal.outer); fg.addColorStop(0.65, streakPal.mid); fg.addColorStop(1, streakPal.core);
        ctx.fillStyle = fg; ctx.fill();
        // Streak accent sparks along trail
        for (let sx = trackX + 10; sx < trackX + fw - 14; sx += 22) {
          ctx.fillStyle = "rgba(255,255,255,0.65)";
          if (state.selectedStreak === "bubbles") {
            ctx.beginPath(); ctx.arc(sx, ry + 14.5 + ((sx % 3) - 1) * 1.5, 2.2, 0, Math.PI * 2); ctx.fill();
          } else if (state.selectedStreak === "sparkles" || state.selectedStreak === "frost") {
            ctx.fillRect(sx - 1.5, ry + 13, 3, 3);
          } else {
            ctx.fillRect(sx, ry + 12.5, 7, 3);
          }
        }
        drawMiniArrowCanvas(ctx, trackX + fw + 6, ry + 14.5, streakPal);
      }

      ctx.textAlign = "right";
      ctx.fillStyle = entry.distance > 0 ? "#FFD166" : "rgba(255,255,255,0.45)";
      ctx.font = `700 ${useTwoCols ? 15 : 17}px "Pixelify Sans", monospace`;
      ctx.fillText(entry.distance > 0 ? `${entry.distance}m` : "0m", rx + colW, ry + 20);
    });

    ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,248,236,0.48)";
    ctx.font = '600 16px "Pixelify Sans", monospace';
    ctx.fillText("Rare-Answer Archery Trivia • Play Longshot", W / 2, H - 62);
  }

  function openShareModal() {
    renderSharePosterCanvas();
    els.shareModalStatus.textContent = "";
    els.btnCopyShareLabel.textContent = "Copy to Clipboard";
    els.shareModal.classList.remove("hidden");
  }

  function closeShareModal() {
    els.shareModal.classList.add("hidden");
  }

  function downloadPosterPng(statusMsg = "Screenshot saved as longshot-score.png!") {
    renderSharePosterCanvas();
    return new Promise((resolve) => {
      els.sharePosterCanvas.toBlob((blob) => {
        if (!blob) { resolve(null); return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `longshot-${state.selectedTheme.toLowerCase().replace(/\s+/g, "-")}-${state.totalDistance}m.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        els.shareModalStatus.textContent = statusMsg;
        resolve(blob);
      }, "image/png");
    });
  }

  async function copyShareText() {
    const text = buildShareText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        els.btnCopyShareLabel.textContent = "Copied!";
        els.shareModalStatus.textContent = "Score summary copied to clipboard.";
        window.setTimeout(() => { els.btnCopyShareLabel.textContent = "Copy to Clipboard"; }, 2200);
        return true;
      } catch { /* fallback */ }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      els.btnCopyShareLabel.textContent = "Copied!";
      els.shareModalStatus.textContent = "Score summary copied to clipboard.";
      return true;
    } catch {
      els.shareModalStatus.textContent = "Copy unavailable in this browser.";
      return false;
    } finally {
      document.body.removeChild(ta);
    }
  }

  function handleShare() {
    openShareModal();
  }

  /* ------------------------------------------------------------------
     Event Wiring & Init
  ------------------------------------------------------------------ */
  els.btnRetryLoad.addEventListener("click", loadQuestions);
  els.btnStart.addEventListener("click", () => startGame(false));
  els.answerForm.addEventListener("submit", handleSubmit);
  els.btnSkip.addEventListener("click", handleSkip);
  els.btnNext.addEventListener("click", handleNext);

  if (els.countSlider) {
    els.countSlider.addEventListener("input", () => {
      setQuestionCount(els.countSlider.value);
      renderThemeSelector();
      renderDifficultySelector();
    });
  }
  if (els.btnCountDec) {
    els.btnCountDec.addEventListener("click", () => {
      setQuestionCount(state.questionCount - 1);
      renderThemeSelector();
      renderDifficultySelector();
    });
  }
  if (els.btnCountInc) {
    els.btnCountInc.addEventListener("click", () => {
      setQuestionCount(state.questionCount + 1);
      renderThemeSelector();
      renderDifficultySelector();
    });
  }
  if (els.presetPills) {
    els.presetPills.forEach((btn) => {
      btn.addEventListener("click", () => {
        setQuestionCount(btn.dataset.count);
        renderThemeSelector();
        renderDifficultySelector();
      });
    });
  }
  els.answerInput.addEventListener("input", () => {
    if (els.feedbackMsg.textContent) clearFeedback();
    if (state.pendingSuggestion) clearSuggestion();
  });

  els.btnSuggestion.addEventListener("click", async () => {
    if (!state.pendingSuggestion || state.awaitingNext || state.isAnimatingShot || state.isAdvancingTimeout) return;
    const { item, rawInput } = state.pendingSuggestion;
    els.answerInput.value = item.label;
    await fireAcceptedShot(item.match, item.label, rawInput.trim());
  });

  els.btnSuggestionDismiss.addEventListener("click", () => {
    clearSuggestion();
    els.answerInput.focus();
  });

  function returnToStart() {
    stopTimer();
    els.flightCounter.classList.add("hidden");
    els.timeoutToast.classList.add("hidden");
    renderThemeSelector();
    if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.setMusicTheme("menu");
    renderDifficultySelector();
    updateStartGate();
    applySkyStage(0);
    if (state.engine) state.engine.resetAll();
    state.mpActive = false;
    document.body.classList.remove("is-multiplayer");
    if (els.btnNext) els.btnNext.classList.remove("hidden");
    document.body.classList.remove("has-combo");
    document.body.style.removeProperty("--biome-tint");
    showScreen(els.screenStart);
  }

  els.btnQuitHome.addEventListener("click", returnToStart);
  els.btnChangeTheme.addEventListener("click", returnToStart);
  els.btnPlayAgain.addEventListener("click", () => startGame(false));
  els.btnShare.addEventListener("click", handleShare);

  // Avatar Profile Modal wiring
  if (els.btnOpenAvatars) els.btnOpenAvatars.addEventListener("click", openAvatarModal);
  if (els.btnCloseAvatars) els.btnCloseAvatars.addEventListener("click", closeAvatarModal);
  if (els.btnSaveAvatar) els.btnSaveAvatar.addEventListener("click", closeAvatarModal);
  if (els.btnExportMisses) els.btnExportMisses.addEventListener("click", exportMissLog);
  if (els.btnExportLearned) els.btnExportLearned.addEventListener("click", exportLearnedAnswers);
  if (els.btnResetCancel) {
    els.btnResetCancel.addEventListener("click", () => {
      state.pendingResetThemes = null;
      els.resetPoolModal.classList.add("hidden");
    });
  }
  if (els.btnResetConfirm) {
    els.btnResetConfirm.addEventListener("click", () => {
      const list = state.pendingResetThemes || [];
      for (const t of list) delete state.seenByTheme[t];
      saveSeenByTheme();
      state.pendingResetThemes = null;
      els.resetPoolModal.classList.add("hidden");
      startGame(true);
    });
  }
  if (els.avatarModal) {
    els.avatarModal.addEventListener("click", (e) => {
      if (e.target === els.avatarModal) closeAvatarModal();
    });
  }
  if (els.playerNameInput) {
    els.playerNameInput.addEventListener("input", () => savePlayerName(els.playerNameInput.value));
  }

  // Theme Modal wiring
  els.btnOpenThemes.addEventListener("click", openThemeModal);
  els.btnCloseThemes.addEventListener("click", closeThemeModal);
  els.themeModal.addEventListener("click", (e) => {
    if (e.target === els.themeModal) closeThemeModal();
  });

  // Share Modal wiring
  els.btnCloseShare.addEventListener("click", closeShareModal);
  els.shareModal.addEventListener("click", (e) => {
    if (e.target === els.shareModal) closeShareModal();
  });
  els.btnScreenshot.addEventListener("click", () => downloadPosterPng());
  els.btnCopyShare.addEventListener("click", copyShareText);
  els.btnShareWhatsapp.addEventListener("click", () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildShareText())}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });
  els.btnShareGmail.addEventListener("click", () => {
    const subj = `My Longshot Score: ${formatMeters(state.totalDistance)}`;
    const url = `https://mail.google.com/mail/?view=cm&su=${encodeURIComponent(subj)}&body=${encodeURIComponent(buildShareText())}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });
  els.btnShareInstagram.addEventListener("click", async () => {
    await copyShareText();
    await downloadPosterPng("Image saved & caption copied — open Instagram to post!");
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  });

  // Close open modals on Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (els.resetPoolModal && !els.resetPoolModal.classList.contains("hidden")) { state.pendingResetThemes = null; els.resetPoolModal.classList.add("hidden"); }
      if (els.avatarModal && !els.avatarModal.classList.contains("hidden")) closeAvatarModal();
      if (!els.themeModal.classList.contains("hidden")) closeThemeModal();
      if (!els.shareModal.classList.contains("hidden")) closeShareModal();
    }
  });

  if (els.btnUiMode) {
    els.btnUiMode.addEventListener("click", () => {
      applyUiMode(state.uiMode === "dark" ? "light" : "dark");
    });
  }
  function syncSoundToggleIcon() {
    if (!els.soundToggleIcon || !window.LONGSHOT_SFX) return;
    const isMuted = window.LONGSHOT_SFX.isMuted();
    els.soundToggleIcon.textContent = isMuted ? "🔇" : "🔊";
    if (els.btnSoundToggle) {
      els.btnSoundToggle.classList.toggle("is-muted", isMuted);
      els.btnSoundToggle.setAttribute("aria-label", isMuted ? "Unmute sound effects" : "Mute sound effects");
      els.btnSoundToggle.setAttribute("title", isMuted ? "Sound effects OFF — click to turn ON" : "Sound effects ON — click to turn OFF (music stays on)");
    }
  }
  if (els.btnSoundToggle) {
    syncSoundToggleIcon();
    els.btnSoundToggle.addEventListener("click", () => {
      if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.toggleMute();
      syncSoundToggleIcon();
    });
  }
  function syncMusicToggleIcon() {
    if (!els.musicToggleIcon || !window.LONGSHOT_SFX) return;
    const isOff = window.LONGSHOT_SFX.isMusicMuted();
    els.musicToggleIcon.textContent = isOff ? "🔕" : "🎵";
    if (els.btnMusicToggle) {
      els.btnMusicToggle.classList.toggle("is-muted", isOff);
      els.btnMusicToggle.setAttribute("aria-label", isOff ? "Unmute background music" : "Mute background music");
      els.btnMusicToggle.setAttribute("title", isOff ? "Background music OFF — click to turn ON" : "Background music ON — click to turn OFF (SFX stay on)");
    }
  }
  if (els.btnMusicToggle) {
    syncMusicToggleIcon();
    els.btnMusicToggle.addEventListener("click", () => {
      if (window.LONGSHOT_SFX) window.LONGSHOT_SFX.toggleMusicMute();
      syncMusicToggleIcon();
    });
  }
  if (els.sliderMusicVol && window.LONGSHOT_SFX) {
    els.sliderMusicVol.value = String(Math.round(window.LONGSHOT_SFX.getMusicVolume() * 100));
    els.sliderMusicVol.addEventListener("input", () => {
      window.LONGSHOT_SFX.setMusicVolume(Number(els.sliderMusicVol.value) / 100);
    });
  }
  if (els.sliderSfxVol && window.LONGSHOT_SFX) {
    els.sliderSfxVol.value = String(Math.round(window.LONGSHOT_SFX.getSfxVolume() * 100));
    els.sliderSfxVol.addEventListener("input", () => {
      window.LONGSHOT_SFX.setSfxVolume(Number(els.sliderSfxVol.value) / 100);
    });
  }
  // Tactile UI select/click sounds across cards, pills, and buttons
  document.addEventListener("click", (ev) => {
    if (!window.LONGSHOT_SFX) return;
    const target = ev.target && ev.target.closest ? ev.target.closest("button, .streak-tile, .theme-row-btn, .avatar-tile") : null;
    if (!target || target.id === "btn-sound-toggle" || target.id === "btn-music-toggle" || target.id === "btn-shoot" || target.id === "btn-skip") return;
    if (target.matches(".theme-row-btn, .streak-tile, .avatar-tile, .diff-card, .qcount-pill, .timer-preset-pill")) {
      window.LONGSHOT_SFX.select();
    } else {
      window.LONGSHOT_SFX.click();
    }
  });

  if (els.timerSlider) {
    els.timerSlider.addEventListener("input", () => setTimerSec(els.timerSlider.value));
  }
  if (els.btnTimerDec) {
    els.btnTimerDec.addEventListener("click", () => setTimerSec(state.timerSec - 5));
  }
  if (els.btnTimerInc) {
    els.btnTimerInc.addEventListener("click", () => setTimerSec(state.timerSec + 5));
  }
  if (els.timerPresetPills) {
    els.timerPresetPills.forEach((btn) => {
      btn.addEventListener("click", () => setTimerSec(btn.dataset.timer));
    });
  }

  // Helper for synchronized exact-second multiplayer countdown before each question
  function beginMpSyncWindow(roundStartsAt, roundEndsAt, onGo) {
    stopMpSyncCountdown();
    state.mpRoundStartsAt = Number(roundStartsAt) || 0;
    state.mpRoundEndsAt = Number(roundEndsAt) || 0;
    const ov = document.getElementById("mp-sync-overlay");
    const lbl = document.getElementById("mp-sync-label");
    const num = document.getElementById("mp-sync-num");
    const serverEst = Date.now() + state.mpClockOffsetMs;
    const remainMs = state.mpRoundStartsAt - serverEst;

    if (!state.mpRoundStartsAt || remainMs <= 120) {
      if (ov) ov.classList.add("hidden");
      onGo();
      return;
    }

    stopTimer();
    els.answerInput.disabled = true;
    els.btnShoot.disabled = true;
    els.btnSkip.disabled = true;
    if (ov) ov.classList.remove("hidden");
    let lastBeep = -1;

    const tickSync = () => {
      if (!state.mpActive) {
        stopMpSyncCountdown();
        return;
      }
      const left = state.mpRoundStartsAt - (Date.now() + state.mpClockOffsetMs);
      if (left <= 0) {
        stopMpSyncCountdown();
        onGo();
        return;
      }
      const sec = Math.max(1, Math.ceil(left / 1000));
      if (lbl) lbl.textContent = sec === 1 ? "Draw!" : "Get Ready";
      if (num) num.textContent = String(sec);
      if (sec !== lastBeep) {
        lastBeep = sec;
        if (window.LONGSHOT_SFX && window.LONGSHOT_SFX.tick) window.LONGSHOT_SFX.tick(sec + 2);
      }
      state.mpSyncRaf = requestAnimationFrame(tickSync);
    };
    state.mpSyncRaf = requestAnimationFrame(tickSync);
  }

  // Expose clean bridge for multiplayer.js (zero duplication of trivia/canvas/audio logic!)
  window.LONGSHOT_MP_BRIDGE = {
    getProfile() {
      return {
        name: state.playerName || "Archer",
        avatar: state.selectedAvatar || "ranger",
        streak: state.selectedStreak || "fire",
      };
    },
    getTierLabel(tierKey) {
      const info = TIER_MAP.get(tierKey);
      return info ? info.label : "";
    },
    formatMeters,
    buildMiniArrowSvg,
    isAnimatingShot() {
      return Boolean(state.isAnimatingShot);
    },
    async preloadLite() {
      try { await ensureLiteLoaded(); } catch { /* fallback handled on start */ }
    },
    async preloadTheme(theme) {
      if (!theme) return;
      try { await ensureThemeLoaded(theme); } catch { /* fallback handled on submit */ }
    },
    syncClockAndBounds(serverNow, roundStartsAt, roundEndsAt) {
      if (typeof serverNow === "number" && serverNow > 0) {
        const sample = serverNow - Date.now();
        state.mpClockOffsetMs = state.mpClockOffsetMs === 0
          ? sample
          : (state.mpClockOffsetMs * 0.65) + (sample * 0.35);
      }
      if (typeof roundStartsAt === "number" && roundStartsAt > 0) {
        state.mpRoundStartsAt = roundStartsAt;
      }
      if (typeof roundEndsAt === "number" && roundEndsAt > 0) {
        state.mpRoundEndsAt = roundEndsAt;
      }
    },
    getSeenIds(theme) {
      const wantTheme = theme || "General Knowledge";
      if (wantTheme === MIXED_THEME) {
        const out = [];
        for (const t of Object.keys(state.seenByTheme || {})) {
          const arr = state.seenByTheme[t];
          if (Array.isArray(arr)) out.push(...arr);
        }
        return out.slice(-800);
      }
      const arr = state.seenByTheme[wantTheme];
      return Array.isArray(arr) ? arr.slice(-800) : [];
    },
    async pickQuestionIds(theme, difficulty, count, aiMode = "ai-first", serverAvoidIds = []) {
      const wantTheme = theme || "General Knowledge";
      let source = [];
      if (aiMode !== "offline") {
        await ensureLiteLoaded();
        source = wantTheme === MIXED_THEME
          ? (state.liteQuestions || [])
          : (state.liteByTheme.get(wantTheme) || []);
      } else {
        if (wantTheme === MIXED_THEME) {
          await Promise.all(state.themes.map((t) => ensureThemeLoaded(t)));
          source = state.allQuestions;
        } else {
          await ensureThemeLoaded(wantTheme);
          source = state.questionsByTheme.get(wantTheme) || [];
        }
      }

      // Combine local seenByTheme + EVERY player's permanent Redis seen IDs!
      const seenSet = new Set(Array.isArray(serverAvoidIds) ? serverAvoidIds : []);
      if (wantTheme === MIXED_THEME) {
        for (const t of state.themes) {
          for (const id of getSeenSetForTheme(t)) seenSet.add(id);
        }
      } else {
        for (const id of getSeenSetForTheme(wantTheme)) seenSet.add(id);
      }

      // Strictly prefer UNSEEN questions from requested difficulty first,
      // then expand to UNSEEN questions from other difficulties in the same theme
      // (so all 119 GK questions play with zero repeats before recycling!).
      const order = difficulty === "easy"
        ? ["easy", "medium", "hard"]
        : difficulty === "hard"
          ? ["hard", "medium", "easy"]
          : ["medium", "easy", "hard"];

      const picked = [];
      const pickedIds = new Set();
      for (const d of order) {
        if (picked.length >= count) break;
        const unseenBucket = shuffle(source.filter((q) => q.difficulty === d && !seenSet.has(q.id)));
        for (const q of unseenBucket) {
          if (picked.length >= count) break;
          if (!pickedIds.has(q.id)) {
            picked.push(q);
            pickedIds.add(q.id);
          }
        }
      }

      // Only after EVERY single question in this theme has been played by the group,
      // start a brand-new cryptographically shuffled cycle!
      if (picked.length < count) {
        const freshPool = shuffle(source.filter((q) => !pickedIds.has(q.id)));
        for (const q of freshPool) {
          if (picked.length >= count) break;
          picked.push(q);
          pickedIds.add(q.id);
        }
      }

      // Also save locally right away
      for (const q of picked) {
        const list = Array.isArray(state.seenByTheme[q.theme]) ? state.seenByTheme[q.theme] : [];
        if (!list.includes(q.id)) list.push(q.id);
        state.seenByTheme[q.theme] = list;
      }
      saveSeenByTheme();
      return shuffle(picked).map((q) => q.id);
    },
    async startMultiplayerRound({ theme, difficulty, timerSec, aiMode, questionIds, qIndex, totalScore, serverNow, roundStartsAt, roundEndsAt }) {
      const wantTheme = theme || "General Knowledge";
      const wantAiMode = aiMode === "offline" ? "offline" : "ai-first";
      let byId = new Map();
      if (wantAiMode !== "offline") {
        await ensureLiteLoaded();
        byId = state.liteById;
      } else {
        if (wantTheme === MIXED_THEME) {
          await Promise.all(state.themes.map((t) => ensureThemeLoaded(t)));
          byId = new Map(state.allQuestions.map((q) => [q.id, q]));
        } else {
          await ensureThemeLoaded(wantTheme);
          byId = new Map((state.questionsByTheme.get(wantTheme) || []).map((q) => [q.id, q]));
        }
      }
      const roundQs = (questionIds || []).map((id) => byId.get(id)).filter(Boolean);
      if (!roundQs.length) throw new Error("Could not load room questions.");

      // Record played IDs in THIS player's localStorage too so whoever hosts next skips them!
      for (const q of roundQs) {
        const list = Array.isArray(state.seenByTheme[q.theme]) ? state.seenByTheme[q.theme] : [];
        if (!list.includes(q.id)) list.push(q.id);
        state.seenByTheme[q.theme] = list;
      }
      saveSeenByTheme();

      state.mpActive = true;
      document.body.classList.add("is-multiplayer");
      state.mpAiMode = wantAiMode;
      state.mpHasSubmittedCurrent = false;
      this.syncClockAndBounds(serverNow, roundStartsAt, roundEndsAt);

      state.selectedTheme = wantTheme;
      state.selectedDifficulty = difficulty || "easy";
      state.timerSec = Math.max(10, Math.min(60, Number(timerSec) || 25));
      state.roundQuestions = roundQs;
      state.currentIndex = Math.max(0, Math.min(roundQs.length - 1, Number(qIndex) || 0));
      state.totalDistance = Number(totalScore) || 0;
      state.roundLog = [];
      state.comboCount = 0;
      state.awaitingNext = false;
      state.isAnimatingShot = false;
      state.isAdvancingTimeout = false;
      state.isCheckingAi = false;
      state.timerPausedForAi = false;
      state.aiPausedTotalMs = 0;
      state.aiPauseStartedMs = 0;

      // Preload full offline theme JSON silently in background so offline checks are 0 ms!
      ensureThemeLoaded(wantTheme).catch(() => {});

      els.hudTheme.textContent = `${wantTheme} · ${capitalize(state.selectedDifficulty)}`;
      if (window.LONGSHOT_SFX) {
        window.LONGSHOT_SFX.setSkyDepth(state.totalDistance);
        window.LONGSHOT_SFX.setMusicTheme(wantTheme);
      }
      if (state.engine) {
        state.engine.setStreak(state.selectedStreak);
        if (state.engine.setAvatar) state.engine.setAvatar(state.selectedAvatar);
        state.engine.resetAll();
        if (state.engine.setQuiver) state.engine.setQuiver(roundQs.length - state.currentIndex, roundQs.length);
      }
      updateMeter();
      renderCurrentQuestion();
      if (els.btnNext) els.btnNext.classList.add("hidden");
      showScreen(els.screenPlay);

      beginMpSyncWindow(roundStartsAt, roundEndsAt, () => {
        els.answerInput.disabled = false;
        els.btnShoot.disabled = false;
        els.btnSkip.disabled = false;
        startTimer();
        els.answerInput.focus();
      });
    },
    async syncMultiplayerQuestion({ qIndex, totalScore, serverNow, roundStartsAt, roundEndsAt }) {
      if (!state.mpActive) return;
      state.totalDistance = Number(totalScore) || state.totalDistance;
      state.currentIndex = Math.max(0, Math.min(state.roundQuestions.length - 1, Number(qIndex) || 0));
      state.awaitingNext = false;
      state.isAdvancingTimeout = false;
      state.isCheckingAi = false;
      state.timerPausedForAi = false;
      state.aiPausedTotalMs = 0;
      state.aiPauseStartedMs = 0;
      state.mpHasSubmittedCurrent = false;
      this.syncClockAndBounds(serverNow, roundStartsAt, roundEndsAt);

      els.resultPanel.classList.add("hidden");
      els.timeoutToast.classList.add("hidden");
      // Non-blocking archer relocate so player sees question instantly!
      if (state.engine && state.engine.relocateArcher) {
        state.engine.relocateArcher().catch(() => {});
      }
      if (state.engine && state.engine.setQuiver) {
        state.engine.setQuiver(state.roundQuestions.length - state.currentIndex, state.roundQuestions.length);
      }
      updateMeter();
      renderCurrentQuestion();
      if (els.btnNext) els.btnNext.classList.add("hidden");

      beginMpSyncWindow(roundStartsAt, roundEndsAt, () => {
        els.answerInput.disabled = false;
        els.btnShoot.disabled = false;
        els.btnSkip.disabled = false;
        startTimer();
        els.answerInput.focus();
      });
    },
    setPlayerTotal(total) {
      state.totalDistance = Number(total) || 0;
      updateMeter();
    },
    getCurrentPrompt() {
      const q = state.roundQuestions[state.currentIndex];
      return q ? q.prompt : "";
    },
    exitMultiplayerToMenu() {
      state.mpActive = false;
      document.body.classList.remove("is-multiplayer");
      state.mpHasSubmittedCurrent = false;
      state.mpRoundStartsAt = 0;
      state.mpRoundEndsAt = 0;
      stopMpSyncCountdown();
      stopTimer();
      returnToStart();
    },
    getReady() {
      return state.themes.length > 0;
    },
  };

  // Init
  state.bestScores = loadBestScores();
  state.selectedStreak = loadSelectedStreak();
  state.selectedAvatar = loadSelectedAvatar();
  state.playerName = loadPlayerName();
  state.seenByTheme = loadSeenByTheme();
  state.aiCache = loadAiCache();
  applyUiMode(loadUiMode());
  setQuestionCount(loadQuestionCount());
  setTimerSec(loadTimerSec());
  renderProfileUi();
  document.body.dataset.streak = state.selectedStreak;
  loadQuestions();
})();