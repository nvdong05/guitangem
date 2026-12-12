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
    morphValue: 0.24,
    morphActive: false,
    morphProgress: 0,
    introActive: false,
    introProgress: 0,
    flybyCooldown: 20,
    flybyActive: false,
    flybyProgress: 0,
    starRippleTime: -10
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
     2. PROCEDURAL TEXTURES FOR SPRITES, MOON & LUXURY GIFT WRAPS
     ========================================================================== */
  function makeGlowSpriteTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.22, "rgba(255,248,224,0.88)");
    g.addColorStop(0.55, "rgba(255,214,142,0.28)");
    g.addColorStop(1, "rgba(255,214,142,0)");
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

    ctx.strokeStyle = "rgba(255,255,255,0.92)";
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

    // Draw clean crescent first on isolated layer, then soft aura underneath
    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 56, 0, Math.PI * 2);
    ctx.fillStyle = "#fff4d4";
    ctx.fill();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(152, 114, 49, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    const aura = ctx.createRadialGradient(112, 134, 16, 120, 130, 120);
    aura.addColorStop(0, "rgba(255, 240, 195, 0.28)");
    aura.addColorStop(1, "rgba(255, 240, 195, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, 256, 256);
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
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
      ctx.fillStyle = "rgba(255, 218, 130, 0.28)";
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
      ctx.fillStyle = "#0b5c42";
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = "#063b29";
        ctx.fillRect(x, 0, 14, 256);
        ctx.fillStyle = "rgba(255, 216, 130, 0.45)";
        ctx.fillRect(x + 15, 0, 2, 256);
      }
    } else if (variant === "gold-chest") {
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#d49b3b");
      grad.addColorStop(0.5, "#f2cf7c");
      grad.addColorStop(1, "#b4781c");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(255, 250, 224, 0.34)";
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
      grad.addColorStop(0.5, "#f4bcc6");
      grad.addColorStop(1, "#b55a70");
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
      ctx.fillStyle = "#163873";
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
      ctx.fillStyle = "rgba(166, 24, 52, 0.48)";
      for (let i = 0; i < 256; i += 64) {
        ctx.fillRect(i, 0, 26, 256);
        ctx.fillRect(0, i, 256, 26);
      }
      ctx.fillStyle = "rgba(18, 96, 66, 0.42)";
      for (let i = 32; i < 256; i += 64) {
        ctx.fillRect(i, 0, 14, 256);
        ctx.fillRect(0, i, 256, 14);
      }
      ctx.fillStyle = "rgba(214, 166, 62, 0.58)";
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

  /* ==========================================================================
     3. 3D WEBGL SCENE, MIDNIGHT ATMOSPHERE & TUNED CINEMATIC BLOOM
     ========================================================================== */
  const renderer = new THREE.WebGLRenderer({
    canvas: els.sceneCanvas,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040917);
  scene.fog = new THREE.FogExp2(0x040917, 0.016);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ("environmentIntensity" in scene) {
    scene.environmentIntensity = 0.55;
  }

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 180);
  camera.position.set(0, 5.2, 18.0);

  const controls = new OrbitControls(camera, els.sceneCanvas);
  controls.target.set(0, 4.25, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.minDistance = 7.4;
  controls.maxDistance = 21.5;
  controls.minPolarAngle = 0.34;
  controls.maxPolarAngle = 1.48;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.42;

  // Tuned Cinematic Bloom: dreamy micro-spark halos without whitewash
  let composer = null;
  let bloomPass = null;
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.56,
      0.6,
      0.46
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch (err) {
    composer = null;
  }

  // Lighting for PBR crystal ornaments & luxury gift boxes
  scene.add(new THREE.HemisphereLight(0x8bb0f2, 0x070d20, 0.42));
  const rimDir = new THREE.DirectionalLight(0xffe2b5, 0.85);
  rimDir.position.set(6, 12, 8);
  scene.add(rimDir);

  const treeWarmLow = new THREE.PointLight(0xffbe64, 2.6, 10, 1.7);
  treeWarmLow.position.set(0, 1.8, 0);
  scene.add(treeWarmLow);

  const treeWarmMid = new THREE.PointLight(0xffd47a, 2.2, 9.5, 1.7);
  treeWarmMid.position.set(0, 4.7, 0);
  scene.add(treeWarmMid);

  const starPointLight = new THREE.PointLight(0xffe49e, 2.4, 9, 1.6);
  starPointLight.position.set(0, 7.9, 0);
  scene.add(starPointLight);

  const glowSprite = makeGlowSpriteTexture();
  const snowflakeSprite = makeSnowflakeSpriteTexture();
  const shaderUniforms = {
    uTime: { value: 0 },
    uMorph: { value: state.morphValue },
    uRippleTime: { value: -10.0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
  };

  /* ==========================================================================
     4. ETHEREAL MIDNIGHT COSMOS, GALAXY-RIPPLE SNOW FLOOR & MISTY PARTICLE FOREST
     ========================================================================== */
  // 1. 2,000 Twinkling Cosmos Stars
  (() => {
    const count = 2000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r = 34 + Math.random() * 55;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.94 + 0.02);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) - 1.5;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      phase[i] = Math.random() * Math.PI * 2;

      const pick = Math.random();
      if (pick < 0.45) c.setHex(0xffffff);
      else if (pick < 0.78) c.setHex(0xffe3a8);
      else c.setHex(0xa8d8ff);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: shaderUniforms.uTime, uPixelRatio: shaderUniforms.uPixelRatio },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aColor;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (18.0 + 12.0 * sin(uTime * 1.8 + aPhase)) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = 0.45 + 0.55 * sin(uTime * 2.1 + aPhase);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float a = exp(-d * d * 4.5);
          gl_FragColor = vec4(vColor, a * vAlpha * 0.85);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  // 2. Crescent Moon + Soft Translucent Aurora Sky Curtain
  (() => {
    const moonPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 6.8),
      new THREE.MeshBasicMaterial({
        map: makeMoonTexture(),
        transparent: true,
        depthWrite: false,
        fog: false
      })
    );
    moonPlane.position.set(-11.5, 13.5, -24);
    moonPlane.lookAt(0, 6, 0);
    scene.add(moonPlane);

    const auroraGeo = new THREE.PlaneGeometry(56, 11, 56, 10);
    const aPos = auroraGeo.attributes.position;
    for (let i = 0; i < aPos.count; i++) {
      const x = aPos.getX(i);
      aPos.setZ(i, -Math.pow(x * 0.08, 2));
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
          p.y += sin(p.x * 0.16 + uTime * 0.42) * 0.7;
          p.z += cos(p.x * 0.14 + uTime * 0.35) * 0.9;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float wave = 0.5 + 0.5 * sin(vUv.x * 11.0 + uTime * 0.5);
          float vert = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          float horiz = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
          vec3 col = mix(vec3(0.14, 0.62, 0.58), vec3(0.55, 0.35, 0.72), wave);
          gl_FragColor = vec4(col, vert * horiz * 0.24);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    const aurora = new THREE.Mesh(auroraGeo, auroraMat);
    aurora.position.set(0, 14.8, -24);
    scene.add(aurora);
  })();

  // 3. Seamless Midnight Ground Disc (melts cleanly into cosmos) + 6,000 Galaxy-Ripple Snow Floor Particles
  (() => {
    const discMat = new THREE.MeshBasicMaterial({
      map: glowSprite,
      color: 0x0a1633,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(19, 64), discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = -0.02;
    scene.add(disc);

    const count = 6000;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const size = new Float32Array(count);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const r = 0.4 + Math.pow(Math.random(), 0.72) * 17.5;
      const ringAngle = r * 1.45 + Math.random() * Math.PI * 2;
      const ripple = Math.sin(r * 2.2) * 0.04;
      pos[i * 3] = Math.cos(ringAngle) * r;
      pos[i * 3 + 1] = 0.03 + Math.random() * 0.09 + ripple;
      pos[i * 3 + 2] = Math.sin(ringAngle) * r;
      phase[i] = Math.random() * Math.PI * 2;
      size[i] = 10.0 + Math.random() * 14.0;

      if (r < 4.2 && Math.random() < 0.65) {
        c.setHex(0xffd782);
      } else if (Math.random() < 0.45) {
        c.setHex(0xa8e2ff);
      } else {
        c.setHex(0xffffff);
      }
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: shaderUniforms.uTime, uPixelRatio: shaderUniforms.uPixelRatio },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aColor;
        attribute float aPhase;
        attribute float aSize;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float r = length(p.xz);
          float angle = atan(p.z, p.x) + uTime * (0.045 / (1.0 + r * 0.25));
          p.x = cos(angle) * r;
          p.z = sin(angle) * r;
          p.y += sin(r * 1.4 - uTime * 1.2 + aPhase) * 0.035;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          float distFade = smoothstep(18.0, 5.0, r);
          vColor = aColor;
          vAlpha = distFade * (0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.2 + aPhase)));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 7.5);
          float halo = exp(-d * d * 2.0) * 0.38;
          gl_FragColor = vec4(vColor * 1.2, (core + halo) * vAlpha * 0.85);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  // 4. Ethereal Distant Starlight Pine Forest (3,800 Soft Misty Horizon Tree Particles)
  (() => {
    const trees = 14;
    const perTree = 270;
    const count = trees * perTree;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const c = new THREE.Color();

    let ptr = 0;
    for (let t = 0; t < trees; t++) {
      const ang = (Math.PI * 2 * t) / trees + (t % 2 === 0 ? 0.14 : -0.1);
      const rad = 11.2 + (t % 4) * 1.65;
      const cx = Math.sin(ang) * rad;
      const cz = Math.cos(ang) * rad;
      const hMax = 3.2 + (t % 3) * 1.05;
      const rMax = 1.05 + (t % 3) * 0.25;

      for (let i = 0; i < perTree; i++) {
        const f = Math.random();
        const y = 0.15 + f * hMax;
        const r = rMax * Math.pow(1 - f, 0.85) * (0.4 + Math.random() * 0.65);
        const a = Math.random() * Math.PI * 2;
        pos[ptr * 3] = cx + Math.cos(a) * r;
        pos[ptr * 3 + 1] = y;
        pos[ptr * 3 + 2] = cz + Math.sin(a) * r;
        phase[ptr] = Math.random() * Math.PI * 2;

        if (f > 0.72 || Math.random() > 0.78) {
          c.setHex(0x9be0e8);
        } else {
          c.setHSL(0.45, 0.65, 0.28 + f * 0.18);
        }
        col[ptr * 3] = c.r;
        col[ptr * 3 + 1] = c.g;
        col[ptr * 3 + 2] = c.b;
        ptr++;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: shaderUniforms.uTime, uPixelRatio: shaderUniforms.uPixelRatio },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        attribute vec3 aColor;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (18.0 + 8.0 * sin(uTime * 1.8 + aPhase)) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = 0.28 + 0.34 * sin(uTime * 2.0 + aPhase);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float a = exp(-d * d * 2.8);
          gl_FragColor = vec4(vColor * 1.1, a * vAlpha * 1.35);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  /* ==========================================================================
     5. HERO 3D PARTICLE CHRISTMAS TREE (18,000 FRACTAL BOUGHS + DUAL RIBBONS + CRYSTAL JEWELS)
     ========================================================================== */
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  function treeRadiusAtY(y) {
    const t = THREE.MathUtils.clamp((y - 0.95) / 6.75, 0, 1);
    const tierWave = 1 + 0.08 * Math.sin(t * Math.PI * 11);
    return Math.max(0.08, 2.48 * Math.pow(1 - t, 0.88) * tierWave);
  }

  // Subtle glowing inner core column so the tree center has rich emerald depth
  (() => {
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.28, 1.35, 14),
      new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.9 })
    );
    core.position.y = 0.68;
    treeGroup.add(core);
  })();

  // A. 18,000 Fractal Branching Pine-Bough Particles with Chaos->Tree Morph & Wave Ripple
  (() => {
    const count = 18000;
    const targetPos = new Float32Array(count * 3);
    const chaosPos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const bright = new Float32Array(count);
    const c = new THREE.Color();

    const whorls = 13;
    for (let i = 0; i < count; i++) {
      // Distribute along 13 organic spruce whorls + branching needles
      const wIdx = i % whorls;
      const wFrac = wIdx / (whorls - 1);
      const whorlBaseY = 1.02 + wFrac * 6.45 + (Math.random() - 0.5) * 0.42;
      const maxBranchLen = 2.48 * Math.pow(1 - wFrac * 0.92, 0.86);
      const branchesInWhorl = Math.max(4, Math.round(11 - wFrac * 6));
      const bIdx = Math.floor(Math.random() * branchesInWhorl);
      const bAngle = (bIdx / branchesInWhorl) * Math.PI * 2 + wIdx * 0.52;

      // Distance along branch (0 = trunk, 1 = tip)
      const u = Math.pow(Math.random(), 0.72);
      const spread = (1 - u * 0.35) * (0.28 + (1 - wFrac) * 0.22);
      const subAngle = bAngle + (Math.random() - 0.5) * spread * 1.75;
      const r = u * maxBranchLen * (0.85 + Math.random() * 0.28);
      // Natural spruce bough droop toward tip + fluffy vertical needle volume
      const droop = -Math.pow(u, 1.55) * (0.36 * (1 - wFrac * 0.65));
      const needleThick = (Math.random() - 0.5) * (0.24 * (1 - u * 0.45));
      const y = THREE.MathUtils.clamp(whorlBaseY + droop + needleThick, 0.95, 7.72);

      const tx = Math.cos(subAngle) * r;
      const tz = Math.sin(subAngle) * r;

      targetPos[i * 3] = tx;
      targetPos[i * 3 + 1] = y;
      targetPos[i * 3 + 2] = tz;

      // Chaos sphere / galaxy starting cloud around the tree
      const cr = 2.6 + Math.random() * 5.8;
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(Math.random() * 2 - 1);
      chaosPos[i * 3] = cr * Math.sin(cPhi) * Math.cos(cTheta);
      chaosPos[i * 3 + 1] = 4.2 + cr * Math.cos(cPhi) * 0.72;
      chaosPos[i * 3 + 2] = cr * Math.sin(cPhi) * Math.sin(cTheta);

      phase[i] = Math.random() * Math.PI * 2;

      const roll = Math.random();
      if (roll < 0.62) {
        // Deep Jewel Evergreen -> Frosted Pine-Teal tips (NO plastic neon green!)
        const hue = THREE.MathUtils.lerp(0.41, 0.49, u);
        const sat = THREE.MathUtils.lerp(0.78, 0.52, u * 0.7);
        const lit = THREE.MathUtils.lerp(0.22, 0.56, Math.pow(u, 1.35));
        c.setHSL(hue, sat, lit);
        size[i] = 16.0 + Math.random() * 14.0;
        bright[i] = 0.92 + u * 0.22;
      } else if (roll < 0.84) {
        // Warm Champagne-Gold & Rose-Gold Micro-Sparks
        const spk = Math.random();
        if (spk < 0.62) c.setHex(0xffe194);
        else if (spk < 0.85) c.setHex(0xffb56b);
        else c.setHex(0xffa8c8);
        size[i] = 18.0 + Math.random() * 18.0;
        bright[i] = 1.55;
      } else {
        // Frosted Ice-Diamond Snow Dust on outer boughs
        c.setHex(0xdcf3ff);
        size[i] = 14.0 + Math.random() * 12.0;
        bright[i] = 1.25;
      }

      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(targetPos, 3));
    geo.setAttribute("aChaosPos", new THREE.BufferAttribute(chaosPos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geo.setAttribute("aBright", new THREE.BufferAttribute(bright, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uMorph: shaderUniforms.uMorph,
        uRippleTime: shaderUniforms.uRippleTime,
        uPixelRatio: shaderUniforms.uPixelRatio
      },
      vertexShader: `
        uniform float uTime;
        uniform float uMorph;
        uniform float uRippleTime;
        uniform float uPixelRatio;
        attribute vec3 aChaosPos;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        attribute float aBright;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vBright;

        void main() {
          float m = smoothstep(0.0, 1.0, uMorph);
          vec3 p = mix(aChaosPos, position, m);

          // Gentle swirling twist during Chaos->Tree assembly
          float swirl = (1.0 - m) * 3.4;
          float cs = cos(swirl);
          float sn = sin(swirl);
          p.xz = mat2(cs, -sn, sn, cs) * p.xz;

          // Subtle organic winter breeze sway
          float sway = max(0.0, p.y - 1.0) * 0.008 * m;
          p.x += sin(uTime * 1.25 + aPhase) * sway;
          p.z += cos(uTime * 1.05 + aPhase) * sway;

          // Starlight ripple wave cascading from apex (y=7.8 -> 1.0)
          float age = uTime - uRippleTime;
          float waveY = 7.9 - age * 4.5;
          float waveBoost = exp(-pow((p.y - waveY) * 1.4, 2.0)) * step(0.0, age) * smoothstep(2.4, 0.0, age);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float twinkle = 0.72 + 0.28 * sin(uTime * 2.6 + aPhase);
          gl_PointSize = aSize * (0.85 + 0.35 * twinkle + waveBoost * 0.5) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;

          vColor = mix(aColor, vec3(1.0, 0.92, 0.7), waveBoost * 0.65);
          vAlpha = 0.65 + 0.35 * twinkle;
          vBright = aBright + waveBoost * 0.9;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        varying float vBright;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 9.5);
          float bokeh = exp(-d * d * 2.2) * 0.45;
          float a = (core + bokeh) * vAlpha;
          gl_FragColor = vec4(vColor * vBright, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    treeGroup.add(new THREE.Points(geo, mat));
  })();

  // B. Dual Sweeping Milky-Way Stardust Spiral Ribbons (4,200 Flowing Particles)
  (() => {
    const count = 4200;
    const phase = new Float32Array(count);
    const offset = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const pos = new Float32Array(count * 3);
    const stream = new Float32Array(count);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const isGold = i < 2800;
      stream[i] = isGold ? 1.0 : -1.0;
      phase[i] = Math.random();
      offset[i * 3] = (Math.random() - 0.5) * 0.32;
      offset[i * 3 + 1] = (Math.random() - 0.5) * 0.18;
      offset[i * 3 + 2] = 11.0 + Math.random() * 14.0;

      if (isGold) {
        c.setHex(Math.random() > 0.35 ? 0xffe296 : 0xffbe64);
      } else {
        c.setHex(Math.random() > 0.4 ? 0xdcf6ff : 0xffffff);
      }
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geo.setAttribute("aOffset", new THREE.BufferAttribute(offset, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aStream", new THREE.BufferAttribute(stream, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uMorph: shaderUniforms.uMorph,
        uPixelRatio: shaderUniforms.uPixelRatio
      },
      vertexShader: `
        uniform float uTime;
        uniform float uMorph;
        uniform float uPixelRatio;
        attribute float aPhase;
        attribute vec3 aOffset;
        attribute vec3 aColor;
        attribute float aStream;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float t = fract(aPhase + uTime * (aStream > 0.0 ? 0.026 : 0.021));
          float y = 1.0 + t * 6.75;
          float m = smoothstep(0.0, 1.0, uMorph);
          float baseR = mix(4.5, max(0.14, 2.55 * pow(1.0 - t, 0.87)) + 0.16, m) + aOffset.x;
          float angle = t * (aStream > 0.0 ? 30.0 : -24.0) + uTime * 0.22 * aStream + (aStream < 0.0 ? 1.5 : 0.0);
          vec3 p = vec3(cos(angle) * baseR, y + aOffset.y, sin(angle) * baseR);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aOffset.z * (0.75 + 0.35 * sin(uTime * 4.0 + aPhase * 30.0)) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = sin(t * 3.14159) * (0.55 + 0.45 * sin(uTime * 4.5 + aPhase * 40.0));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 8.5);
          float halo = exp(-d * d * 2.2) * 0.42;
          gl_FragColor = vec4(vColor * 1.55, (core + halo) * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    treeGroup.add(new THREE.Points(geo, mat));
  })();

  // C. Precious Jewel-Like 3D Ornaments (72 Glossy Baubles, 14 Crystal Snowflakes, 10 Gold Bells, 6 Mini Stockings)
  const interactiveMeshes = [];
  const bellItems = [];
  const stockingItems = [];

  (() => {
    const baubleGeo = new THREE.SphereGeometry(0.105, 18, 18);
    const capGeo = new THREE.CylinderGeometry(0.026, 0.032, 0.038, 10);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf4cc6e, metalness: 0.92, roughness: 0.14 });
    const mats = [
      new THREE.MeshPhysicalMaterial({ color: 0xd11f48, metalness: 0.78, roughness: 0.1, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0xf0c258, metalness: 0.9, roughness: 0.1, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0xe883a8, metalness: 0.82, roughness: 0.12, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0xfff5e6, metalness: 0.65, roughness: 0.1, clearcoat: 1.0 }),
      new THREE.MeshPhysicalMaterial({ color: 0x2c74cc, metalness: 0.8, roughness: 0.12, clearcoat: 1.0 })
    ];

    for (let i = 0; i < 72; i++) {
      const frac = i / 72;
      const y = 1.2 + frac * 6.0;
      const r = treeRadiusAtY(y) * (0.86 + (i % 2) * 0.1);
      const theta = i * 2.39996 + 0.4;
      const g = new THREE.Group();
      const sc = 0.78 + (1 - frac) * 0.36;
      const ball = new THREE.Mesh(baubleGeo, mats[i % mats.length]);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.105;
      g.add(ball, cap);
      g.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      g.scale.setScalar(sc);
      treeGroup.add(g);
    }

    // 14 Delicate 3D Glowing Crystal Snowflakes
    const flakeGeo = new THREE.OctahedronGeometry(0.088, 0);
    const flakeMat = new THREE.MeshStandardMaterial({
      color: 0xe2f6ff,
      emissive: 0x7bd0ff,
      emissiveIntensity: 0.75,
      metalness: 0.85,
      roughness: 0.12
    });
    for (let i = 0; i < 14; i++) {
      const y = 1.5 + (i / 14) * 5.4;
      const r = treeRadiusAtY(y) + 0.1;
      const a = i * 2.65 + 0.3;
      const fGroup = new THREE.Group();
      const m1 = new THREE.Mesh(flakeGeo, flakeMat);
      m1.scale.set(1.2, 1.2, 0.25);
      const m2 = m1.clone();
      m2.rotation.z = Math.PI / 4;
      fGroup.add(m1, m2);
      fGroup.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      fGroup.rotation.y = -a;
      treeGroup.add(fGroup);
    }

    // 10 Delicate Metallic Gold Bells (Clickable)
    const bellPts = [
      new THREE.Vector2(0.01, 0.16),
      new THREE.Vector2(0.055, 0.13),
      new THREE.Vector2(0.08, 0.04),
      new THREE.Vector2(0.125, -0.07),
      new THREE.Vector2(0.145, -0.095),
      new THREE.Vector2(0.105, -0.095)
    ];
    const bellGeo = new THREE.LatheGeometry(bellPts, 20);
    const bellMat = new THREE.MeshStandardMaterial({
      color: 0xf7cf6d,
      metalness: 0.94,
      roughness: 0.14,
      emissive: 0x804b08,
      emissiveIntensity: 0.35
    });
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xc91e42, roughness: 0.38 });

    for (let i = 0; i < 10; i++) {
      const y = 1.6 + (i / 10) * 4.6;
      const r = treeRadiusAtY(y) + 0.08;
      const a = i * 2.15 + 0.2;
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(bellGeo, bellMat);
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), bellMat);
      clapper.position.y = -0.095;
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.015, 8, 14), bowMat);
      bow.position.y = 0.18;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData = { type: "bell", index: i };
      interactiveMeshes.push(hit);

      g.add(mesh, clapper, bow, hit);
      g.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      treeGroup.add(g);
      bellItems.push({ group: g, basePhase: i * 0.7, ringPower: 0 });
    }

    // 6 Delicate Mini Velvet Stockings (Clickable)
    const sockLegGeo = new THREE.CylinderGeometry(0.06, 0.056, 0.2, 12);
    const sockToeGeo = new THREE.CapsuleGeometry(0.055, 0.072, 6, 10);
    const cuffGeo = new THREE.TorusGeometry(0.062, 0.025, 8, 16);
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xfff3e2, roughness: 0.75 });
    const sockColors = [0xc91e42, 0x167854, 0xd48e24];

    for (let i = 0; i < 6; i++) {
      const y = 1.85 + (i / 6) * 4.2;
      const r = treeRadiusAtY(y) + 0.09;
      const a = i * 2.45 + 1.1;
      const g = new THREE.Group();
      const sMat = new THREE.MeshStandardMaterial({ color: sockColors[i % sockColors.length], roughness: 0.65 });
      const leg = new THREE.Mesh(sockLegGeo, sMat);
      const toe = new THREE.Mesh(sockToeGeo, sMat);
      toe.rotation.z = Math.PI / 2;
      toe.position.set(0.05, -0.085, 0);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.1;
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

  // D. Crisp Cross-Flared Diamond-Gold Star Topper (Iconic Diffraction Spikes, ZERO White Blob!)
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 7.92, 0);
  treeGroup.add(starGroup);

  const starCoreGroup = new THREE.Group();
  let starMat = null;
  let crossFlareMat = null;
  (() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.42 : 0.17;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = -Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 2
    });
    starGeo.center();
    starMat = new THREE.MeshStandardMaterial({
      color: 0xffd778,
      metalness: 0.9,
      roughness: 0.14,
      emissive: 0xe39e24,
      emissiveIntensity: 0.65
    });
    const mainStar = new THREE.Mesh(starGeo, starMat);
    const crossStar = mainStar.clone();
    crossStar.rotation.y = Math.PI / 2;
    starCoreGroup.add(mainStar, crossStar);
    starGroup.add(starCoreGroup);

    // Custom GLSL Cross-Flare Starlight Ray Billboard (slender diffraction spikes!)
    crossFlareMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uUnlocked: { value: 0.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvPosition = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mvPosition.xy += position.xy;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uUnlocked;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          if (d > 1.0) discard;

          // Razor-sharp 4-point primary spikes + delicate diagonal secondary spikes
          float hSpike = exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 2.6);
          float vSpike = exp(-abs(p.x) * 26.0) * exp(-abs(p.y) * 2.6);
          vec2 dp = vec2(p.x + p.y, p.x - p.y) * 0.7071;
          float d1 = exp(-abs(dp.y) * 38.0) * exp(-abs(dp.x) * 4.5);
          float d2 = exp(-abs(dp.x) * 38.0) * exp(-abs(dp.y) * 4.5);
          float core = exp(-d * d * 18.0) * 0.85;
          float softAura = exp(-d * d * 4.5) * 0.22;

          float shimmer = 0.88 + 0.14 * sin(uTime * 3.0);
          float boost = 1.0 + uUnlocked * 0.35;
          float intensity = (hSpike + vSpike + (d1 + d2) * 0.55 + core + softAura) * shimmer * boost;
          vec3 col = mix(vec3(1.0, 0.84, 0.45), vec3(1.0, 0.98, 0.92), clamp(core + hSpike + vSpike, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.35, clamp(intensity, 0.0, 1.0));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const flarePlane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), crossFlareMat);
    starGroup.add(flarePlane);

    const starHit = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    starHit.userData = { type: "star" };
    interactiveMeshes.push(starHit);
    starGroup.add(starHit);
  })();

  /* ==========================================================================
     6. ETHEREAL STARLIGHT-PARTICLE FLYING REINDEER & SLEIGH INTRO (1,450+ PARTICLES)
     ========================================================================== */
  const reindeerRig = new THREE.Group();
  let reindeerPoints = null;
  let reindeerLegMeta = null; // per-particle leg swing group info

  function buildStarlightReindeerSleigh() {
    const pts = [];
    const cols = [];
    const legGroup = []; // 0 = static/body, 1..8 = specific deer leg phase
    const basePts = [];
    const c = new THREE.Color();

    function pushParticle(x, y, z, hex, lg = 0) {
      pts.push(x, y, z);
      basePts.push(x, y, z);
      legGroup.push(lg);
      c.setHex(hex);
      cols.push(c.r, c.g, c.b);
    }

    // 1. Curved Santa's Sleigh particles (~450 points)
    for (let i = 0; i < 450; i++) {
      const u = Math.random();
      if (i < 160) {
        // Two curved gold runners
        const side = i % 2 === 0 ? -0.32 : 0.32;
        const rz = THREE.MathUtils.lerp(-0.65, 0.65, u);
        const ry = u > 0.78 ? Math.pow((u - 0.78) / 0.22, 1.6) * 0.28 : 0.0;
        pushParticle(side, ry, rz, 0xffe084, 0);
      } else {
        // Curved crimson & gold sleigh hull
        const side = (Math.random() - 0.5) * 0.66;
        const rz = THREE.MathUtils.lerp(-0.55, 0.5, u);
        const ry = 0.12 + (u < 0.22 ? 0.36 * (1 - u / 0.22) : Math.random() * 0.26);
        const hex = Math.abs(side) > 0.27 || ry > 0.34 ? 0xffe49c : 0xff7096;
        pushParticle(side, ry, rz, hex, 0);
      }
    }

    // 2. 2 Ethereal Starlight Reindeer (~480 points each)
    function addReindeerParticles(zOffset, isRudolph, legPhaseOffset) {
      // Torso & chest
      for (let i = 0; i < 160; i++) {
        const u = Math.random() * Math.PI * 2;
        const v = (Math.random() - 0.5) * 0.55;
        const x = Math.cos(u) * 0.14;
        const y = 0.34 + Math.sin(u) * 0.14;
        const z = zOffset + v;
        pushParticle(x, y, z, 0xffe6a6, 0);
      }
      // Arched neck, head & snout
      for (let i = 0; i < 110; i++) {
        const f = Math.random();
        const y = 0.38 + f * 0.38;
        const z = zOffset + 0.26 + f * 0.24 + (Math.random() - 0.5) * 0.08;
        const x = (Math.random() - 0.5) * 0.13;
        pushParticle(x, y, z, 0xfff3d4, 0);
      }
      // Rudolph's glowing ruby star-nose cluster
      if (isRudolph) {
        for (let i = 0; i < 36; i++) {
          pushParticle(
            (Math.random() - 0.5) * 0.06,
            0.72 + (Math.random() - 0.5) * 0.06,
            zOffset + 0.56 + (Math.random() - 0.5) * 0.06,
            0xff4f79,
            0
          );
        }
      }
      // Branching golden antlers
      [-1, 1].forEach((side) => {
        for (let i = 0; i < 45; i++) {
          const f = Math.random();
          const x = side * (0.06 + f * 0.18 + (Math.random() - 0.5) * 0.04);
          const y = 0.8 + f * 0.34;
          const z = zOffset + 0.32 - f * 0.1 + (Math.random() - 0.5) * 0.06;
          pushParticle(x, y, z, 0xffd778, 0);
        }
      });
      // 4 Articulated galloping legs
      const legs = [
        [-0.08, 0.24, zOffset + 0.18, 1 + legPhaseOffset],
        [0.08, 0.24, zOffset + 0.18, 2 + legPhaseOffset],
        [-0.08, 0.24, zOffset - 0.18, 3 + legPhaseOffset],
        [0.08, 0.24, zOffset - 0.18, 4 + legPhaseOffset]
      ];
      legs.forEach(([lx, ly, lz, lId]) => {
        for (let i = 0; i < 30; i++) {
          const f = Math.random();
          pushParticle(
            lx + (Math.random() - 0.5) * 0.03,
            ly - f * 0.3,
            lz + (Math.random() - 0.5) * 0.03,
            0xffe7aa,
            lId
          );
        }
      });
    }

    addReindeerParticles(1.35, false, 0);
    addReindeerParticles(2.42, true, 4);

    // 3. Golden Reins
    [-0.2, 0.2].forEach((rx) => {
      for (let i = 0; i < 45; i++) {
        const f = i / 45;
        pushParticle(rx * (1 - f * 0.65), 0.38 + f * 0.24, 0.45 + f * 2.3, 0xffd97d, 0);
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(cols), 3));
    reindeerLegMeta = { basePts, legGroup, count: pts.length / 3 };

    const mat = new THREE.PointsMaterial({
      size: 0.16,
      map: glowSprite,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    reindeerPoints = new THREE.Points(geo, mat);
    reindeerRig.add(reindeerPoints);
    reindeerRig.scale.setScalar(0.95);
    reindeerRig.visible = false;
    scene.add(reindeerRig);
  }

  buildStarlightReindeerSleigh();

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
     7. 6 DISTINCT LUXURY CLEARCOAT 3D GIFT BOXES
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
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16784b, roughness: 0.4 });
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
      const boxMat = new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: variant === "gold-chest" || variant === "rosegold-hex" ? 0.2 : 0.32,
        metalness: variant === "gold-chest" || variant === "rosegold-hex" ? 0.68 : 0.18,
        clearcoat: 0.85,
        clearcoatRoughness: 0.18
      });
      const ribbonColors = {
        "crimson-tower": 0xf7cf6d,
        "emerald-round": 0xf7cf6d,
        "gold-chest": 0xc21d42,
        "rosegold-hex": 0xfff5e4,
        "sapphire-star": 0xf7d67e,
        "plaid-holly": 0xa81838
      };
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: ribbonColors[variant] || 0xf7cf6d,
        metalness: 0.72,
        roughness: 0.18,
        emissive: 0x3b2204,
        emissiveIntensity: 0.25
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
        new THREE.RingGeometry(0.54, 0.65, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffd77d,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      root.add(ring);

      const openedMarker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.1, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe494 })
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
     8. HEAVY 3D SNOWFALL (2,600 FLAKES) & DYNAMIC 3D BURST PARTICLES
     ========================================================================== */
  (() => {
    const count = 2600;
    const pos = new Float32Array(count * 3);
    const param = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = Math.random() * 19;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 34;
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
        uSprite: { value: snowflakeSprite },
        uPixelRatio: shaderUniforms.uPixelRatio
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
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
          gl_PointSize = (aParam.y * 50.0) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          float heightFade = smoothstep(-0.5, 1.0, p.y) * smoothstep(18.5, 15.0, p.y);
          vAlpha = heightFade * 0.76;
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

  const MAX_BURST = 980;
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

  function triggerStarRipple() {
    state.starRippleTime = clock.elapsedTime;
    state.bloomBoost = 0.18;
    spawn3DBurst(new THREE.Vector3(0, 7.92, 0), 120, [0xffe084, 0xd8f4ff, 0xffa6c9], 1.0, 0.6);
  }

  function launch3DFireworks() {
    state.bloomBoost = 0.22;
    [
      new THREE.Vector3(-2.6, 8.6, -1.2),
      new THREE.Vector3(2.8, 8.9, -0.8),
      new THREE.Vector3(0, 9.5, -1.8)
    ].forEach((pt, idx) => {
      setTimeout(() => {
        spawn3DBurst(pt, 120, [0xffe084, 0xff85b3, 0x8ae2ff, 0xfff3d1], 1.35, 0.4);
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

    shaderUniforms.uPixelRatio.value = dpr;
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
     10. LOCK SCREEN, INTRO CHOREOGRAPHY, RAYCASTING & MODALS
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

    sound.playUnlockFanfare();
    sound.unlockAndStartMusic();

    state.dollyActive = true;
    state.dollyProgress = 0;
    state.morphActive = true;
    state.morphProgress = 0;
    state.introActive = true;
    state.introProgress = 0;
    reindeerRig.visible = true;

    setTimeout(() => {
      els.lockScreen.classList.add("unlocked");
    }, 260);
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
      if (crossFlareMat) crossFlareMat.uniforms.uUnlocked.value = 1.0;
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
      spawn3DBurst(worldPos, 110, [0xffe084, 0xff7aa8, 0xdcf4ff], 0.9, 1.8);
      setTimeout(() => openGiftModal(idx), 420);
    } else {
      openGiftModal(idx);
    }
  }

  function openSecretLetter() {
    sound.playStarSupernova();
    triggerStarRipple();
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
      triggerStarRipple();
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
      spawn3DBurst(wp, 34, [0xffe084, 0xfff5d1], 0.55, 0.5);
    } else if (hitData.type === "stocking") {
      sound.playStockingPop();
      const s = stockingItems[hitData.index];
      if (s) s.wigglePower = 1;
      const wp = new THREE.Vector3();
      hits[0].object.getWorldPosition(wp);
      spawn3DBurst(wp, 30, [0xff8fb3, 0xffe084], 0.5, 0.5);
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
  const flightPos = new THREE.Vector3();
  const flightAhead = new THREE.Vector3();

  function updateStarlightReindeerFlight(curve, progress, t, spawnTrail) {
    curve.getPointAt(progress, flightPos);
    curve.getPointAt(Math.min(1, progress + 0.015), flightAhead);
    reindeerRig.position.copy(flightPos);
    reindeerRig.lookAt(flightAhead);

    if (reindeerPoints && reindeerLegMeta) {
      const posAttr = reindeerPoints.geometry.attributes.position;
      const { basePts, legGroup, count } = reindeerLegMeta;
      for (let i = 0; i < count; i++) {
        const lg = legGroup[i];
        const bx = basePts[i * 3];
        const by = basePts[i * 3 + 1];
        const bz = basePts[i * 3 + 2];
        if (lg === 0) {
          posAttr.setXYZ(i, bx, by, bz);
        } else {
          const swing = Math.sin(t * 10.5 + lg * 1.1) * 0.12;
          posAttr.setXYZ(i, bx, by + Math.abs(swing) * 0.25, bz + swing);
        }
      }
      posAttr.needsUpdate = true;
    }

    if (spawnTrail && Math.random() < 0.78) {
      spawn3DBurst(flightPos, 4, [0xffe084, 0xd8f4ff, 0xff9eb8], 0.32, -0.2);
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    shaderUniforms.uTime.value = t;
    shaderUniforms.uRippleTime.value = state.starRippleTime;

    // Gentle breeze sway on the tree
    treeGroup.rotation.z = Math.sin(t * 0.8) * 0.008;
    treeGroup.rotation.x = Math.cos(t * 0.6) * 0.005;

    // Smooth camera dolly-in after passcode unlock
    if (state.dollyActive) {
      state.dollyProgress = Math.min(1, state.dollyProgress + dt * 0.55);
      const ease = 1 - Math.pow(1 - state.dollyProgress, 3);
      const targetZ = camera.aspect < 0.72 ? 17.4 : 16.3;
      const targetY = camera.aspect < 0.72 ? 5.15 : 5.05;
      camera.position.z = THREE.MathUtils.lerp(18.0, targetZ, ease);
      camera.position.y = THREE.MathUtils.lerp(5.2, targetY, ease);
      if (state.dollyProgress >= 1) state.dollyActive = false;
    }

    // Chaos -> Tree Particle Assembly Morph
    if (state.morphActive) {
      state.morphProgress = Math.min(1, state.morphProgress + dt / 4.2);
      const eased = 1 - Math.pow(1 - state.morphProgress, 3);
      state.morphValue = 0.24 + eased * 0.76;
      shaderUniforms.uMorph.value = state.morphValue;
      if (state.morphProgress >= 1) {
        state.morphActive = false;
        state.morphValue = 1.0;
        shaderUniforms.uMorph.value = 1.0;
      }
    }

    // Starlight Reindeer & Sleigh Intro + Scenic Moonlit Flybys
    if (state.introActive) {
      state.introProgress = Math.min(1, state.introProgress + dt / 4.5);
      updateStarlightReindeerFlight(introCurve, state.introProgress, t, true);
      if (state.introProgress >= 1) {
        state.introActive = false;
        reindeerRig.visible = false;
        triggerStarRipple();
      }
    } else if (state.unlocked) {
      if (state.flybyActive) {
        state.flybyProgress = Math.min(1, state.flybyProgress + dt / 6.5);
        updateStarlightReindeerFlight(scenicFlybyCurve, state.flybyProgress, t, true);
        if (state.flybyProgress >= 1) {
          state.flybyActive = false;
          reindeerRig.visible = false;
          state.flybyCooldown = 22;
        }
      } else {
        state.flybyCooldown -= dt;
        if (state.flybyCooldown <= 0) {
          state.flybyActive = true;
          state.flybyProgress = 0;
          reindeerRig.visible = true;
        }
      }
    }

    // Crisp Star Topper Animation
    starCoreGroup.rotation.y = t * 0.6;
    if (starMat) {
      starMat.emissiveIntensity = (state.letterUnlocked ? 0.9 : 0.65) + Math.sin(t * 2.5) * 0.12;
    }
    starPointLight.intensity = (state.letterUnlocked ? 3.2 : 2.4) + Math.sin(t * 2.5) * 0.35;

    // Bells & Stockings gentle sway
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

    // Gift boxes aura + occasional ambient rising micro-sparks + lid-pop
    giftEntries.forEach((entry, idx) => {
      entry.ring.material.opacity = 0.22 + 0.16 * Math.sin(t * 2.4 + idx);
      if (entry.openedMarker.visible) entry.openedMarker.rotation.y = t * 1.8 + idx;
      if (state.unlocked && !entry.openedMarker.visible && Math.random() < 0.03) {
        const wp = new THREE.Vector3();
        entry.root.getWorldPosition(wp);
        spawn3DBurst(
          new THREE.Vector3(wp.x + (Math.random() - 0.5) * 0.5, 0.7, wp.z + (Math.random() - 0.5) * 0.5),
          1,
          [0xffe084, 0xffa6c9],
          0.18,
          0.45
        );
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
      p.vy -= 2.5 * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) burstPool.splice(i, 1);
    }
    for (let i = 0; i < MAX_BURST; i++) {
      if (i < burstPool.length) {
        const p = burstPool[i];
        burstPos[i * 3] = p.x;
        burstPos[i * 3 + 1] = p.y;
        burstPos[i * 3 + 2] = p.z;
        burstCol[i * 3] = p.r * p.life * 1.45;
        burstCol[i * 3 + 1] = p.g * p.life * 1.45;
        burstCol[i * 3 + 2] = p.b * p.life * 1.45;
      } else {
        burstPos[i * 3 + 1] = -999;
      }
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.color.needsUpdate = true;

    // Cinematic Bloom modulation
    if (bloomPass) {
      if (state.bloomBoost > 0) state.bloomBoost = Math.max(0, state.bloomBoost - dt * 0.6);
      bloomPass.strength = 0.56 + state.bloomBoost;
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
