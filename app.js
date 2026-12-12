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
    letterSignature: document.getElementById("letter-signature")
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
    bloomBoost: 0,
    introProgress: 0,
    introActive: false,
    treeLitRatio: 0,
    flybyCooldown: 18,
    flybyActive: false,
    flybyProgress: 0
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

      this.tone(mel, { duration: Math.max(dur * 1.9, 0.75), volume: 0.078, type: "sine" });
      this.tone(mel * 2, { duration: 0.36, volume: 0.018, type: "triangle" });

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
        this.tone(f, { duration: 0.85, volume: 0.075, type: "sine", delay: i * 0.08 });
      });
    }

    playGiftUnwrap() {
      [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, i) => {
        this.tone(f, { duration: 0.6, volume: 0.065, type: "triangle", delay: i * 0.055 });
      });
    }

    playStarSupernova() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        this.tone(f, { duration: 0.85, volume: 0.06, type: "sine", delay: i * 0.07 });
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
     2. PROCEDURAL CANVAS TEXTURES
     ========================================================================== */
  function makeGlowSpriteTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.24, "rgba(255,244,214,0.82)");
    g.addColorStop(0.56, "rgba(255,212,138,0.24)");
    g.addColorStop(1, "rgba(255,212,138,0)");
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
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 56);
    glow.addColorStop(0, "rgba(255,255,255,0.92)");
    glow.addColorStop(0.45, "rgba(218,236,255,0.38)");
    glow.addColorStop(1, "rgba(218,236,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -38);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, -22);
      ctx.lineTo(0, -30);
      ctx.lineTo(9, -22);
      ctx.stroke();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeMoonTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");
    const aura = ctx.createRadialGradient(128, 128, 30, 128, 128, 124);
    aura.addColorStop(0, "rgba(255, 244, 206, 0.35)");
    aura.addColorStop(1, "rgba(255, 244, 206, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 256, 256);

    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 66, 0, Math.PI * 2);
    ctx.fillStyle = "#fff1c9";
    ctx.fill();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(154, 114, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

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
      ctx.fillStyle = "rgba(255, 218, 130, 0.24)";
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
      grad.addColorStop(0, "#cf9638");
      grad.addColorStop(0.5, "#ecc772");
      grad.addColorStop(1, "#b4781c");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(255, 250, 224, 0.32)";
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
      grad.addColorStop(0, "#d47f92");
      grad.addColorStop(0.5, "#f0b8c2");
      grad.addColorStop(1, "#b55a70");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(255, 245, 248, 0.3)";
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
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(256, 256, 18, 256, 256, 256);
    g.addColorStop(0, "#1c2b48");
    g.addColorStop(0.55, "#101a30");
    g.addColorStop(1, "#050914");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "rgba(235, 244, 255, 0.14)";
    for (let i = 0; i < 450; i++) {
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ==========================================================================
     3. 3D WEBGL SCENE, ANTI-GLARE BLOOM & LIGHTING
     ========================================================================== */
  const renderer = new THREE.WebGLRenderer({
    canvas: els.sceneCanvas,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040716);
  scene.fog = new THREE.FogExp2(0x040716, 0.018);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ("environmentIntensity" in scene) {
    scene.environmentIntensity = 0.28;
  }

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 160);
  camera.position.set(0, 5.2, 18.2);

  const controls = new OrbitControls(camera, els.sceneCanvas);
  controls.target.set(0, 4.55, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 7.4;
  controls.maxDistance = 21.5;
  controls.minPolarAngle = 0.34;
  controls.maxPolarAngle = 1.48;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.42;

  // Silky anti-glare Bloom Post-Processing
  let composer = null;
  let bloomPass = null;
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.26,
      0.4,
      0.92
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch (err) {
    composer = null;
  }

  // Soft balanced twilight + warm moonlight + cozy inner lights
  scene.add(new THREE.HemisphereLight(0x7898d8, 0x070d1e, 0.34));
  const rimDir = new THREE.DirectionalLight(0xffdfb0, 0.48);
  rimDir.position.set(6, 12, 8);
  scene.add(rimDir);

  const treeWarmLow = new THREE.PointLight(0xffb454, 1.8, 9, 1.8);
  treeWarmLow.position.set(0, 2.0, 0);
  scene.add(treeWarmLow);

  const treeWarmMid = new THREE.PointLight(0xffcc6e, 1.5, 8.5, 1.8);
  treeWarmMid.position.set(0, 4.7, 0);
  scene.add(treeWarmMid);

  const starPointLight = new THREE.PointLight(0xffe194, 1.6, 8, 1.6);
  starPointLight.position.set(0, 7.85, 0);
  scene.add(starPointLight);

  const glowSprite = makeGlowSpriteTexture();
  const snowflakeSprite = makeSnowflakeSpriteTexture();
  const candyTex = makeCandyCaneTexture();
  const shaderUniforms = { uTime: { value: 0 } };

  // ---- Distant 3D Starfield Dome (1600 stars) ----
  (() => {
    const count = 1600;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r = 36 + Math.random() * 48;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.92 + 0.04);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) - 2;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      c.setHSL(0.11 + Math.random() * 0.45, 0.22, 0.72 + Math.random() * 0.25);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.34,
      map: glowSprite,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  /* ==========================================================================
     4. COZY 360° WINTER WONDERLAND SURROUNDINGS
     ========================================================================== */
  const chimneySmoke = [];
  const fireflyData = [];
  let fireflyMesh = null;

  function buildWinterVillage() {
    // 1. Glowing Crescent Moon + Gentle Aurora Ribbon in the Upper Night Sky
    const moonPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshBasicMaterial({
        map: makeMoonTexture(),
        transparent: true,
        depthWrite: false,
        fog: false
      })
    );
    moonPlane.position.set(-12.5, 13.0, -24);
    moonPlane.lookAt(0, 6, 0);
    scene.add(moonPlane);

    const auroraGeo = new THREE.PlaneGeometry(52, 10, 48, 8);
    const aPos = auroraGeo.attributes.position;
    for (let i = 0; i < aPos.count; i++) {
      const x = aPos.getX(i);
      aPos.setZ(i, -Math.pow(x * 0.085, 2));
    }
    auroraGeo.computeVertexNormals();
    const auroraMat = new THREE.ShaderMaterial({
      uniforms: { uTime: shaderUniforms.uTime },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y += sin(p.x * 0.18 + uTime * 0.45) * 0.65;
          p.z += cos(p.x * 0.14 + uTime * 0.35) * 0.8;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float wave = 0.5 + 0.5 * sin(vUv.x * 12.0 + uTime * 0.55);
          float vert = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          float horiz = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          vec3 col = mix(vec3(0.14, 0.52, 0.45), vec3(0.45, 0.28, 0.62), wave);
          gl_FragColor = vec4(col, vert * horiz * 0.26);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    const aurora = new THREE.Mesh(auroraGeo, auroraMat);
    aurora.position.set(0, 14.5, -24);
    scene.add(aurora);

    // 2. Sculpted Snowy Clearing, Undulating Snow Drifts & Stepping Stone Path
    const snowHill = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 20, 0.8, 64),
      new THREE.MeshStandardMaterial({
        map: makeSnowGroundTexture(),
        roughness: 0.86,
        metalness: 0.04,
        envMapIntensity: 0.15
      })
    );
    snowHill.position.y = -0.4;
    scene.add(snowHill);

    const poolMesh = new THREE.Mesh(
      new THREE.CircleGeometry(3.8, 48),
      new THREE.MeshBasicMaterial({
        map: glowSprite,
        color: 0xffc66e,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    poolMesh.rotation.x = -Math.PI / 2;
    poolMesh.position.y = 0.015;
    scene.add(poolMesh);

    // Soft snow drifts around the clearing perimeter
    const driftMat = new THREE.MeshStandardMaterial({
      color: 0x203152,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.12
    });
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12 + 0.2;
      const r = 7.6 + (i % 3) * 2.1;
      const drift = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), driftMat);
      drift.scale.set(1.5 + (i % 2) * 0.5, 0.24, 1.1);
      drift.position.set(Math.cos(a) * r, -0.08, Math.sin(a) * r);
      drift.rotation.y = -a;
      scene.add(drift);
    }

    // Winding stepping stones leading toward the front clearing
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x42506d, roughness: 0.88 });
    for (let i = 0; i < 6; i++) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.06, 10), stoneMat);
      st.scale.set(1.15, 1, 0.85);
      st.position.set(Math.sin(i * 0.6) * 0.45 + 0.2, 0.01, 3.8 + i * 0.72);
      st.rotation.y = i * 0.4;
      scene.add(st);
    }

    // 3. Cozy Wooden Christmas Cabin with Warm Glowing Windows & Chimney Smoke
    const cabin = new THREE.Group();
    const cabinAngle = -2.38;
    const cabinR = 8.9;
    cabin.position.set(Math.sin(cabinAngle) * cabinR, 0, Math.cos(cabinAngle) * cabinR);
    cabin.rotation.y = cabinAngle + Math.PI * 0.95;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2a1a, roughness: 0.88 });
    const cabinSnowMat = new THREE.MeshStandardMaterial({ color: 0xdce7f8, roughness: 0.88, envMapIntensity: 0.15 });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0xffd584,
      emissive: 0xffa838,
      emissiveIntensity: 0.92,
      roughness: 0.3
    });

    const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.75, 2.2), woodMat);
    cabinBody.position.y = 0.875;
    cabin.add(cabinBody);

    // Pitched snowy roof using 2 angled planes + gable
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-1.55, 0);
    roofShape.lineTo(0, 1.15);
    roofShape.lineTo(1.55, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.48, bevelEnabled: false });
    roofGeo.translate(0, 0, -1.24);
    const cabinRoof = new THREE.Mesh(roofGeo, woodMat);
    cabinRoof.position.y = 1.72;
    cabin.add(cabinRoof);

    // Thick snow blanket on roof slopes
    const snowCapL = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.14, 2.56), cabinSnowMat);
    snowCapL.position.set(-0.78, 2.34, 0);
    snowCapL.rotation.z = 0.64;
    const snowCapR = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.14, 2.56), cabinSnowMat);
    snowCapR.position.set(0.78, 2.34, 0);
    snowCapR.rotation.z = -0.64;
    cabin.add(snowCapL, snowCapR);

    // Stone chimney + rising smoke puffs
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1.05, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x525766, roughness: 0.92 })
    );
    chimney.position.set(0.75, 2.6, -0.45);
    cabin.add(chimney);

    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0xcbd9f0,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.16 + i * 0.03, 8, 8), smokeMat.clone());
      puff.position.set(0.75, 3.25 + i * 0.35, -0.45);
      cabin.add(puff);
      chimneySmoke.push({ mesh: puff, phase: i / 6 });
    }

    // Glowing front door + 3 warm windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.98, 0.08), woodMat);
    door.position.set(-0.42, 0.49, 1.1);
    const doorPane = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.34), warmWindowMat);
    doorPane.position.set(-0.42, 0.68, 1.15);
    const winFront = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.52), warmWindowMat);
    winFront.position.set(0.55, 0.92, 1.11);
    const winSide = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.52), warmWindowMat);
    winSide.rotation.y = Math.PI / 2;
    winSide.position.set(1.36, 0.92, 0);
    const winSide2 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.52), warmWindowMat);
    winSide2.rotation.y = -Math.PI / 2;
    winSide2.position.set(-1.36, 0.92, 0);
    cabin.add(door, doorPane, winFront, winSide, winSide2);

    const cabinLight = new THREE.PointLight(0xffb24c, 1.35, 7.5, 1.8);
    cabinLight.position.set(0, 1.1, 2.0);
    cabin.add(cabinLight);
    scene.add(cabin);

    // 4. 4 Vintage Victorian Streetlamps Around the Clearing
    const lampAngles = [-1.28, 1.32, 2.62, -2.88];
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e2436, metalness: 0.72, roughness: 0.35 });
    const glassLampMat = new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffb94a,
      emissiveIntensity: 0.95,
      roughness: 0.25
    });
    const redBowMat = new THREE.MeshStandardMaterial({ color: 0xc91e42, roughness: 0.42 });

    lampAngles.forEach((ang, idx) => {
      const r = idx % 2 === 0 ? 5.9 : 6.5;
      const lx = Math.sin(ang) * r;
      const lz = Math.cos(ang) * r;
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, lz);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.3, 10), postMat);
      base.position.y = 0.15;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 2.75, 10), postMat);
      pole.position.y = 1.5;
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.38, 6), glassLampMat);
      lantern.position.y = 3.04;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 6), postMat);
      cap.position.y = 3.31;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 12), redBowMat);
      bow.position.y = 2.72;
      bow.rotation.x = Math.PI / 2;

      const glowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.5, 24),
        new THREE.MeshBasicMaterial({
          map: glowSprite,
          color: 0xffc668,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      glowDisc.rotation.x = -Math.PI / 2;
      glowDisc.position.y = 0.02;

      lamp.add(base, pole, lantern, cap, bow, glowDisc);
      scene.add(lamp);
    });

    // 5. 2 Cute 3D Snowmen (Scarf, Carrot Nose, Coal Eyes, Top Hat)
    const snowBodyMat = new THREE.MeshStandardMaterial({
      color: 0xdce6f7,
      roughness: 0.88,
      envMapIntensity: 0.15
    });
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x161a26, roughness: 0.7 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xe86420, roughness: 0.55 });
    const twigMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1d, roughness: 0.9 });

    [
      { angle: -1.68, radius: 4.85, scarfColor: 0xc92246 },
      { angle: 1.62, radius: 5.2, scarfColor: 0x1b7a55 }
    ].forEach((cfg) => {
      const sm = new THREE.Group();
      sm.position.set(Math.sin(cfg.angle) * cfg.radius, 0, Math.cos(cfg.angle) * cfg.radius);
      sm.rotation.y = cfg.angle + Math.PI;

      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), snowBodyMat);
      b1.position.y = 0.42;
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), snowBodyMat);
      b2.position.y = 1.05;
      const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), snowBodyMat);
      b3.position.y = 1.54;

      const scarfMat = new THREE.MeshStandardMaterial({ color: cfg.scarfColor, roughness: 0.75 });
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.055, 8, 18), scarfMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 1.33;
      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.05), scarfMat);
      scarfTail.position.set(0.14, 1.15, 0.2);
      scarfTail.rotation.z = -0.2;

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 10), carrotMat);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 1.53, 0.29);

      [-0.08, 0.08].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), coalMat);
        eye.position.set(ex, 1.61, 0.21);
        sm.add(eye);
      });
      [0.95, 1.12].forEach((by) => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), coalMat);
        btn.position.set(0, by, 0.33);
        sm.add(btn);
      });

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), coalMat);
      brim.position.y = 1.75;
      const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.07, 16), scarfMat);
      hatBand.position.y = 1.8;
      const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.26, 16), coalMat);
      hatTop.position.y = 1.92;

      [-1, 1].forEach((side) => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.56, 6), twigMat);
        arm.position.set(side * 0.48, 1.12, 0);
        arm.rotation.z = side * 0.95;
        sm.add(arm);
      });

      sm.add(b1, b2, b3, scarf, scarfTail, nose, brim, hatBand, hatTop);
      scene.add(sm);
    });

    // 6. 16 Distant Snow-Dusted Forest Pine Trees Ringing All 360 Degrees
    const bgPineMat = new THREE.MeshStandardMaterial({
      color: 0x0b2d1b,
      roughness: 0.92,
      envMapIntensity: 0.1
    });
    const bgSnowCapMat = new THREE.MeshStandardMaterial({
      color: 0x99b3d6,
      roughness: 0.9,
      envMapIntensity: 0.1
    });
    const bgTrunkMat = new THREE.MeshStandardMaterial({ color: 0x2d180e, roughness: 0.92 });

    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + (i % 2 === 0 ? 0.12 : -0.08);
      // Skip directly behind the cabin so they don't intersect
      if (Math.abs(a - (cabinAngle + Math.PI * 2)) < 0.28 || Math.abs(a - cabinAngle) < 0.28) continue;

      const r = 9.2 + (i % 4) * 1.45;
      const scale = 0.72 + (i % 3) * 0.26;
      const pine = new THREE.Group();
      pine.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
      pine.scale.setScalar(scale);

      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.9, 8), bgTrunkMat);
      tr.position.y = 0.45;
      pine.add(tr);

      [
        [1.15, 1.85, 1.45],
        [0.86, 1.55, 2.35],
        [0.56, 1.25, 3.15]
      ].forEach(([rad, h, y]) => {
        const c = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 10), bgPineMat);
        c.position.y = y;
        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.56, h * 0.42, 10), bgSnowCapMat);
        snowCap.position.y = y + h * 0.31;
        pine.add(c, snowCap);
      });
      scene.add(pine);
    }

    // 7. Rustic Wooden Fence Arcs on the Rear-Right Clearing
    for (let i = 0; i < 5; i++) {
      const a = 0.95 + i * 0.28;
      const r = 6.95;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.75, 8), woodMat);
      post.position.set(Math.sin(a) * r, 0.37, Math.cos(a) * r);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), cabinSnowMat);
      cap.scale.y = 0.55;
      cap.position.set(post.position.x, 0.76, post.position.z);
      scene.add(post, cap);

      if (i < 4) {
        const na = 0.95 + (i + 1) * 0.28;
        const p1 = new THREE.Vector3(Math.sin(a) * r, 0.5, Math.cos(a) * r);
        const p2 = new THREE.Vector3(Math.sin(na) * r, 0.5, Math.cos(na) * r);
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, p1.distanceTo(p2), 6),
          woodMat
        );
        rail.position.copy(p1).lerp(p2, 0.5);
        rail.lookAt(p2);
        rail.rotateX(Math.PI / 2);
        scene.add(rail);
      }
    }

    // 8. 45 Gently Bobbing Warm Golden Fireflies Around the Clearing
    const fCount = 45;
    const fGeo = new THREE.BufferGeometry();
    const fPos = new Float32Array(fCount * 3);
    for (let i = 0; i < fCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.8 + Math.random() * 6.5;
      const y = 0.5 + Math.random() * 4.2;
      fireflyData.push({ a, r, y, speed: 0.4 + Math.random() * 0.8, phase: Math.random() * Math.PI * 2 });
      fPos[i * 3] = Math.cos(a) * r;
      fPos[i * 3 + 1] = y;
      fPos[i * 3 + 2] = Math.sin(a) * r;
    }
    fGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
    fireflyMesh = new THREE.Points(
      fGeo,
      new THREE.PointsMaterial({
        size: 0.16,
        map: glowSprite,
        color: 0xffe094,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    scene.add(fireflyMesh);
  }

  buildWinterVillage();

  /* ==========================================================================
     5. PLUSH DEEP-PINE 3D CHRISTMAS TREE & REFINED SATIN-GOLD STAR
     ========================================================================== */
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.44, 1.65, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b2014, roughness: 0.92 })
  );
  trunk.position.y = 0.8;
  treeGroup.add(trunk);

  function treeRadiusAtY(y) {
    const t = THREE.MathUtils.clamp((y - 1.05) / 6.45, 0, 1);
    const tierWave = 1 + 0.06 * Math.sin(t * Math.PI * 8);
    return Math.max(0.08, 2.38 * Math.pow(1 - t, 0.9) * tierWave);
  }

  // Layer A: 8 Overlapping Sculpted Scalloped Soft Pine Bough Tiers
  (() => {
    const boughMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.12,
      side: THREE.DoubleSide
    });

    const tierCount = 8;
    for (let t = 0; t < tierCount; t++) {
      const frac = t / (tierCount - 1);
      const botY = 1.18 + frac * 5.15;
      const h = 1.65 - frac * 0.55;
      const r = 2.36 * Math.pow(1 - frac * 0.82, 0.92);
      const lobes = 10 - Math.floor(frac * 4);

      const geo = new THREE.ConeGeometry(r, h, 42, 6, true);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const col = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const ny = (vy + h / 2) / h; // 0 at bottom rim, 1 at top tip
        const ang = Math.atan2(vz, vx);
        const scallop = Math.sin(ang * lobes + t * 0.9);
        const radialScale = 1 + (1 - ny) * 0.12 * scallop;
        const droop = -(1 - ny) * (0.08 + 0.08 * Math.max(0, scallop));

        pos.setXYZ(i, vx * radialScale, vy + droop, vz * radialScale);

        // Deep natural forest green inside -> rich warm pine green -> soft frosted outer rim
        if (ny < 0.14 && scallop > 0.35) {
          col.setHSL(0.365, 0.42, 0.24);
        } else {
          col.setHSL(0.368 + scallop * 0.01, 0.64, 0.08 + (1 - ny) * 0.08);
        }
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }

      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const tierMesh = new THREE.Mesh(geo, boughMat);
      tierMesh.position.y = botY + h / 2;
      treeGroup.add(tierMesh);
    }
  })();

  // Layer B: 1,450 Soft Rounded Organic Pine Frond Cushions (NO jagged spikes!)
  (() => {
    const count = 1450;
    const cushionGeo = new THREE.SphereGeometry(0.145, 7, 6);
    cushionGeo.scale(0.88, 0.44, 1.42);
    const cushionMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.14
    });

    const inst = new THREE.InstancedMesh(cushionGeo, cushionMat, count);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const y = 1.15 + frac * 6.2;
      const maxR = treeRadiusAtY(y);
      const radialLayer = 0.72 + Math.random() * 0.3;
      const r = maxR * radialLayer;
      const theta = i * goldenAngle + Math.random() * 0.32;

      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      dummy.rotation.set(0.32 + Math.random() * 0.22, -theta + Math.PI / 2, (Math.random() - 0.5) * 0.2);
      const s = (0.78 + (1 - frac) * 0.45) * (0.85 + Math.random() * 0.3);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      if (radialLayer > 0.96 && Math.random() > 0.88) {
        // Subtle frosted winter tip
        color.setHSL(0.55, 0.18, 0.44);
      } else {
        color.setHSL(0.36 + (Math.random() - 0.5) * 0.025, 0.62, 0.085 + radialLayer * 0.075);
      }
      inst.setColorAt(i, color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    treeGroup.add(inst);
  })();

  // Gentle Warm Foliage Sparkle Dust (soft & delicate, never milky)
  (() => {
    const count = 900;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const y = 1.15 + Math.random() * 6.2;
      const r = treeRadiusAtY(y) * (0.85 + Math.random() * 0.2);
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * r;
      phase[i] = Math.random() * Math.PI * 2;

      if (Math.random() > 0.55) c.setHex(0xffd782);
      else c.setHSL(0.37, 0.55, 0.28);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: shaderUniforms.uTime, uSprite: { value: glowSprite } },
      vertexShader: `
        uniform float uTime;
        attribute vec3 aColor;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (8.0 + 4.0 * sin(uTime * 2.4 + aPhase)) / -mv.z;
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = 0.35 + 0.45 * sin(uTime * 2.6 + aPhase);
        }
      `,
      fragmentShader: `
        uniform sampler2D uSprite;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uSprite, gl_PointCoord);
          if (tex.a < 0.05) discard;
          gl_FragColor = vec4(vColor, tex.a * vAlpha * 0.24);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    treeGroup.add(new THREE.Points(geo, mat));
  })();

  // Sweeping Satin Champagne-Gold Spiral Ribbon & Scalloped Pearl Garland
  (() => {
    const pts = [];
    const turns = 4.5;
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 7.35 - t * 6.05;
      const r = treeRadiusAtY(y) + 0.14;
      const a = t * Math.PI * 2 * turns;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const ribbonGeo = new THREE.TubeGeometry(curve, 180, 0.04, 10, false);
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xe6be63,
      metalness: 0.88,
      roughness: 0.22,
      emissive: 0x8f5d14,
      emissiveIntensity: 0.22
    });
    treeGroup.add(new THREE.Mesh(ribbonGeo, ribbonMat));

    const beadCount = 300;
    const beadGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xf7e7c8,
      metalness: 0.8,
      roughness: 0.18,
      emissive: 0x805a1e,
      emissiveIntensity: 0.18
    });
    const beads = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < beadCount; i++) {
      const t = i / beadCount;
      const y = 7.25 - t * 6.0 + Math.sin(t * Math.PI * 22) * 0.08;
      const r = treeRadiusAtY(y) + 0.16;
      const a = -t * Math.PI * 2 * 4.2 + 1.2;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.scale.setScalar(i % 4 === 0 ? 1.3 : 0.85);
      dummy.updateMatrix();
      beads.setMatrixAt(i, dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    treeGroup.add(beads);
  })();

  // 340 Cozy Jewel-Like Twinkling Fairy Lights (with bottom-to-top intro ignition)
  const fairyLights = (() => {
    const count = 340;
    const geo = new THREE.IcosahedronGeometry(0.042, 1);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const baseColors = [];
    const phases = [];
    const heights = [];
    const palette = [0xffd98a, 0xffb25e, 0xff9eb8, 0xfff0cc, 0xffcc66];

    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const y = 1.18 + frac * 6.15;
      const r = treeRadiusAtY(y) + 0.08;
      const theta = i * 2.39996 + Math.random() * 0.35;
      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      dummy.scale.setScalar(0.75 + Math.random() * 0.45);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      const c = new THREE.Color(palette[i % palette.length]);
      baseColors.push(c);
      phases.push(Math.random() * Math.PI * 2);
      heights.push(frac);
      inst.setColorAt(i, c);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    treeGroup.add(inst);
    return { inst, baseColors, phases, heights, count };
  })();

  // 64 Glossy PBR Baubles, 12 Candy Canes, 16 Crystal Snowflakes
  (() => {
    const baubleGeo = new THREE.SphereGeometry(0.13, 18, 18);
    const capGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.045, 10);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xe6be63, metalness: 0.9, roughness: 0.2 });
    const mats = [
      new THREE.MeshPhysicalMaterial({ color: 0xc21b3f, metalness: 0.68, roughness: 0.16, clearcoat: 0.9 }),
      new THREE.MeshPhysicalMaterial({ color: 0xdfb04c, metalness: 0.85, roughness: 0.14, clearcoat: 0.9 }),
      new THREE.MeshPhysicalMaterial({ color: 0xdd7c9d, metalness: 0.72, roughness: 0.18, clearcoat: 0.9 }),
      new THREE.MeshPhysicalMaterial({ color: 0xf7e8d0, metalness: 0.55, roughness: 0.15, clearcoat: 0.9 }),
      new THREE.MeshPhysicalMaterial({ color: 0x265fa8, metalness: 0.72, roughness: 0.18, clearcoat: 0.9 })
    ];

    for (let i = 0; i < 64; i++) {
      const frac = i / 64;
      const y = 1.25 + frac * 5.8;
      const r = treeRadiusAtY(y) + 0.07;
      const theta = i * 2.45 + 0.4;
      const g = new THREE.Group();
      const sc = 0.82 + (1 - frac) * 0.4;
      const ball = new THREE.Mesh(baubleGeo, mats[i % mats.length]);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.13;
      g.add(ball, cap);
      g.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      g.scale.setScalar(sc);
      treeGroup.add(g);
    }

    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.22, 0),
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(0.05, 0.17, 0),
      new THREE.Vector3(0.12, 0.12, 0)
    ]);
    const caneGeo = new THREE.TubeGeometry(hookCurve, 22, 0.028, 10, false);
    const caneMat = new THREE.MeshStandardMaterial({ map: candyTex, roughness: 0.28, metalness: 0.08 });
    for (let i = 0; i < 12; i++) {
      const y = 1.7 + (i / 12) * 4.7;
      const r = treeRadiusAtY(y) + 0.09;
      const a = i * 2.1 + 0.8;
      const cane = new THREE.Mesh(caneGeo, caneMat);
      cane.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      cane.rotation.set(0.1, -a, (Math.random() - 0.5) * 0.35);
      treeGroup.add(cane);
    }

    const flakeGeo = new THREE.OctahedronGeometry(0.095, 0);
    const flakeMat = new THREE.MeshStandardMaterial({
      color: 0xd9f0ff,
      emissive: 0x5da9d9,
      emissiveIntensity: 0.35,
      metalness: 0.75,
      roughness: 0.2
    });
    for (let i = 0; i < 16; i++) {
      const y = 1.6 + (i / 16) * 5.1;
      const r = treeRadiusAtY(y) + 0.15;
      const a = i * 2.75 + 0.2;
      const m = new THREE.Mesh(flakeGeo, flakeMat);
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      m.scale.set(1.2, 1.2, 0.3);
      m.rotation.y = -a;
      treeGroup.add(m);
    }
  })();

  // Interactive 12 Bells & 8 Stockings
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
      color: 0xf2c663,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x6b3e06,
      emissiveIntensity: 0.22
    });
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xc41a3d, roughness: 0.4 });

    for (let i = 0; i < 12; i++) {
      const y = 1.55 + (i / 12) * 4.6;
      const r = treeRadiusAtY(y) + 0.14;
      const a = i * 1.9 + 0.3;
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(bellGeo, bellMat);
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), bellMat);
      clapper.position.y = -0.11;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 14), bowMat);
      bow.position.y = 0.2;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData = { type: "bell", index: i };
      interactiveMeshes.push(hit);

      g.add(mesh, clapper, bow, hit);
      g.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      treeGroup.add(g);
      bellItems.push({ group: g, basePhase: i * 0.7, ringPower: 0 });
    }

    const sockLegGeo = new THREE.CylinderGeometry(0.072, 0.068, 0.23, 12);
    const sockToeGeo = new THREE.CapsuleGeometry(0.065, 0.085, 6, 10);
    const cuffGeo = new THREE.TorusGeometry(0.072, 0.03, 8, 16);
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xf7ebd9, roughness: 0.78 });
    const sockColors = [0xc41c40, 0x167350, 0xcf8722];

    for (let i = 0; i < 8; i++) {
      const y = 1.85 + (i / 8) * 4.25;
      const r = treeRadiusAtY(y) + 0.15;
      const a = i * 2.35 + 1.1;
      const g = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({ color: sockColors[i % sockColors.length], roughness: 0.76 });
      const leg = new THREE.Mesh(sockLegGeo, sMat);
      const toe = new THREE.Mesh(sockToeGeo, sMat);
      toe.rotation.z = Math.PI / 2;
      toe.position.set(0.058, -0.1, 0);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.115;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData = { type: "stocking", index: i };
      interactiveMeshes.push(hit);

      g.add(leg, toe, cuff, hit);
      g.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      g.rotation.y = -a;
      treeGroup.add(g);
      stockingItems.push({ group: g, basePhase: i * 1.1, wigglePower: 0 });
    }
  })();

  // Refined Satin-Gold 3D Top Star (Crisp Facets, ZERO Blinding White Glare)
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 7.82, 0);
  treeGroup.add(starGroup);

  const starCoreGroup = new THREE.Group();
  let starHaloRing = null;
  let starMat = null;
  (() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.5 : 0.21;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 2
    });
    starGeo.center();
    starMat = new THREE.MeshStandardMaterial({
      color: 0xf0c25b,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0xd99224,
      emissiveIntensity: 0.46
    });
    const mainStar = new THREE.Mesh(starGeo, starMat);
    const crossStar = mainStar.clone();
    crossStar.rotation.y = Math.PI / 2;
    starCoreGroup.add(mainStar, crossStar);
    starGroup.add(starCoreGroup);

    starHaloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.012, 8, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffd97d,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending
      })
    );
    starHaloRing.rotation.x = 0.48;
    starGroup.add(starHaloRing);

    const starSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowSprite,
        color: 0xffd578,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending
      })
    );
    starSprite.scale.set(1.3, 1.3, 1);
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
     6. 3D ANIMATED FLYING REINDEER & SANTA'S SLEIGH INTRO
     ========================================================================== */
  const reindeerRig = new THREE.Group();
  const reindeerLegs = [];

  function buildSingleReindeer(isRudolph) {
    const deer = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0x7c4928, roughness: 0.78 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xc29972, roughness: 0.82 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe3b868, metalness: 0.55, roughness: 0.35 });
    const harnessMat = new THREE.MeshStandardMaterial({ color: 0xc92246, roughness: 0.45 });

    // Torso & chest
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.44, 6, 12), furMat);
    body.rotation.x = Math.PI / 2;
    deer.add(body);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.032, 8, 16), harnessMat);
    collar.position.set(0, 0.04, 0.2);
    deer.add(collar);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.32, 10), furMat);
    neck.position.set(0, 0.22, 0.27);
    neck.rotation.x = 0.45;
    deer.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), furMat);
    head.scale.set(0.88, 0.9, 1.28);
    head.position.set(0, 0.36, 0.38);
    deer.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), bellyMat);
    snout.position.set(0, 0.33, 0.5);
    deer.add(snout);

    if (isRudolph) {
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.046, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xff3d64,
          emissive: 0xff2954,
          emissiveIntensity: 0.95,
          roughness: 0.2
        })
      );
      nose.position.set(0, 0.34, 0.56);
      deer.add(nose);
    }

    // Antlers
    [-1, 1].forEach((side) => {
      const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.3, 6), antlerMat);
      mainStem.position.set(side * 0.08, 0.54, 0.34);
      mainStem.rotation.set(-0.25, 0, -side * 0.38);
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.14, 6), antlerMat);
      tine.position.set(side * 0.14, 0.58, 0.38);
      tine.rotation.set(0.3, 0, -side * 0.7);
      deer.add(mainStem, tine);
    });

    // Little white tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bellyMat);
    tail.position.set(0, 0.09, -0.34);
    deer.add(tail);

    // 4 Articulated Galloping Legs
    const legGeo = new THREE.CylinderGeometry(0.032, 0.022, 0.32, 8);
    legGeo.translate(0, -0.16, 0);
    [
      [-0.08, -0.06, 0.18, 0],
      [0.08, -0.06, 0.18, Math.PI * 0.85],
      [-0.08, -0.06, -0.2, Math.PI],
      [0.08, -0.06, -0.2, Math.PI * 1.85]
    ].forEach(([lx, ly, lz, phase]) => {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(lx, ly, lz);
      deer.add(leg);
      reindeerLegs.push({ mesh: leg, phase });
    });

    return deer;
  }

  function buildReindeerSleigh() {
    const sledRedMat = new THREE.MeshStandardMaterial({
      color: 0xb51839,
      metalness: 0.35,
      roughness: 0.32
    });
    const sledGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf0c25b,
      metalness: 0.88,
      roughness: 0.22
    });

    const sleigh = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 1.05), sledRedMat);
    hull.position.y = 0.22;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.16), sledRedMat);
    backrest.position.set(0, 0.45, -0.48);
    backrest.rotation.x = -0.22;
    const goldRim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 1.08), sledGoldMat);
    goldRim.position.y = 0.42;

    // Curved gold runners
    [-0.3, 0.3].forEach((rx) => {
      const runnerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, 0, -0.62),
        new THREE.Vector3(rx, 0, 0.45),
        new THREE.Vector3(rx, 0.14, 0.68),
        new THREE.Vector3(rx, 0.28, 0.56)
      ]);
      const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 20, 0.024, 8, false), sledGoldMat);
      sleigh.add(runner);
    });

    // Mini gift parcels inside the sleigh
    const parcelColors = [0xe8b948, 0x1a7f5b, 0x2a66ad];
    [
      [-0.14, 0.48, -0.12],
      [0.14, 0.5, -0.18],
      [0, 0.52, -0.3]
    ].forEach(([px, py, pz], idx) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, 0.24),
        new THREE.MeshStandardMaterial({ color: parcelColors[idx], roughness: 0.45 })
      );
      box.position.set(px, py, pz);
      box.rotation.y = idx * 0.4;
      sleigh.add(box);
    });

    sleigh.add(hull, backrest, goldRim);
    reindeerRig.add(sleigh);

    // 2 Reindeer harnessed in front (+Z is forward direction)
    const deerBack = buildSingleReindeer(false);
    deerBack.position.set(0, 0.26, 1.35);
    const deerLead = buildSingleReindeer(true);
    deerLead.position.set(0, 0.3, 2.35);
    reindeerRig.add(deerBack, deerLead);

    // Golden reins connecting sleigh to reindeer
    [-0.22, 0.22].forEach((rx) => {
      const reinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, 0.36, 0.45),
        new THREE.Vector3(rx * 0.7, 0.28, 1.35),
        new THREE.Vector3(rx * 0.4, 0.54, 2.6)
      ]);
      const rein = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 16, 0.01, 6, false), sledGoldMat);
      reindeerRig.add(rein);
    });

    reindeerRig.scale.setScalar(0.88);
    reindeerRig.visible = false;
    scene.add(reindeerRig);
  }

  buildReindeerSleigh();

  const introCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12.5, 11.2, -16.0),
    new THREE.Vector3(-6.2, 5.4, 4.6),
    new THREE.Vector3(1.2, 3.8, 5.6),
    new THREE.Vector3(5.6, 5.8, 1.2),
    new THREE.Vector3(0.8, 8.9, -3.2),
    new THREE.Vector3(-10.0, 10.8, -14.0),
    new THREE.Vector3(16.0, 13.0, -18.0)
  ]);

  const scenicFlybyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-18.0, 10.6, -15.0),
    new THREE.Vector3(-7.0, 9.6, -9.5),
    new THREE.Vector3(2.0, 10.4, -8.5),
    new THREE.Vector3(10.0, 11.2, -11.5),
    new THREE.Vector3(19.0, 12.6, -16.0)
  ]);

  /* ==========================================================================
     7. 6 DISTINCT 3D LUXURY GIFT BOXES AROUND THE SNOW CLEARING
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
      root.position.set(Math.sin(place.angle) * place.radius, 0, Math.cos(place.angle) * place.radius);
      root.rotation.y = place.angle + (idx % 2 === 0 ? 0.15 : -0.18);

      const tex = makeGiftTexture(variant);
      const boxMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: variant === "gold-chest" || variant === "rosegold-hex" ? 0.3 : 0.48,
        metalness: variant === "gold-chest" || variant === "rosegold-hex" ? 0.65 : 0.16
      });
      const ribbonColors = {
        "crimson-tower": 0xf0c25b,
        "emerald-round": 0xf0c25b,
        "gold-chest": 0xb81a3e,
        "rosegold-hex": 0xfff3de,
        "sapphire-star": 0xf2cb6c,
        "plaid-holly": 0x9e1634
      };
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: ribbonColors[variant] || 0xf0c25b,
        metalness: 0.58,
        roughness: 0.25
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

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.54, 0.64, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffd278,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      root.add(ring);

      const openedMarker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.1, 0),
        new THREE.MeshBasicMaterial({ color: 0xffde85 })
      );
      openedMarker.position.y = topY + 0.34;
      openedMarker.visible = false;
      root.add(openedMarker);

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
     8. HEAVY 3D SNOWFALL (2,400 FLAKES) & DYNAMIC 3D BURST PARTICLES
     ========================================================================== */
  (() => {
    const count = 2400;
    const pos = new Float32Array(count * 3);
    const param = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = Math.random() * 19;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
      param[i * 3] = 0.65 + Math.random() * 0.95;
      param[i * 3 + 1] = 0.7 + Math.random() * 1.35;
      param[i * 3 + 2] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aParam", new THREE.BufferAttribute(param, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: shaderUniforms.uTime, uSprite: { value: snowflakeSprite } },
      vertexShader: `
        uniform float uTime;
        attribute vec3 aParam;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float speed = aParam.x;
          float ph = aParam.z;
          p.y = mod(p.y - uTime * speed + 19.0, 19.0) - 0.5;
          p.x += sin(uTime * 0.65 + ph) * 0.85;
          p.z += cos(uTime * 0.55 + ph) * 0.85;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (aParam.y * 52.0) / -mv.z;
          gl_Position = projectionMatrix * mv;
          float heightFade = smoothstep(-0.5, 1.0, p.y) * smoothstep(18.5, 15.0, p.y);
          vAlpha = heightFade * 0.78;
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

  const MAX_BURST = 950;
  const burstPool = [];
  const burstPos = new Float32Array(MAX_BURST * 3);
  const burstCol = new Float32Array(MAX_BURST * 3);
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute("position", new THREE.BufferAttribute(burstPos, 3));
  burstGeo.setAttribute("color", new THREE.BufferAttribute(burstCol, 3));
  const burstMat = new THREE.PointsMaterial({
    size: 0.24,
    map: glowSprite,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  scene.add(burstPoints);

  function spawn3DBurst(origin, count, paletteHex, speedScale = 1, upwardBias = 1.6) {
    const tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      if (burstPool.length >= MAX_BURST) burstPool.shift();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.85;
      const spd = (1.4 + Math.random() * 2.8) * speedScale;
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
        decay: 0.6 + Math.random() * 0.45
      });
    }
  }

  function triggerStarSupernova() {
    state.bloomBoost = 0.22;
    spawn3DBurst(new THREE.Vector3(0, 7.82, 0), 140, [0xf5cb6c, 0xffa6c9, 0xffe9b5], 1.1, 0.7);
    for (let s = 0; s < 14; s++) {
      setTimeout(() => {
        const t = s / 14;
        const y = 7.4 - t * 6.0;
        const r = treeRadiusAtY(y) + 0.25;
        const a = t * Math.PI * 6;
        spawn3DBurst(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), 14, [0xf5cb6c, 0xffb3c6], 0.5, 0.3);
      }, s * 45);
    }
  }

  function launch3DFireworks() {
    state.bloomBoost = 0.22;
    [
      new THREE.Vector3(-2.6, 8.6, -1.2),
      new THREE.Vector3(2.8, 8.9, -0.8),
      new THREE.Vector3(0, 9.5, -1.8)
    ].forEach((pt, idx) => {
      setTimeout(() => {
        spawn3DBurst(pt, 120, [0xf5cb6c, 0xff85b3, 0x8ae2ff, 0xfff3d1], 1.35, 0.4);
      }, idx * 240);
    });
  }

  /* ==========================================================================
     9. 2D SCREEN-SPACE HEARTS OVERLAY (FOR "THẢ TIM" BUTTON)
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
     10. LOCK SCREEN, FLYING REINDEER INTRO, RAYCASTING & MODALS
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
    els.lockFeedback.textContent = "Chính xác rồi! Đón xe tuần lộc thắp sáng cây thông ♥";

    // Synchronous audio unlock inside user click handler for iPhone Safari
    sound.playUnlockFanfare();
    sound.unlockAndStartMusic();

    state.dollyActive = true;
    state.dollyProgress = 0;
    state.introActive = true;
    state.introProgress = 0;
    state.treeLitRatio = 0;
    reindeerRig.visible = true;

    setTimeout(() => {
      els.lockScreen.classList.add("unlocked");
    }, 280);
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
    if (entry) entry.openedMarker.visible = true;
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
      showToast("✨ Ngôi sao trên đỉnh cây đã sáng để mở lá thư bí mật!", 4600);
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
      spawn3DBurst(worldPos, 100, [0xf5cb6c, 0xff7aa8, 0xffffff], 0.9, 1.8);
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
      if (!modalEl.classList.contains("open")) modalEl.hidden = true;
    }, 300);
  }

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
        setTimeout(openSecretLetter, 460);
      } else {
        showToast(
          `✨ Mở đủ ${CONFIG.gifts.length} hộp quà quanh cây thông để mở lá thư bí mật trên ngôi sao nhé!`,
          3800
        );
      }
    } else if (hitData.type === "bell") {
      sound.playBellChime();
      const b = bellItems[hitData.index];
      if (b) b.ringPower = 1;
      const wp = new THREE.Vector3();
      hits[0].object.getWorldPosition(wp);
      spawn3DBurst(wp, 34, [0xf5cb6c, 0xfff5d1], 0.55, 0.5);
    } else if (hitData.type === "stocking") {
      sound.playStockingPop();
      const s = stockingItems[hitData.index];
      if (s) s.wigglePower = 1;
      const wp = new THREE.Vector3();
      hits[0].object.getWorldPosition(wp);
      spawn3DBurst(wp, 30, [0xff8fb3, 0xf5cb6c], 0.5, 0.5);
      showToast(CONFIG.stockingNotes[hitData.index % CONFIG.stockingNotes.length], 4000);
    }
  });

  function bindEvents() {
    els.keypad.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-key]");
      if (btn) handleKeypadDigit(btn.dataset.key);
    });

    els.secretTrigger.addEventListener("click", openSecretLetter);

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
     11. ANIMATION LOOP
     ========================================================================== */
  const clock = new THREE.Clock();
  const tmpColor = new THREE.Color();
  const flightPos = new THREE.Vector3();
  const flightAhead = new THREE.Vector3();

  function updateReindeerFlight(curve, progress, t, spawnTrail) {
    curve.getPointAt(progress, flightPos);
    curve.getPointAt(Math.min(1, progress + 0.015), flightAhead);
    reindeerRig.position.copy(flightPos);
    reindeerRig.lookAt(flightAhead);

    reindeerLegs.forEach((leg) => {
      leg.mesh.rotation.x = Math.sin(t * 10.5 + leg.phase) * 0.58;
    });

    if (spawnTrail && Math.random() < 0.72) {
      spawn3DBurst(flightPos, 3, [0xf5cb6c, 0xffe8ad, 0xff9eb8], 0.28, -0.2);
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    shaderUniforms.uTime.value = t;

    // Gentle living breeze sway on the 3D tree
    treeGroup.rotation.z = Math.sin(t * 0.8) * 0.01;
    treeGroup.rotation.x = Math.cos(t * 0.6) * 0.007;

    // Camera smooth dolly-in right after passcode unlock
    if (state.dollyActive) {
      state.dollyProgress = Math.min(1, state.dollyProgress + dt * 0.55);
      const ease = 1 - Math.pow(1 - state.dollyProgress, 3);
      const targetZ = camera.aspect < 0.72 ? 17.0 : 15.6;
      const targetY = camera.aspect < 0.72 ? 5.25 : 5.1;
      camera.position.z = THREE.MathUtils.lerp(18.2, targetZ, ease);
      camera.position.y = THREE.MathUtils.lerp(5.2, targetY, ease);
      if (state.dollyProgress >= 1) state.dollyActive = false;
    }

    // Reindeer + Sleigh Intro Flight & Progressive Tree Light-up
    if (state.introActive) {
      state.introProgress = Math.min(1, state.introProgress + dt / 4.6);
      updateReindeerFlight(introCurve, state.introProgress, t, true);
      state.treeLitRatio = THREE.MathUtils.clamp((state.introProgress - 0.1) / 0.7, 0, 1);

      if (state.introProgress >= 1) {
        state.introActive = false;
        state.treeLitRatio = 1;
        reindeerRig.visible = false;
        triggerStarSupernova();
      }
    } else if (state.unlocked) {
      state.treeLitRatio = 1;
      if (state.flybyActive) {
        state.flybyProgress = Math.min(1, state.flybyProgress + dt / 6.5);
        updateReindeerFlight(scenicFlybyCurve, state.flybyProgress, t, true);
        if (state.flybyProgress >= 1) {
          state.flybyActive = false;
          reindeerRig.visible = false;
          state.flybyCooldown = 20;
        }
      } else {
        state.flybyCooldown -= dt;
        if (state.flybyCooldown <= 0) {
          state.flybyActive = true;
          state.flybyProgress = 0;
          reindeerRig.visible = true;
        }
      }
    } else {
      // Behind lock screen, keep tree softly glimmering
      state.treeLitRatio = 0.6;
    }

    // Cabin chimney rising smoke puffs
    chimneySmoke.forEach((p) => {
      p.phase = (p.phase + dt * 0.18) % 1;
      p.mesh.position.y = 3.15 + p.phase * 1.9;
      p.mesh.position.x = 0.75 + Math.sin(p.phase * 5 + t) * 0.16;
      p.mesh.scale.setScalar(0.75 + p.phase * 1.1);
      p.mesh.material.opacity = Math.sin(p.phase * Math.PI) * 0.28;
    });

    // Winter fireflies gentle drift
    if (fireflyMesh) {
      const fAttr = fireflyMesh.geometry.attributes.position;
      for (let i = 0; i < fireflyData.length; i++) {
        const d = fireflyData[i];
        fAttr.setXYZ(
          i,
          Math.cos(d.a + t * 0.08 * d.speed) * d.r,
          d.y + Math.sin(t * d.speed + d.phase) * 0.35,
          Math.sin(d.a + t * 0.08 * d.speed) * d.r
        );
      }
      fAttr.needsUpdate = true;
    }

    // Refined Satin-Gold Top Star animation
    starCoreGroup.rotation.y = t * 0.55;
    if (starHaloRing) starHaloRing.rotation.z = t * 0.45;
    if (starMat) {
      starMat.emissiveIntensity = (state.letterUnlocked ? 0.65 : 0.46) + Math.sin(t * 2.5) * 0.08;
    }
    starPointLight.intensity = (state.letterUnlocked ? 2.1 : 1.6) + Math.sin(t * 2.5) * 0.25;

    // Cozy Twinkle for 340 Fairy Lights
    for (let i = 0; i < fairyLights.count; i++) {
      const lit = fairyLights.heights[i] <= state.treeLitRatio ? 1 : 0.15;
      const pulse = (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.8 + fairyLights.phases[i]))) * lit;
      tmpColor.copy(fairyLights.baseColors[i]).multiplyScalar(pulse);
      fairyLights.inst.setColorAt(i, tmpColor);
    }
    if (fairyLights.inst.instanceColor) fairyLights.inst.instanceColor.needsUpdate = true;

    // Bells & Stockings subtle sway
    bellItems.forEach((b) => {
      if (b.ringPower > 0) b.ringPower = Math.max(0, b.ringPower - dt * 1.2);
      const amp = 0.05 + b.ringPower * 0.4;
      const freq = b.ringPower > 0 ? 15 : 2.0;
      b.group.rotation.z = Math.sin(t * freq + b.basePhase) * amp;
    });
    stockingItems.forEach((s) => {
      if (s.wigglePower > 0) s.wigglePower = Math.max(0, s.wigglePower - dt * 1.4);
      const amp = 0.04 + s.wigglePower * 0.34;
      const freq = s.wigglePower > 0 ? 12 : 1.8;
      s.group.rotation.z = Math.sin(t * freq + s.basePhase) * amp;
    });

    // Gift boxes breathing aura & lid-pop animation
    giftEntries.forEach((entry, idx) => {
      entry.ring.material.opacity = 0.18 + 0.14 * Math.sin(t * 2.4 + idx);
      if (entry.openedMarker.visible) entry.openedMarker.rotation.y = t * 1.8 + idx;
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
      p.vy -= 2.7 * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) burstPool.splice(i, 1);
    }
    for (let i = 0; i < MAX_BURST; i++) {
      if (i < burstPool.length) {
        const p = burstPool[i];
        burstPos[i * 3] = p.x;
        burstPos[i * 3 + 1] = p.y;
        burstPos[i * 3 + 2] = p.z;
        burstCol[i * 3] = p.r * p.life * 1.3;
        burstCol[i * 3 + 1] = p.g * p.life * 1.3;
        burstCol[i * 3 + 2] = p.b * p.life * 1.3;
      } else {
        burstPos[i * 3 + 1] = -999;
      }
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.color.needsUpdate = true;

    // Gentle anti-glare bloom strength
    if (bloomPass) {
      if (state.bloomBoost > 0) state.bloomBoost = Math.max(0, state.bloomBoost - dt * 0.65);
      bloomPass.strength = 0.26 + state.bloomBoost;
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
