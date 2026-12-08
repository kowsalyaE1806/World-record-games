(() => {
  "use strict";

  const WORLD_W = 900;
  const WORLD_H = 560;
  const STORAGE_KEY = "eclipse_aperture_progress_v1";

  // ---------------------------------------------------------------------------
  // LEVEL DEFINITIONS (3 Complete Distinct Puzzles)
  // ---------------------------------------------------------------------------
  const LEVEL_DEFS = [
    {
      id: 1,
      title: "Solar Alignment",
      shortTitle: "Level 1 \u2022 Solar Alignment",
      eclipseType: "Solar Eclipse",
      difficulty: "Introductory",
      icon: "assets/solar-icon.svg",
      description:
        "Align the Sun, Moon, and Earth along the horizontal corridor to channel sunlight through the Target Aperture and cast a Solar Eclipse.",
      objective:
        "Channel sunlight through the Aperture and align the Moon between Aperture and Earth.",
      maxMoves: null,
      parMoves: 3,
      sunEffectiveRadius: 26,
      aperture: {
        x: 335,
        y: 280,
        angle: 0,
        gapWidth: 104,
        shieldLength: 48
      },
      obstacles: [
        { x: 225, y: 198, r: 34, seed: 1.2 },
        { x: 225, y: 362, r: 34, seed: 2.7 }
      ],
      bodies: [
        {
          id: "sun",
          label: "Sun",
          kind: "sun",
          r: 38,
          startNode: 0,
          solutionNode: 1,
          trackType: "line",
          nodes: [
            { x: 120, y: 145 },
            { x: 120, y: 280 },
            { x: 120, y: 415 }
          ]
        },
        {
          id: "earth",
          label: "Earth",
          kind: "earth",
          r: 35,
          startNode: 2,
          solutionNode: 1,
          trackType: "arc",
          nodes: [
            { x: 750, y: 165 },
            { x: 765, y: 280 },
            { x: 750, y: 395 }
          ]
        },
        {
          id: "moon",
          label: "Moon",
          kind: "moon",
          r: 22,
          startNode: 0,
          solutionNode: 1,
          trackType: "arc",
          nodes: [
            { x: 505, y: 165 },
            { x: 530, y: 280 },
            { x: 505, y: 395 },
            { x: 455, y: 215 }
          ]
        }
      ],
      hints: [
        "Move the Sun to the middle node so its beam avoids the asteroids and shines cleanly through the Target Aperture.",
        "Move Earth to the middle alignment node directly inside the golden Aperture beam.",
        "Move the Moon to the center node between the Aperture and Earth to cast an umbra shadow across Earth!"
      ],
      tutorialOpening:
        "Welcome! Click or drag the Sun to the middle orbital node so its light passes through the glowing Target Aperture."
    },
    {
      id: 2,
      title: "Lunar Shadow Challenge",
      shortTitle: "Level 2 \u2022 Lunar Shadow",
      eclipseType: "Lunar Eclipse",
      difficulty: "Intermediate",
      icon: "assets/lunar-icon.svg",
      description:
        "Navigate past dense asteroid clusters and shifting lunar orbits. Direct light through the tilted Aperture onto Earth to shadow the Moon.",
      objective:
        "Shine light through the tilted Aperture onto Earth, and place the Moon inside Earth's shadow cone.",
      maxMoves: 10,
      parMoves: 3,
      sunEffectiveRadius: 24,
      aperture: {
        x: 335,
        y: 197,
        angle: 0.3097, // atan2(0.32, 1) ~ 17.7 deg
        gapWidth: 92,
        shieldLength: 48
      },
      obstacles: [
        { x: 250, y: 305, r: 36, seed: 3.1 },
        { x: 430, y: 380, r: 40, seed: 4.5 },
        { x: 445, y: 118, r: 32, seed: 5.9 }
      ],
      bodies: [
        {
          id: "sun",
          label: "Sun",
          kind: "sun",
          r: 36,
          startNode: 1,
          solutionNode: 0,
          trackType: "arc",
          nodes: [
            { x: 125, y: 130 },
            { x: 110, y: 240 },
            { x: 115, y: 355 },
            { x: 145, y: 455 }
          ]
        },
        {
          id: "earth",
          label: "Earth",
          kind: "earth",
          r: 34,
          startNode: 1,
          solutionNode: 0,
          trackType: "arc",
          nodes: [
            { x: 550, y: 266 },
            { x: 515, y: 375 },
            { x: 620, y: 195 },
            { x: 465, y: 330 }
          ]
        },
        {
          id: "moon",
          label: "Moon",
          kind: "moon",
          r: 20,
          orbitHost: "earth",
          orbitRadius: 135,
          startNode: 3,
          solutionNode: 0,
          trackType: "ring",
          nodes: [
            { angle: 0.3097 },
            { angle: 0.3097 + Math.PI / 3 },
            { angle: 0.3097 + (2 * Math.PI) / 3 },
            { angle: 0.3097 + Math.PI },
            { angle: 0.3097 + (4 * Math.PI) / 3 },
            { angle: 0.3097 + (5 * Math.PI) / 3 }
          ]
        }
      ],
      hints: [
        "Asteroid clusters block the lower corridors. Move the Sun to its uppermost alignment node (top-left).",
        "Move Earth to the central node inside the diagonal Aperture beam (moving Earth carries the Moon's orbit with it!).",
        "Rotate the Moon around Earth to the far-right orbital node so it sits inside Earth's dark Umbra shadow (Blood Moon!)."
      ],
      tutorialOpening: null
    },
    {
      id: 3,
      title: "Eclipse Master",
      shortTitle: "Level 3 \u2022 Eclipse Master",
      eclipseType: "Reflected Solar Eclipse",
      difficulty: "Master",
      icon: "assets/master-icon.svg",
      description:
        "An Obsidian Barrier blocks direct light! Bounce sunlight off the Solar Reflector Satellite through the narrow Aperture with limited moves.",
      objective:
        "Reflect sunlight through the narrow Aperture and cast a Solar Eclipse onto Earth within 6 moves.",
      maxMoves: 6,
      parMoves: 4,
      sunEffectiveRadius: 24,
      aperture: {
        x: 489,
        y: 242,
        angle: 0.62832, // 36 deg
        gapWidth: 78,
        shieldLength: 48
      },
      obstacles: [
        { x: 285, y: 205, r: 44, seed: 6.4 },
        { x: 325, y: 290, r: 46, seed: 7.8 },
        { x: 370, y: 360, r: 42, seed: 8.9 },
        { x: 425, y: 292, r: 25, seed: 1.7 }
      ],
      bodies: [
        {
          id: "sun",
          label: "Sun",
          kind: "sun",
          r: 35,
          startNode: 1,
          solutionNode: 0,
          trackType: "line",
          nodes: [
            { x: 115, y: 130 },
            { x: 115, y: 270 },
            { x: 115, y: 415 }
          ]
        },
        {
          id: "reflector",
          label: "Solar Reflector",
          kind: "reflector",
          r: 36,
          halfLen: 54,
          mirrorAngle: Math.PI / 10, // 18 deg tangent -> normal (-0.3090, 0.9511) reflects horizontal to 36 deg
          startNode: 0,
          solutionNode: 1,
          trackType: "line",
          nodes: [
            { x: 250, y: 130 },
            { x: 335, y: 130 },
            { x: 420, y: 130 }
          ]
        },
        {
          id: "earth",
          label: "Earth",
          kind: "earth",
          r: 34,
          startNode: 1,
          solutionNode: 0,
          trackType: "arc",
          nodes: [
            { x: 715, y: 406 },
            { x: 745, y: 285 },
            { x: 645, y: 445 }
          ]
        },
        {
          id: "moon",
          label: "Moon",
          kind: "moon",
          r: 21,
          orbitHost: "earth",
          orbitRadius: 120,
          startNode: 3,
          solutionNode: 2,
          trackType: "ring",
          nodes: [
            { angle: 0.62832 },
            { angle: 0.62832 + Math.PI / 2 },
            { angle: 0.62832 + Math.PI },
            { angle: 0.62832 + (3 * Math.PI) / 2 }
          ]
        }
      ],
      hints: [
        "Direct sunlight is blocked by the Obsidian Barrier! First move the Sun to the top node to aim along the upper corridor.",
        "Slide the Solar Reflector Satellite to the middle node so it bounces the beam through the 36\u00b0 Target Aperture.",
        "Move Earth to the lower-right alignment node right along the reflected Aperture beam.",
        "Position the Moon at the upper-left node on Earth's ring (between the Aperture and Earth) to eclipse Earth!"
      ],
      tutorialOpening: null
    }
  ];

  // ---------------------------------------------------------------------------
  // AUDIO SYNTHESIZER (Web Audio API - Safe & Self-Contained)
  // ---------------------------------------------------------------------------
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, duration, type = "sine", gainVal = 0.08, delay = 0, slideTo = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this.tone(540, 0.07, "triangle", 0.06);
    }

    playSelect() {
      this.tone(480, 0.09, "sine", 0.07, 0, 680);
    }

    playMove() {
      this.tone(240, 0.16, "sine", 0.07, 0, 420);
      this.tone(620, 0.08, "triangle", 0.05, 0.11);
    }

    playBlocked() {
      this.tone(170, 0.14, "sawtooth", 0.05, 0, 120);
    }

    playApertureLit() {
      this.tone(523.25, 0.22, "sine", 0.06, 0);
      this.tone(659.25, 0.24, "sine", 0.05, 0.06);
    }

    playWin() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((n, idx) => {
        this.tone(n, 0.34, "triangle", 0.075, idx * 0.085);
      });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((n, idx) => {
        this.tone(n, 0.42, "sine", 0.085, idx * 0.09);
      });
    }

    playFail() {
      this.tone(300, 0.2, "sawtooth", 0.06, 0, 190);
      this.tone(210, 0.32, "triangle", 0.07, 0.16, 130);
    }
  }

  const sfx = new SoundEngine();

  // ---------------------------------------------------------------------------
  // PROGRESS STORAGE
  // ---------------------------------------------------------------------------
  function defaultProgress() {
    return {
      unlockedLevel: 1,
      scores: { 1: 0, 2: 0, 3: 0 },
      stars: { 1: 0, 2: 0, 3: 0 },
      soundEnabled: true
    };
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultProgress();
      const parsed = JSON.parse(raw);
      const base = defaultProgress();
      if (typeof parsed.unlockedLevel === "number") {
        base.unlockedLevel = Math.max(1, Math.min(3, Math.floor(parsed.unlockedLevel)));
      }
      for (const lvl of [1, 2, 3]) {
        if (parsed.scores && typeof parsed.scores[lvl] === "number") {
          base.scores[lvl] = Math.max(0, Math.floor(parsed.scores[lvl]));
        }
        if (parsed.stars && typeof parsed.stars[lvl] === "number") {
          base.stars[lvl] = Math.max(0, Math.min(3, Math.floor(parsed.stars[lvl])));
        }
      }
      if (typeof parsed.soundEnabled === "boolean") {
        base.soundEnabled = parsed.soundEnabled;
      }
      return base;
    } catch {
      return defaultProgress();
    }
  }

  function saveProgress(prog) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
    } catch {
      // Ignore storage quota / privacy mode errors gracefully
    }
  }

  let progress = loadProgress();
  sfx.enabled = progress.soundEnabled;

  // ---------------------------------------------------------------------------
  // DOM ELEMENTS
  // ---------------------------------------------------------------------------
  const bgCanvas = document.getElementById("bgCanvas");
  const bgCtx = bgCanvas.getContext("2d");
  const gameCanvas = document.getElementById("gameCanvas");
  const ctx = gameCanvas.getContext("2d");

  const screens = {
    home: document.getElementById("homeScreen"),
    levels: document.getElementById("levelSelectScreen"),
    game: document.getElementById("gameScreen"),
    victory: document.getElementById("victoryScreen")
  };

  const modalBackdrop = document.getElementById("modalBackdrop");
  const modals = {
    pause: document.getElementById("pauseModal"),
    howTo: document.getElementById("howToModal"),
    complete: document.getElementById("completeModal"),
    fail: document.getElementById("failModal")
  };

  const dom = {
    homeUnlockedStat: document.getElementById("homeUnlockedStat"),
    homeStarsStat: document.getElementById("homeStarsStat"),
    homeScoreStat: document.getElementById("homeScoreStat"),
    btnPlayNow: document.getElementById("btnPlayNow"),
    btnLevelSelect: document.getElementById("btnLevelSelect"),
    btnHowToPlayHome: document.getElementById("btnHowToPlayHome"),
    btnSoundHome: document.getElementById("btnSoundHome"),
    btnResetProgress: document.getElementById("btnResetProgress"),

    btnLevelBackHome: document.getElementById("btnLevelBackHome"),
    levelsTotalStars: document.getElementById("levelsTotalStars"),
    levelsTotalScore: document.getElementById("levelsTotalScore"),
    levelLockNotice: document.getElementById("levelLockNotice"),
    levelCardsGrid: document.getElementById("levelCardsGrid"),

    btnGameHome: document.getElementById("btnGameHome"),
    btnGameLevels: document.getElementById("btnGameLevels"),
    hudLevelIcon: document.getElementById("hudLevelIcon"),
    hudLevelTitle: document.getElementById("hudLevelTitle"),
    hudScore: document.getElementById("hudScore"),
    hudMovesMetric: document.getElementById("hudMovesMetric"),
    hudMoves: document.getElementById("hudMoves"),
    btnHint: document.getElementById("btnHint"),
    btnRestart: document.getElementById("btnRestart"),
    btnSoundGame: document.getElementById("btnSoundGame"),
    btnPause: document.getElementById("btnPause"),

    hintBanner: document.getElementById("hintBanner"),
    hintBannerText: document.getElementById("hintBannerText"),
    btnCloseHint: document.getElementById("btnCloseHint"),
    statusToast: document.getElementById("statusToast"),

    objectiveText: document.getElementById("objectiveText"),
    condAperture: document.getElementById("condAperture"),
    condApertureText: document.getElementById("condApertureText"),
    condEclipse: document.getElementById("condEclipse"),
    condEclipseText: document.getElementById("condEclipseText"),

    btnResume: document.getElementById("btnResume"),
    btnPauseRestart: document.getElementById("btnPauseRestart"),
    btnPauseHowTo: document.getElementById("btnPauseHowTo"),
    btnPauseSound: document.getElementById("btnPauseSound"),
    btnPauseLevels: document.getElementById("btnPauseLevels"),
    btnPauseHome: document.getElementById("btnPauseHome"),

    btnCloseHowTo: document.getElementById("btnCloseHowTo"),

    completeTitle: document.getElementById("completeTitle"),
    completeSubtitle: document.getElementById("completeSubtitle"),
    completeStars: document.getElementById("completeStars"),
    completeMoves: document.getElementById("completeMoves"),
    completeBaseScore: document.getElementById("completeBaseScore"),
    completeBonusScore: document.getElementById("completeBonusScore"),
    completeTotalScore: document.getElementById("completeTotalScore"),
    btnNextLevel: document.getElementById("btnNextLevel"),
    btnCompleteReplay: document.getElementById("btnCompleteReplay"),
    btnCompleteLevels: document.getElementById("btnCompleteLevels"),
    btnCompleteHome: document.getElementById("btnCompleteHome"),

    failReason: document.getElementById("failReason"),
    btnFailRestart: document.getElementById("btnFailRestart"),
    btnFailLevels: document.getElementById("btnFailLevels"),
    btnFailHome: document.getElementById("btnFailHome"),

    victoryTotalScore: document.getElementById("victoryTotalScore"),
    victoryTotalStars: document.getElementById("victoryTotalStars"),
    victoryBreakdown: document.getElementById("victoryBreakdown"),
    btnVictoryReplayAll: document.getElementById("btnVictoryReplayAll"),
    btnVictoryLevels: document.getElementById("btnVictoryLevels"),
    btnVictoryHome: document.getElementById("btnVictoryHome")
  };

  // ---------------------------------------------------------------------------
  // BACKGROUND GALAXY STARFIELD
  // ---------------------------------------------------------------------------
  const bgStars = Array.from({ length: 130 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.6 + Math.random() * 1.9,
    phase: Math.random() * Math.PI * 2,
    speed: 0.6 + Math.random() * 1.4,
    hue: Math.random() < 0.25 ? "#93c5fd" : Math.random() < 0.15 ? "#fde68a" : "#e2e8f0"
  }));

  function resizeBgCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = Math.floor(window.innerWidth * dpr);
    bgCanvas.height = Math.floor(window.innerHeight * dpr);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderBgStars(timeSec) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCtx.clearRect(0, 0, w, h);

    // Subtle deep nebula clouds
    const g1 = bgCtx.createRadialGradient(w * 0.22, h * 0.28, 10, w * 0.22, h * 0.28, Math.max(w, h) * 0.45);
    g1.addColorStop(0, "rgba(56, 189, 248, 0.08)");
    g1.addColorStop(1, "rgba(56, 189, 248, 0)");
    bgCtx.fillStyle = g1;
    bgCtx.fillRect(0, 0, w, h);

    const g2 = bgCtx.createRadialGradient(w * 0.78, h * 0.72, 10, w * 0.78, h * 0.72, Math.max(w, h) * 0.42);
    g2.addColorStop(0, "rgba(168, 85, 247, 0.08)");
    g2.addColorStop(1, "rgba(168, 85, 247, 0)");
    bgCtx.fillStyle = g2;
    bgCtx.fillRect(0, 0, w, h);

    for (const s of bgStars) {
      const alpha = 0.28 + 0.58 * (0.5 + 0.5 * Math.sin(timeSec * s.speed + s.phase));
      bgCtx.globalAlpha = alpha;
      bgCtx.fillStyle = s.hue;
      bgCtx.beginPath();
      bgCtx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      bgCtx.fill();
    }
    bgCtx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------------
  // GAME STATE & VIEWPORT
  // ---------------------------------------------------------------------------
  let currentScreen = "home";
  let howToReturnToPause = false;
  let resetConfirmTimeout = null;
  let toastTimer = null;
  let lockNoticeTimer = null;

  const view = {
    cssW: 900,
    cssH: 560,
    scale: 1,
    offsetX: 0,
    offsetY: 0
  };

  const game = {
    activeLevel: null,
    levelDef: null,
    bodies: [],
    bodyMap: {},
    selectedBodyId: null,
    draggingBodyId: null,
    dragPos: null,
    dragSnapNodeIdx: null,
    hoverBodyId: null,
    hoverNode: null, // { bodyId, nodeIdx }
    movesUsed: 0,
    paused: false,
    phase: "idle", // idle | playing | settling | lock_anim | won | lost
    lockTimer: 0,
    hintIndex: 0,
    hintTarget: null, // { bodyId, nodeIdx }
    wasApertureLit: false,
    optics: {
      apertureCoverage: 0,
      apertureLit: false,
      eclipseMatched: false,
      eclipseStatusText: "Pending",
      eclipseKindDetected: null, // "solar" | "lunar" | "blocked" | null
      blockedWarning: null,
      virtualSun: null,
      reflectorHit: false,
      rays: [],
      particles: []
    }
  };

  // Pre-seed soft background dust particles across extended canvas bounds
  const arenaStars = Array.from({ length: 130 }, () => ({
    x: -350 + Math.random() * (WORLD_W + 700),
    y: -450 + Math.random() * (WORLD_H + 900),
    r: 0.7 + Math.random() * 1.5,
    phase: Math.random() * Math.PI * 2,
    speed: 0.8 + Math.random() * 1.4
  }));

  // ---------------------------------------------------------------------------
  // VECTOR & GEOMETRY HELPERS
  // ---------------------------------------------------------------------------
  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function dot(ax, ay, bx, by) {
    return ax * bx + ay * by;
  }

  function perpDistToRay(px, py, ox, oy, dx, dy) {
    return Math.abs((px - ox) * -dy + (py - oy) * dx);
  }

  function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;
    const sqrtD = Math.sqrt(disc);
    const t1 = (-b - sqrtD) * 0.5;
    const t2 = (-b + sqrtD) * 0.5;
    if (t1 > 0.5) return t1;
    if (t2 > 0.5) return t2;
    return null;
  }

  function raySegmentIntersect(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-7) return null;
    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > 0.5 && u >= 0 && u <= 1) {
      return { t, u, x: ox + dx * t, y: oy + dy * t };
    }
    return null;
  }

  function segmentBlockedByCircles(x1, y1, x2, y2, circles) {
    const len = dist(x1, y1, x2, y2);
    if (len < 1e-4) return false;
    const dx = (x2 - x1) / len;
    const dy = (y2 - y1) / len;
    for (const c of circles) {
      const t = rayCircleIntersect(x1, y1, dx, dy, c.x, c.y, c.r - 1.5);
      if (t !== null && t < len - 1.5) {
        return true;
      }
    }
    return false;
  }

  function segmentBlockedBySegments(x1, y1, x2, y2, segs) {
    const len = dist(x1, y1, x2, y2);
    if (len < 1e-4) return false;
    const dx = (x2 - x1) / len;
    const dy = (y2 - y1) / len;
    for (const s of segs) {
      const hit = raySegmentIntersect(x1, y1, dx, dy, s.x1, s.y1, s.x2, s.y2);
      if (hit && hit.t < len - 1.5) return true;
    }
    return false;
  }

  function getApertureSegments(ap) {
    const dirX = Math.cos(ap.angle);
    const dirY = Math.sin(ap.angle);
    const perpX = -dirY;
    const perpY = dirX;
    const halfGap = ap.gapWidth * 0.5;
    const outer = halfGap + ap.shieldLength;

    return {
      dirX,
      dirY,
      perpX,
      perpY,
      opening: {
        x1: ap.x - perpX * halfGap,
        y1: ap.y - perpY * halfGap,
        x2: ap.x + perpX * halfGap,
        y2: ap.y + perpY * halfGap
      },
      walls: [
        {
          x1: ap.x + perpX * halfGap,
          y1: ap.y + perpY * halfGap,
          x2: ap.x + perpX * outer,
          y2: ap.y + perpY * outer
        },
        {
          x1: ap.x - perpX * halfGap,
          y1: ap.y - perpY * halfGap,
          x2: ap.x - perpX * outer,
          y2: ap.y - perpY * outer
        }
      ]
    };
  }

  function getReflectorGeometry(refl) {
    const tx = Math.cos(refl.mirrorAngle);
    const ty = Math.sin(refl.mirrorAngle);
    const nx = -ty;
    const ny = tx;
    return {
      x1: refl.x - tx * refl.halfLen,
      y1: refl.y - ty * refl.halfLen,
      x2: refl.x + tx * refl.halfLen,
      y2: refl.y + ty * refl.halfLen,
      tx,
      ty,
      nx,
      ny
    };
  }

  function getNodeWorldPos(body, nodeIdx) {
    const node = body.nodes[nodeIdx];
    if (body.orbitHost) {
      const host = game.bodyMap[body.orbitHost];
      return {
        x: host.x + Math.cos(node.angle) * body.orbitRadius,
        y: host.y + Math.sin(node.angle) * body.orbitRadius
      };
    }
    return { x: node.x, y: node.y };
  }

  function getBodyTargetPos(body) {
    if (body.orbitHost) {
      const host = game.bodyMap[body.orbitHost];
      const hostTarget = getBodyTargetPos(host);
      const node = body.nodes[body.nodeIndex];
      return {
        x: hostTarget.x + Math.cos(node.angle) * body.orbitRadius,
        y: hostTarget.y + Math.sin(node.angle) * body.orbitRadius
      };
    }
    const node = body.nodes[body.nodeIndex];
    return { x: node.x, y: node.y };
  }

  // ---------------------------------------------------------------------------
  // OPTICS & ECLIPSE SOLVER
  // ---------------------------------------------------------------------------
  function evaluateOptics() {
    const def = game.levelDef;
    if (!def) return;

    const sun = game.bodyMap.sun;
    const earth = game.bodyMap.earth;
    const moon = game.bodyMap.moon;
    const reflector = game.bodyMap.reflector || null;
    const ap = def.aperture;
    const apGeo = getApertureSegments(ap);
    const reflGeo = reflector ? getReflectorGeometry(reflector) : null;

    // 1. Trace visual rays (ambient + beam rays)
    const tracedRays = [];
    const opaqueWalls = [...apGeo.walls];
    const obstacles = def.obstacles;
    const circlesForRays = [
      ...obstacles.map((o) => ({ x: o.x, y: o.y, r: o.r, kind: "obstacle" })),
      { x: earth.x, y: earth.y, r: earth.r, kind: "earth" },
      { x: moon.x, y: moon.y, r: moon.r, kind: "moon" }
    ];

    function castSingleRay(ox, oy, dx, dy, maxDist = 1150, bounceAllowed = true, isApertureLitPrev = false) {
      let bestT = maxDist;
      let hitType = "none";
      let hitRef = null;
      let hitX = ox + dx * maxDist;
      let hitY = oy + dy * maxDist;

      // Aperture opening intersection check (only to mark ray passing aperture)
      const openHit = raySegmentIntersect(
        ox,
        oy,
        dx,
        dy,
        apGeo.opening.x1,
        apGeo.opening.y1,
        apGeo.opening.x2,
        apGeo.opening.y2
      );

      // Walls
      for (const w of opaqueWalls) {
        const hit = raySegmentIntersect(ox, oy, dx, dy, w.x1, w.y1, w.x2, w.y2);
        if (hit && hit.t < bestT) {
          bestT = hit.t;
          hitType = "wall";
          hitX = hit.x;
          hitY = hit.y;
        }
      }

      // Reflector mirror
      if (reflGeo && bounceAllowed) {
        const hit = raySegmentIntersect(ox, oy, dx, dy, reflGeo.x1, reflGeo.y1, reflGeo.x2, reflGeo.y2);
        if (hit && hit.t < bestT) {
          bestT = hit.t;
          hitType = "reflector";
          hitX = hit.x;
          hitY = hit.y;
        }
      }

      // Circles
      for (const c of circlesForRays) {
        const t = rayCircleIntersect(ox, oy, dx, dy, c.x, c.y, c.r);
        if (t !== null && t < bestT) {
          bestT = t;
          hitType = c.kind;
          hitRef = c;
          hitX = ox + dx * t;
          hitY = oy + dy * t;
        }
      }

      const passedAperture =
        isApertureLitPrev ||
        (openHit !== null &&
          openHit.t < bestT &&
          dot(dx, dy, apGeo.dirX, apGeo.dirY) > 0.45);

      tracedRays.push({
        x1: ox,
        y1: oy,
        x2: hitX,
        y2: hitY,
        passedAperture,
        reflected: !bounceAllowed,
        hitType
      });

      if (hitType === "reflector" && bounceAllowed) {
        const incDot = dot(dx, dy, reflGeo.nx, reflGeo.ny);
        if (incDot < -0.05) {
          const rx = dx - 2 * incDot * reflGeo.nx;
          const ry = dy - 2 * incDot * reflGeo.ny;
          castSingleRay(hitX + rx * 1.5, hitY + ry * 1.5, rx, ry, 1050, false, passedAperture);
        }
      }
    }

    // Cast radial ambient rays + focused optical disc rays
    const numAmbient = 108;
    for (let i = 0; i < numAmbient; i++) {
      const a = (i / numAmbient) * Math.PI * 2;
      castSingleRay(sun.x + Math.cos(a) * (sun.r * 0.65), sun.y + Math.sin(a) * (sun.r * 0.65), Math.cos(a), Math.sin(a), 1150, true, false);
    }

    // Focused forward rays toward Aperture / Reflector so aperture beams look silky smooth
    const targetPt = reflector ? { x: reflector.x, y: reflector.y } : { x: ap.x, y: ap.y };
    const baseAngle = Math.atan2(targetPt.y - sun.y, targetPt.x - sun.x);
    const numFocused = 44;
    for (let i = 0; i < numFocused; i++) {
      const spread = ((i / (numFocused - 1)) - 0.5) * 0.56;
      const a = baseAngle + spread;
      castSingleRay(sun.x + Math.cos(a) * (sun.r * 0.55), sun.y + Math.sin(a) * (sun.r * 0.55), Math.cos(a), Math.sin(a), 1150, true, false);
    }

    // 2. Exact analytical evaluation of Aperture Coverage & Eclipse Alignment
    const sampleCount = 21;
    let apertureLitSamples = 0;
    let virtualSun = null;
    let reflectorHit = false;

    if (reflector) {
      // Virtual Sun reflected across mirror line
      const dx = sun.x - reflector.x;
      const dy = sun.y - reflector.y;
      const d = dot(dx, dy, reflGeo.nx, reflGeo.ny);
      virtualSun = {
        x: sun.x - 2 * d * reflGeo.nx,
        y: sun.y - 2 * d * reflGeo.ny
      };

      const blockersBeforeAperture = [
        ...obstacles.map((o) => ({ x: o.x, y: o.y, r: o.r })),
        { x: earth.x, y: earth.y, r: earth.r },
        { x: moon.x, y: moon.y, r: moon.r }
      ];

      // Check if Sun reaches reflector center cleanly
      if (!segmentBlockedByCircles(sun.x, sun.y, reflector.x, reflector.y, blockersBeforeAperture)) {
        reflectorHit = true;
      }

      for (let i = 0; i < sampleCount; i++) {
        const frac = -0.42 + (0.84 * i) / (sampleCount - 1);
        const px = ap.x + apGeo.perpX * (ap.gapWidth * frac);
        const py = ap.y + apGeo.perpY * (ap.gapWidth * frac);

        const rayDx = px - virtualSun.x;
        const rayDy = py - virtualSun.y;
        const rayLen = Math.hypot(rayDx, rayDy);
        if (rayLen < 1e-4) continue;
        const ux = rayDx / rayLen;
        const uy = rayDy / rayLen;

        if (dot(ux, uy, apGeo.dirX, apGeo.dirY) < 0.72) continue;

        const hit = raySegmentIntersect(virtualSun.x, virtualSun.y, ux, uy, reflGeo.x1, reflGeo.y1, reflGeo.x2, reflGeo.y2);
        if (!hit) continue;
        // Ensure point P is beyond mirror hit point M along reflected direction
        if (dot(px - hit.x, py - hit.y, ux, uy) <= 2) continue;
        // Ensure mirror front normal faces reflected beam
        if (dot(ux, uy, reflGeo.nx, reflGeo.ny) <= 0.1) continue;

        // Check Sun -> Mirror and Mirror -> Aperture both unblocked
        const seg1Blocked =
          segmentBlockedByCircles(sun.x, sun.y, hit.x, hit.y, blockersBeforeAperture) ||
          segmentBlockedBySegments(sun.x, sun.y, hit.x, hit.y, apGeo.walls);
        const seg2Blocked =
          segmentBlockedByCircles(hit.x, hit.y, px, py, blockersBeforeAperture) ||
          segmentBlockedBySegments(hit.x, hit.y, px, py, apGeo.walls);

        if (!seg1Blocked && !seg2Blocked) {
          apertureLitSamples++;
        }
      }
    } else {
      const blockersBeforeAperture = [
        ...obstacles.map((o) => ({ x: o.x, y: o.y, r: o.r })),
        { x: earth.x, y: earth.y, r: earth.r },
        { x: moon.x, y: moon.y, r: moon.r }
      ];

      for (let i = 0; i < sampleCount; i++) {
        const frac = -0.42 + (0.84 * i) / (sampleCount - 1);
        const px = ap.x + apGeo.perpX * (ap.gapWidth * frac);
        const py = ap.y + apGeo.perpY * (ap.gapWidth * frac);

        const rayDx = px - sun.x;
        const rayDy = py - sun.y;
        const rayLen = Math.hypot(rayDx, rayDy);
        if (rayLen < 1e-4) continue;
        const ux = rayDx / rayLen;
        const uy = rayDy / rayLen;

        if (dot(ux, uy, apGeo.dirX, apGeo.dirY) < 0.72) continue;

        const blocked =
          segmentBlockedByCircles(sun.x, sun.y, px, py, blockersBeforeAperture) ||
          segmentBlockedBySegments(sun.x, sun.y, px, py, apGeo.walls);

        if (!blocked) {
          apertureLitSamples++;
        }
      }
    }

    const apertureCoverage = apertureLitSamples / sampleCount;
    const apertureLit = apertureCoverage >= 0.7;

    // 3. Evaluate Eclipse Pattern
    const sourceOrigin = virtualSun || { x: sun.x, y: sun.y };
    const apAxisLen = dist(sourceOrigin.x, sourceOrigin.y, ap.x, ap.y);
    const beamDirX = (ap.x - sourceOrigin.x) / Math.max(1, apAxisLen);
    const beamDirY = (ap.y - sourceOrigin.y) / Math.max(1, apAxisLen);

    let eclipseMatched = false;
    let eclipseStatusText = "Awaiting Alignment";
    let eclipseKindDetected = null;
    let blockedWarning = null;

    if (!apertureLit) {
      if (reflector && !reflectorHit) {
        blockedWarning = "Sunbeam is blocked before reaching the Solar Reflector.";
      } else if (apertureCoverage > 0.05) {
        blockedWarning = "Beam partially enters Aperture \u2014 refine alignment!";
      } else {
        blockedWarning = "Align light beam cleanly through the Target Aperture.";
      }
      eclipseStatusText = "Needs Aperture Light";
    } else {
      const distAp = dist(sourceOrigin.x, sourceOrigin.y, ap.x, ap.y);
      const distMoon = dist(sourceOrigin.x, sourceOrigin.y, moon.x, moon.y);
      const distEarth = dist(sourceOrigin.x, sourceOrigin.y, earth.x, earth.y);

      const earthPerp = perpDistToRay(earth.x, earth.y, sourceOrigin.x, sourceOrigin.y, beamDirX, beamDirY);
      const moonPerp = perpDistToRay(moon.x, moon.y, sourceOrigin.x, sourceOrigin.y, beamDirX, beamDirY);
      const earthForward = dot(earth.x - sourceOrigin.x, earth.y - sourceOrigin.y, beamDirX, beamDirY) > distAp + 20;
      const moonForward = dot(moon.x - sourceOrigin.x, moon.y - sourceOrigin.y, beamDirX, beamDirY) > distAp + 20;

      if (def.eclipseType.includes("Solar")) {
        // Required: Moon casts umbra onto Earth behind Aperture
        const moonClearFromAp = !segmentBlockedByCircles(ap.x, ap.y, moon.x, moon.y, obstacles);
        const earthClearFromMoon = !segmentBlockedByCircles(moon.x, moon.y, earth.x, earth.y, obstacles);

        if (earthForward && moonForward && moonClearFromAp && earthClearFromMoon) {
          const sunToMoonLen = Math.max(1, distMoon);
          const smDx = (moon.x - sourceOrigin.x) / sunToMoonLen;
          const smDy = (moon.y - sourceOrigin.y) / sunToMoonLen;
          const earthFromShadowAxis = perpDistToRay(earth.x, earth.y, sourceOrigin.x, sourceOrigin.y, smDx, smDy);

          if (distMoon < distEarth - 30 && earthPerp <= 22 && earthFromShadowAxis <= 14) {
            eclipseMatched = true;
            eclipseKindDetected = "solar";
            eclipseStatusText = "Total Solar Eclipse!";
          } else if (distEarth < distMoon - 20 && earthPerp <= 22 && moonPerp <= 24) {
            eclipseKindDetected = "lunar_wrong";
            eclipseStatusText = "Lunar Shadow (Wrong Order)";
            blockedWarning = "Moon is behind Earth! Place Moon in front of Earth for a Solar Eclipse.";
          } else if (earthPerp > 22) {
            eclipseStatusText = "Move Earth into Beam";
          } else {
            eclipseStatusText = "Align Moon in Beam";
          }
        } else {
          eclipseStatusText = earthPerp <= 22 ? "Align Moon in Beam" : "Move Earth into Beam";
        }
      } else {
        // Level 2: Lunar Eclipse (Earth shadows Moon behind Aperture)
        const earthClearFromAp = !segmentBlockedByCircles(ap.x, ap.y, earth.x, earth.y, obstacles);
        const moonClearFromEarth = !segmentBlockedByCircles(earth.x, earth.y, moon.x, moon.y, obstacles);

        if (earthForward && earthPerp <= 22 && earthClearFromAp) {
          const sunToEarthLen = Math.max(1, distEarth);
          const seDx = (earth.x - sourceOrigin.x) / sunToEarthLen;
          const seDy = (earth.y - sourceOrigin.y) / sunToEarthLen;
          const moonFromShadowAxis = perpDistToRay(moon.x, moon.y, sourceOrigin.x, sourceOrigin.y, seDx, seDy);

          if (moonForward && distMoon > distEarth + 30 && moonFromShadowAxis <= 16 && moonClearFromEarth) {
            eclipseMatched = true;
            eclipseKindDetected = "lunar";
            eclipseStatusText = "Total Lunar Eclipse!";
          } else if (moonForward && distMoon < distEarth - 20 && moonPerp <= 24) {
            eclipseKindDetected = "solar_wrong";
            eclipseStatusText = "Solar Shadow (Wrong Order)";
            blockedWarning = "Level 2 needs a LUNAR Eclipse \u2014 put Moon behind Earth's shadow!";
          } else {
            eclipseStatusText = "Move Moon into Earth's Shadow";
          }
        } else {
          eclipseStatusText = "Place Earth in Aperture Beam";
        }
      }
    }

    game.optics.apertureCoverage = apertureCoverage;
    game.optics.apertureLit = apertureLit;
    game.optics.eclipseMatched = eclipseMatched;
    game.optics.eclipseStatusText = eclipseStatusText;
    game.optics.eclipseKindDetected = eclipseKindDetected;
    game.optics.blockedWarning = blockedWarning;
    game.optics.virtualSun = virtualSun;
    game.optics.reflectorHit = reflectorHit;
    game.optics.rays = tracedRays;

    if (apertureLit && !game.wasApertureLit && game.phase === "playing") {
      sfx.playApertureLit();
    }
    game.wasApertureLit = apertureLit;
    updateTelemetryUI();
  }

  // ---------------------------------------------------------------------------
  // CANVAS RENDERING
  // ---------------------------------------------------------------------------
  function computeViewport() {
    const frame = document.getElementById("canvasFrame");
    const rect = frame.getBoundingClientRect();
    const cssW = Math.max(240, rect.width);
    const cssH = Math.max(180, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (gameCanvas.width !== Math.floor(cssW * dpr) || gameCanvas.height !== Math.floor(cssH * dpr)) {
      gameCanvas.width = Math.floor(cssW * dpr);
      gameCanvas.height = Math.floor(cssH * dpr);
    }

    const pad = cssW < 520 ? 6 : 12;
    const scale = Math.min((cssW - pad * 2) / WORLD_W, (cssH - pad * 2) / WORLD_H);
    view.cssW = cssW;
    view.cssH = cssH;
    view.scale = scale;
    view.offsetX = (cssW - WORLD_W * scale) * 0.5;
    view.offsetY = (cssH - WORLD_H * scale) * 0.5;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawShadowCone(originX, originY, sunEffR, bodyX, bodyY, bodyR, maxLen = 950, clipPolygon = null) {
    const dx = bodyX - originX;
    const dy = bodyY - originY;
    const d = Math.hypot(dx, dy);
    if (d < sunEffR + bodyR + 2) return;

    const ux = dx / d;
    const uy = dy / d;
    const px = -uy;
    const py = ux;

    ctx.save();
    if (clipPolygon) {
      ctx.beginPath();
      ctx.moveTo(clipPolygon[0].x, clipPolygon[0].y);
      for (let i = 1; i < clipPolygon.length; i++) {
        ctx.lineTo(clipPolygon[i].x, clipPolygon[i].y);
      }
      ctx.closePath();
      ctx.clip();
    }

    // Penumbra (diverging outer cone)
    const penSlope = (sunEffR + bodyR) / d;
    const pFarHalf = bodyR + penSlope * maxLen;
    const pTop1x = bodyX + px * bodyR;
    const pTop1y = bodyY + py * bodyR;
    const pBot1x = bodyX - px * bodyR;
    const pBot1y = bodyY - py * bodyR;
    const pTop2x = bodyX + ux * maxLen + px * pFarHalf;
    const pTop2y = bodyY + uy * maxLen + py * pFarHalf;
    const pBot2x = bodyX + ux * maxLen - px * pFarHalf;
    const pBot2y = bodyY + uy * maxLen - py * pFarHalf;

    const penGrad = ctx.createLinearGradient(bodyX, bodyY, bodyX + ux * maxLen, bodyY + uy * maxLen);
    penGrad.addColorStop(0, "rgba(3, 6, 18, 0.42)");
    penGrad.addColorStop(0.7, "rgba(3, 6, 18, 0.16)");
    penGrad.addColorStop(1, "rgba(3, 6, 18, 0)");

    ctx.fillStyle = penGrad;
    ctx.beginPath();
    ctx.moveTo(pTop1x, pTop1y);
    ctx.lineTo(pTop2x, pTop2y);
    ctx.lineTo(pBot2x, pBot2y);
    ctx.lineTo(pBot1x, pBot1y);
    ctx.closePath();
    ctx.fill();

    // Umbra (inner dark shadow cone)
    const umbraSlope = (bodyR - sunEffR) / d;
    let umbraDist = maxLen;
    let uFarHalf = bodyR + umbraSlope * maxLen;
    if (umbraSlope < 0) {
      const convergeDist = -bodyR / umbraSlope;
      if (convergeDist < maxLen) {
        umbraDist = convergeDist;
        uFarHalf = 0;
      }
    }

    const uTop2x = bodyX + ux * umbraDist + px * uFarHalf;
    const uTop2y = bodyY + uy * umbraDist + py * uFarHalf;
    const uBot2x = bodyX + ux * umbraDist - px * uFarHalf;
    const uBot2y = bodyY + uy * umbraDist - py * uFarHalf;

    const umbraGrad = ctx.createLinearGradient(bodyX, bodyY, bodyX + ux * umbraDist, bodyY + uy * umbraDist);
    umbraGrad.addColorStop(0, "rgba(2, 4, 14, 0.88)");
    umbraGrad.addColorStop(0.75, "rgba(2, 4, 14, 0.65)");
    umbraGrad.addColorStop(1, "rgba(2, 4, 14, 0.08)");

    ctx.fillStyle = umbraGrad;
    ctx.beginPath();
    ctx.moveTo(pTop1x, pTop1y);
    ctx.lineTo(uTop2x, uTop2y);
    ctx.lineTo(uBot2x, uBot2y);
    ctx.lineTo(pBot1x, pBot1y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawOrbitalTracksAndNodes(timeSec) {
    const def = game.levelDef;
    const activeId = game.draggingBodyId || game.selectedBodyId;

    for (const body of game.bodies) {
      const isSelected = body.id === activeId;
      const trackColor =
        body.kind === "sun"
          ? "rgba(251, 191, 36, 0.28)"
          : body.kind === "earth"
            ? "rgba(56, 189, 248, 0.28)"
            : body.kind === "reflector"
              ? "rgba(192, 132, 252, 0.34)"
              : "rgba(203, 213, 225, 0.28)";

      ctx.save();
      ctx.strokeStyle = isSelected ? trackColor.replace(/0\.\d+\)$/, "0.68)") : trackColor;
      ctx.lineWidth = isSelected ? 2.4 : 1.5;
      ctx.setLineDash([6, 6]);

      if (body.orbitHost) {
        const host = game.bodyMap[body.orbitHost];
        ctx.beginPath();
        ctx.arc(host.x, host.y, body.orbitRadius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const pts = body.nodes;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Alignment nodes
      for (let i = 0; i < body.nodes.length; i++) {
        const pos = getNodeWorldPos(body, i);
        const isCurrent = i === body.nodeIndex;
        const isHovered = game.hoverNode && game.hoverNode.bodyId === body.id && game.hoverNode.nodeIdx === i;
        const isSnapTarget = game.draggingBodyId === body.id && game.dragSnapNodeIdx === i;
        const isHinted = game.hintTarget && game.hintTarget.bodyId === body.id && game.hintTarget.nodeIdx === i;

        const baseR = isSelected || isHovered || isSnapTarget ? 11 : 7.5;
        const pulse = 1 + 0.16 * Math.sin(timeSec * 4.5 + i);

        if (isHinted) {
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 19 * pulse, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(192, 132, 252, 0.85)";
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }

        if (isSnapTarget || isHovered || (isSelected && !isCurrent)) {
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, baseR * 1.45 * pulse, 0, Math.PI * 2);
          ctx.strokeStyle = isSnapTarget ? "#fde047" : "rgba(56, 189, 248, 0.65)";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, baseR, 0, Math.PI * 2);
        ctx.fillStyle = isCurrent
          ? "rgba(251, 191, 36, 0.25)"
          : isSelected
            ? "rgba(56, 189, 248, 0.24)"
            : "rgba(15, 23, 42, 0.72)";
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = isCurrent
          ? "#fbbf24"
          : isSelected
            ? "#38bdf8"
            : "rgba(148, 163, 184, 0.5)";
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = isCurrent ? "#fde047" : "#cbd5e1";
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawRaysAndShadows(timeSec) {
    const def = game.levelDef;
    const sun = game.bodyMap.sun;
    const earth = game.bodyMap.earth;
    const moon = game.bodyMap.moon;
    const reflector = game.bodyMap.reflector || null;
    const ap = def.aperture;
    const apGeo = getApertureSegments(ap);

    // Soft radial sun illumination field (seamless beyond logical world bounds)
    const sunField = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.4, sun.x, sun.y, 760);
    sunField.addColorStop(0, "rgba(255, 238, 153, 0.28)");
    sunField.addColorStop(0.35, "rgba(251, 191, 36, 0.11)");
    sunField.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = sunField;
    ctx.fillRect(-1000, -1000, WORLD_W + 2000, WORLD_H + 2000);

    // Individual traced rays
    ctx.save();
    for (const r of game.optics.rays) {
      const grad = ctx.createLinearGradient(r.x1, r.y1, r.x2, r.y2);
      if (r.passedAperture) {
        const boost = game.optics.eclipseMatched ? 0.55 : 0.34;
        grad.addColorStop(0, `rgba(254, 240, 138, ${boost})`);
        grad.addColorStop(0.65, `rgba(250, 204, 21, ${boost * 0.85})`);
        grad.addColorStop(1, `rgba(56, 189, 248, ${boost * 0.45})`);
        ctx.lineWidth = r.reflected ? 2.4 : 2.1;
      } else {
        grad.addColorStop(0, "rgba(253, 224, 71, 0.14)");
        grad.addColorStop(1, "rgba(251, 191, 36, 0.02)");
        ctx.lineWidth = 1.25;
      }
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.stroke();
    }
    ctx.restore();

    // Analytical Umbra & Penumbra shadows from direct Sun
    for (const obs of def.obstacles) {
      drawShadowCone(sun.x, sun.y, def.sunEffectiveRadius, obs.x, obs.y, obs.r, 860);
    }

    if (!reflector) {
      // Direct levels (1 & 2) cast full Earth & Moon shadow cones from Sun
      drawShadowCone(sun.x, sun.y, def.sunEffectiveRadius, earth.x, earth.y, earth.r, 700);
      drawShadowCone(sun.x, sun.y, def.sunEffectiveRadius, moon.x, moon.y, moon.r, 700);
    } else if (game.optics.reflectorHit && game.optics.virtualSun) {
      // Level 3: cast reflected shadow cones behind Aperture from virtualSun along reflected beam
      const vs = game.optics.virtualSun;
      const clipPoly = [
        { x: apGeo.opening.x1, y: apGeo.opening.y1 },
        { x: apGeo.opening.x2, y: apGeo.opening.y2 },
        { x: apGeo.opening.x2 + Math.cos(ap.angle) * 650 - Math.sin(ap.angle) * 140, y: apGeo.opening.y2 + Math.sin(ap.angle) * 650 + Math.cos(ap.angle) * 140 },
        { x: apGeo.opening.x1 + Math.cos(ap.angle) * 650 + Math.sin(ap.angle) * 140, y: apGeo.opening.y1 + Math.sin(ap.angle) * 650 - Math.cos(ap.angle) * 140 }
      ];
      if (dot(moon.x - ap.x, moon.y - ap.y, apGeo.dirX, apGeo.dirY) > 0) {
        drawShadowCone(vs.x, vs.y, def.sunEffectiveRadius, moon.x, moon.y, moon.r, 650, clipPoly);
      }
      if (dot(earth.x - ap.x, earth.y - ap.y, apGeo.dirX, apGeo.dirY) > 0) {
        drawShadowCone(vs.x, vs.y, def.sunEffectiveRadius, earth.x, earth.y, earth.r, 650, clipPoly);
      }
    }

    // Lock-in resonance beam when Aperture is lit
    if (game.optics.apertureLit) {
      ctx.save();
      const pulse = 0.72 + 0.28 * Math.sin(timeSec * 5.2);
      const beamAlpha = game.optics.eclipseMatched ? 0.24 * pulse : 0.12 * pulse;
      const endX = ap.x + apGeo.dirX * 520;
      const endY = ap.y + apGeo.dirY * 520;
      const halfG = ap.gapWidth * 0.44;
      const g = ctx.createLinearGradient(ap.x, ap.y, endX, endY);
      g.addColorStop(0, `rgba(253, 224, 71, ${beamAlpha})`);
      g.addColorStop(0.5, `rgba(56, 189, 248, ${beamAlpha * 0.8})`);
      g.addColorStop(1, "rgba(56, 189, 248, 0)");

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(ap.x + apGeo.perpX * halfG, ap.y + apGeo.perpY * halfG);
      ctx.lineTo(endX + apGeo.perpX * (halfG * 1.3), endY + apGeo.perpY * (halfG * 1.3));
      ctx.lineTo(endX - apGeo.perpX * (halfG * 1.3), endY - apGeo.perpY * (halfG * 1.3));
      ctx.lineTo(ap.x - apGeo.perpX * halfG, ap.y - apGeo.perpY * halfG);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawTargetAperture(timeSec) {
    const ap = game.levelDef.aperture;
    const apGeo = getApertureSegments(ap);
    const lit = game.optics.apertureLit;
    const matched = game.optics.eclipseMatched;
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.2);

    ctx.save();
    // Subtle ring gate behind opening
    ctx.strokeStyle = matched
      ? "rgba(52, 211, 153, 0.75)"
      : lit
        ? "rgba(253, 224, 71, 0.7)"
        : "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = matched ? 3 : 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(ap.x, ap.y, ap.gapWidth * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Aperture opening glow slit
    const slitColor = matched
      ? `rgba(52, 211, 153, ${0.4 + 0.35 * pulse})`
      : lit
        ? `rgba(253, 224, 71, ${0.35 + 0.25 * pulse})`
        : "rgba(56, 189, 248, 0.2)";
    ctx.strokeStyle = slitColor;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(apGeo.opening.x1, apGeo.opening.y1);
    ctx.lineTo(apGeo.opening.x2, apGeo.opening.y2);
    ctx.stroke();

    // Direction arrow chevrons on aperture axis
    const chevX = ap.x + apGeo.dirX * 18;
    const chevY = ap.y + apGeo.dirY * 18;
    ctx.strokeStyle = lit ? "#fde047" : "rgba(148, 163, 184, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(chevX - apGeo.dirX * 8 + apGeo.perpX * 8, chevY - apGeo.dirY * 8 + apGeo.perpY * 8);
    ctx.lineTo(chevX, chevY);
    ctx.lineTo(chevX - apGeo.dirX * 8 - apGeo.perpX * 8, chevY - apGeo.dirY * 8 - apGeo.perpY * 8);
    ctx.stroke();

    // Opaque shield walls (jaws)
    for (const w of apGeo.walls) {
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      ctx.strokeStyle = lit ? "#38bdf8" : "#64748b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      // Inner crystal tip
      ctx.fillStyle = matched ? "#34d399" : lit ? "#fde047" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(w.x1, w.y1, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Label
    ctx.fillStyle = lit ? "#fde68a" : "#94a3b8";
    ctx.font = "700 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TARGET APERTURE", ap.x, ap.y - (ap.gapWidth * 0.5 + ap.shieldLength + 14));
    ctx.restore();
  }

  function drawObstacles() {
    for (const obs of game.levelDef.obstacles) {
      ctx.save();
      ctx.translate(obs.x, obs.y);
      ctx.beginPath();
      const verts = 9;
      for (let i = 0; i < verts; i++) {
        const a = (i / verts) * Math.PI * 2;
        const wob = 0.86 + 0.16 * Math.sin(obs.seed * 3.7 + i * 2.3);
        const vx = Math.cos(a) * obs.r * wob;
        const vy = Math.sin(a) * obs.r * wob;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(-obs.r * 0.25, -obs.r * 0.25, 4, 0, 0, obs.r);
      g.addColorStop(0, "#475569");
      g.addColorStop(0.6, "#1e293b");
      g.addColorStop(1, "#090d1a");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.stroke();

      // Craters
      ctx.fillStyle = "rgba(15, 23, 42, 0.6)";
      ctx.beginPath();
      ctx.arc(-obs.r * 0.28, -obs.r * 0.12, obs.r * 0.2, 0, Math.PI * 2);
      ctx.arc(obs.r * 0.24, obs.r * 0.22, obs.r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCelestialBodies(timeSec) {
    const sun = game.bodyMap.sun;
    const earth = game.bodyMap.earth;
    const moon = game.bodyMap.moon;
    const reflector = game.bodyMap.reflector || null;
    const activeId = game.draggingBodyId || game.selectedBodyId;

    // 1. SUN
    {
      const isSel = activeId === "sun";
      const isHov = game.hoverBodyId === "sun";
      const pulse = 1 + 0.05 * Math.sin(timeSec * 3.4);

      ctx.save();
      const corona = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.6, sun.x, sun.y, sun.r * 2.2 * pulse);
      corona.addColorStop(0, "rgba(255, 248, 200, 0.92)");
      corona.addColorStop(0.42, "rgba(251, 191, 36, 0.52)");
      corona.addColorStop(0.75, "rgba(249, 115, 22, 0.18)");
      corona.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, sun.r * 2.2 * pulse, 0, Math.PI * 2);
      ctx.fill();

      const disc = ctx.createRadialGradient(sun.x - 8, sun.y - 8, 4, sun.x, sun.y, sun.r);
      disc.addColorStop(0, "#fffbeb");
      disc.addColorStop(0.55, "#fde047");
      disc.addColorStop(1, "#f59e0b");
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
      ctx.fill();

      if (isSel || isHov) {
        ctx.strokeStyle = isSel ? "#fff" : "rgba(255, 255, 255, 0.6)";
        ctx.lineWidth = isSel ? 2.5 : 1.6;
        ctx.beginPath();
        ctx.arc(sun.x, sun.y, sun.r + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "#fde68a";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SUN", sun.x, sun.y + sun.r + 18);
      ctx.restore();
    }

    // 2. SOLAR REFLECTOR (Level 3)
    if (reflector) {
      const rg = getReflectorGeometry(reflector);
      const isSel = activeId === "reflector";
      const isHov = game.hoverBodyId === "reflector";
      ctx.save();
      ctx.translate(reflector.x, reflector.y);
      ctx.rotate(reflector.mirrorAngle);

      // Backing satellite chassis
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = isSel ? "#f0abfc" : isHov ? "#e2e8f0" : "#64748b";
      ctx.lineWidth = isSel ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.roundRect(-reflector.halfLen, -10, reflector.halfLen * 2, 16, 6);
      ctx.fill();
      ctx.stroke();

      // Mirror face on positive normal side (+y in rotated space)
      ctx.strokeStyle = game.optics.reflectorHit ? "#fde047" : "#38bdf8";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-reflector.halfLen + 5, 6);
      ctx.lineTo(reflector.halfLen - 5, 6);
      ctx.stroke();

      // Central dish node
      ctx.fillStyle = "#c084fc";
      ctx.beginPath();
      ctx.arc(0, -2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = "#e9d5ff";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("REFLECTOR", reflector.x, reflector.y - 22);
      ctx.restore();
    }

    // 3. EARTH
    {
      const isSel = activeId === "earth";
      const isHov = game.hoverBodyId === "earth";
      const isSolarEclipse = game.optics.eclipseKindDetected === "solar" && game.optics.eclipseMatched;
      const lightSrc = game.optics.virtualSun || sun;
      const lightAngle = Math.atan2(lightSrc.y - earth.y, lightSrc.x - earth.x);

      ctx.save();
      // Atmospheric halo
      const atmo = ctx.createRadialGradient(earth.x, earth.y, earth.r * 0.85, earth.x, earth.y, earth.r * 1.45);
      atmo.addColorStop(0, isSolarEclipse ? "rgba(253, 224, 71, 0.5)" : "rgba(56, 189, 248, 0.35)");
      atmo.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(earth.x, earth.y, earth.r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Ocean base
      const ocean = ctx.createRadialGradient(
        earth.x + Math.cos(lightAngle) * 10,
        earth.y + Math.sin(lightAngle) * 10,
        4,
        earth.x,
        earth.y,
        earth.r
      );
      ocean.addColorStop(0, "#38bdf8");
      ocean.addColorStop(0.55, "#0284c7");
      ocean.addColorStop(1, "#0c1e42");
      ctx.fillStyle = ocean;
      ctx.beginPath();
      ctx.arc(earth.x, earth.y, earth.r, 0, Math.PI * 2);
      ctx.fill();

      // Continents clipped inside Earth disc
      ctx.save();
      ctx.beginPath();
      ctx.arc(earth.x, earth.y, earth.r - 0.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "rgba(52, 211, 153, 0.68)";
      ctx.beginPath();
      ctx.ellipse(earth.x - 10, earth.y - 8, 13, 9, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(earth.x + 11, earth.y + 9, 11, 7, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // Night-side terminator shading
      ctx.fillStyle = "rgba(2, 6, 23, 0.52)";
      ctx.beginPath();
      ctx.arc(
        earth.x - Math.cos(lightAngle) * earth.r * 0.52,
        earth.y - Math.sin(lightAngle) * earth.r * 0.52,
        earth.r * 1.05,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Solar Eclipse Umbra spot on Earth!
      if (isSolarEclipse) {
        const uGrad = ctx.createRadialGradient(earth.x, earth.y, 4, earth.x, earth.y, earth.r * 0.72);
        uGrad.addColorStop(0, "rgba(2, 4, 15, 0.94)");
        uGrad.addColorStop(0.65, "rgba(2, 4, 15, 0.75)");
        uGrad.addColorStop(1, "rgba(2, 4, 15, 0)");
        ctx.fillStyle = uGrad;
        ctx.beginPath();
        ctx.arc(earth.x, earth.y, earth.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Rim border
      ctx.strokeStyle = isSolarEclipse ? "#fde047" : "rgba(125, 211, 252, 0.75)";
      ctx.lineWidth = isSolarEclipse ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.arc(earth.x, earth.y, earth.r, 0, Math.PI * 2);
      ctx.stroke();

      if (isSel || isHov) {
        ctx.strokeStyle = isSel ? "#fff" : "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = isSel ? 2.5 : 1.6;
        ctx.beginPath();
        ctx.arc(earth.x, earth.y, earth.r + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "#bae6fd";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("EARTH", earth.x, earth.y + earth.r + 18);
      ctx.restore();
    }

    // 4. MOON
    {
      const isSel = activeId === "moon";
      const isHov = game.hoverBodyId === "moon";
      const isBloodMoon = game.optics.eclipseKindDetected === "lunar" && game.optics.eclipseMatched;
      const isSolarCorona = game.optics.eclipseKindDetected === "solar" && game.optics.eclipseMatched;

      ctx.save();
      if (isBloodMoon) {
        const bGlow = ctx.createRadialGradient(moon.x, moon.y, moon.r * 0.4, moon.x, moon.y, moon.r * 1.9);
        bGlow.addColorStop(0, "rgba(244, 63, 94, 0.58)");
        bGlow.addColorStop(1, "rgba(244, 63, 94, 0)");
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(moon.x, moon.y, moon.r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      } else if (isSolarCorona) {
        const cGlow = ctx.createRadialGradient(moon.x, moon.y, moon.r * 0.85, moon.x, moon.y, moon.r * 1.75);
        cGlow.addColorStop(0, "rgba(254, 240, 138, 0.75)");
        cGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
        ctx.fillStyle = cGlow;
        ctx.beginPath();
        ctx.arc(moon.x, moon.y, moon.r * 1.75, 0, Math.PI * 2);
        ctx.fill();
      }

      const mGrad = ctx.createRadialGradient(moon.x - 5, moon.y - 5, 2, moon.x, moon.y, moon.r);
      if (isBloodMoon) {
        mGrad.addColorStop(0, "#fda4af");
        mGrad.addColorStop(0.55, "#e11d48");
        mGrad.addColorStop(1, "#4c0519");
      } else {
        mGrad.addColorStop(0, "#f8fafc");
        mGrad.addColorStop(0.65, "#cbd5e1");
        mGrad.addColorStop(1, "#475569");
      }
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
      ctx.fill();

      // Craters
      ctx.fillStyle = isBloodMoon ? "rgba(136, 19, 55, 0.45)" : "rgba(71, 85, 105, 0.4)";
      ctx.beginPath();
      ctx.arc(moon.x - 5, moon.y - 4, moon.r * 0.22, 0, Math.PI * 2);
      ctx.arc(moon.x + 6, moon.y + 5, moon.r * 0.17, 0, Math.PI * 2);
      ctx.arc(moon.x + 4, moon.y - 7, moon.r * 0.12, 0, Math.PI * 2);
      ctx.fill();

      if (isSel || isHov) {
        ctx.strokeStyle = isSel ? "#fff" : "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = isSel ? 2.5 : 1.6;
        ctx.beginPath();
        ctx.arc(moon.x, moon.y, moon.r + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isBloodMoon ? "#fda4af" : "#e2e8f0";
      ctx.font = "700 10.5px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MOON", moon.x, moon.y + moon.r + 15);
      ctx.restore();
    }
  }

  function drawLockCelebration(timeSec) {
    if (game.phase !== "lock_anim" && game.phase !== "won") return;
    const progressFrac = Math.min(1, game.lockTimer / 0.85);
    const ap = game.levelDef.aperture;

    ctx.save();
    ctx.strokeStyle = `rgba(52, 211, 153, ${0.85 * (1 - progressFrac * 0.4)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ap.x, ap.y, ap.gapWidth * (0.5 + progressFrac * 0.9), 0, Math.PI * 2);
    ctx.stroke();

    const earth = game.bodyMap.earth;
    const targetBody = game.levelDef.eclipseType.includes("Solar") ? earth : game.bodyMap.moon;
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.9 * (1 - progressFrac * 0.3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(targetBody.x, targetBody.y, targetBody.r + 6 + progressFrac * 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function renderGameCanvas(timeSec) {
    if (currentScreen !== "game" || !game.levelDef) return;
    computeViewport();

    ctx.clearRect(0, 0, view.cssW, view.cssH);
    ctx.save();
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);

    // Arena twinkling stars
    for (const st of arenaStars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * st.speed + st.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawOrbitalTracksAndNodes(timeSec);
    drawRaysAndShadows(timeSec);
    drawObstacles();
    drawTargetAperture(timeSec);
    drawCelestialBodies(timeSec);
    drawLockCelebration(timeSec);

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // ANIMATION & STATE STEPPING
  // ---------------------------------------------------------------------------
  let lastFrameMs = performance.now();

  function tick(nowMs) {
    const dt = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    const timeSec = nowMs / 1000;

    renderBgStars(timeSec);

    if (currentScreen === "game" && game.levelDef && !game.paused) {
      let stillMoving = false;
      const lerpAlpha = 1 - Math.exp(-14 * dt);

      for (const body of game.bodies) {
        let tx, ty;
        if (game.draggingBodyId === body.id && game.dragPos) {
          tx = game.dragPos.x;
          ty = game.dragPos.y;
        } else {
          const target = getBodyTargetPos(body);
          tx = target.x;
          ty = target.y;
        }

        const dx = tx - body.x;
        const dy = ty - body.y;
        if (Math.hypot(dx, dy) > 0.6) {
          if (game.draggingBodyId === body.id) {
            body.x = tx;
            body.y = ty;
          } else {
            body.x += dx * lerpAlpha;
            body.y += dy * lerpAlpha;
            stillMoving = true;
          }
        } else {
          body.x = tx;
          body.y = ty;
        }
      }

      evaluateOptics();

      if (game.phase === "settling" && !stillMoving) {
        if (game.optics.eclipseMatched) {
          triggerWinSequence();
        } else if (game.levelDef.maxMoves !== null && game.movesUsed >= game.levelDef.maxMoves) {
          triggerFailModal();
        } else {
          game.phase = "playing";
          if (game.optics.blockedWarning && game.optics.eclipseKindDetected && game.optics.eclipseKindDetected.endsWith("_wrong")) {
            showToast(game.optics.blockedWarning, "error");
          }
        }
      } else if (game.phase === "playing" && game.optics.eclipseMatched && !game.draggingBodyId) {
        triggerWinSequence();
      } else if (game.phase === "lock_anim") {
        game.lockTimer += dt;
        if (game.lockTimer >= 0.85) {
          finishLevelComplete();
        }
      }

      renderGameCanvas(timeSec);
    } else if (currentScreen === "game" && game.levelDef && game.paused) {
      renderGameCanvas(timeSec);
    }

    requestAnimationFrame(tick);
  }

  // ---------------------------------------------------------------------------
  // INPUT HANDLING (Mouse & Touch via Pointer Events)
  // ---------------------------------------------------------------------------
  function clientToWorld(clientX, clientY) {
    const rect = gameCanvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.offsetX) / view.scale,
      y: (clientY - rect.top - view.offsetY) / view.scale
    };
  }

  function findBodyAt(wx, wy) {
    // Prioritize smaller moons/reflectors slightly if overlapping, generous touch margin
    const ordered = [...game.bodies].sort((a, b) => a.r - b.r);
    for (const b of ordered) {
      if (b.kind === "reflector") {
        const dx = wx - b.x;
        const dy = wy - b.y;
        const c = Math.cos(-b.mirrorAngle);
        const s = Math.sin(-b.mirrorAngle);
        const lx = dx * c - dy * s;
        const ly = dx * s + dy * c;
        if (Math.abs(lx) <= b.halfLen + 8 && Math.abs(ly) <= 24) {
          return b;
        }
        continue;
      }
      const hitR = Math.max(b.r + 14, 30);
      if (dist(wx, wy, b.x, b.y) <= hitR) {
        return b;
      }
    }
    return null;
  }

  function findNodeAt(wx, wy, preferredBodyId = null) {
    const order = preferredBodyId
      ? [game.bodyMap[preferredBodyId], ...game.bodies.filter((b) => b.id !== preferredBodyId)]
      : game.bodies;

    for (const b of order) {
      if (!b) continue;
      for (let i = 0; i < b.nodes.length; i++) {
        const pos = getNodeWorldPos(b, i);
        if (dist(wx, wy, pos.x, pos.y) <= 26) {
          return { bodyId: b.id, nodeIdx: i, pos };
        }
      }
    }
    return null;
  }

  function findNearestNode(body, wx, wy) {
    let bestIdx = body.nodeIndex;
    let bestD = Infinity;
    for (let i = 0; i < body.nodes.length; i++) {
      const pos = getNodeWorldPos(body, i);
      const d = dist(wx, wy, pos.x, pos.y);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function commitMove(body, targetNodeIdx) {
    if (body.nodeIndex === targetNodeIdx) {
      return false;
    }
    body.nodeIndex = targetNodeIdx;
    game.movesUsed += 1;
    game.hintTarget = null;
    game.selectedBodyId = null;
    game.phase = "settling";
    sfx.playMove();
    updateHudMetrics();

    if (game.levelDef.id === 1 && game.movesUsed === 1) {
      showHintBanner(
        "Great! Now align Earth and the Moon onto the middle nodes along the beam.",
        false
      );
    }
    return true;
  }

  let pointerDownInfo = null;

  gameCanvas.addEventListener("pointerdown", (e) => {
    if (currentScreen !== "game" || game.paused) return;
    if (game.phase !== "playing" && game.phase !== "settling") return;
    sfx.ensureContext();

    const w = clientToWorld(e.clientX, e.clientY);
    const body = findBodyAt(w.x, w.y);

    if (body) {
      gameCanvas.setPointerCapture(e.pointerId);
      pointerDownInfo = {
        pointerId: e.pointerId,
        startX: w.x,
        startY: w.y,
        bodyId: body.id,
        moved: false
      };
      game.selectedBodyId = body.id;
      sfx.playSelect();
      return;
    }

    // Check if user tapped an orbital alignment node directly
    const nodeHit = findNodeAt(w.x, w.y, game.selectedBodyId);
    if (nodeHit) {
      const targetBody = game.bodyMap[nodeHit.bodyId];
      if (game.selectedBodyId === nodeHit.bodyId || targetBody.nodeIndex !== nodeHit.nodeIdx) {
        commitMove(targetBody, nodeHit.nodeIdx);
      } else {
        game.selectedBodyId = nodeHit.bodyId;
        sfx.playSelect();
      }
      return;
    }

    game.selectedBodyId = null;
  });

  gameCanvas.addEventListener("pointermove", (e) => {
    if (currentScreen !== "game" || game.paused) return;
    const w = clientToWorld(e.clientX, e.clientY);

    if (pointerDownInfo && pointerDownInfo.pointerId === e.pointerId) {
      const body = game.bodyMap[pointerDownInfo.bodyId];
      if (!pointerDownInfo.moved && dist(w.x, w.y, pointerDownInfo.startX, pointerDownInfo.startY) > 7) {
        pointerDownInfo.moved = true;
        game.draggingBodyId = body.id;
      }

      if (game.draggingBodyId === body.id) {
        const snapIdx = findNearestNode(body, w.x, w.y);
        game.dragSnapNodeIdx = snapIdx;
        if (body.orbitHost) {
          const host = game.bodyMap[body.orbitHost];
          const a = Math.atan2(w.y - host.y, w.x - host.x);
          game.dragPos = {
            x: host.x + Math.cos(a) * body.orbitRadius,
            y: host.y + Math.sin(a) * body.orbitRadius
          };
        } else {
          // Constrain mildly toward bounding box
          game.dragPos = {
            x: Math.max(40, Math.min(WORLD_W - 40, w.x)),
            y: Math.max(40, Math.min(WORLD_H - 40, w.y))
          };
        }
      }
      return;
    }

    // Hover feedback
    const hovBody = findBodyAt(w.x, w.y);
    game.hoverBodyId = hovBody ? hovBody.id : null;
    game.hoverNode = hovBody ? null : findNodeAt(w.x, w.y, game.selectedBodyId);
  });

  function handlePointerRelease(e) {
    if (!pointerDownInfo || pointerDownInfo.pointerId !== e.pointerId) return;
    const body = game.bodyMap[pointerDownInfo.bodyId];
    const wasMoved = pointerDownInfo.moved;
    const snapIdx = game.dragSnapNodeIdx;

    pointerDownInfo = null;
    game.draggingBodyId = null;
    game.dragPos = null;
    game.dragSnapNodeIdx = null;

    if (wasMoved && body && snapIdx !== null) {
      commitMove(body, snapIdx);
    }
  }

  gameCanvas.addEventListener("pointerup", handlePointerRelease);
  gameCanvas.addEventListener("pointercancel", handlePointerRelease);

  // ---------------------------------------------------------------------------
  // LEVEL FLOW, SCORING, HINTS & MODALS
  // ---------------------------------------------------------------------------
  function computeStarsAndScore(levelDef, movesUsed) {
    const baseScore = 1000 + (levelDef.id - 1) * 250;
    const extraMoves = Math.max(0, movesUsed - levelDef.parMoves);
    const bonusScore = Math.max(100, 600 - extraMoves * 120);
    let stars = 3;
    if (extraMoves >= 3) stars = 1;
    else if (extraMoves >= 1) stars = 2;
    return {
      baseScore,
      bonusScore,
      totalScore: baseScore + bonusScore,
      stars
    };
  }

  function triggerWinSequence() {
    if (game.phase === "lock_anim" || game.phase === "won") return;
    game.phase = "lock_anim";
    game.lockTimer = 0;
    game.selectedBodyId = null;
    game.hintTarget = null;
    hideHintBanner();
    sfx.playWin();
    showToast("Eclipse Alignment Locked!", "success");
  }

  function finishLevelComplete() {
    game.phase = "won";
    const def = game.levelDef;
    const res = computeStarsAndScore(def, game.movesUsed);

    // Save best score & stars + unlock next level
    progress.scores[def.id] = Math.max(progress.scores[def.id] || 0, res.totalScore);
    progress.stars[def.id] = Math.max(progress.stars[def.id] || 0, res.stars);
    if (def.id >= progress.unlockedLevel && def.id < 3) {
      progress.unlockedLevel = def.id + 1;
    }
    saveProgress(progress);

    dom.completeTitle.textContent = `Level ${def.id} Complete!`;
    dom.completeSubtitle.textContent = `${def.eclipseType} Achieved`;
    dom.completeMoves.textContent =
      def.maxMoves !== null ? `${game.movesUsed} / ${def.maxMoves}` : `${game.movesUsed} (Par ${def.parMoves})`;
    dom.completeBaseScore.textContent = `+${res.baseScore}`;
    dom.completeBonusScore.textContent = `+${res.bonusScore}`;
    dom.completeTotalScore.textContent = `${res.totalScore}`;

    const starEls = dom.completeStars.querySelectorAll(".star");
    starEls.forEach((el, idx) => {
      el.classList.toggle("earned", idx < res.stars);
    });

    dom.btnNextLevel.textContent = def.id < 3 ? "Next Level \u2192" : "Claim Victory \u2192";
    updateHudMetrics();
    refreshProgressDisplays();
    openModal("complete");
  }

  function triggerFailModal() {
    game.phase = "lost";
    game.selectedBodyId = null;
    sfx.playFail();

    let reason = "Out of moves before completing the eclipse alignment.";
    if (!game.optics.apertureLit) {
      reason = "Out of moves! Sunlight was not channeled cleanly through the Target Aperture.";
    } else if (game.optics.blockedWarning) {
      reason = `Out of moves! ${game.optics.blockedWarning}`;
    } else {
      reason = "Out of moves! The Moon and Earth alignment shadow missed the required eclipse pattern.";
    }
    dom.failReason.textContent = reason;
    openModal("fail");
  }

  function startLevel(levelId) {
    if (levelId > progress.unlockedLevel) {
      sfx.playBlocked();
      showLockNotice(`Locked! Complete Level ${levelId - 1} to unlock Level ${levelId}.`);
      return;
    }

    const def = LEVEL_DEFS.find((l) => l.id === levelId);
    if (!def) return;

    closeAllModals();
    hideToast();
    game.activeLevel = levelId;
    game.levelDef = def;
    game.movesUsed = 0;
    game.paused = false;
    game.phase = "playing";
    game.lockTimer = 0;
    game.selectedBodyId = null;
    game.draggingBodyId = null;
    game.hintIndex = 0;
    game.hintTarget = null;
    game.wasApertureLit = false;

    // Clone body state cleanly
    game.bodies = def.bodies.map((b) => ({
      ...b,
      nodeIndex: b.startNode,
      x: 0,
      y: 0
    }));
    game.bodyMap = {};
    for (const b of game.bodies) {
      game.bodyMap[b.id] = b;
    }
    // Initialize non-hosted bodies first, then orbit-hosted bodies
    for (const b of game.bodies) {
      if (!b.orbitHost) {
        const pos = getNodeWorldPos(b, b.nodeIndex);
        b.x = pos.x;
        b.y = pos.y;
      }
    }
    for (const b of game.bodies) {
      if (b.orbitHost) {
        const pos = getNodeWorldPos(b, b.nodeIndex);
        b.x = pos.x;
        b.y = pos.y;
      }
    }

    dom.hudLevelIcon.src = def.icon;
    dom.hudLevelTitle.textContent = def.shortTitle;
    dom.objectiveText.textContent = def.objective;
    updateHudMetrics();

    if (def.tutorialOpening) {
      showHintBanner(def.tutorialOpening, false);
    } else {
      hideHintBanner();
    }

    showScreen("game");
    evaluateOptics();
    computeViewport();
  }

  function showNextSmartHint() {
    if (!game.levelDef || game.phase !== "playing") return;
    sfx.playClick();

    // Find first celestial object not on its solutionNode
    const order = ["sun", "reflector", "earth", "moon"];
    let nextBody = null;
    for (const id of order) {
      const b = game.bodyMap[id];
      if (b && b.nodeIndex !== b.solutionNode) {
        nextBody = b;
        break;
      }
    }

    if (nextBody) {
      game.hintTarget = { bodyId: nextBody.id, nodeIdx: nextBody.solutionNode };
      game.selectedBodyId = nextBody.id;
      const hintMsgMap = {
        sun: `Hint: Move the Sun to the highlighted pulsing alignment node.`,
        reflector: `Hint: Move the Solar Reflector Satellite to the highlighted middle node.`,
        earth: `Hint: Move Earth to the highlighted node inside the Aperture beam.`,
        moon:
          game.levelDef.id === 2
            ? `Hint: Move the Moon to the highlighted node behind Earth inside Earth's shadow!`
            : `Hint: Move the Moon to the highlighted node between the Aperture and Earth!`
      };
      showHintBanner(hintMsgMap[nextBody.id] || game.levelDef.hints[0], true);
    } else {
      const text = game.levelDef.hints[game.hintIndex % game.levelDef.hints.length];
      game.hintIndex += 1;
      showHintBanner(text, true);
    }
  }

  // ---------------------------------------------------------------------------
  // UI UPDATES & SCREEN NAVIGATION
  // ---------------------------------------------------------------------------
  function showScreen(name) {
    currentScreen = name;
    hideToast();
    for (const [k, el] of Object.entries(screens)) {
      el.classList.toggle("active", k === name);
    }
    if (name === "levels") {
      renderLevelCards();
    } else if (name === "home") {
      refreshProgressDisplays();
    } else if (name === "victory") {
      renderVictoryScreen();
    }
  }

  function openModal(name) {
    modalBackdrop.classList.remove("hidden");
    for (const [k, el] of Object.entries(modals)) {
      el.classList.toggle("hidden", k !== name);
    }
  }

  function closeAllModals() {
    modalBackdrop.classList.add("hidden");
    for (const el of Object.values(modals)) {
      el.classList.add("hidden");
    }
  }

  function updateHudMetrics() {
    const campaignScore =
      (progress.scores[1] || 0) + (progress.scores[2] || 0) + (progress.scores[3] || 0);
    dom.hudScore.textContent = campaignScore;

    if (!game.levelDef) return;
    const max = game.levelDef.maxMoves;
    if (max !== null) {
      const left = Math.max(0, max - game.movesUsed);
      dom.hudMoves.textContent = `${game.movesUsed} / ${max}`;
      dom.hudMovesMetric.classList.toggle("low-moves", left <= 2 && game.phase === "playing");
    } else {
      dom.hudMoves.textContent = `${game.movesUsed}`;
      dom.hudMovesMetric.classList.remove("low-moves");
    }
  }

  function updateTelemetryUI() {
    const pct = Math.round(game.optics.apertureCoverage * 100);
    dom.condAperture.className = `telemetry-pill ${game.optics.apertureLit ? "lit" : pct > 0 ? "warn" : ""}`;
    dom.condApertureText.textContent = game.optics.apertureLit
      ? `Aperture Lit (${pct}%) \u2713`
      : `Aperture Beam: ${pct}%`;

    const wrongKind = game.optics.eclipseKindDetected && game.optics.eclipseKindDetected.endsWith("_wrong");
    dom.condEclipse.className = `telemetry-pill ${
      game.optics.eclipseMatched ? "lit" : wrongKind ? "warn" : ""
    }`;
    dom.condEclipseText.textContent = game.optics.eclipseMatched
      ? `${game.optics.eclipseStatusText} \u2713`
      : `Eclipse: ${game.optics.eclipseStatusText}`;
  }

  function refreshProgressDisplays() {
    const totalStars = (progress.stars[1] || 0) + (progress.stars[2] || 0) + (progress.stars[3] || 0);
    const totalScore = (progress.scores[1] || 0) + (progress.scores[2] || 0) + (progress.scores[3] || 0);

    dom.homeUnlockedStat.textContent = `${progress.unlockedLevel} / 3`;
    dom.homeStarsStat.textContent = `${totalStars} / 9`;
    dom.homeScoreStat.textContent = `${totalScore}`;
    dom.levelsTotalStars.textContent = `\u2605 ${totalStars} / 9`;
    dom.levelsTotalScore.textContent = `Score: ${totalScore}`;

    dom.btnPlayNow.textContent =
      progress.unlockedLevel > 1 ? `Continue (Level ${progress.unlockedLevel})` : "Launch Mission";

    const soundLabel = `Sound: ${sfx.enabled ? "ON" : "OFF"}`;
    dom.btnSoundHome.textContent = soundLabel;
    dom.btnSoundHome.setAttribute("aria-pressed", String(!sfx.enabled));
    dom.btnSoundGame.textContent = soundLabel;
    dom.btnPauseSound.textContent = soundLabel;
  }

  function renderLevelCards() {
    refreshProgressDisplays();
    dom.levelCardsGrid.innerHTML = "";
    dom.levelLockNotice.classList.remove("visible");
    dom.levelLockNotice.textContent = "";

    for (const lvl of LEVEL_DEFS) {
      const unlocked = lvl.id <= progress.unlockedLevel;
      const bestScore = progress.scores[lvl.id] || 0;
      const earnedStars = progress.stars[lvl.id] || 0;

      const card = document.createElement("article");
      card.className = `level-card glass-panel ${unlocked ? "unlocked" : "locked"}`;
      card.dataset.levelId = String(lvl.id);

      let starsHtml = "";
      for (let i = 0; i < 3; i++) {
        starsHtml += `<span class="${i < earnedStars ? "star-on" : "star-off"}">&#9733;</span>`;
      }

      card.innerHTML = `
        <div class="level-card-top">
          <img src="${lvl.icon}" alt="" class="level-card-icon">
          <div class="level-badges">
            <span class="lvl-num-badge">SECTOR 0${lvl.id}</span>
            <span class="lvl-diff-badge">${lvl.difficulty} &bull; ${lvl.eclipseType}</span>
          </div>
        </div>
        <h3>${lvl.title}</h3>
        <p>${lvl.description}</p>
        <div class="level-card-stats">
          <div class="card-stars" aria-label="${earnedStars} out of 3 stars">${starsHtml}</div>
          <div class="card-score">Best: ${bestScore}</div>
        </div>
        ${
          unlocked
            ? `<button class="btn btn-primary btn-play-level" type="button">${
                bestScore > 0 ? "Replay Sector" : "Start Level"
              }</button>`
            : `<div class="lock-pill">\uD83D\uDD12 Locked &mdash; Clear Level ${lvl.id - 1}</div>`
        }
      `;

      card.addEventListener("click", () => {
        if (!unlocked) {
          sfx.playBlocked();
          card.classList.remove("shake");
          void card.offsetWidth;
          card.classList.add("shake");
          showLockNotice(`Sector 0${lvl.id} is locked. Complete Level ${lvl.id - 1} first!`);
          return;
        }
        sfx.playClick();
        startLevel(lvl.id);
      });

      dom.levelCardsGrid.appendChild(card);
    }
  }

  function renderVictoryScreen() {
    const totalStars = (progress.stars[1] || 0) + (progress.stars[2] || 0) + (progress.stars[3] || 0);
    const totalScore = (progress.scores[1] || 0) + (progress.scores[2] || 0) + (progress.scores[3] || 0);

    dom.victoryTotalScore.textContent = `${totalScore}`;
    dom.victoryTotalStars.textContent = `${totalStars} / 9`;
    dom.victoryBreakdown.innerHTML = "";

    for (const lvl of LEVEL_DEFS) {
      const s = progress.stars[lvl.id] || 0;
      const sc = progress.scores[lvl.id] || 0;
      const row = document.createElement("div");
      row.className = "victory-row";
      row.innerHTML = `
        <div class="victory-row-left">
          <img src="${lvl.icon}" alt="">
          <div>
            <strong>Level ${lvl.id}: ${lvl.title}</strong>
            <div style="font-size:0.78rem;color:#94a3b8;">${lvl.eclipseType}</div>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="color:#fde047;">${"\u2605".repeat(s)}${"\u2606".repeat(3 - s)}</div>
          <div style="font-size:0.82rem;font-weight:700;">${sc} pts</div>
        </div>
      `;
      dom.victoryBreakdown.appendChild(row);
    }
  }

  function showHintBanner(text) {
    dom.hintBannerText.textContent = text;
    dom.hintBanner.classList.remove("hidden");
  }

  function hideHintBanner() {
    dom.hintBanner.classList.add("hidden");
  }

  function showToast(msg, kind = "info") {
    clearTimeout(toastTimer);
    dom.statusToast.textContent = msg;
    dom.statusToast.className = `floating-toast ${
      kind === "error" ? "toast-error" : kind === "success" ? "toast-success" : ""
    }`;
    toastTimer = setTimeout(() => {
      dom.statusToast.classList.add("hidden");
    }, 2600);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    dom.statusToast.classList.add("hidden");
  }

  function showLockNotice(msg) {
    clearTimeout(lockNoticeTimer);
    dom.levelLockNotice.textContent = msg;
    dom.levelLockNotice.classList.add("visible");
    lockNoticeTimer = setTimeout(() => {
      dom.levelLockNotice.classList.remove("visible");
    }, 2800);
  }

  function toggleSound() {
    sfx.enabled = !sfx.enabled;
    progress.soundEnabled = sfx.enabled;
    saveProgress(progress);
    refreshProgressDisplays();
    if (sfx.enabled) sfx.playClick();
  }

  function pauseGame() {
    if (currentScreen !== "game" || game.phase === "won" || game.phase === "lost") return;
    game.paused = true;
    sfx.playClick();
    openModal("pause");
  }

  function resumeGame() {
    game.paused = false;
    sfx.playClick();
    closeAllModals();
  }

  // ---------------------------------------------------------------------------
  // BUTTON & KEYBOARD WIRING
  // ---------------------------------------------------------------------------
  dom.btnPlayNow.addEventListener("click", () => {
    sfx.playClick();
    startLevel(progress.unlockedLevel);
  });

  dom.btnLevelSelect.addEventListener("click", () => {
    sfx.playClick();
    showScreen("levels");
  });

  dom.btnHowToPlayHome.addEventListener("click", () => {
    sfx.playClick();
    howToReturnToPause = false;
    openModal("howTo");
  });

  dom.btnSoundHome.addEventListener("click", toggleSound);

  dom.btnResetProgress.addEventListener("click", () => {
    if (dom.btnResetProgress.dataset.armed === "1") {
      clearTimeout(resetConfirmTimeout);
      dom.btnResetProgress.dataset.armed = "0";
      dom.btnResetProgress.textContent = "Reset Progress";
      const keepSound = progress.soundEnabled;
      progress = defaultProgress();
      progress.soundEnabled = keepSound;
      saveProgress(progress);
      refreshProgressDisplays();
      sfx.playClick();
    } else {
      sfx.playClick();
      dom.btnResetProgress.dataset.armed = "1";
      dom.btnResetProgress.textContent = "Confirm Reset?";
      resetConfirmTimeout = setTimeout(() => {
        dom.btnResetProgress.dataset.armed = "0";
        dom.btnResetProgress.textContent = "Reset Progress";
      }, 3000);
    }
  });

  dom.btnLevelBackHome.addEventListener("click", () => {
    sfx.playClick();
    showScreen("home");
  });

  // Game HUD buttons
  dom.btnGameHome.addEventListener("click", () => {
    sfx.playClick();
    game.paused = false;
    closeAllModals();
    showScreen("home");
  });

  dom.btnGameLevels.addEventListener("click", () => {
    sfx.playClick();
    game.paused = false;
    closeAllModals();
    showScreen("levels");
  });

  dom.btnHint.addEventListener("click", showNextSmartHint);
  dom.btnCloseHint.addEventListener("click", () => {
    sfx.playClick();
    hideHintBanner();
  });

  dom.btnRestart.addEventListener("click", () => {
    sfx.playClick();
    if (game.activeLevel) startLevel(game.activeLevel);
  });

  dom.btnSoundGame.addEventListener("click", toggleSound);
  dom.btnPause.addEventListener("click", pauseGame);

  // Pause modal buttons
  dom.btnResume.addEventListener("click", resumeGame);
  dom.btnPauseRestart.addEventListener("click", () => {
    sfx.playClick();
    if (game.activeLevel) startLevel(game.activeLevel);
  });
  dom.btnPauseHowTo.addEventListener("click", () => {
    sfx.playClick();
    howToReturnToPause = true;
    openModal("howTo");
  });
  dom.btnPauseSound.addEventListener("click", toggleSound);
  dom.btnPauseLevels.addEventListener("click", () => {
    sfx.playClick();
    game.paused = false;
    closeAllModals();
    showScreen("levels");
  });
  dom.btnPauseHome.addEventListener("click", () => {
    sfx.playClick();
    game.paused = false;
    closeAllModals();
    showScreen("home");
  });

  // How to play modal close
  dom.btnCloseHowTo.addEventListener("click", () => {
    sfx.playClick();
    if (howToReturnToPause) {
      howToReturnToPause = false;
      openModal("pause");
    } else {
      closeAllModals();
    }
  });

  // Complete modal buttons
  dom.btnNextLevel.addEventListener("click", () => {
    sfx.playClick();
    closeAllModals();
    if (game.activeLevel < 3) {
      startLevel(game.activeLevel + 1);
    } else {
      sfx.playVictory();
      showScreen("victory");
    }
  });

  dom.btnCompleteReplay.addEventListener("click", () => {
    sfx.playClick();
    startLevel(game.activeLevel);
  });

  dom.btnCompleteLevels.addEventListener("click", () => {
    sfx.playClick();
    closeAllModals();
    showScreen("levels");
  });

  dom.btnCompleteHome.addEventListener("click", () => {
    sfx.playClick();
    closeAllModals();
    showScreen("home");
  });

  // Fail modal buttons
  dom.btnFailRestart.addEventListener("click", () => {
    sfx.playClick();
    startLevel(game.activeLevel);
  });

  dom.btnFailLevels.addEventListener("click", () => {
    sfx.playClick();
    closeAllModals();
    showScreen("levels");
  });

  dom.btnFailHome.addEventListener("click", () => {
    sfx.playClick();
    closeAllModals();
    showScreen("home");
  });

  // Victory buttons
  dom.btnVictoryReplayAll.addEventListener("click", () => {
    sfx.playClick();
    startLevel(1);
  });

  dom.btnVictoryLevels.addEventListener("click", () => {
    sfx.playClick();
    showScreen("levels");
  });

  dom.btnVictoryHome.addEventListener("click", () => {
    sfx.playClick();
    showScreen("home");
  });

  // Keyboard shortcuts (Escape / P to pause/resume, R to restart)
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key.toLowerCase() === "p") {
      if (!modals.howTo.classList.contains("hidden")) {
        dom.btnCloseHowTo.click();
      } else if (currentScreen === "game") {
        if (game.paused) resumeGame();
        else if (game.phase === "playing" || game.phase === "settling") pauseGame();
      }
    } else if (e.key.toLowerCase() === "r" && currentScreen === "game" && !game.paused) {
      if (game.activeLevel && (game.phase === "playing" || game.phase === "settling")) {
        startLevel(game.activeLevel);
      }
    }
  });

  window.addEventListener("resize", () => {
    resizeBgCanvas();
    if (currentScreen === "game") {
      computeViewport();
    }
  });

  // Boot
  resizeBgCanvas();
  refreshProgressDisplays();
  requestAnimationFrame(tick);
})();
