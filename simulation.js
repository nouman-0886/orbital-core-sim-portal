/**
 * ORBITAL CORE // Harmonic Kinetic Simulation
 * Features curved faceted crystal bricks, sub-stepped polar collision physics,
 * persistent plasma trail buffer, orb constellation webs, cursor gravity anchor,
 * quantum portal anomalies, visual themes, and stereo-panned Web Audio chimes.
 */
(() => {
  const TAU = Math.PI * 2;
  const MAX_ORBS = 48;

  const PALETTES = {
    nebula: {
      baseHue: 185,
      accentHue: 312,
      paddle: "#38f2ff",
      nebulaInner: "rgba(56, 242, 255, 0.11)",
      nebulaMid: "rgba(110, 62, 255, 0.06)",
      coreRing: "#38f2ff",
      rim: "rgba(130, 185, 255, 0.30)"
    },
    solar: {
      baseHue: 28,
      accentHue: 350,
      paddle: "#ffbe3b",
      nebulaInner: "rgba(255, 165, 56, 0.13)",
      nebulaMid: "rgba(255, 56, 100, 0.06)",
      coreRing: "#ffbe3b",
      rim: "rgba(255, 195, 120, 0.30)"
    },
    matrix: {
      baseHue: 145,
      accentHue: 185,
      paddle: "#3ef7a8",
      nebulaInner: "rgba(62, 247, 168, 0.11)",
      nebulaMid: "rgba(20, 140, 110, 0.06)",
      coreRing: "#3ef7a8",
      rim: "rgba(110, 245, 185, 0.28)"
    },
    prism: {
      baseHue: 270,
      accentHue: 45,
      paddle: "#ff4fd8",
      nebulaInner: "rgba(255, 79, 216, 0.12)",
      nebulaMid: "rgba(95, 75, 255, 0.07)",
      coreRing: "#ff4fd8",
      rim: "rgba(215, 145, 255, 0.30)"
    }
  };

  const MODE_CONFIGS = {
    breach: {
      name: "HARMONIC BREACH",
      bannerTag: "MODE 01 • PLAYABLE ARCADE SIM",
      bannerTitle: "BREACH THE SINGULARITY",
      bannerDesc:
        "Steer the orbital deflector to shatter spinning crystal locks, trigger prism & portal anomalies, and crack the glowing core.",
      gravity: 0.14,
      restitution: 1.01,
      spinScale: 1.0,
      trails: 0.92,
      timeScale: 1.0,
      autoPaddle: false,
      growOnHit: false,
      hasPaddle: true,
      centralGravity: 0.0
    },
    prism: {
      name: "PRISM CASCADE",
      bannerTag: "MODE 02 • CHAIN REACTION LAB",
      bannerTitle: "PRISM CASCADE",
      bannerDesc:
        "Dense rings packed with Splitter Prisms, Nova Crystals, and Quantum Portals. One shot ignites a multi-orb symphony.",
      gravity: 0.10,
      restitution: 1.02,
      spinScale: 1.3,
      trails: 0.95,
      timeScale: 1.0,
      autoPaddle: true,
      growOnHit: false,
      hasPaddle: true,
      centralGravity: 0.0
    },
    alchemy: {
      name: "SPIROGRAPH SIM",
      bannerTag: "MODE 03 • HYPNOTIC KINETIC ART",
      bannerTitle: "ORBITAL SPIROGRAPH",
      bannerDesc:
        "Watch resonant orbs bounce inside counter-rotating sacred rings, weaving luminous constellation webs and harmonic trails.",
      gravity: 0.19,
      restitution: 1.005,
      spinScale: 1.4,
      trails: 0.988,
      timeScale: 1.0,
      autoPaddle: true,
      growOnHit: true,
      hasPaddle: false,
      centralGravity: 0.0
    },
    singularity: {
      name: "GRAVITY WELL",
      bannerTag: "MODE 04 • SLINGSHOT PHYSICS",
      bannerTitle: "SINGULARITY WELL",
      bannerDesc:
        "A central gravitational attractor bends orb paths into curved slingshot orbits. Hold Click to anchor gravity or Tap for a Pulse!",
      gravity: 0.0,
      restitution: 1.005,
      spinScale: 1.1,
      trails: 0.965,
      timeScale: 1.0,
      autoPaddle: false,
      growOnHit: false,
      hasPaddle: true,
      centralGravity: 210.0
    }
  };

  function normalizeAngle(a) {
    let res = a % TAU;
    if (res < 0) res += TAU;
    return res;
  }

  function angleDiff(target, source) {
    let d = (target - source) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  }

  function isAngleInArc(angle, start, end) {
    const a = normalizeAngle(angle);
    const s = normalizeAngle(start);
    const e = normalizeAngle(end);
    if (s <= e) {
      return a >= s && a <= e;
    }
    return a >= s || a <= e;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  class OrbitalSimulation {
    constructor() {
      this.canvas = document.getElementById("simCanvas");
      this.ctx = this.canvas.getContext("2d");

      this.trailCanvas = document.createElement("canvas");
      this.trailCtx = this.trailCanvas.getContext("2d");

      this.audio = new window.HarmonicAudio();

      this.width = 0;
      this.height = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.cx = 0;
      this.cy = 0;
      this.arenaRadius = 260;

      // State
      this.mode = "breach";
      this.paletteKey = "nebula";
      this.stage = 1;
      this.running = false;
      this.paused = false;
      this.orbs = [];
      this.rings = [];
      this.particles = [];
      this.shockwaves = [];
      this.popups = [];
      this.stars = [];

      // Stats & Juice
      this.totalBricks = 0;
      this.clearedBricks = 0;
      this.combo = 1.0;
      this.comboTimer = 0;
      this.shakeTime = 0;
      this.shakeIntensity = 0;
      this.beatGlow = 0;
      this.chronoBoost = 1.0;
      this.chronoTimer = 0;
      this.pulseCharge = 1.0;

      // Cursor Gravity Anchor
      this.pointer = {
        x: 0,
        y: 0,
        down: false,
        downTime: 0,
        shiftHeld: false
      };

      // Paddle
      this.paddle = {
        angle: Math.PI * 0.5,
        targetAngle: Math.PI * 0.5,
        arcWidth: 0.54,
        radiusOffset: 16,
        thickness: 12,
        flash: 0
      };

      this.keys = { left: false, right: false };

      // Live physics parameters
      this.params = {
        gravity: 0.14,
        restitution: 1.01,
        spinScale: 1.0,
        trails: 0.92,
        timeScale: 1.0,
        autoPaddle: false,
        growOnHit: false,
        colorTrails: true,
        wallHarmonics: true,
        constellations: true,
        centralGravity: 0.0
      };

      this.core = {
        radius: 30,
        hp: 5,
        maxHp: 5,
        pulse: 0,
        rotation: 0
      };

      this.toastTimeout = null;
      this.lastTime = performance.now();

      this._bindUI();
      this._resize();
      this._initStars();
      this.loadMode("breach", true);
      requestAnimationFrame((t) => this._loop(t));
    }

    _panAt(x) {
      return clamp((x - this.cx) / Math.max(1, this.arenaRadius), -0.9, 0.9);
    }

    _initStars() {
      this.stars = [];
      for (let i = 0; i < 70; i++) {
        this.stars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
          size: 0.7 + Math.random() * 1.6,
          phase: Math.random() * TAU
        });
      }
    }

    _bindUI() {
      window.addEventListener("resize", () => {
        this._resize();
        this._initStars();
      });

      this.canvas.addEventListener("pointermove", (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.pointer.x = x;
        this.pointer.y = y;
        this.paddle.targetAngle = Math.atan2(y - this.cy, x - this.cx);
      });

      this.canvas.addEventListener("pointerdown", (e) => {
        this.audio.init();
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.pointer.x = x;
        this.pointer.y = y;
        this.pointer.down = true;
        this.pointer.downTime = performance.now();
        this.paddle.targetAngle = Math.atan2(y - this.cy, x - this.cx);
      });

      window.addEventListener("pointerup", () => {
        if (this.pointer.down) {
          const heldMs = performance.now() - this.pointer.downTime;
          this.pointer.down = false;
          // Quick tap triggers Pulse Shockwave; holding acted as Gravity Anchor
          if (heldMs < 210 && this.running && !this.paused) {
            this.triggerGravityPulse(this.pointer.x, this.pointer.y);
          }
        }
      });

      window.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.keys.left = true;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.keys.right = true;
        if (e.key === "Shift") this.pointer.shiftHeld = true;
        if (e.code === "Space") {
          e.preventDefault();
          this.audio.init();
          if (!this.running) {
            this.start();
          } else if (!this.paused) {
            this.triggerGravityPulse(this.cx, this.cy);
          }
        }
        if (e.key === "p" || e.key === "P") this.togglePause();
        if (e.key === "r" || e.key === "R") this.loadMode(this.mode, false);
        if (["1", "2", "3", "4"].includes(e.key)) {
          const modes = ["breach", "prism", "alchemy", "singularity"];
          this.loadMode(modes[Number(e.key) - 1], false);
        }
      });

      window.addEventListener("keyup", (e) => {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.keys.left = false;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.keys.right = false;
        if (e.key === "Shift") this.pointer.shiftHeld = false;
      });

      document.getElementById("btnStart").addEventListener("click", () => {
        this.audio.init();
        this.start();
      });

      document.getElementById("btnSound").addEventListener("click", () => {
        this.audio.init();
        const next = !this.audio.enabled;
        this.audio.setEnabled(next);
        document.getElementById("soundIcon").textContent = next ? "🔊" : "🔇";
      });

      document.getElementById("btnPause").addEventListener("click", () => this.togglePause());
      document.getElementById("btnReset").addEventListener("click", () => {
        this.audio.init();
        this.loadMode(this.mode, false);
      });

      const simLab = document.getElementById("simLab");
      document.getElementById("btnLabToggle").addEventListener("click", () => {
        simLab.classList.toggle("open");
      });
      document.getElementById("btnCloseLab").addEventListener("click", () => {
        simLab.classList.remove("open");
      });

      document.querySelectorAll(".mode-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.init();
          this.loadMode(btn.dataset.mode, false);
        });
      });

      const bindSlider = (id, badgeId, key, fmt) => {
        const el = document.getElementById(id);
        const badge = document.getElementById(badgeId);
        el.addEventListener("input", () => {
          const val = parseFloat(el.value);
          this.params[key] = val;
          badge.textContent = fmt(val);
        });
      };

      bindSlider("sliderGravity", "valGravity", "gravity", (v) => v.toFixed(2));
      bindSlider("sliderBounce", "valBounce", "restitution", (v) => v.toFixed(3));
      bindSlider("sliderSpin", "valSpin", "spinScale", (v) => `${v.toFixed(1)}x`);
      bindSlider("sliderTrails", "valTrails", "trails", (v) => v.toFixed(3));
      bindSlider("sliderTimeScale", "valTimeScale", "timeScale", (v) => `${v.toFixed(2)}x`);

      const bindCheck = (id, key) => {
        const el = document.getElementById(id);
        el.addEventListener("change", () => {
          this.params[key] = el.checked;
        });
      };
      bindCheck("chkAutoPaddle", "autoPaddle");
      bindCheck("chkGrowOnHit", "growOnHit");
      bindCheck("chkColorTrails", "colorTrails");
      bindCheck("chkWallHarmonics", "wallHarmonics");
      bindCheck("chkConstellations", "constellations");

      document.getElementById("selectScale").addEventListener("change", (e) => {
        this.audio.init();
        this.audio.setScale(e.target.value);
        this.showToast(`SCALE • ${e.target.options[e.target.selectedIndex].text.toUpperCase()}`);
      });

      document.getElementById("selectPalette").addEventListener("change", (e) => {
        this.paletteKey = e.target.value;
        this._recolorRings();
        this.showToast(`THEME • ${e.target.options[e.target.selectedIndex].text.toUpperCase()}`);
      });

      document.getElementById("btnSpawnOrb").addEventListener("click", () => {
        this.audio.init();
        this.spawnOrbNearPaddle();
      });

      document.getElementById("btnClearTrails").addEventListener("click", () => {
        this.clearTrails();
      });
    }

    _recolorRings() {
      const pal = PALETTES[this.paletteKey] || PALETTES.nebula;
      for (const ring of this.rings) {
        for (const brick of ring.bricks) {
          if (brick.type === "standard") {
            brick.hue = (pal.baseHue + ring.index * 32 + this.stage * 20) % 360;
          }
        }
      }
      this.orbs.forEach((orb, idx) => {
        orb.hue = (pal.baseHue + idx * 42) % 360;
      });
    }

    _syncLabUI() {
      const setVal = (id, badgeId, v, fmt) => {
        document.getElementById(id).value = v;
        document.getElementById(badgeId).textContent = fmt(v);
      };
      setVal("sliderGravity", "valGravity", this.params.gravity, (v) => v.toFixed(2));
      setVal("sliderBounce", "valBounce", this.params.restitution, (v) => v.toFixed(3));
      setVal("sliderSpin", "valSpin", this.params.spinScale, (v) => `${v.toFixed(1)}x`);
      setVal("sliderTrails", "valTrails", this.params.trails, (v) => v.toFixed(3));
      setVal("sliderTimeScale", "valTimeScale", this.params.timeScale, (v) => `${v.toFixed(2)}x`);

      document.getElementById("chkAutoPaddle").checked = this.params.autoPaddle;
      document.getElementById("chkGrowOnHit").checked = this.params.growOnHit;
      document.getElementById("chkColorTrails").checked = this.params.colorTrails;
      document.getElementById("chkWallHarmonics").checked = this.params.wallHarmonics;
      document.getElementById("chkConstellations").checked = this.params.constellations;
    }

    _resize() {
      const wrap = this.canvas.parentElement;
      this.width = wrap.clientWidth;
      this.height = wrap.clientHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.trailCanvas.width = Math.floor(this.width * this.dpr);
      this.trailCanvas.height = Math.floor(this.height * this.dpr);
      this.trailCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.cx = this.width * 0.5;
      this.cy = this.height * 0.5;

      const minDim = Math.min(this.width, this.height);
      const oldRadius = this.arenaRadius;
      this.arenaRadius = clamp(minDim * 0.39, 175, 340);

      if (oldRadius > 0 && this.rings.length > 0 && Math.abs(oldRadius - this.arenaRadius) > 1) {
        const ratio = this.arenaRadius / oldRadius;
        for (const ring of this.rings) {
          ring.radius *= ratio;
          ring.thickness *= ratio;
        }
        for (const orb of this.orbs) {
          orb.x = this.cx + (orb.x - this.cx) * ratio;
          orb.y = this.cy + (orb.y - this.cy) * ratio;
        }
        this.core.radius = clamp(this.arenaRadius * 0.115, 22, 38);
      }
    }

    start() {
      this.running = true;
      this.paused = false;
      document.getElementById("overlayBanner").classList.add("hidden");
      document.getElementById("pauseIcon").textContent = "⏸";
    }

    togglePause() {
      if (!this.running) return;
      this.paused = !this.paused;
      document.getElementById("pauseIcon").textContent = this.paused ? "▶" : "⏸";
    }

    clearTrails() {
      this.trailCtx.clearRect(0, 0, this.width, this.height);
    }

    showToast(text) {
      const toast = document.getElementById("discoveryToast");
      toast.textContent = text;
      toast.classList.add("show");
      clearTimeout(this.toastTimeout);
      this.toastTimeout = setTimeout(() => {
        toast.classList.remove("show");
      }, 2200);
    }

    _spawnPopup(x, y, text, hue) {
      if (this.popups.length > 24) this.popups.shift();
      this.popups.push({
        x,
        y,
        text,
        hue,
        life: 1.0
      });
    }

    loadMode(modeKey, showBanner = true) {
      this.mode = modeKey;
      this.stage = 1;
      const cfg = MODE_CONFIGS[modeKey];

      document.querySelectorAll(".mode-pill").forEach((pill) => {
        pill.classList.toggle("active", pill.dataset.mode === modeKey);
      });

      this.params.gravity = cfg.gravity;
      this.params.restitution = cfg.restitution;
      this.params.spinScale = cfg.spinScale;
      this.params.trails = cfg.trails;
      this.params.timeScale = cfg.timeScale;
      this.params.autoPaddle = cfg.autoPaddle;
      this.params.growOnHit = cfg.growOnHit;
      this.params.centralGravity = cfg.centralGravity;
      this._syncLabUI();

      document.getElementById("bannerTag").textContent = cfg.bannerTag;
      document.getElementById("bannerTitle").textContent = cfg.bannerTitle;
      document.getElementById("bannerDesc").textContent = cfg.bannerDesc;

      if (showBanner) {
        this.running = false;
        document.getElementById("overlayBanner").classList.remove("hidden");
      } else {
        this.running = true;
        this.paused = false;
        document.getElementById("overlayBanner").classList.add("hidden");
      }

      this._setupStage(1);
    }

    _setupStage(stageNum) {
      this.stage = stageNum;
      this.orbs = [];
      this.rings = [];
      this.particles = [];
      this.shockwaves = [];
      this.popups = [];
      this.combo = 1.0;
      this.comboTimer = 0;
      this.pulseCharge = 1.0;
      this.chronoBoost = 1.0;
      this.chronoTimer = 0;
      this.clearTrails();

      this.core.radius = clamp(this.arenaRadius * 0.115, 22, 38);
      this.core.maxHp = 3 + stageNum * 2;
      this.core.hp = this.core.maxHp;
      this.core.pulse = 0;

      const cfg = MODE_CONFIGS[this.mode];
      document.getElementById("modeSubtitle").textContent =
        `STAGE ${String(this.stage).padStart(2, "0")} • ${cfg.name}`;

      if (this.mode === "alchemy") {
        this._buildAlchemyRings();
        this._spawnAlchemyOrbs();
      } else if (this.mode === "prism") {
        this._buildBrickRings(5, 0.50);
        this.spawnOrbNearPaddle(1);
      } else if (this.mode === "singularity") {
        this._buildBrickRings(4, 0.28);
        this._spawnOrbitalSlingshotOrbs();
      } else {
        const ringCount = Math.min(6, 3 + stageNum);
        this._buildBrickRings(ringCount, 0.20);
        this.spawnOrbNearPaddle(1);
      }

      this._recountBricks();
      this._updateHUD();
    }

    _buildBrickRings(ringCount, anomalyChance) {
      const pal = PALETTES[this.paletteKey] || PALETTES.nebula;
      const innerStart = this.core.radius + 36;
      const outerLimit = this.arenaRadius - 42;
      const span = Math.max(80, outerLimit - innerStart);
      const step = span / ringCount;
      const thickness = clamp(step * 0.54, 12, 21);

      this.totalBricks = 0;

      for (let r = 0; r < ringCount; r++) {
        const radius = innerStart + step * (r + 0.45);
        const segments = 10 + r * 4;
        const gapRatio = r === ringCount - 1 ? 0.18 : 0.12;
        const arcStep = TAU / segments;
        const segLen = arcStep * (1 - gapRatio);
        const spinDir = r % 2 === 0 ? 1 : -1;
        const spinSpeed = spinDir * (0.28 + (ringCount - r) * 0.11 + this.stage * 0.04);

        const bricks = [];
        for (let i = 0; i < segments; i++) {
          if (r === ringCount - 1 && i === 0) continue;

          const startAngle = i * arcStep;
          const endAngle = startAngle + segLen;
          const roll = Math.random();

          let type = "standard";
          let hp = 1 + Math.floor((ringCount - 1 - r) / 2) + Math.floor((this.stage - 1) / 2);
          let hue = (pal.baseHue + r * 32 + this.stage * 20) % 360;

          if (roll < anomalyChance * 0.45) {
            type = "prism";
            hp = 1;
            hue = 312;
          } else if (roll < anomalyChance * 0.70) {
            type = "nova";
            hp = 1;
            hue = 42;
          } else if (roll < anomalyChance * 0.86) {
            type = "chrono";
            hp = 1;
            hue = 152;
          } else if (roll < anomalyChance) {
            type = "portal";
            hp = 1;
            hue = 272;
          }

          bricks.push({
            startAngle,
            endAngle,
            hp,
            maxHp: hp,
            type,
            hue,
            flash: 0
          });
          this.totalBricks++;
        }

        this.rings.push({
          index: r,
          radius,
          thickness,
          rotation: Math.random() * TAU,
          angularSpeed: spinSpeed,
          bricks
        });
      }
      this.clearedBricks = 0;
    }

    _buildAlchemyRings() {
      const pal = PALETTES[this.paletteKey] || PALETTES.nebula;
      const ringCount = 4;
      const innerStart = this.core.radius + 45;
      const outerLimit = this.arenaRadius - 24;
      const step = (outerLimit - innerStart) / ringCount;
      this.totalBricks = 0;

      for (let r = 0; r < ringCount; r++) {
        const radius = innerStart + step * r;
        const segments = 6 + r * 2;
        const arcStep = TAU / segments;
        const gapAngle = r === 0 ? 0.55 : 0.35;
        const bricks = [];

        for (let i = 0; i < segments; i++) {
          if (i === 0) continue;
          const startAngle = i * arcStep + gapAngle * 0.12;
          const endAngle = (i + 1) * arcStep - gapAngle * 0.12;
          const type = i % 4 === 0 ? "prism" : "standard";
          bricks.push({
            startAngle,
            endAngle,
            hp: 999,
            maxHp: 999,
            type,
            hue: type === "prism" ? 312 : (pal.baseHue + r * 42) % 360,
            flash: 0,
            immortal: true
          });
        }

        this.rings.push({
          index: r,
          radius,
          thickness: 11,
          rotation: r * 1.1,
          angularSpeed: (r % 2 === 0 ? 1 : -1) * (0.45 + r * 0.15),
          bricks
        });
      }
      this.clearedBricks = 0;
    }

    _spawnAlchemyOrbs() {
      const pal = PALETTES[this.paletteKey] || PALETTES.nebula;
      const hues = [pal.baseHue, 312, 42];
      for (let i = 0; i < 3; i++) {
        const angle = (i * TAU) / 3 + 0.4;
        const dist = this.arenaRadius * 0.25;
        this.orbs.push({
          x: this.cx + Math.cos(angle) * dist,
          y: this.cy + Math.sin(angle) * dist,
          vx: Math.cos(angle + Math.PI / 2) * (4.2 + i * 0.6),
          vy: Math.sin(angle + Math.PI / 2) * (4.2 + i * 0.6),
          radius: 9,
          hue: hues[i],
          notes: i * 2,
          prevX: null,
          prevY: null
        });
      }
    }

    _spawnOrbitalSlingshotOrbs() {
      const pal = PALETTES[this.paletteKey] || PALETTES.nebula;
      for (let i = 0; i < 2; i++) {
        const angle = i * Math.PI + 0.3;
        const dist = this.arenaRadius * 0.78;
        this.orbs.push({
          x: this.cx + Math.cos(angle) * dist,
          y: this.cy + Math.sin(angle) * dist,
          vx: Math.cos(angle + Math.PI / 2) * 5.2,
          vy: Math.sin(angle + Math.PI / 2) * 5.2,
          radius: 8,
          hue: i === 0 ? pal.baseHue : pal.accentHue,
          notes: i * 3,
          prevX: null,
          prevY: null
        });
      }
    }

    spawnOrbNearPaddle(count = 1) {
      const pal = PALETTES[this.paletteKey] || PALETTES.nebula;
      for (let i = 0; i < count; i++) {
        if (this.orbs.length >= MAX_ORBS) break;
        const launchAngle = this.paddle.angle + (i - (count - 1) / 2) * 0.22;
        const dist = this.arenaRadius - 38;
        const x = this.cx + Math.cos(launchAngle) * dist;
        const y = this.cy + Math.sin(launchAngle) * dist;

        const inward = launchAngle + Math.PI + (Math.random() - 0.5) * 0.45;
        const speed = 5.6 + Math.min(2.0, this.stage * 0.25);

        this.orbs.push({
          x,
          y,
          vx: Math.cos(inward) * speed,
          vy: Math.sin(inward) * speed,
          radius: 7.5,
          hue: (pal.baseHue + this.orbs.length * 38) % 360,
          notes: this.orbs.length,
          prevX: x,
          prevY: y
        });
      }
      this._updateHUD();
    }

    triggerGravityPulse(px, py) {
      if (this.pulseCharge < 0.35) return;
      this.pulseCharge = 0;
      this.audio.playPulseShockwave();
      this._addShake(0.18, 5);
      this.beatGlow = 1.0;

      this.shockwaves.push({
        x: px,
        y: py,
        radius: 10,
        maxRadius: this.arenaRadius * 1.15,
        hue: PALETTES[this.paletteKey].baseHue,
        alpha: 0.9
      });

      // Ripple background stars outward
      for (const star of this.stars) {
        const dx = star.x - px;
        const dy = star.y - py;
        const d = Math.max(40, Math.hypot(dx, dy));
        star.vx += (dx / d) * 0.65;
        star.vy += (dy / d) * 0.65;
      }

      for (const orb of this.orbs) {
        const dx = orb.x - px;
        const dy = orb.y - py;
        const dist = Math.max(18, Math.hypot(dx, dy));
        const force = clamp(240 / dist, 1.4, 5.2);
        orb.vx += (dx / dist) * force;
        orb.vy += (dy / dist) * force;

        const spd = Math.hypot(orb.vx, orb.vy);
        if (spd > 13) {
          orb.vx = (orb.vx / spd) * 13;
          orb.vy = (orb.vy / spd) * 13;
        }
      }
    }

    _addShake(duration, intensity) {
      this.shakeTime = Math.max(this.shakeTime, duration);
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    }

    _spawnParticles(x, y, hue, count = 12, speed = 4) {
      for (let i = 0; i < count; i++) {
        if (this.particles.length > 300) this.particles.shift();
        const ang = Math.random() * TAU;
        const spd = (0.3 + Math.random() * 0.9) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1.0,
          decay: 0.022 + Math.random() * 0.025,
          size: 1.8 + Math.random() * 2.8,
          hue
        });
      }
    }

    _recountBricks() {
      let remaining = 0;
      for (const ring of this.rings) {
        for (const b of ring.bricks) {
          if (!b.immortal && b.hp > 0) remaining++;
        }
      }
      this.clearedBricks = Math.max(0, this.totalBricks - remaining);
      return remaining;
    }

    _updateHUD() {
      document.getElementById("statCleared").textContent =
        `${String(this.clearedBricks).padStart(4, "0")} / ${String(this.totalBricks).padStart(4, "0")}`;
      document.getElementById("statOrbs").textContent = String(this.orbs.length).padStart(3, "0");
      document.getElementById("statCombo").textContent = `x${this.combo.toFixed(1)}`;
      document.getElementById("pulseFill").style.width = `${Math.round(this.pulseCharge * 100)}%`;
    }

    _loop(now) {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.033);

      this._updateStars(dt);
      if (this.running && !this.paused) {
        this._update(dt);
      }
      this._render(now * 0.001);
      requestAnimationFrame((t) => this._loop(t));
    }

    _updateStars(dt) {
      for (const star of this.stars) {
        star.x += star.vx * dt * 60;
        star.y += star.vy * dt * 60;
        star.vx *= 0.985;
        star.vy *= 0.985;
        if (Math.hypot(star.vx, star.vy) < 0.05) {
          star.vx += (Math.random() - 0.5) * 0.015;
          star.vy += (Math.random() - 0.5) * 0.015;
        }
        if (star.x < 0) star.x += this.width;
        if (star.x > this.width) star.x -= this.width;
        if (star.y < 0) star.y += this.height;
        if (star.y > this.height) star.y -= this.height;
      }
    }

    _update(dt) {
      if (this.chronoTimer > 0) {
        this.chronoTimer -= dt;
        if (this.chronoTimer <= 0) this.chronoBoost = 1.0;
      }

      const timeMul = this.params.timeScale * this.chronoBoost;
      const simDt = dt * timeMul;
      const frameRatio = simDt * 60;

      this.pulseCharge = Math.min(1.0, this.pulseCharge + dt * 0.42);
      if (this.beatGlow > 0) this.beatGlow = Math.max(0, this.beatGlow - dt * 3.5);

      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.combo = 1.0;
      }

      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.paddle.flash > 0) this.paddle.flash = Math.max(0, this.paddle.flash - dt * 4);
      if (this.core.pulse > 0) this.core.pulse = Math.max(0, this.core.pulse - dt * 3);
      this.core.rotation += simDt * 0.85;

      if (this.keys.left) this.paddle.targetAngle -= 3.2 * dt;
      if (this.keys.right) this.paddle.targetAngle += 3.2 * dt;

      if (this.params.autoPaddle && this.orbs.length > 0) {
        let bestOrb = this.orbs[0];
        let bestDist = -1;
        for (const orb of this.orbs) {
          const d = Math.hypot(orb.x - this.cx, orb.y - this.cy);
          if (d > bestDist) {
            bestDist = d;
            bestOrb = orb;
          }
        }
        this.paddle.targetAngle = Math.atan2(bestOrb.y - this.cy, bestOrb.x - this.cx);
      }

      const diff = angleDiff(this.paddle.targetAngle, this.paddle.angle);
      this.paddle.angle = normalizeAngle(this.paddle.angle + diff * Math.min(1, dt * 16));

      for (const ring of this.rings) {
        ring.rotation = normalizeAngle(ring.rotation + ring.angularSpeed * this.params.spinScale * simDt);
        for (const b of ring.bricks) {
          if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 5);
        }
      }

      const SUBSTEPS = 4;
      const subRatio = frameRatio / SUBSTEPS;

      for (let s = 0; s < SUBSTEPS; s++) {
        for (let i = 0; i < this.orbs.length; i++) {
          const advanced = this._stepOrb(this.orbs[i], subRatio);
          if (advanced) break;
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * frameRatio;
        p.y += p.vy * frameRatio;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.life -= p.decay * frameRatio;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 7);
        sw.alpha -= dt * 1.65;
        if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
      }

      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.y -= dt * 28;
        pop.life -= dt * 1.35;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }

      this._updateHUD();
    }

    _isAnchorActive() {
      const heldLong = this.pointer.down && performance.now() - this.pointer.downTime >= 160;
      return heldLong || this.pointer.shiftHeld;
    }

    _stepOrb(orb, subRatio) {
      orb.prevX = orb.x;
      orb.prevY = orb.y;

      orb.vy += this.params.gravity * subRatio;

      if (this.params.centralGravity !== 0) {
        const dxC = this.cx - orb.x;
        const dyC = this.cy - orb.y;
        const d2 = Math.max(1600, dxC * dxC + dyC * dyC);
        const d = Math.sqrt(d2);
        const accel = (this.params.centralGravity / d2) * subRatio;
        orb.vx += (dxC / d) * accel;
        orb.vy += (dyC / d) * accel;
      }

      // Interactive Cursor Gravity Anchor when holding click or Shift
      if (this._isAnchorActive()) {
        const dxA = this.pointer.x - orb.x;
        const dyA = this.pointer.y - orb.y;
        const dA = Math.max(28, Math.hypot(dxA, dyA));
        if (dA < this.arenaRadius * 1.3) {
          const pull = clamp(18 / dA, 0.08, 0.55) * subRatio;
          orb.vx += (dxA / dA) * pull;
          orb.vy += (dyA / dA) * pull;
        }
      }

      orb.x += orb.vx * subRatio;
      orb.y += orb.vy * subRatio;

      const speed = Math.hypot(orb.vx, orb.vy);
      if (speed > 13.5) {
        orb.vx = (orb.vx / speed) * 13.5;
        orb.vy = (orb.vy / speed) * 13.5;
      } else if (speed < 2.2) {
        const boost = 2.2 / Math.max(speed, 0.01);
        orb.vx *= boost;
        orb.vy *= boost;
      }

      const dx = orb.x - this.cx;
      const dy = orb.y - this.cy;
      const dist = Math.hypot(dx, dy);
      const ang = normalizeAngle(Math.atan2(dy, dx));
      const pan = this._panAt(orb.x);

      // 1. Central Core collision
      const coreLimit = this.core.radius + orb.radius;
      if (dist < coreLimit && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        orb.x = this.cx + nx * coreLimit;
        orb.y = this.cy + ny * coreLimit;

        const dot = orb.vx * nx + orb.vy * ny;
        if (dot < 0) {
          orb.vx = (orb.vx - 2 * dot * nx) * this.params.restitution;
          orb.vy = (orb.vy - 2 * dot * ny) * this.params.restitution;
        }

        this.core.pulse = 1.0;
        this.beatGlow = Math.max(this.beatGlow, 0.85);
        this._spawnParticles(orb.x, orb.y, PALETTES[this.paletteKey].baseHue, 12, 4.5);

        if (this.mode !== "alchemy") {
          this.core.hp--;
          this.audio.playCoreImpact();
          this._addShake(0.14, 4.5);
          this._spawnPopup(this.cx, this.cy - this.core.radius - 10, "CORE HIT!", 42);

          if (this.core.hp <= 0) {
            this._advanceStage();
            return true;
          }
        } else if (this.params.wallHarmonics) {
          this.audio.playBounce(orb.notes++, speed / 10, pan);
        }
      }

      // 2. Orbital Paddle collision
      const cfg = MODE_CONFIGS[this.mode];
      if (cfg.hasPaddle) {
        const pRadius = this.arenaRadius - this.paddle.radiusOffset;
        const pInner = pRadius - this.paddle.thickness * 0.5;
        const pOuter = pRadius + this.paddle.thickness * 0.5;

        if (dist + orb.radius >= pInner && dist - orb.radius <= pOuter) {
          const halfArc = this.paddle.arcWidth * 0.5 + orb.radius / Math.max(dist, 1);
          if (Math.abs(angleDiff(ang, this.paddle.angle)) <= halfArc) {
            const nx = dx / Math.max(dist, 0.001);
            const ny = dy / Math.max(dist, 0.001);

            const targetDist = pInner - orb.radius - 0.5;
            orb.x = this.cx + nx * targetDist;
            orb.y = this.cy + ny * targetDist;

            const relHit = clamp(angleDiff(ang, this.paddle.angle) / (this.paddle.arcWidth * 0.5), -1, 1);
            const inwardBase = Math.atan2(-ny, -nx);
            const bounceAngle = inwardBase + relHit * 0.55;
            const outSpeed = clamp(Math.hypot(orb.vx, orb.vy) * 1.03, 5.2, 11.5);

            orb.vx = Math.cos(bounceAngle) * outSpeed;
            orb.vy = Math.sin(bounceAngle) * outSpeed;

            this.paddle.flash = 1.0;
            this.beatGlow = Math.max(this.beatGlow, 0.45);
            this.audio.playPaddleHit(pan);
            this._spawnParticles(orb.x, orb.y, PALETTES[this.paletteKey].baseHue, 8, 3.5);
          }
        }
      }

      // 3. Concentric Arc Brick collisions
      for (let r = 0; r < this.rings.length; r++) {
        const ring = this.rings[r];
        const rInner = ring.radius - ring.thickness * 0.5;
        const rOuter = ring.radius + ring.thickness * 0.5;

        if (dist + orb.radius < rInner || dist - orb.radius > rOuter) continue;

        const padAng = orb.radius / Math.max(dist, 1);

        for (let bIdx = ring.bricks.length - 1; bIdx >= 0; bIdx--) {
          const brick = ring.bricks[bIdx];
          if (brick.hp <= 0) continue;

          const worldStart = normalizeAngle(brick.startAngle + ring.rotation - padAng);
          const worldEnd = normalizeAngle(brick.endAngle + ring.rotation + padAng);

          if (!isAngleInArc(ang, worldStart, worldEnd)) continue;

          const nx = dx / Math.max(dist, 0.001);
          const ny = dy / Math.max(dist, 0.001);

          if (dist < ring.radius) {
            orb.x = this.cx + nx * (rInner - orb.radius - 0.5);
            orb.y = this.cy + ny * (rInner - orb.radius - 0.5);
          } else {
            orb.x = this.cx + nx * (rOuter + orb.radius + 0.5);
            orb.y = this.cy + ny * (rOuter + orb.radius + 0.5);
          }

          const dot = orb.vx * nx + orb.vy * ny;
          orb.vx = (orb.vx - 2 * dot * nx) * this.params.restitution;
          orb.vy = (orb.vy - 2 * dot * ny) * this.params.restitution;

          const stageCleared = this._handleBrickHit(ring, bIdx, orb);
          if (stageCleared) return true;
          break;
        }
      }

      // 4. Outer Container Wall collision
      const outerLimit = this.arenaRadius - orb.radius;
      const newDist = Math.hypot(orb.x - this.cx, orb.y - this.cy);
      if (newDist > outerLimit && newDist > 0.001) {
        const nx = (orb.x - this.cx) / newDist;
        const ny = (orb.y - this.cy) / newDist;
        orb.x = this.cx + nx * outerLimit;
        orb.y = this.cy + ny * outerLimit;

        const dot = orb.vx * nx + orb.vy * ny;
        if (dot > 0) {
          orb.vx = (orb.vx - 2 * dot * nx) * this.params.restitution;
          orb.vy = (orb.vy - 2 * dot * ny) * this.params.restitution;
        }

        if (this.params.growOnHit) {
          orb.radius = Math.min(20, orb.radius + 0.28);
        }

        if (this.params.wallHarmonics) {
          this.audio.playBounce(orb.notes++, speed / 10, pan);
        }
        this._spawnParticles(orb.x, orb.y, orb.hue, 5, 2.5);
      }

      return false;
    }

    _handleBrickHit(ring, bIdx, orb) {
      const brick = ring.bricks[bIdx];
      const pan = this._panAt(orb.x);
      brick.flash = 1.0;

      if (brick.immortal) {
        if (brick.type === "prism" && this.orbs.length < 18 && Math.random() < 0.28) {
          this._splitOrb(orb);
          this._spawnPopup(orb.x, orb.y, "+2 ORBS", 312);
        }
        if (this.params.wallHarmonics) {
          this.audio.playBounce(orb.notes++, 1.0, pan);
        }
        this._spawnParticles(orb.x, orb.y, brick.hue, 6, 3.0);
        return false;
      }

      brick.hp--;
      this.combo = Math.min(12.0, this.combo + 0.2);
      this.comboTimer = 2.6;
      this.beatGlow = Math.max(this.beatGlow, 0.55);

      if (brick.hp <= 0) {
        this._spawnParticles(orb.x, orb.y, brick.hue, 15, 4.6);
        this.audio.playCrystalBreak(ring.index, this.combo, pan);

        if (brick.type === "prism") {
          this._splitOrb(orb);
          this._spawnPopup(orb.x, orb.y, "+2 ORBS", 312);
          this.showToast("PRISM SPLITTER • +2 ORBS!");
        } else if (brick.type === "nova") {
          this._triggerNova(ring, brick, orb);
          this._spawnPopup(orb.x, orb.y, "NOVA!", 42);
          this.showToast("NOVA DETONATION • RING SHATTERED!");
        } else if (brick.type === "chrono") {
          this.chronoBoost = 0.52;
          this.chronoTimer = 3.5;
          this.audio.playChronoWarp();
          this._spawnPopup(orb.x, orb.y, "CHRONO!", 152);
          this.showToast("CHRONO FIELD • BULLET TIME!");
        } else if (brick.type === "portal") {
          this._triggerPortalWarp(orb);
          this._spawnPopup(orb.x, orb.y, "WARP!", 272);
          this.showToast("QUANTUM PORTAL • SYMMETRY WARP!");
        }

        ring.bricks.splice(bIdx, 1);

        if (ring.bricks.length === 0) {
          this.shockwaves.push({
            x: this.cx,
            y: this.cy,
            radius: ring.radius,
            maxRadius: this.arenaRadius * 1.1,
            hue: PALETTES[this.paletteKey].baseHue,
            alpha: 0.85
          });
          this._addShake(0.22, 6);
          this.beatGlow = 1.0;
          this.showToast("RING BREACHED!");
        }

        const remaining = this._recountBricks();
        if (remaining === 0 && this.mode !== "alchemy") {
          this._advanceStage();
          return true;
        }
      } else {
        this.audio.playBounce(ring.index + brick.hp, 0.8, pan);
        this._spawnParticles(orb.x, orb.y, brick.hue, 6, 2.5);
      }

      return false;
    }

    _triggerPortalWarp(orb) {
      const pan = this._panAt(orb.x);
      this.audio.playPortalWarp(pan);
      this._spawnParticles(orb.x, orb.y, 272, 16, 4.5);

      // Symmetry warp across core center
      const dx = orb.x - this.cx;
      const dy = orb.y - this.cy;
      const d = Math.hypot(dx, dy);
      const safeDist = clamp(d, this.core.radius + orb.radius + 8, this.arenaRadius - orb.radius - 22);
      const scale = d > 0.001 ? safeDist / d : 1;

      orb.x = this.cx - dx * scale;
      orb.y = this.cy - dy * scale;
      orb.prevX = orb.x;
      orb.prevY = orb.y;

      this._spawnParticles(orb.x, orb.y, 272, 18, 5.2);
      this.shockwaves.push({
        x: orb.x,
        y: orb.y,
        radius: 6,
        maxRadius: 72,
        hue: 272,
        alpha: 0.85
      });
    }

    _splitOrb(sourceOrb) {
      this.audio.playPrismSplit(this._panAt(sourceOrb.x));
      const baseAngle = Math.atan2(sourceOrb.vy, sourceOrb.vx);
      const spd = Math.max(4.8, Math.hypot(sourceOrb.vx, sourceOrb.vy));

      [-0.45, 0.45].forEach((offset, idx) => {
        if (this.orbs.length >= MAX_ORBS) return;
        const a = baseAngle + offset;
        this.orbs.push({
          x: sourceOrb.x,
          y: sourceOrb.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: Math.max(6, sourceOrb.radius * 0.92),
          hue: (sourceOrb.hue + (idx + 1) * 65) % 360,
          notes: sourceOrb.notes + idx + 1,
          prevX: sourceOrb.x,
          prevY: sourceOrb.y
        });
      });
    }

    _triggerNova(ring, sourceBrick, orb) {
      this.audio.playNovaBlast(this._panAt(orb.x));
      this._addShake(0.28, 8);
      this.shockwaves.push({
        x: orb.x,
        y: orb.y,
        radius: 12,
        maxRadius: 155,
        hue: 42,
        alpha: 0.95
      });

      const midAngle = (sourceBrick.startAngle + sourceBrick.endAngle) * 0.5;
      let destroyed = 0;
      for (let i = ring.bricks.length - 1; i >= 0 && destroyed < 4; i--) {
        const other = ring.bricks[i];
        if (other === sourceBrick || other.immortal) continue;
        const otherMid = (other.startAngle + other.endAngle) * 0.5;
        if (Math.abs(angleDiff(otherMid, midAngle)) < 1.1) {
          const worldA = otherMid + ring.rotation;
          const bx = this.cx + Math.cos(worldA) * ring.radius;
          const by = this.cy + Math.sin(worldA) * ring.radius;
          this._spawnParticles(bx, by, 42, 10, 4.0);
          ring.bricks.splice(i, 1);
          destroyed++;
        }
      }
    }

    _advanceStage() {
      this.audio.playStageClear();
      this.shockwaves.push({
        x: this.cx,
        y: this.cy,
        radius: this.core.radius,
        maxRadius: this.arenaRadius * 1.3,
        hue: PALETTES[this.paletteKey].accentHue,
        alpha: 1.0
      });
      this._addShake(0.35, 9);
      const next = this.stage + 1;
      this.showToast(`SINGULARITY BREACHED • STAGE ${String(next).padStart(2, "0")}`);
      this._setupStage(next);
    }

    _render(timeSec) {
      const ctx = this.ctx;
      const pal = PALETTES[this.paletteKey] || PALETTES.nebula;

      // 1. Fade trail buffer smoothly
      this.trailCtx.save();
      this.trailCtx.globalCompositeOperation = "destination-out";
      const fadeAlpha = 1 - this.params.trails;
      this.trailCtx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`;
      this.trailCtx.fillRect(0, 0, this.width, this.height);
      this.trailCtx.restore();

      if (this.params.colorTrails && this.running && !this.paused) {
        this.trailCtx.save();
        this.trailCtx.globalCompositeOperation = "lighter";
        for (const orb of this.orbs) {
          if (orb.prevX === null) continue;
          this.trailCtx.beginPath();
          this.trailCtx.moveTo(orb.prevX, orb.prevY);
          this.trailCtx.lineTo(orb.x, orb.y);
          this.trailCtx.strokeStyle = `hsla(${orb.hue}, 95%, 62%, 0.65)`;
          this.trailCtx.lineWidth = orb.radius * 1.15;
          this.trailCtx.lineCap = "round";
          this.trailCtx.stroke();
        }
        this.trailCtx.restore();
      }

      // 2. Main background clear
      ctx.clearRect(0, 0, this.width, this.height);

      // Subtle Cosmic Starfield
      ctx.save();
      for (const star of this.stars) {
        const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 1.8 + star.phase));
        ctx.fillStyle = `rgba(210, 230, 255, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      if (this.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * this.shakeIntensity;
        const sy = (Math.random() - 0.5) * this.shakeIntensity;
        ctx.translate(sx, sy);
      }

      // Ambient reactive radial nebula
      const nebulaRadius = this.arenaRadius * (1.18 + this.beatGlow * 0.08);
      const bgGrad = ctx.createRadialGradient(
        this.cx, this.cy, 12,
        this.cx, this.cy, nebulaRadius
      );
      bgGrad.addColorStop(0, pal.nebulaInner);
      bgGrad.addColorStop(0.5, pal.nebulaMid);
      bgGrad.addColorStop(1, "rgba(5, 6, 11, 0)");
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, nebulaRadius, 0, TAU);
      ctx.fill();

      // Composite trail canvas inside arena clip
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, this.arenaRadius, 0, TAU);
      ctx.clip();
      ctx.drawImage(this.trailCanvas, 0, 0, this.width, this.height);
      ctx.restore();

      // 3. Outer Arena Ring + Stage Progress Arc + Beat Ticks
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, this.arenaRadius, 0, TAU);
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (this.totalBricks > 0) {
        const prog = clamp(this.clearedBricks / this.totalBricks, 0, 1);
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, this.arenaRadius + 15, -Math.PI / 2, -Math.PI / 2 + TAU * prog);
        ctx.strokeStyle = pal.coreRing;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      ctx.save();
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 1;
      for (let i = 0; i < 36; i++) {
        const a = (i * TAU) / 36;
        const r1 = this.arenaRadius + 4;
        const r2 = this.arenaRadius + (i % 3 === 0 ? 11 : 7) + this.beatGlow * 3;
        ctx.beginPath();
        ctx.moveTo(this.cx + Math.cos(a) * r1, this.cy + Math.sin(a) * r1);
        ctx.lineTo(this.cx + Math.cos(a) * r2, this.cy + Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Central Singularity Core
      this._renderCore(ctx, pal);

      // 5. Faceted Concentric Curved Crystal Bricks + Anomaly Glyphs
      this._renderBricks(ctx);

      // 6. Orbital Deflector Paddle
      if (MODE_CONFIGS[this.mode].hasPaddle) {
        const pRadius = this.arenaRadius - this.paddle.radiusOffset;
        const sa = this.paddle.angle - this.paddle.arcWidth * 0.5;
        const ea = this.paddle.angle + this.paddle.arcWidth * 0.5;

        ctx.save();
        ctx.shadowColor = pal.paddle;
        ctx.shadowBlur = 14 + this.paddle.flash * 16;
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, pRadius, sa, ea);
        ctx.strokeStyle = this.paddle.flash > 0.2 ? "#ffffff" : pal.paddle;
        ctx.lineWidth = this.paddle.thickness;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
      }

      // 7. Cursor Gravity Anchor Vortex
      if (this._isAnchorActive() && this.running && !this.paused) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 2; i++) {
          const rV = 18 + i * 14 + Math.sin(timeSec * 8 + i) * 4;
          ctx.beginPath();
          ctx.arc(this.pointer.x, this.pointer.y, rV, 0, TAU);
          ctx.strokeStyle = `hsla(${pal.accentHue}, 100%, 70%, ${0.6 - i * 0.22})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 8. Constellation Web + Shockwaves + Particles + Orbs
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      if (this.params.constellations && this.orbs.length > 1) {
        this._renderConstellations(ctx);
      }

      for (const sw of this.shockwaves) {
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, TAU);
        ctx.strokeStyle = `hsla(${sw.hue}, 100%, 68%, ${sw.alpha})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      for (const p of this.particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, TAU);
        ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${p.life})`;
        ctx.fill();
      }

      for (const orb of this.orbs) {
        const grad = ctx.createRadialGradient(
          orb.x, orb.y, 1,
          orb.x, orb.y, orb.radius * 2.5
        );
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.35, `hsla(${orb.hue}, 100%, 65%, 0.95)`);
        grad.addColorStop(1, `hsla(${orb.hue}, 100%, 50%, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.radius * 2.5, 0, TAU);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.radius * 0.58, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // 9. Floating Kinetic Popups
      ctx.save();
      ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = "center";
      for (const pop of this.popups) {
        ctx.fillStyle = `hsla(${pop.hue}, 100%, 76%, ${pop.life})`;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.restore();

      ctx.restore();
    }

    _renderBricks(ctx) {
      const glyphs = {
        prism: "◇",
        nova: "✦",
        chrono: "⧗",
        portal: "⬡"
      };

      for (const ring of this.rings) {
        for (const brick of ring.bricks) {
          const sa = brick.startAngle + ring.rotation;
          const ea = brick.endAngle + ring.rotation;
          const hpRatio = brick.immortal ? 1 : brick.hp / brick.maxHp;
          const lightness = 50 + brick.flash * 35;
          const alpha = 0.44 + hpRatio * 0.5;

          // Base crystal arc
          ctx.beginPath();
          ctx.arc(this.cx, this.cy, ring.radius, sa, ea);
          ctx.strokeStyle = `hsla(${brick.hue}, 95%, ${lightness}%, ${alpha})`;
          ctx.lineWidth = ring.thickness;
          ctx.lineCap = "butt";
          ctx.stroke();

          // Outer glass specular facet
          ctx.beginPath();
          ctx.arc(this.cx, this.cy, ring.radius + ring.thickness * 0.34, sa + 0.012, ea - 0.012);
          ctx.strokeStyle = `hsla(${brick.hue}, 100%, 84%, ${0.32 + brick.flash * 0.5})`;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Crack line if multi-HP brick is damaged
          if (!brick.immortal && brick.hp < brick.maxHp) {
            const midA = (sa + ea) * 0.5;
            const r1 = ring.radius - ring.thickness * 0.45;
            const r2 = ring.radius + ring.thickness * 0.45;
            ctx.beginPath();
            ctx.moveTo(this.cx + Math.cos(midA - 0.02) * r1, this.cy + Math.sin(midA - 0.02) * r1);
            ctx.lineTo(this.cx + Math.cos(midA + 0.02) * r2, this.cy + Math.sin(midA + 0.02) * r2);
            ctx.strokeStyle = "rgba(5, 6, 11, 0.75)";
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          // Special anomaly glyph
          if (brick.type !== "standard") {
            const midA = (sa + ea) * 0.5;
            const gx = this.cx + Math.cos(midA) * ring.radius;
            const gy = this.cy + Math.sin(midA) * ring.radius;
            ctx.save();
            ctx.fillStyle = "#ffffff";
            ctx.font = 'bold 10px "Segoe UI", sans-serif';
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(glyphs[brick.type] || "✦", gx, gy);
            ctx.restore();
          }
        }
      }
    }

    _renderConstellations(ctx) {
      const maxDist = 145;
      for (let i = 0; i < this.orbs.length; i++) {
        for (let j = i + 1; j < this.orbs.length; j++) {
          const a = this.orbs[i];
          const b = this.orbs[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < maxDist) {
            const alpha = (1 - d / maxDist) * 0.48;
            const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            grad.addColorStop(0, `hsla(${a.hue}, 100%, 70%, ${alpha})`);
            grad.addColorStop(1, `hsla(${b.hue}, 100%, 70%, ${alpha})`);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.25;
            ctx.stroke();
          }
        }
      }
    }

    _renderCore(ctx, pal) {
      const r = this.core.radius + this.core.pulse * 6;
      ctx.save();

      const coreGrad = ctx.createRadialGradient(this.cx, this.cy, 2, this.cx, this.cy, r * 2.0);
      const isWell = this.mode === "singularity";
      coreGrad.addColorStop(0, isWell ? "#070312" : "#ffffff");
      coreGrad.addColorStop(0.45, isWell ? "rgba(180, 65, 255, 0.85)" : pal.nebulaInner.replace("0.11", "0.85").replace("0.13", "0.85").replace("0.12", "0.85"));
      coreGrad.addColorStop(1, "rgba(56, 242, 255, 0)");

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, r * 2.0, 0, TAU);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(this.cx, this.cy, r * 0.72, 0, TAU);
      ctx.fillStyle = isWell ? "#090414" : "#e8ffff";
      ctx.fill();
      ctx.strokeStyle = isWell ? "#ff4fd8" : pal.coreRing;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.translate(this.cx, this.cy);
      ctx.rotate(this.core.rotation);
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, TAU);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      if (this.mode !== "alchemy") {
        const hpFrac = clamp(this.core.hp / this.core.maxHp, 0, 1);
        ctx.beginPath();
        ctx.arc(0, 0, r + 11, -Math.PI / 2, -Math.PI / 2 + TAU * hpFrac);
        ctx.strokeStyle = "#ffbe3b";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    const sim = new OrbitalSimulation();
    window.sim = sim;

    const qp = new URLSearchParams(window.location.search);
    const mode = qp.get("mode");
    const autostart = qp.get("autostart") === "1";
    const theme = qp.get("theme");
    const lab = qp.get("lab") === "1";
    const ticks = parseInt(qp.get("ticks") || "0", 10);

    if (theme && PALETTES[theme]) {
      sim.paletteKey = theme;
      const sel = document.getElementById("selectPalette");
      if (sel) sel.value = theme;
      sim._recolorRings();
    }
    if (mode && MODE_CONFIGS[mode]) {
      sim.loadMode(mode, !autostart);
    } else if (autostart) {
      sim.start();
    }
    if (lab) {
      document.getElementById("simLab").classList.add("open");
    }
    if (ticks > 0) {
      sim.start();
      for (let i = 0; i < ticks; i++) {
        sim._update(1 / 60);
        sim._render(i / 60);
      }
    }
  });
})();
