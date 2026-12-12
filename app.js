(() => {
  "use strict";

  const KIT = window.THREE_KIT || {};
  const {
    THREE,
    OrbitControls,
    EffectComposer,
    RenderPass,
    UnrealBloomPass,
    OutputPass,
    RoomEnvironment
  } = KIT;

  if (!THREE) {
    console.error("THREE_KIT not loaded");
    return;
  }

  const DEFAULT_CONFIG = {
    passcode: "02032008",
    lockTitle: "Mùa Đông Của Riêng Hai Ta",
    lockSubtitle: "Nhập mật mã kỷ niệm gồm 8 chữ số để thắp sáng cây thông & bật nhạc",
    lockHint: "Gợi ý nhỏ: ngày đặc biệt của chúng mình ♥",
    pageTitle: "Đêm Đông Ánh Sao 3D — Gửi Người Thương",
    headline: "Merry Christmas",
    recipient: "Gửi người thương của anh",
    customMusic: "",
    gifts: [],
    stockingNotes: [
      "🧦 Chiếc tất nhỏ thì thầm: Chúc em một mùa Giáng Sinh thật bình yên!",
      "🧦 Có một người đang nghĩ đến em và mỉm cười đó ♥",
      "🧦 Xoay 360° để tìm đủ 6 hộp quà quanh cây thông nhé ✨"
    ],
    secretLetter: {
      badge: "Lá Thư Bí Mật Đêm Giáng Sinh",
      title: "Gửi người thương",
      paragraphs: [
        "Cảm ơn em đã mở hết những món quà nhỏ quanh cây thông này.",
        "Chúc em một mùa Giáng Sinh thật ấm áp và ngập tràn yêu thương."
      ],
      signature: "Thương em ♥"
    }
  };

  const userCfg = window.NOEL_CONFIG || {};
  const CONFIG = {
    ...DEFAULT_CONFIG,
    ...userCfg,
    passcode: String(userCfg.passcode || DEFAULT_CONFIG.passcode).trim(),
    gifts: Array.isArray(userCfg.gifts) ? userCfg.gifts : [],
    stockingNotes:
      Array.isArray(userCfg.stockingNotes) && userCfg.stockingNotes.length
        ? userCfg.stockingNotes
        : DEFAULT_CONFIG.stockingNotes,
    secretLetter: {
      ...DEFAULT_CONFIG.secretLetter,
      ...(userCfg.secretLetter || {})
    }
  };

  const els = {
    sceneCanvas: document.getElementById("scene-canvas"),
    fxCanvas: document.getElementById("fx-canvas"),
    headline: document.getElementById("headline"),
    recipient: document.getElementById("recipient"),
    gestureHint: document.getElementById("gesture-hint"),
    secretTrigger: document.getElementById("secret-trigger"),
    photoDock: document.getElementById("photo-dock"),
    whisperToast: document.getElementById("whisper-toast"),
    lockScreen: document.getElementById("lock-screen"),
    lockCard: document.querySelector(".lock-card"),
    lockTitle: document.getElementById("lock-title"),
    lockSubtitle: document.getElementById("lock-subtitle"),
    lockFeedback: document.getElementById("lock-feedback"),
    codeDots: Array.from(document.querySelectorAll("#code-dots .dot")),
    keypad: document.getElementById("keypad"),
    giftModal: document.getElementById("gift-modal"),
    giftTag: document.getElementById("gift-tag"),
    giftDate: document.getElementById("gift-date"),
    giftPhotoBackdrop: document.getElementById("gift-photo-backdrop"),
    giftPhotoMain: document.getElementById("gift-photo-main"),
    giftCaption: document.getElementById("gift-caption"),
    giftTitle: document.getElementById("gift-title"),
    giftMessage: document.getElementById("gift-message"),
    btnPrevGift: document.getElementById("btn-prev-gift"),
    btnNextGift: document.getElementById("btn-next-gift"),
    btnHeart: document.getElementById("btn-heart"),
    heartCount: document.getElementById("heart-count"),
    letterModal: document.getElementById("letter-modal"),
    letterBadge: document.getElementById("letter-badge"),
    letterTitle: document.getElementById("letter-title"),
    letterParagraphs: document.getElementById("letter-paragraphs"),
    letterSignature: document.getElementById("letter-signature"),
    btnFireworks: document.getElementById("btn-fireworks")
  };

  const state = {
    unlocked: false,
    enteredCode: "",
    openedGifts: new Set(),
    hearts: {},
    activeGiftIndex: 0,
    letterUnlocked: false,
    toastTimer: null,
    dollyProgress: 0,
    dollyActive: false,
    idleTimer: null,
    bloomBoost: 0
  };

  function applyStaticText() {
    document.title = CONFIG.pageTitle;
    els.headline.textContent = CONFIG.headline;
    els.recipient.textContent = CONFIG.recipient;
    els.lockTitle.textContent = CONFIG.lockTitle;
    els.lockSubtitle.textContent = CONFIG.lockSubtitle;
    els.lockFeedback.textContent = CONFIG.lockHint;
  }

  /* ==========================================================================
     1. POLYPHONIC WEB AUDIO CHRISTMAS MUSIC & SFX ENGINE
     ========================================================================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.reverb = null;
      this.musicTimer = null;
      this.stepIndex = 0;
      this.playing = false;
      this.customAudio = null;
      this.customFailed = false;

      // Polyphonic arrangement: [melodyFreq, chordArray, durationSec]
      // Combines "We Wish You a Merry Christmas", "Silent Night", and "Jingle Bells"
      this.score = [
        // We Wish You a Merry Christmas
        [392.0, [196.0, 246.94, 293.66], 0.36],
        [523.25, [261.63, 329.63, 392.0], 0.36],
        [523.25, null, 0.18],
        [587.33, null, 0.18],
        [523.25, null, 0.18],
        [493.88, null, 0.18],
        [440.0, [220.0, 261.63, 329.63], 0.36],
        [440.0, null, 0.36],
        [440.0, null, 0.36],
        [587.33, [293.66, 369.99, 440.0], 0.36],
        [587.33, null, 0.18],
        [659.25, null, 0.18],
        [587.33, null, 0.18],
        [523.25, null, 0.18],
        [493.88, [196.0, 246.94, 293.66], 0.36],
        [392.0, null, 0.36],
        [392.0, null, 0.36],
        [659.25, [261.63, 329.63, 392.0], 0.36],
        [659.25, null, 0.18],
        [698.46, null, 0.18],
        [659.25, null, 0.18],
        [587.33, null, 0.18],
        [523.25, [220.0, 261.63, 329.63], 0.36],
        [440.0, null, 0.36],
        [392.0, null, 0.18],
        [392.0, null, 0.18],
        [440.0, [220.0, 293.66, 349.23], 0.36],
        [587.33, null, 0.36],
        [493.88, [196.0, 246.94, 392.0], 0.36],
        [523.25, [261.63, 329.63, 392.0], 0.9],

        // Silent Night
        [392.0, [196.0, 246.94, 293.66], 0.56],
        [440.0, null, 0.24],
        [392.0, null, 0.38],
        [329.63, [196.0, 261.63, 329.63], 0.92],
        [392.0, [196.0, 246.94, 293.66], 0.56],
        [440.0, null, 0.24],
        [392.0, null, 0.38],
        [329.63, [196.0, 261.63, 329.63], 0.92],
        [587.33, [293.66, 349.23, 440.0], 0.62],
        [587.33, null, 0.32],
        [493.88, [196.0, 246.94, 293.66], 0.88],
        [523.25, [261.63, 329.63, 392.0], 0.62],
        [523.25, null, 0.32],
        [392.0, [196.0, 246.94, 293.66], 0.88],

        // Jingle Bells Chorus
        [493.88, [196.0, 246.94, 293.66], 0.28],
        [493.88, null, 0.28],
        [493.88, null, 0.52],
        [493.88, [196.0, 246.94, 293.66], 0.28],
        [493.88, null, 0.28],
        [493.88, null, 0.52],
        [493.88, [261.63, 329.63, 392.0], 0.28],
        [587.33, null, 0.28],
        [392.0, null, 0.4],
        [440.0, null, 0.18],
        [493.88, [196.0, 246.94, 392.0], 0.88],
        [523.25, [261.63, 329.63, 392.0], 0.28],
        [523.25, null, 0.28],
        [523.25, null, 0.4],
        [523.25, null, 0.18],
        [523.25, [220.0, 261.63, 329.63], 0.28],
        [493.88, null, 0.28],
        [493.88, null, 0.28],
        [493.88, null, 0.24],
        [493.88, [293.66, 369.99, 440.0], 0.28],
        [440.0, null, 0.28],
        [440.0, null, 0.28],
        [493.88, null, 0.28],
        [440.0, [293.66, 369.99, 440.0], 0.52],
        [587.33, [196.0, 246.94, 293.66], 0.72]
      ];
    }

    ensureCtx() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.78;
        this.master.connect(this.ctx.destination);

        // Warm concert-hall reverb impulse
        const rate = this.ctx.sampleRate;
        const len = Math.floor(rate * 1.9);
        const impulse = this.ctx.createBuffer(2, len, rate);
        for (let ch = 0; ch < 2; ch++) {
          const data = impulse.getChannelData(ch);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * 0.38;
          }
        }
        this.reverb = this.ctx.createConvolver();
        this.reverb.buffer = impulse;
        const revGain = this.ctx.createGain();
        revGain.gain.value = 0.42;
        this.reverb.connect(revGain);
        revGain.connect(this.master);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, { duration = 0.6, volume = 0.08, type = "sine", delay = 0, wet = true, slideTo = null } = {}) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.master);
      if (wet && this.reverb) gain.connect(this.reverb);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    }

    unlockAndStartMusic() {
      this.ensureCtx();
      if (this.playing) return;
      this.playing = true;

      if (CONFIG.customMusic && !this.customFailed) {
        if (!this.customAudio) {
          this.customAudio = new Audio(CONFIG.customMusic);
          this.customAudio.loop = true;
          this.customAudio.volume = 0.6;
          this.customAudio.addEventListener("error", () => {
            this.customFailed = true;
            if (this.playing) this.runSymphonyLoop();
          });
        }
        this.customAudio.play().catch(() => {
          this.customFailed = true;
          if (this.playing) this.runSymphonyLoop();
        });
        return;
      }

      this.runSymphonyLoop();
    }

    runSymphonyLoop() {
      clearTimeout(this.musicTimer);
      if (!this.playing) return;
      const [mel, chord, dur] = this.score[this.stepIndex % this.score.length];

      // Celesta music-box lead
      this.tone(mel, { duration: Math.max(dur * 1.9, 0.75), volume: 0.078, type: "sine" });
      this.tone(mel * 2, { duration: 0.36, volume: 0.018, type: "triangle" });

      // Harp arpeggio + warm pad chord
      if (chord) {
        chord.forEach((cFreq, idx) => {
          this.tone(cFreq, { duration: 1.35, volume: 0.03, type: "triangle", delay: idx * 0.055 });
          this.tone(cFreq * 0.5, { duration: 1.6, volume: 0.022, type: "sine", delay: 0.02 });
        });
      }

      this.stepIndex = (this.stepIndex + 1) % this.score.length;
      this.musicTimer = setTimeout(() => this.runSymphonyLoop(), dur * 1000);
    }

    playKeypadTone(digit) {
      const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.5];
      const f = scale[Number(digit) % scale.length] || 659.25;
      this.tone(f, { duration: 0.22, volume: 0.06, type: "sine" });
    }

    playErrorTone() {
      this.tone(240, { duration: 0.18, volume: 0.08, type: "triangle", slideTo: 180, wet: false });
      this.tone(195, { duration: 0.22, volume: 0.07, type: "triangle", delay: 0.1, wet: false });
    }

    playUnlockFanfare() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        this.tone(f, { duration: 0.85, volume: 0.08, type: "sine", delay: i * 0.08 });
      });
    }

    playGiftUnwrap() {
      [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, i) => {
        this.tone(f, { duration: 0.6, volume: 0.065, type: "triangle", delay: i * 0.055 });
      });
    }

    playStarSupernova() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
        this.tone(f, { duration: 0.95, volume: 0.068, type: "sine", delay: i * 0.07 });
      });
    }

    playBellChime() {
      [1318.5, 1567.98, 2093.0, 1567.98].forEach((f, i) => {
        this.tone(f, { duration: 0.6, volume: 0.055, type: "sine", delay: i * 0.075 });
      });
    }

    playStockingPop() {
      this.tone(587.33, { duration: 0.16, volume: 0.06, type: "sine", slideTo: 880 });
      this.tone(987.77, { duration: 0.3, volume: 0.05, type: "triangle", delay: 0.08 });
    }

    playHeartPop() {
      this.tone(659.25, { duration: 0.26, volume: 0.06, type: "sine" });
      this.tone(880, { duration: 0.42, volume: 0.065, type: "sine", delay: 0.06 });
    }
  }

  const sound = new SoundEngine();

  /* ==========================================================================
     2. PROCEDURAL HIGH-DETAIL CANVAS TEXTURES FOR 3D PBR MATERIALS
     ========================================================================== */
  function makeGlowSpriteTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.24, "rgba(255,248,224,0.85)");
    g.addColorStop(0.55, "rgba(255,220,150,0.28)");
    g.addColorStop(1, "rgba(255,220,150,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSnowflakeSpriteTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    ctx.translate(64, 64);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 58);
    glow.addColorStop(0, "rgba(255,255,255,0.95)");
    glow.addColorStop(0.45, "rgba(220,242,255,0.45)");
    glow.addColorStop(1, "rgba(220,242,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -40);
      ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-10, -24);
      ctx.lineTo(0, -32);
      ctx.lineTo(10, -24);
      ctx.stroke();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeCandyCaneTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff8f4";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#d91b3f";
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 16, 0);
      ctx.lineTo(i + 144, 128);
      ctx.lineTo(i + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeGiftTexture(variant) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");

    if (variant === "crimson-tower") {
      ctx.fillStyle = "#9e1432";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "rgba(255, 218, 130, 0.25)";
      for (let y = 16; y < 256; y += 32) {
        for (let x = 16; x < 256; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, y - 5);
          ctx.lineTo(x + 4, y);
          ctx.lineTo(x, y + 5);
          ctx.lineTo(x - 4, y);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (variant === "emerald-round") {
      ctx.fillStyle = "#0e5e44";
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = "#08402e";
        ctx.fillRect(x, 0, 14, 256);
        ctx.fillStyle = "rgba(255, 216, 130, 0.42)";
        ctx.fillRect(x + 15, 0, 2, 256);
      }
    } else if (variant === "gold-chest") {
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#d49c3a");
      grad.addColorStop(0.5, "#f2cf7c");
      grad.addColorStop(1, "#b87a1e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(255, 250, 224, 0.35)";
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 32) {
        for (let x = 0; x < 256; x += 32) {
          ctx.beginPath();
          ctx.arc(x + 16, y + 16, 10, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (variant === "rosegold-hex") {
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#d98296");
      grad.addColorStop(0.5, "#f4bcc6");
      grad.addColorStop(1, "#b85c74");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(255, 245, 248, 0.32)";
      ctx.lineWidth = 1.5;
      for (let y = 0; y < 256; y += 28) {
        for (let x = 0; x < 256; x += 28) {
          ctx.strokeRect(x + 4, y + 4, 20, 20);
        }
      }
    } else if (variant === "sapphire-star") {
      ctx.fillStyle = "#16356b";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#ffd97d";
      for (let y = 20; y < 256; y += 44) {
        for (let x = 20; x < 256; x += 44) {
          const ox = (y / 44) % 2 === 0 ? 0 : 22;
          const px = (x + ox) % 256;
          ctx.beginPath();
          ctx.moveTo(px, y - 7);
          ctx.lineTo(px + 2.2, y - 2.2);
          ctx.lineTo(px + 7, y);
          ctx.lineTo(px + 2.2, y + 2.2);
          ctx.lineTo(px, y + 7);
          ctx.lineTo(px - 2.2, y + 2.2);
          ctx.lineTo(px - 7, y);
          ctx.lineTo(px - 2.2, y - 2.2);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      // plaid-holly tartan
      ctx.fillStyle = "#f2e5d5";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "rgba(166, 24, 52, 0.45)";
      for (let i = 0; i < 256; i += 64) {
        ctx.fillRect(i, 0, 26, 256);
        ctx.fillRect(0, i, 256, 26);
      }
      ctx.fillStyle = "rgba(18, 96, 66, 0.4)";
      for (let i = 32; i < 256; i += 64) {
        ctx.fillRect(i, 0, 14, 256);
        ctx.fillRect(0, i, 256, 14);
      }
      ctx.fillStyle = "rgba(214, 166, 62, 0.55)";
      for (let i = 12; i < 256; i += 64) {
        ctx.fillRect(i, 0, 2, 256);
        ctx.fillRect(0, i, 256, 2);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSnowGroundTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    g.addColorStop(0, "#192642");
    g.addColorStop(0.5, "#0b1224");
    g.addColorStop(1, "#030510");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(255, 244, 214, 0.22)";
    for (let i = 0; i < 220; i++) {
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ==========================================================================
     3. 3D WEBGL SCENE, BLOOM, TREE, ORNAMENTS, 6 GIFT BOXES & SNOWFALL
     ========================================================================== */
  const renderer = new THREE.WebGLRenderer({
    canvas: els.sceneCanvas,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030510);
  scene.fog = new THREE.FogExp2(0x030510, 0.024);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ("environmentIntensity" in scene) {
    scene.environmentIntensity = 0.36;
  }

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, 5.2, 18.2);

  const controls = new OrbitControls(camera, els.sceneCanvas);
  controls.target.set(0, 4.7, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 7.2;
  controls.maxDistance = 20.5;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 1.48;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.52;

  // Post-processing with UnrealBloomPass + safe fallback
  let composer = null;
  let bloomPass = null;
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.56,
      0.48,
      0.88
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch (err) {
    composer = null;
  }

  // Lighting (balanced so foliage stays deep velvety emerald while gold & lights shine)
  scene.add(new THREE.HemisphereLight(0x6e94db, 0x050914, 0.28));
  const rimDir = new THREE.DirectionalLight(0xffdca3, 0.55);
  rimDir.position.set(6, 11, 7);
  scene.add(rimDir);

  const treeWarmLow = new THREE.PointLight(0xffb554, 2.8, 9, 1.8);
  treeWarmLow.position.set(0, 1.9, 0);
  scene.add(treeWarmLow);

  const treeWarmMid = new THREE.PointLight(0xffcf70, 2.5, 8.5, 1.8);
  treeWarmMid.position.set(0, 4.6, 0);
  scene.add(treeWarmMid);

  const starPointLight = new THREE.PointLight(0xffe79e, 3.8, 10, 1.6);
  starPointLight.position.set(0, 7.8, 0);
  scene.add(starPointLight);

  const glowSprite = makeGlowSpriteTexture();
  const snowflakeSprite = makeSnowflakeSpriteTexture();
  const candyTex = makeCandyCaneTexture();

  // ---- Distant 3D Starfield Dome (1400 stars) ----
  (() => {
    const count = 1400;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r = 32 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.92 + 0.04);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) - 2;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      c.setHSL(0.11 + Math.random() * 0.45, 0.25, 0.78 + Math.random() * 0.22);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.36,
      map: glowSprite,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  // ---- Sculpted Snowy Clearing & Golden Pool ----
  const groundTex = makeSnowGroundTexture();
  const snowHillGeo = new THREE.CylinderGeometry(11.5, 13.5, 0.7, 64);
  const snowHillMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.72,
    metalness: 0.08
  });
  const snowHill = new THREE.Mesh(snowHillGeo, snowHillMat);
  snowHill.position.y = -0.35;
  scene.add(snowHill);

  // Warm golden reflection pool on snow beneath tree
  const poolGeo = new THREE.CircleGeometry(3.8, 48);
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowSprite,
    color: 0xffc864,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const poolMesh = new THREE.Mesh(poolGeo, poolMat);
  poolMesh.rotation.x = -Math.PI / 2;
  poolMesh.position.y = 0.015;
  scene.add(poolMesh);

  // Twinkling ground snow sparkles
  (() => {
    const count = 360;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 0.7 + Math.random() * 7.8;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.03 + Math.random() * 0.04;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.14,
      map: glowSprite,
      color: 0xfff1c9,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  /* ==========================================================================
     4. ULTRA-DETAILED 3D CHRISTMAS TREE & INTEGRATED PBR ORNAMENTS
     ========================================================================== */
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  // Cedar trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.42, 1.65, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b2014, roughness: 0.92 })
  );
  trunk.position.y = 0.8;
  treeGroup.add(trunk);

  // Inner dark spruce cones so the tree looks ultra-dense from every angle
  const innerConeMat = new THREE.MeshStandardMaterial({
    color: 0x052419,
    roughness: 0.88,
    metalness: 0.05
  });
  [
    [1.92, 2.75, 2.35],
    [1.46, 2.5, 3.85],
    [1.02, 2.2, 5.2],
    [0.58, 1.85, 6.42]
  ].forEach(([r, h, y]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24), innerConeMat);
    cone.position.y = y;
    treeGroup.add(cone);
  });

  function treeRadiusAtY(y) {
    const t = THREE.MathUtils.clamp((y - 1.0) / 6.55, 0, 1);
    const tierWave = 1 + 0.08 * Math.sin(t * Math.PI * 9);
    return Math.max(0.08, 2.48 * Math.pow(1 - t, 0.88) * tierWave);
  }

  // ---- 2,600 Instanced 3D Sculpted Pine Needle Sprig Clusters ----
  function createNeedleSprigGeometry() {
    // 3 intersecting tapered needle-sprig diamonds merged into 1 cluster geometry
    const verts = [];
    const normals = [];
    const angles = [0, 0.55, -0.55];
    angles.forEach((ang, idx) => {
      const len = idx === 0 ? 0.52 : 0.42;
      const w = 0.14;
      const tiltY = idx === 0 ? 0 : idx === 1 ? 0.06 : -0.04;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);

      const pts = [
        [0, 0, 0],
        [-w * cos, tiltY + 0.04, -w * sin + len * 0.45],
        [0, tiltY + 0.02, len],
        [w * cos, tiltY - 0.04, w * sin + len * 0.45]
      ];
      // Two triangles forming a crisp faceted needle frond
      const tris = [
        [pts[0], pts[1], pts[2]],
        [pts[0], pts[2], pts[3]]
      ];
      tris.forEach(([a, b, c]) => {
        verts.push(...a, ...b, ...c);
        normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      });
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.computeVertexNormals();
    return geo;
  }

  (() => {
    const count = 2650;
    const sprigGeo = createNeedleSprigGeometry();
    const sprigMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.14,
      side: THREE.DoubleSide
    });
    const inst = new THREE.InstancedMesh(sprigGeo, sprigMat, count);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const y = 1.08 + frac * 6.45;
      const maxR = treeRadiusAtY(y);
      const radialLayer = 0.52 + Math.random() * 0.5;
      const r = maxR * radialLayer;
      const theta = i * goldenAngle + Math.random() * 0.35;

      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      dummy.rotation.set(0.28 + Math.random() * 0.25, -theta + Math.PI / 2, (Math.random() - 0.5) * 0.25);
      const s = (0.72 + (1 - frac) * 0.52) * (0.85 + Math.random() * 0.35);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      // Rich deep spruce-emerald gradient + delicate frost-kissed tips
      if (radialLayer > 0.92 && Math.random() > 0.65) {
        color.setHSL(0.41, 0.45, 0.26 + Math.random() * 0.08);
      } else {
        color.setHSL(0.42 + (Math.random() - 0.5) * 0.04, 0.78, 0.09 + radialLayer * 0.09);
      }
      inst.setColorAt(i, color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    treeGroup.add(inst);
  })();

  // ---- 3,200 Shimmering Foliage Aura Particles (Custom GLSL Shader) ----
  const shaderUniforms = { uTime: { value: 0 } };
  (() => {
    const count = 3200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const y = 1.1 + Math.random() * 6.4;
      const r = treeRadiusAtY(y) * (0.72 + Math.random() * 0.36);
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;
      phase[i] = Math.random() * Math.PI * 2;

      if (Math.random() > 0.78) {
        c.setHex(0xffe08c);
      } else {
        c.setHSL(0.41 + Math.random() * 0.05, 0.78, 0.38 + Math.random() * 0.18);
      }
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uSprite: { value: glowSprite }
      },
      vertexShader: `
        uniform float uTime;
        attribute vec3 aColor;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float sway = (p.y - 1.0) * 0.012;
          p.x += sin(uTime * 1.4 + aPhase) * sway;
          p.z += cos(uTime * 1.2 + aPhase) * sway;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (11.0 + 5.0 * sin(uTime * 2.5 + aPhase)) / -mv.z;
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = 0.45 + 0.45 * sin(uTime * 2.8 + aPhase);
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          if (tex.a < 0.04) discard;
          gl_FragColor = vec4(vColor, tex.a * vAlpha * 0.34);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    treeGroup.add(new THREE.Points(geo, mat));
  })();

  // ---- Sweeping 3D Metallic Champagne-Gold Spiral Ribbon & Scalloped Pearl Garland ----
  (() => {
    const pts = [];
    const turns = 4.6;
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 7.45 - t * 6.2;
      const r = treeRadiusAtY(y) + 0.14;
      const a = t * Math.PI * 2 * turns;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const ribbonGeo = new THREE.TubeGeometry(curve, 180, 0.048, 10, false);
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xffd97d,
      metalness: 0.92,
      roughness: 0.18,
      emissive: 0xffaa33,
      emissiveIntensity: 0.42
    });
    treeGroup.add(new THREE.Mesh(ribbonGeo, ribbonMat));

    // Counter-spiraling pearl & gold bead garland (320 beads)
    const beadCount = 320;
    const beadGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xfff2d6,
      metalness: 0.85,
      roughness: 0.16,
      emissive: 0xffd27a,
      emissiveIntensity: 0.35
    });
    const beads = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < beadCount; i++) {
      const t = i / beadCount;
      const y = 7.35 - t * 6.1 + Math.sin(t * Math.PI * 22) * 0.08;
      const r = treeRadiusAtY(y) + 0.16;
      const a = -t * Math.PI * 2 * 4.2 + 1.2;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const sc = i % 4 === 0 ? 1.35 : 0.9;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      beads.setMatrixAt(i, dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    treeGroup.add(beads);
  })();

  // ---- 1,100 Swirling Golden Stardust Helix Particles ----
  (() => {
    const count = 1100;
    const phase = new Float32Array(count);
    const offset = new Float32Array(count * 2);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      phase[i] = Math.random();
      offset[i * 2] = (Math.random() - 0.5) * 0.42;
      offset[i * 2 + 1] = (Math.random() - 0.5) * 0.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geo.setAttribute("aOffset", new THREE.BufferAttribute(offset, 2));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uSprite: { value: glowSprite }
      },
      vertexShader: `
        uniform float uTime;
        attribute float aPhase;
        attribute vec2 aOffset;
        varying float vAlpha;
        void main() {
          float t = fract(aPhase + uTime * 0.032);
          float y = 1.0 + t * 6.8;
          float baseR = max(0.15, 2.65 * pow(1.0 - t, 0.85)) + 0.22 + aOffset.x;
          float angle = t * 26.0 + uTime * 0.28;
          vec3 p = vec3(cos(angle) * baseR, y + aOffset.y, sin(angle) * baseR);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (24.0 + 10.0 * sin(uTime * 4.0 + aPhase * 30.0)) / -mv.z;
          gl_Position = projectionMatrix * mv;
          vAlpha = sin(t * 3.14159) * (0.55 + 0.45 * sin(uTime * 5.0 + aPhase * 40.0));
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          if (tex.a < 0.04) discard;
          gl_FragColor = vec4(vec3(1.0, 0.86, 0.48) * 1.45, tex.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    treeGroup.add(new THREE.Points(geo, mat));
  })();

  // ---- 360 Twinkling HDR Fairy Lights ----
  const fairyLights = (() => {
    const count = 360;
    const geo = new THREE.IcosahedronGeometry(0.056, 1);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const baseColors = [];
    const phases = [];
    const palette = [0xffe79e, 0xffb35c, 0xff9ec2, 0xfff9e6, 0xffd166];

    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const y = 1.15 + frac * 6.25;
      const r = treeRadiusAtY(y) + 0.08;
      const theta = i * 2.39996 + Math.random() * 0.35;
      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      dummy.scale.setScalar(0.8 + Math.random() * 0.55);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      const c = new THREE.Color(palette[i % palette.length]).multiplyScalar(1.35);
      baseColors.push(c);
      phases.push(Math.random() * Math.PI * 2);
      inst.setColorAt(i, c);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    treeGroup.add(inst);
    return { inst, baseColors, phases, count };
  })();

  // ---- 64 Glossy PBR Glass & Metallic Baubles ----
  (() => {
    const baubleGeo = new THREE.SphereGeometry(0.14, 18, 18);
    const capGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.05, 10);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xffd578, metalness: 0.92, roughness: 0.16 });
    const mats = [
      new THREE.MeshPhysicalMaterial({ color: 0xc81d42, metalness: 0.72, roughness: 0.14, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0xf0be54, metalness: 0.88, roughness: 0.12, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0xe684a6, metalness: 0.78, roughness: 0.15, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0xfff2dc, metalness: 0.65, roughness: 0.12, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0x2a69b8, metalness: 0.76, roughness: 0.16, clearcoat: 1.0 })
    ];

    for (let i = 0; i < 66; i++) {
      const frac = i / 66;
      const y = 1.25 + frac * 5.85;
      const r = treeRadiusAtY(y) + 0.06;
      const theta = i * 2.45 + 0.4;
      const g = new THREE.Group();
      const sc = 0.85 + (1 - frac) * 0.42;
      const ball = new THREE.Mesh(baubleGeo, mats[i % mats.length]);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.14;
      g.add(ball, cap);
      g.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      g.scale.setScalar(sc);
      treeGroup.add(g);
    }
  })();

  // ---- 12 True 3D Candy Canes & 16 Crystal Star Snowflakes ----
  (() => {
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.22, 0),
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(0.05, 0.17, 0),
      new THREE.Vector3(0.12, 0.12, 0)
    ]);
    const caneGeo = new THREE.TubeGeometry(hookCurve, 22, 0.03, 10, false);
    const caneMat = new THREE.MeshStandardMaterial({ map: candyTex, roughness: 0.25, metalness: 0.1 });

    for (let i = 0; i < 12; i++) {
      const y = 1.7 + (i / 12) * 4.8;
      const r = treeRadiusAtY(y) + 0.08;
      const a = i * 2.1 + 0.8;
      const cane = new THREE.Mesh(caneGeo, caneMat);
      cane.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      cane.rotation.set(0.1, -a, (Math.random() - 0.5) * 0.35);
      treeGroup.add(cane);
    }

    const flakeGeo = new THREE.OctahedronGeometry(0.1, 0);
    const flakeMat = new THREE.MeshStandardMaterial({
      color: 0xe6f8ff,
      emissive: 0x99dcff,
      emissiveIntensity: 0.85,
      metalness: 0.8,
      roughness: 0.15
    });
    for (let i = 0; i < 16; i++) {
      const y = 1.6 + (i / 16) * 5.2;
      const r = treeRadiusAtY(y) + 0.15;
      const a = i * 2.75 + 0.2;
      const m = new THREE.Mesh(flakeGeo, flakeMat);
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      m.scale.set(1.2, 1.2, 0.3);
      m.rotation.y = -a;
      treeGroup.add(m);
    }
  })();

  // ---- Interactive 3D Sculpted Golden Bells (12) & Stockings (8) ----
  const interactiveMeshes = [];
  const bellItems = [];
  const stockingItems = [];

  (() => {
    const bellPts = [
      new THREE.Vector2(0.01, 0.18),
      new THREE.Vector2(0.06, 0.15),
      new THREE.Vector2(0.09, 0.05),
      new THREE.Vector2(0.14, -0.08),
      new THREE.Vector2(0.16, -0.11),
      new THREE.Vector2(0.12, -0.11)
    ];
    const bellGeo = new THREE.LatheGeometry(bellPts, 20);
    const bellMat = new THREE.MeshStandardMaterial({
      color: 0xffd56b,
      metalness: 0.94,
      roughness: 0.16,
      emissive: 0x704208,
      emissiveIntensity: 0.35
    });
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xc8193d, roughness: 0.38 });

    for (let i = 0; i < 12; i++) {
      const y = 1.55 + (i / 12) * 4.7;
      const r = treeRadiusAtY(y) + 0.14;
      const a = i * 1.9 + 0.3;
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(bellGeo, bellMat);
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), bellMat);
      clapper.position.y = -0.11;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 14), bowMat);
      bow.position.y = 0.2;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData = { type: "bell", index: i, group: g };
      interactiveMeshes.push(hit);

      g.add(mesh, clapper, bow, hit);
      g.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      treeGroup.add(g);
      bellItems.push({ group: g, basePhase: i * 0.7, ringPower: 0 });
    }

    const sockLegGeo = new THREE.CylinderGeometry(0.075, 0.072, 0.24, 12);
    const sockToeGeo = new THREE.CapsuleGeometry(0.068, 0.09, 6, 10);
    const cuffGeo = new THREE.TorusGeometry(0.076, 0.032, 8, 16);
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xfff5e8, roughness: 0.75 });
    const sockColors = [0xc91e42, 0x167854, 0xd48e24];

    for (let i = 0; i < 8; i++) {
      const y = 1.85 + (i / 8) * 4.3;
      const r = treeRadiusAtY(y) + 0.15;
      const a = i * 2.35 + 1.1;
      const g = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({ color: sockColors[i % sockColors.length], roughness: 0.72 });
      const leg = new THREE.Mesh(sockLegGeo, sMat);
      const toe = new THREE.Mesh(sockToeGeo, sMat);
      toe.rotation.z = Math.PI / 2;
      toe.position.set(0.06, -0.1, 0);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.12;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData = { type: "stocking", index: i, group: g };
      interactiveMeshes.push(hit);

      g.add(leg, toe, cuff, hit);
      g.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      g.rotation.y = -a;
      treeGroup.add(g);
      stockingItems.push({ group: g, basePhase: i * 1.1, wigglePower: 0 });
    }
  })();

  // ---- Showstopper 3D Bethlehem Star Crown ----
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 7.95, 0);
  treeGroup.add(starGroup);

  const starCoreGroup = new THREE.Group();
  const starHaloRings = [];
  (() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.56 : 0.24;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2
    });
    starGeo.center();
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffe48f,
      metalness: 0.9,
      roughness: 0.12,
      emissive: 0xffc64d,
      emissiveIntensity: 1.5
    });
    const mainStar = new THREE.Mesh(starGeo, starMat);
    starCoreGroup.add(mainStar);

    // Secondary cross-plane star so it shines cleanly from 360 degrees
    const crossStar = mainStar.clone();
    crossStar.rotation.y = Math.PI / 2;
    starCoreGroup.add(crossStar);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    starCoreGroup.add(gem);
    starGroup.add(starCoreGroup);

    // Rotating tilted golden halo rings
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe084,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending
    });
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76 + i * 0.16, 0.015, 8, 48), ringMat);
      ring.rotation.set(i === 0 ? 0.6 : -0.7, i * 0.9, 0);
      starGroup.add(ring);
      starHaloRings.push(ring);
    }

    const starSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowSprite,
        color: 0xffe49c,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending
      })
    );
    starSprite.scale.set(1.75, 1.75, 1);
    starGroup.add(starSprite);

    const starHit = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    starHit.userData = { type: "star" };
    interactiveMeshes.push(starHit);
    starGroup.add(starHit);
  })();

  /* ==========================================================================
     5. 6 DISTINCT 3D LUXURY GIFT BOXES AROUND THE SNOW CLEARING
     ========================================================================== */
  const giftEntries = [];

  function addSculptedBow(parent, yTop, ribbonMat, style = "classic") {
    const bowGroup = new THREE.Group();
    bowGroup.position.y = yTop;

    const loopCount = style === "rosette" ? 6 : 4;
    for (let i = 0; i < loopCount; i++) {
      const a = (Math.PI * 2 * i) / loopCount;
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.036, 8, 18), ribbonMat);
      loop.position.set(Math.cos(a) * 0.11, 0.06, Math.sin(a) * 0.11);
      loop.rotation.set(Math.PI / 3, a, 0);
      bowGroup.add(loop);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), ribbonMat);
    knot.position.y = 0.06;
    bowGroup.add(knot);

    if (style === "holly") {
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16784b, roughness: 0.45 });
      const berryMat = new THREE.MeshStandardMaterial({ color: 0xd91c42, roughness: 0.2, emissive: 0x450512 });
      [-1, 1].forEach((dir) => {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), leafMat);
        leaf.scale.set(1.6, 0.35, 0.75);
        leaf.position.set(dir * 0.16, 0.04, 0.1);
        leaf.rotation.y = dir * 0.4;
        bowGroup.add(leaf);
      });
      [
        [0, 0.12, 0.06],
        [-0.05, 0.09, 0.1],
        [0.05, 0.09, 0.1]
      ].forEach(([bx, by, bz]) => {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), berryMat);
        berry.position.set(bx, by, bz);
        bowGroup.add(berry);
      });
    }

    parent.add(bowGroup);
  }

  function buildDistinctGiftBoxes() {
    // Angles placed so 4 boxes frame the front hero view & 2 invite 360° exploration around the sides/back
    const placements = [
      { angle: -0.92, radius: 3.15 },
      { angle: -0.34, radius: 3.35 },
      { angle: 0.34, radius: 3.35 },
      { angle: 0.94, radius: 3.15 },
      { angle: 2.25, radius: 3.2 },
      { angle: -2.25, radius: 3.2 }
    ];

    CONFIG.gifts.forEach((gift, idx) => {
      const place = placements[idx % placements.length];
      const variant = gift.boxVariant || "crimson-tower";
      const root = new THREE.Group();
      const gx = Math.sin(place.angle) * place.radius;
      const gz = Math.cos(place.angle) * place.radius;
      root.position.set(gx, 0, gz);
      root.rotation.y = place.angle + (idx % 2 === 0 ? 0.15 : -0.18);

      const tex = makeGiftTexture(variant);
      const boxMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: variant === "gold-chest" || variant === "rosegold-hex" ? 0.25 : 0.45,
        metalness: variant === "gold-chest" || variant === "rosegold-hex" ? 0.72 : 0.18
      });
      const ribbonColors = {
        "crimson-tower": 0xffd56b,
        "emerald-round": 0xffd56b,
        "gold-chest": 0xb81a3e,
        "rosegold-hex": 0xfff3de,
        "sapphire-star": 0xffe08a,
        "plaid-holly": 0x9e1634
      };
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: ribbonColors[variant] || 0xffd56b,
        metalness: 0.65,
        roughness: 0.22,
        emissive: 0x2b1a04,
        emissiveIntensity: 0.22
      });

      const lidGroup = new THREE.Group();
      let topY = 0.85;

      if (variant === "crimson-tower") {
        const w = 0.78, h = 0.98, d = 0.78;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.14), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.16, d + 0.08), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.17, 0.14), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.17, d + 0.1), ribbonMat);
        lidGroup.position.y = h + 0.04;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.09, ribbonMat, "classic");
        topY = h + 0.25;
      } else if (variant === "emerald-round") {
        const r = 0.48, h = 0.66;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), boxMat);
        body.position.y = h / 2;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.12, 28), ribbonMat);
        band.position.y = h * 0.5;
        root.add(body, band);

        const lid = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.15, 28), boxMat);
        const trim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.022, 8, 28), ribbonMat);
        trim.rotation.x = Math.PI / 2;
        trim.position.y = -0.06;
        lidGroup.position.y = h + 0.03;
        lidGroup.add(lid, trim);
        addSculptedBow(lidGroup, 0.08, ribbonMat, "rosette");
        topY = h + 0.24;
      } else if (variant === "gold-chest") {
        const w = 1.06, h = 0.52, d = 0.76;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.15), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.15, 0.15), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, d + 0.1), ribbonMat);
        lidGroup.position.y = h + 0.03;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.08, ribbonMat, "classic");
        topY = h + 0.22;
      } else if (variant === "rosegold-hex") {
        const r = 0.5, h = 0.74;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), boxMat);
        body.position.y = h / 2;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.11, 6), ribbonMat);
        band.position.y = h * 0.5;
        root.add(body, band);

        const lid = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.15, 6), boxMat);
        lidGroup.position.y = h + 0.03;
        lidGroup.add(lid);
        addSculptedBow(lidGroup, 0.08, ribbonMat, "rosette");
        topY = h + 0.24;
      } else if (variant === "sapphire-star") {
        const w = 0.82, h = 0.8, d = 0.82;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.13), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.15, d + 0.08), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.16, 0.13), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, d + 0.1), ribbonMat);
        lidGroup.position.y = h + 0.04;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.08, ribbonMat, "classic");
        topY = h + 0.24;
      } else {
        // plaid-holly
        const w = 0.92, h = 0.66, d = 0.8;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.14), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.15, d + 0.08), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.16, 0.14), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, d + 0.1), ribbonMat);
        lidGroup.position.y = h + 0.03;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.08, ribbonMat, "holly");
        topY = h + 0.24;
      }

      root.add(lidGroup);

      // Subtle glowing aura ring under each gift
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.68, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffd97d,
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      root.add(ring);

      // Opened golden crystal heart marker (shown after opening)
      const openedMarker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe49e })
      );
      openedMarker.position.y = topY + 0.34;
      openedMarker.visible = false;
      root.add(openedMarker);

      // Generous invisible collider for easy mobile touch
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 1.35, 1.25),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.65;
      hit.userData = { type: "gift", index: idx };
      interactiveMeshes.push(hit);
      root.add(hit);

      scene.add(root);
      giftEntries.push({
        index: idx,
        gift,
        root,
        lidGroup,
        baseLidY: lidGroup.position.y,
        ring,
        openedMarker,
        popTimer: 0
      });
    });
  }

  buildDistinctGiftBoxes();

  /* ==========================================================================
     6. HEAVY 3D SNOWFALL (2,400+ FLAKES) & 3D INTERACTIVE BURST PARTICLES
     ========================================================================== */
  (() => {
    const count = 2400;
    const pos = new Float32Array(count * 3);
    const param = new Float32Array(count * 3); // speed, size, phase
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 32;
      pos[i * 3 + 1] = Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 32;
      param[i * 3] = 0.65 + Math.random() * 0.95;
      param[i * 3 + 1] = 0.7 + Math.random() * 1.4;
      param[i * 3 + 2] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aParam", new THREE.BufferAttribute(param, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uSprite: { value: snowflakeSprite }
      },
      vertexShader: `
        uniform float uTime;
        attribute vec3 aParam;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float speed = aParam.x;
          float ph = aParam.z;
          p.y = mod(p.y - uTime * speed + 18.0, 18.0) - 0.5;
          p.x += sin(uTime * 0.65 + ph) * 0.85;
          p.z += cos(uTime * 0.55 + ph) * 0.85;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (aParam.y * 55.0) / -mv.z;
          gl_Position = projectionMatrix * mv;
          float heightFade = smoothstep(-0.5, 1.0, p.y) * smoothstep(17.5, 14.0, p.y);
          vAlpha = heightFade * 0.82;
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          if (tex.a < 0.05) discard;
          gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  // 3D Dynamic Burst Particle System (Fountains, Supernova Waves & Fireworks)
  const MAX_BURST = 900;
  const burstPool = [];
  const burstPos = new Float32Array(MAX_BURST * 3);
  const burstCol = new Float32Array(MAX_BURST * 3);
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
  burstGeo.setAttribute("color", new THREE.BufferAttribute(burstCol, 3));
  const burstMat = new THREE.PointsMaterial({
    size: 0.28,
    map: glowSprite,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  scene.add(burstPoints);

  function spawn3DBurst(origin, count, paletteHex, speedScale = 1, upwardBias = 1.8) {
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      if (burstPool.length >= MAX_BURST) burstPool.shift();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.85;
      const spd = (1.6 + Math.random() * 3.2) * speedScale;
      tmp.setHex(paletteHex[i % paletteHex.length]);
      burstPool.push({
        x: origin.x,
        y: origin.y,
        z: origin.z,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + upwardBias,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        r: tmp.r,
        g: tmp.g,
        b: tmp.b,
        life: 1,
        decay: 0.55 + Math.random() * 0.45
      });
    }
  }

  function triggerStarSupernova() {
    state.bloomBoost = 0.85;
    spawn3DBurst(new THREE.Vector3(0, 7.95, 0), 220, [0xffe48c, 0xffffff, 0xffa6c9, 0x99e6ff], 1.25, 0.8);
    // Cascade spiral sparkles down the tree
    for (let s = 0; s < 14; s++) {
      setTimeout(() => {
        const t = s / 14;
        const y = 7.5 - t * 6.0;
        const r = treeRadiusAtY(y) + 0.25;
        const a = t * Math.PI * 6;
        spawn3DBurst(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), 18, [0xffe07d, 0xffb3c6], 0.55, 0.3);
      }, s * 45);
    }
  }

  function launch3DFireworks() {
    state.bloomBoost = 0.7;
    const spots = [
      new THREE.Vector3(-2.6, 8.6, -1.2),
      new THREE.Vector3(2.8, 8.9, -0.8),
      new THREE.Vector3(0, 9.5, -1.8)
    ];
    spots.forEach((pt, idx) => {
      setTimeout(() => {
        spawn3DBurst(pt, 160, [0xffe07d, 0xff85b3, 0x8ae2ff, 0xffffff], 1.45, 0.4);
      }, idx * 240);
    });
  }

  /* ==========================================================================
     7. 2D SCREEN-SPACE HEARTS OVERLAY (FOR "THẢ TIM" BUTTON)
     ========================================================================== */
  const fxCtx = els.fxCanvas.getContext("2d");
  const screenHearts = [];

  function resizeAll() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (composer) composer.setSize(w, h);

    els.fxCanvas.width = Math.floor(w * dpr);
    els.fxCanvas.height = Math.floor(h * dpr);
    els.fxCanvas.style.width = `${w}px`;
    els.fxCanvas.style.height = `${h}px`;
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnScreenHearts(x, y) {
    const colors = ["#ff5c8a", "#ff8fb3", "#ffd1dc", "#ffe08a"];
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.4;
      const spd = 1.6 + Math.random() * 3.4;
      screenHearts.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 2.2,
        size: 12 + Math.random() * 10,
        color: colors[i % colors.length],
        life: 1
      });
    }
  }

  /* ==========================================================================
     8. PASSCODE LOCK SCREEN (02032008), RAYCASTING, CORNER POLAROID DOCK & MODALS
     ========================================================================== */
  function updateLockDots(isError = false) {
    els.codeDots.forEach((dot, idx) => {
      dot.classList.toggle("filled", idx < state.enteredCode.length && !isError);
      dot.classList.toggle("error", isError);
    });
  }

  function handlePasscodeSuccess() {
    state.unlocked = true;
    els.lockFeedback.classList.remove("is-error");
    els.lockFeedback.textContent = "Chính xác rồi! Đang thắp sáng cây thông ♥";

    // Synchronous audio unlock inside user click handler for iPhone Safari
    sound.playUnlockFanfare();
    sound.unlockAndStartMusic();

    state.dollyActive = true;
    state.dollyProgress = 0;
    triggerStarSupernova();

    setTimeout(() => {
      els.lockScreen.classList.add("unlocked");
      setTimeout(() => els.gestureHint.classList.add("faded"), 7000);
    }, 320);
  }

  function handleKeypadDigit(key) {
    if (state.unlocked) return;
    if (key === "clear") {
      state.enteredCode = "";
      els.lockFeedback.classList.remove("is-error");
      els.lockFeedback.textContent = CONFIG.lockHint;
      updateLockDots(false);
      return;
    }
    if (key === "back") {
      state.enteredCode = state.enteredCode.slice(0, -1);
      els.lockFeedback.classList.remove("is-error");
      els.lockFeedback.textContent = CONFIG.lockHint;
      updateLockDots(false);
      return;
    }
    if (!/^\d$/.test(key) || state.enteredCode.length >= CONFIG.passcode.length) return;

    state.enteredCode += key;
    sound.playKeypadTone(key);
    updateLockDots(false);

    if (state.enteredCode.length === CONFIG.passcode.length) {
      if (state.enteredCode === CONFIG.passcode) {
        handlePasscodeSuccess();
      } else {
        sound.playErrorTone();
        updateLockDots(true);
        els.lockFeedback.classList.add("is-error");
        els.lockFeedback.textContent = "Chưa đúng rồi, thử lại ngày đặc biệt nhé ♥";
        els.lockCard.classList.remove("shake");
        void els.lockCard.offsetWidth;
        els.lockCard.classList.add("shake");
        setTimeout(() => {
          state.enteredCode = "";
          updateLockDots(false);
        }, 560);
      }
    }
  }

  function showToast(text, duration = 3800) {
    els.whisperToast.textContent = text;
    els.whisperToast.classList.add("visible");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.whisperToast.classList.remove("visible");
    }, duration);
  }

  function pinPhotoToCorner(gift, idx) {
    const existing = els.photoDock.querySelector(`[data-gift-id="${gift.id}"]`);
    if (existing) return;

    const tilts = ["-4.5deg", "3.2deg", "-2.5deg", "4deg", "-3.5deg", "2.8deg"];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini-polaroid";
    btn.setAttribute("data-gift-id", String(gift.id));
    btn.setAttribute("aria-label", `Xem lại ${gift.tag}: ${gift.title}`);
    btn.style.setProperty("--tilt", tilts[idx % tilts.length]);

    const img = document.createElement("img");
    img.src = gift.image;
    img.alt = gift.title || `Ảnh #${idx + 1}`;

    const label = document.createElement("span");
    label.textContent = `#${idx + 1} ♥`;

    btn.append(img, label);
    btn.addEventListener("click", () => openGiftModal(idx));
    els.photoDock.appendChild(btn);
  }

  function openGiftModal(idx) {
    const gift = CONFIG.gifts[idx];
    if (!gift) return;
    state.activeGiftIndex = idx;

    state.openedGifts.add(gift.id);
    const entry = giftEntries[idx];
    if (entry) {
      entry.openedMarker.visible = true;
    }
    pinPhotoToCorner(gift, idx);

    els.giftTag.textContent = gift.tag || `Món quà #${idx + 1}`;
    els.giftDate.textContent = gift.date || "";
    els.giftPhotoBackdrop.src = gift.image;
    els.giftPhotoMain.src = gift.image;
    els.giftPhotoMain.alt = gift.title || "Ảnh kỷ niệm";
    els.giftCaption.textContent = gift.caption || "";
    els.giftTitle.textContent = gift.title || "";
    els.giftMessage.textContent = gift.message || "";
    els.heartCount.textContent = String(state.hearts[gift.id] || 0);

    els.giftModal.hidden = false;
    requestAnimationFrame(() => els.giftModal.classList.add("open"));

    if (
      CONFIG.gifts.length > 0 &&
      state.openedGifts.size >= CONFIG.gifts.length &&
      !state.letterUnlocked
    ) {
      state.letterUnlocked = true;
      els.secretTrigger.classList.remove("hidden");
      launch3DFireworks();
      showToast("✨ Ngôi sao trên đỉnh cây đã sáng rực để mở lá thư bí mật!", 4600);
    }
  }

  function openGiftWith3DEffect(idx) {
    const entry = giftEntries[idx];
    sound.playGiftUnwrap();
    if (entry) {
      entry.popTimer = 1.65;
      const worldPos = new THREE.Vector3();
      entry.root.getWorldPosition(worldPos);
      worldPos.y += 0.9;
      spawn3DBurst(worldPos, 110, [0xffe084, 0xff7aa8, 0xffffff], 0.9, 1.9);
      setTimeout(() => openGiftModal(idx), 420);
    } else {
      openGiftModal(idx);
    }
  }

  function openSecretLetter() {
    sound.playStarSupernova();
    launch3DFireworks();

    const letter = CONFIG.secretLetter;
    els.letterBadge.textContent = letter.badge;
    els.letterTitle.textContent = letter.title;
    els.letterSignature.textContent = letter.signature;
    els.letterParagraphs.innerHTML = "";
    (letter.paragraphs || []).forEach((line, idx) => {
      const p = document.createElement("p");
      p.style.setProperty("--line-idx", String(idx));
      p.textContent = line;
      els.letterParagraphs.appendChild(p);
    });

    els.letterModal.hidden = false;
    requestAnimationFrame(() => els.letterModal.classList.add("open"));
  }

  function closeModal(modalEl) {
    modalEl.classList.remove("open");
    setTimeout(() => {
      if (!modalEl.classList.contains("open")) {
        modalEl.hidden = true;
      }
    }, 300);
  }

  // Raycaster with tap-vs-drag protection so 360° orbit spinning never mis-clicks
  const raycaster = new THREE.Raycaster();
  const pointerDownPos = { x: 0, y: 0, time: 0 };

  els.sceneCanvas.addEventListener("pointerdown", (e) => {
    pointerDownPos.x = e.clientX;
    pointerDownPos.y = e.clientY;
    pointerDownPos.time = performance.now();
    controls.autoRotate = false;
    clearTimeout(state.idleTimer);
  });

  els.sceneCanvas.addEventListener("pointerup", (e) => {
    state.idleTimer = setTimeout(() => {
      controls.autoRotate = true;
    }, 3800);

    if (!state.unlocked) return;
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    const dt = performance.now() - pointerDownPos.time;
    if (Math.hypot(dx, dy) > 10 || dt > 420) return;

    const rect = els.sceneCanvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (!hits.length) return;

    const hitData = hits[0].object.userData;
    if (hitData.type === "gift") {
      openGiftWith3DEffect(hitData.index);
    } else if (hitData.type === "star") {
      sound.playStarSupernova();
      triggerStarSupernova();
      if (state.letterUnlocked) {
        setTimeout(openSecretLetter, 480);
      } else {
        showToast(
          `✨ Xoay 360° mở đủ ${CONFIG.gifts.length} hộp quà để mở lá thư bí mật trên ngôi sao nhé!`,
          3800
        );
      }
    } else if (hitData.type === "bell") {
      sound.playBellChime();
      const b = bellItems[hitData.index];
      if (b) b.ringPower = 1;
      const wp = new THREE.Vector3();
      hits[0].object.getWorldPosition(wp);
      spawn3DBurst(wp, 36, [0xffe084, 0xfff8dc], 0.55, 0.5);
    } else if (hitData.type === "stocking") {
      sound.playStockingPop();
      const s = stockingItems[hitData.index];
      if (s) s.wigglePower = 1;
      const wp = new THREE.Vector3();
      hits[0].object.getWorldPosition(wp);
      spawn3DBurst(wp, 32, [0xff8fb3, 0xffe084], 0.5, 0.5);
      showToast(CONFIG.stockingNotes[hitData.index % CONFIG.stockingNotes.length], 4000);
    }
  });

  // Bind UI & Keyboard Events
  function bindEvents() {
    els.keypad.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-key]");
      if (btn) handleKeypadDigit(btn.dataset.key);
    });

    els.secretTrigger.addEventListener("click", openSecretLetter);
    els.btnFireworks.addEventListener("click", () => {
      sound.playStarSupernova();
      launch3DFireworks();
    });

    document.querySelectorAll("[data-close='gift']").forEach((el) => {
      el.addEventListener("click", () => closeModal(els.giftModal));
    });
    document.querySelectorAll("[data-close='letter']").forEach((el) => {
      el.addEventListener("click", () => closeModal(els.letterModal));
    });

    els.btnPrevGift.addEventListener("click", () => {
      const prev = (state.activeGiftIndex - 1 + CONFIG.gifts.length) % CONFIG.gifts.length;
      openGiftModal(prev);
    });
    els.btnNextGift.addEventListener("click", () => {
      const next = (state.activeGiftIndex + 1) % CONFIG.gifts.length;
      openGiftModal(next);
    });

    els.btnHeart.addEventListener("click", () => {
      const gift = CONFIG.gifts[state.activeGiftIndex];
      if (!gift) return;
      state.hearts[gift.id] = (state.hearts[gift.id] || 0) + 1;
      els.heartCount.textContent = String(state.hearts[gift.id]);

      els.btnHeart.classList.remove("beat");
      void els.btnHeart.offsetWidth;
      els.btnHeart.classList.add("beat");

      sound.playHeartPop();
      const rect = els.btnHeart.getBoundingClientRect();
      spawnScreenHearts(rect.left + rect.width / 2, rect.top + rect.height / 2);
    });

    // Modal swipe navigation on iPhone
    let touchX = 0;
    els.giftModal.addEventListener(
      "touchstart",
      (e) => {
        if (e.changedTouches && e.changedTouches[0]) touchX = e.changedTouches[0].clientX;
      },
      { passive: true }
    );
    els.giftModal.addEventListener(
      "touchend",
      (e) => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 55) {
          if (dx > 0) els.btnPrevGift.click();
          else els.btnNextGift.click();
        }
      },
      { passive: true }
    );

    window.addEventListener("keydown", (e) => {
      if (!state.unlocked) {
        if (/^\d$/.test(e.key)) handleKeypadDigit(e.key);
        else if (e.key === "Backspace") handleKeypadDigit("back");
        else if (e.key === "Escape") handleKeypadDigit("clear");
        return;
      }
      if (e.key === "Escape") {
        if (!els.giftModal.hidden) closeModal(els.giftModal);
        if (!els.letterModal.hidden) closeModal(els.letterModal);
      } else if (!els.giftModal.hidden) {
        if (e.key === "ArrowLeft") els.btnPrevGift.click();
        if (e.key === "ArrowRight") els.btnNextGift.click();
      }
    });

    window.addEventListener("resize", resizeAll);
  }

  /* ==========================================================================
     9. ANIMATION LOOP
     ========================================================================== */
  const clock = new THREE.Clock();
  const tmpColor = new THREE.Color();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    shaderUniforms.uTime.value = t;

    // Gentle living breeze sway on the 3D tree
    treeGroup.rotation.z = Math.sin(t * 0.85) * 0.012;
    treeGroup.rotation.x = Math.cos(t * 0.65) * 0.008;

    // Camera smooth dolly-in right after passcode unlock
    if (state.dollyActive) {
      state.dollyProgress = Math.min(1, state.dollyProgress + dt * 0.65);
      const ease = 1 - Math.pow(1 - state.dollyProgress, 3);
      const targetZ = camera.aspect < 0.72 ? 17.0 : 15.6;
      const targetY = camera.aspect < 0.72 ? 5.25 : 5.1;
      camera.position.z = THREE.MathUtils.lerp(18.2, targetZ, ease);
      camera.position.y = THREE.MathUtils.lerp(5.2, targetY, ease);
      if (state.dollyProgress >= 1) state.dollyActive = false;
    }

    // Star rotation & unlock halo boost
    starCoreGroup.rotation.y = t * 0.65;
    starHaloRings[0].rotation.z = t * 0.55;
    starHaloRings[1].rotation.x = -0.7 + Math.sin(t * 0.9) * 0.18;
    starPointLight.intensity = (state.letterUnlocked ? 8.8 : 6.2) + Math.sin(t * 3.2) * 1.1;

    // Twinkle 360 HDR fairy lights
    for (let i = 0; i < fairyLights.count; i++) {
      const pulse = 0.55 + 0.78 * (0.5 + 0.5 * Math.sin(t * 3.1 + fairyLights.phases[i]));
      tmpColor.copy(fairyLights.baseColors[i]).multiplyScalar(pulse);
      fairyLights.inst.setColorAt(i, tmpColor);
    }
    if (fairyLights.inst.instanceColor) fairyLights.inst.instanceColor.needsUpdate = true;

    // Bells & Stockings subtle 3D sway + click ring/wiggle
    bellItems.forEach((b) => {
      if (b.ringPower > 0) b.ringPower = Math.max(0, b.ringPower - dt * 1.2);
      const amp = 0.06 + b.ringPower * 0.42;
      const freq = b.ringPower > 0 ? 15 : 2.1;
      b.group.rotation.z = Math.sin(t * freq + b.basePhase) * amp;
    });
    stockingItems.forEach((s) => {
      if (s.wigglePower > 0) s.wigglePower = Math.max(0, s.wigglePower - dt * 1.4);
      const amp = 0.05 + s.wigglePower * 0.35;
      const freq = s.wigglePower > 0 ? 12 : 1.8;
      s.group.rotation.z = Math.sin(t * freq + s.basePhase) * amp;
    });

    // Gift boxes breathing aura & lid-pop animation
    giftEntries.forEach((entry, idx) => {
      entry.ring.material.opacity = 0.25 + 0.2 * Math.sin(t * 2.5 + idx);
      if (entry.openedMarker.visible) {
        entry.openedMarker.rotation.y = t * 1.8 + idx;
      }
      if (entry.popTimer > 0) {
        entry.popTimer = Math.max(0, entry.popTimer - dt);
        const arc = Math.sin(Math.min(1, (1.65 - entry.popTimer) / 0.5) * Math.PI);
        entry.lidGroup.position.y = entry.baseLidY + arc * 0.38;
        entry.lidGroup.rotation.x = -arc * 0.45;
      } else {
        entry.lidGroup.position.y = entry.baseLidY;
        entry.lidGroup.rotation.x = 0;
      }
    });

    // Update 3D burst particles
    for (let i = burstPool.length - 1; i >= 0; i--) {
      const p = burstPool[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 2.9 * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) burstPool.splice(i, 1);
    }
    for (let i = 0; i < MAX_BURST; i++) {
      if (i < burstPool.length) {
        const p = burstPool[i];
        burstPos[i * 3] = p.x;
        burstPos[i * 3 + 1] = p.y;
        burstPos[i * 3 + 2] = p.z;
        burstCol[i * 3] = p.r * p.life * 1.6;
        burstCol[i * 3 + 1] = p.g * p.life * 1.6;
        burstCol[i * 3 + 2] = p.b * p.life * 1.6;
      } else {
        burstPos[i * 3 + 1] = -999;
      }
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.color.needsUpdate = true;

    // Bloom pulse on Star Supernova / Fireworks
    if (bloomPass) {
      if (state.bloomBoost > 0) state.bloomBoost = Math.max(0, state.bloomBoost - dt * 0.75);
      bloomPass.strength = 0.56 + state.bloomBoost * 0.55;
    }

    controls.update();
    if (composer) composer.render();
    else renderer.render(scene, camera);

    // 2D Screen-space hearts overlay
    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = screenHearts.length - 1; i >= 0; i--) {
      const h = screenHearts[i];
      h.x += h.vx;
      h.y += h.vy;
      h.vy += 0.04;
      h.life -= 0.018;
      if (h.life <= 0) {
        screenHearts.splice(i, 1);
        continue;
      }
      fxCtx.globalAlpha = Math.max(0, h.life);
      fxCtx.fillStyle = h.color;
      fxCtx.font = `${Math.round(h.size)}px "Be Vietnam Pro", sans-serif`;
      fxCtx.textAlign = "center";
      fxCtx.fillText("♥", h.x, h.y);
    }
    fxCtx.globalAlpha = 1;
  }

  applyStaticText();
  bindEvents();
  resizeAll();
  requestAnimationFrame(animate);
})();
