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
    passcode: "19092026",
    lockTitle: "Mùa Đông Của Riêng Hai Ta",
    lockSubtitle: "Nhập mật mã kỷ niệm gồm 8 chữ số để thắp sáng cây thông & bật nhạc",
    lockHint: "Gợi ý nhỏ: ngày đặc biệt của chúng mình ♥",
    pageTitle: "Đêm Đông Ánh Sao - gửi bé Nhung của anh",
    headline: "Merry Christmas",
    recipient: "Gửi người thương của anh",
    customMusic: "",
    gifts: [],
    stockingNotes: [
      "🧦 Chiếc tất nhỏ thì thầm: Hôm nay em xinh lắm, đừng quên mỉm cười thật tươi nhé!",
      "🧦 Tất len ấm áp: Chúc em một mùa đông luôn bình yên và được yêu thương thật nhiều ♥",
      "🧦 Tất đỏ gửi gắm: Có một người đang nhớ em rất nhiều ngay lúc này đó ✨",
      "🧦 Bí mật nhỏ: Mở đủ 9 hộp quà dưới gốc cây để thắp sáng lá thư bí mật trên ngôi sao nha!"
    ],
    baubleNotes: [
      "✨ Quả châu may mắn: Chúc cô gái của anh luôn rạng rỡ như ánh sao đêm nay!",
      "💖 Lời chúc nhỏ: Mong mọi điều dịu dàng nhất đều tìm đến bên em mùa Giáng Sinh này.",
      "❄️ Mùa đông chẳng còn lạnh khi có em mỉm cười cạnh bên ♥",
      "🌟 Chúc em luôn khỏe mạnh, ăn ngon ngủ yên và ít phải muộn phiền nhé!",
      "🎀 Cảm ơn em vì đã luôn là điều tuyệt vời nhất trong năm của anh.",
      "✨ Giáng Sinh an lành! Chỉ cần em vui là anh cũng thấy ấm áp cả mùa đông."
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
    baubleNotes:
      Array.isArray(userCfg.baubleNotes) && userCfg.baubleNotes.length
        ? userCfg.baubleNotes
        : DEFAULT_CONFIG.baubleNotes,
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

  const LOCKED_VISUAL = {
    treeDensity: 52000,
    spiralDensity: 10750,
    starBright: 0.1,
    spiralBright: 1.8,
    treeBright: 1.35
  };

  const state = {
    unlocked: false,
    enteredCode: "",
    openedGifts: new Set(),
    openedOrder: [],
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
    starRippleTime: -10,
    hovered: null,
    lastHoverCheck: 0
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
     1. LUSH ROMANTIC CHRISTMAS ENSEMBLE (WEB AUDIO LOOKAHEAD) & BELL SFX
     ========================================================================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.musicBus = null;
      this.reverb = null;
      this.musicTimer = null;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.beatSec = 0.44;
      this.playing = false;
      this.customAudio = null;
      this.customFailed = false;

      const N = {
        F2: 87.31,
        G2: 98.0,
        A2: 110.0,
        Bb2: 116.54,
        C3: 130.81,
        D3: 146.83,
        E3: 164.81,
        F3: 174.61,
        G3: 196.0,
        A3: 220.0,
        Bb3: 233.08,
        C4: 261.63,
        D4: 293.66,
        E4: 329.63,
        F4: 349.23,
        G4: 392.0,
        A4: 440.0,
        Bb4: 466.16,
        C5: 523.25,
        D5: 587.33,
        E5: 659.25,
        F5: 698.46,
        G5: 783.99,
        A5: 880.0,
        Bb5: 932.33
      };

      const chF = [N.F3, N.C4, N.F4, N.A4];
      const chC7 = [N.C3, N.G3, N.Bb3, N.E4];
      const chBb = [N.Bb2, N.F3, N.Bb3, N.D4];
      const chDm = [N.D3, N.A3, N.D4, N.F4];
      const chGm = [N.G2, N.D3, N.G3, N.Bb3];
      const chAm = [N.A2, N.E3, N.A3, N.C4];
      const padF = [N.F3, N.A3, N.C4];
      const padC = [N.C3, N.G3, N.E4];
      const padBb = [N.Bb2, N.F3, N.D4];
      const padDm = [N.D3, N.A3, N.F4];

      // [melodyHz, harpChordOrNull, warmPadOrNull, beats, bellAccent]
      this.score = [
        // --- I. Silent Night (Lyrical F Major) ---
        [N.C5, chF, padF, 1.5, 1],
        [N.D5, null, null, 0.5, 0],
        [N.C5, null, null, 1.0, 0],
        [N.A4, chF, null, 3.0, 1],
        [N.C5, chF, padF, 1.5, 1],
        [N.D5, null, null, 0.5, 0],
        [N.C5, null, null, 1.0, 0],
        [N.A4, chF, null, 3.0, 0],
        [N.G5, chC7, padC, 2.0, 1],
        [N.G5, null, null, 1.0, 0],
        [N.E5, chC7, null, 3.0, 0],
        [N.F5, chF, padF, 2.0, 1],
        [N.F5, null, null, 1.0, 0],
        [N.C5, chF, null, 3.0, 0],
        [N.D5, chBb, padBb, 2.0, 1],
        [N.D5, null, null, 1.0, 0],
        [N.F5, chBb, null, 1.5, 1],
        [N.E5, null, null, 0.5, 0],
        [N.D5, null, null, 1.0, 0],
        [N.C5, chF, padF, 1.5, 1],
        [N.D5, null, null, 0.5, 0],
        [N.C5, null, null, 1.0, 0],
        [N.A4, chDm, padDm, 3.0, 0],
        [N.D5, chBb, padBb, 2.0, 1],
        [N.D5, null, null, 1.0, 0],
        [N.F5, chBb, null, 1.5, 1],
        [N.E5, null, null, 0.5, 0],
        [N.D5, null, null, 1.0, 0],
        [N.C5, chF, padF, 1.5, 1],
        [N.D5, null, null, 0.5, 0],
        [N.C5, null, null, 1.0, 0],
        [N.A4, chF, null, 3.0, 0],
        [N.G5, chC7, padC, 2.0, 1],
        [N.G5, null, null, 1.0, 0],
        [N.Bb5, chC7, null, 1.5, 1],
        [N.G5, null, null, 0.5, 0],
        [N.E5, null, null, 1.0, 0],
        [N.F5, chF, padF, 3.0, 1],
        [N.A5, chDm, padDm, 3.0, 1],
        [N.F5, chBb, padBb, 1.5, 1],
        [N.C5, null, null, 0.5, 0],
        [N.A4, null, null, 1.0, 0],
        [N.C5, chC7, padC, 1.5, 1],
        [N.Bb4, null, null, 0.5, 0],
        [N.G4, null, null, 1.0, 0],
        [N.F4, chF, padF, 5.0, 1],

        // --- II. The First Noel (Warm Waltz in F Major) ---
        [N.A4, null, null, 0.5, 0],
        [N.G4, null, null, 0.5, 0],
        [N.F4, chF, padF, 1.5, 1],
        [N.G4, null, null, 0.5, 0],
        [N.A4, null, null, 0.5, 0],
        [N.Bb4, null, null, 0.5, 0],
        [N.C5, chAm, padC, 2.0, 1],
        [N.D5, null, null, 0.5, 0],
        [N.E5, null, null, 0.5, 0],
        [N.F5, chBb, padBb, 1.0, 1],
        [N.E5, null, null, 1.0, 0],
        [N.D5, null, null, 1.0, 0],
        [N.C5, chF, padF, 2.0, 1],
        [N.D5, null, null, 0.5, 0],
        [N.E5, null, null, 0.5, 0],
        [N.F5, chDm, padDm, 1.0, 1],
        [N.E5, null, null, 1.0, 0],
        [N.D5, null, null, 1.0, 0],
        [N.C5, chGm, padBb, 1.0, 1],
        [N.D5, null, null, 1.0, 0],
        [N.E5, null, null, 1.0, 0],
        [N.F5, chF, padF, 1.0, 1],
        [N.C5, null, null, 1.0, 0],
        [N.Bb4, chC7, padC, 1.0, 0],
        [N.A4, chF, padF, 2.0, 1],
        [N.A4, null, null, 0.5, 0],
        [N.G4, null, null, 0.5, 0],
        [N.F4, chF, padF, 1.5, 1],
        [N.G4, null, null, 0.5, 0],
        [N.A4, null, null, 0.5, 0],
        [N.Bb4, null, null, 0.5, 0],
        [N.C5, chAm, padC, 2.0, 1],
        [N.F5, null, null, 0.5, 0],
        [N.E5, null, null, 0.5, 0],
        [N.D5, chBb, padBb, 2.0, 1],
        [N.D5, null, null, 1.0, 0],
        [N.C5, chF, padF, 2.0, 1],
        [N.F5, null, null, 0.5, 0],
        [N.E5, null, null, 0.5, 0],
        [N.D5, chGm, padBb, 1.0, 1],
        [N.C5, null, null, 1.0, 0],
        [N.Bb4, null, null, 1.0, 0],
        [N.A4, chF, padF, 1.0, 1],
        [N.Bb4, null, null, 1.0, 0],
        [N.C5, chC7, padC, 1.0, 0],
        [N.F5, chBb, padBb, 1.0, 1],
        [N.C5, null, null, 1.0, 0],
        [N.Bb4, chC7, null, 1.0, 0],
        [N.A4, chF, padF, 4.0, 1],

        // --- III. We Wish You a Merry Christmas (Celesta Music-Box Waltz in F) ---
        [N.C5, null, null, 1.0, 0],
        [N.F5, chF, padF, 1.0, 1],
        [N.F5, null, null, 0.5, 0],
        [N.G5, null, null, 0.5, 0],
        [N.F5, null, null, 0.5, 0],
        [N.E5, null, null, 0.5, 0],
        [N.D5, chBb, padBb, 1.0, 1],
        [N.D5, null, null, 1.0, 0],
        [N.D5, null, null, 1.0, 0],
        [N.G5, chGm, padBb, 1.0, 1],
        [N.G5, null, null, 0.5, 0],
        [N.A5, null, null, 0.5, 0],
        [N.G5, null, null, 0.5, 0],
        [N.F5, null, null, 0.5, 0],
        [N.E5, chC7, padC, 1.0, 1],
        [N.C5, null, null, 1.0, 0],
        [N.C5, null, null, 1.0, 0],
        [N.A5, chF, padF, 1.0, 1],
        [N.A5, null, null, 0.5, 0],
        [N.Bb5, null, null, 0.5, 0],
        [N.A5, null, null, 0.5, 0],
        [N.G5, null, null, 0.5, 0],
        [N.F5, chDm, padDm, 1.0, 1],
        [N.D5, null, null, 1.0, 0],
        [N.C5, null, null, 0.5, 0],
        [N.C5, null, null, 0.5, 0],
        [N.D5, chGm, padBb, 1.0, 1],
        [N.G5, chC7, padC, 1.0, 0],
        [N.E5, null, null, 1.0, 0],
        [N.F5, chF, padF, 4.5, 1]
      ];
    }

    ensureCtx() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 3.5;
        comp.attack.value = 0.01;
        comp.release.value = 0.25;
        comp.connect(this.ctx.destination);

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.84;
        this.master.connect(comp);

        this.musicBus = this.ctx.createBiquadFilter();
        this.musicBus.type = "lowpass";
        this.musicBus.frequency.value = 4600;
        this.musicBus.Q.value = 0.6;
        this.musicBus.connect(this.master);

        const rate = this.ctx.sampleRate;
        const len = Math.floor(rate * 2.6);
        const impulse = this.ctx.createBuffer(2, len, rate);
        for (let ch = 0; ch < 2; ch++) {
          const data = impulse.getChannelData(ch);
          let lp = 0;
          for (let i = 0; i < len; i++) {
            const noise = Math.random() * 2 - 1;
            lp = lp * 0.72 + noise * 0.28;
            data[i] = lp * Math.pow(1 - i / len, 2.4) * 0.42;
          }
        }
        this.reverb = this.ctx.createConvolver();
        this.reverb.buffer = impulse;
        const revGain = this.ctx.createGain();
        revGain.gain.value = 0.44;
        this.reverb.connect(revGain);
        revGain.connect(this.master);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    tone(freq, { duration = 0.6, volume = 0.08, type = "sine", delay = 0, attack = 0.018, wet = true, slideTo = null } = {}) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.master);
      if (wet && this.reverb) gain.connect(this.reverb);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    }

    playFeltPiano(freq, time, dur, vol = 0.075) {
      const ctx = this.ctx;
      if (!ctx) return;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2600, time);
      filter.frequency.exponentialRampToValueAtTime(850, time + dur);
      filter.Q.value = 0.5;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vol, time + 0.014);
      env.gain.exponentialRampToValueAtTime(vol * 0.42, time + dur * 0.45);
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      [
        ["triangle", 1.0, 0.72],
        ["sine", 2.0, 0.22],
        ["sine", 3.0, 0.05]
      ].forEach(([type, mult, amp]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, time);
        g.gain.value = amp;
        osc.connect(g);
        g.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.05);
      });

      filter.connect(env);
      env.connect(this.musicBus);
      if (this.reverb) env.connect(this.reverb);
    }

    playCelesta(freq, time, dur, vol = 0.038) {
      const ctx = this.ctx;
      if (!ctx) return;
      [
        ["sine", 1.0, vol, dur],
        ["sine", 1.0012, vol * 0.45, dur * 0.9],
        ["sine", 2.0, vol * 0.34, dur * 0.45],
        ["sine", 3.98, vol * 0.08, 0.08]
      ].forEach(([type, mult, v, d]) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * mult, time);
        env.gain.setValueAtTime(0.0001, time);
        env.gain.linearRampToValueAtTime(v, time + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0001, time + d);
        osc.connect(env);
        env.connect(this.musicBus);
        if (this.reverb) env.connect(this.reverb);
        osc.start(time);
        osc.stop(time + d + 0.04);
      });
    }

    playHarpArp(freqs, time, stepGap = 0.065, dur = 1.45, vol = 0.028) {
      const ctx = this.ctx;
      if (!ctx || !freqs) return;
      freqs.forEach((f, idx) => {
        const t0 = time + idx * stepGap;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, t0);
        const noteVol = idx === 0 ? vol * 1.15 : vol;
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(noteVol, t0 + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(env);
        env.connect(this.musicBus);
        if (this.reverb) env.connect(this.reverb);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      });
    }

    playWarmPad(freqs, time, dur = 2.6, vol = 0.014) {
      const ctx = this.ctx;
      if (!ctx || !freqs) return;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 780;
      filter.Q.value = 0.5;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vol, time + Math.min(0.55, dur * 0.35));
      env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f * (idx === 1 ? 1.002 : 0.9985), time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.06);
      });

      filter.connect(env);
      env.connect(this.musicBus);
      if (this.reverb) env.connect(this.reverb);
    }

    unlockAndStartMusic() {
      const ctx = this.ensureCtx();
      if (ctx) {
        try {
          const silentBuf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silentBuf;
          src.connect(ctx.destination);
          src.start(0);
        } catch (err) {
          // Ignore iOS silent-unlock fallback errors
        }
      }

      if (this.playing) return;
      this.playing = true;

      if (CONFIG.customMusic && !this.customFailed) {
        if (!this.customAudio) {
          this.customAudio = new Audio(CONFIG.customMusic);
          this.customAudio.loop = true;
          this.customAudio.volume = 0.6;
          this.customAudio.addEventListener("error", () => {
            this.customFailed = true;
            if (this.playing) this.startScheduler();
          });
        }
        this.customAudio.play().catch(() => {
          this.customFailed = true;
          if (this.playing) this.startScheduler();
        });
        return;
      }

      this.startScheduler();
    }

    startScheduler() {
      clearInterval(this.musicTimer);
      const ctx = this.ensureCtx();
      if (!ctx) return;
      this.nextNoteTime = ctx.currentTime + 0.08;
      this.scheduleAhead();
      this.musicTimer = setInterval(() => this.scheduleAhead(), 80);
    }

    scheduleAhead() {
      if (!this.playing || !this.ctx) return;
      if (this.nextNoteTime < this.ctx.currentTime - 0.2) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      while (this.nextNoteTime < this.ctx.currentTime + 0.26) {
        const [mel, harp, pad, beats, accent] = this.score[this.stepIndex % this.score.length];
        const durSec = beats * this.beatSec;

        this.playFeltPiano(mel, this.nextNoteTime, Math.max(durSec * 1.45, 0.65), accent ? 0.082 : 0.068);
        if (accent || beats >= 1.5) {
          this.playCelesta(mel, this.nextNoteTime, Math.max(durSec * 1.15, 0.55), accent ? 0.036 : 0.022);
        }
        if (harp) {
          this.playHarpArp(harp, this.nextNoteTime, 0.065, Math.max(durSec * 1.5, 1.5), 0.028);
        }
        if (pad) {
          this.playWarmPad(pad, this.nextNoteTime, Math.max(durSec * 2.2, 2.4), 0.013);
        }

        this.nextNoteTime += durSec;
        this.stepIndex = (this.stepIndex + 1) % this.score.length;
      }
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
        this.tone(f, { duration: 0.85, volume: 0.07, type: "sine", delay: i * 0.08 });
      });
    }

    playGiftUnwrap() {
      [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, i) => {
        this.tone(f, { duration: 0.6, volume: 0.065, type: "triangle", delay: i * 0.055 });
      });
    }

    playStarSupernova() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        this.tone(f, { duration: 0.85, volume: 0.055, type: "sine", delay: i * 0.07 });
      });
    }

    // Crisp authentic metallic Christmas bell "TING!"
    playBellChime() {
      const base = 1567.98; // G6 bright bell fundamental
      const partials = [
        [1.0, 0.11, 1.35],
        [2.0, 0.065, 1.05],
        [2.76, 0.045, 0.72],
        [4.07, 0.025, 0.48]
      ];
      partials.forEach(([ratio, vol, dur]) => {
        this.tone(base * ratio, { duration: dur, volume: vol, type: "sine", attack: 0.004 });
      });
      // Delicate second echo "ting"
      this.tone(1760.0, { duration: 0.9, volume: 0.05, type: "sine", delay: 0.14, attack: 0.004 });
      this.tone(1760.0 * 2.76, { duration: 0.45, volume: 0.02, type: "sine", delay: 0.14, attack: 0.004 });
    }

    playBaubleChime() {
      this.tone(1046.5, { duration: 0.38, volume: 0.055, type: "sine", attack: 0.006 });
      this.tone(1318.5, { duration: 0.48, volume: 0.05, type: "triangle", delay: 0.06, attack: 0.006 });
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
    g.addColorStop(0.22, "rgba(255,248,224,0.85)");
    g.addColorStop(0.55, "rgba(255,214,142,0.24)");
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
    glow.addColorStop(0, "rgba(255,255,255,0.88)");
    glow.addColorStop(0.45, "rgba(218,236,255,0.34)");
    glow.addColorStop(1, "rgba(218,236,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.88)";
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

    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 54, 0, Math.PI * 2);
    ctx.fillStyle = "#ebdcb8";
    ctx.fill();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(151, 114, 47, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    const aura = ctx.createRadialGradient(112, 134, 16, 120, 130, 118);
    aura.addColorStop(0, "rgba(235, 218, 178, 0.15)");
    aura.addColorStop(1, "rgba(235, 218, 178, 0)");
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
    } else if (variant === "velvet-plum") {
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#531848");
      grad.addColorStop(1, "#380d32");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "rgba(248, 214, 128, 0.36)";
      for (let y = 16; y < 256; y += 32) {
        for (let x = 16; x < 256; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, y - 4);
          ctx.lineTo(x + 4, y);
          ctx.lineTo(x, y + 4);
          ctx.lineTo(x - 4, y);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (variant === "frost-pearl") {
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#e8eff8");
      grad.addColorStop(1, "#cfdcf0");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(128, 168, 224, 0.42)";
      ctx.lineWidth = 1.6;
      for (let y = 24; y < 256; y += 48) {
        for (let x = 24; x < 256; x += 48) {
          for (let k = 0; k < 3; k++) {
            const a = (Math.PI / 3) * k;
            ctx.beginPath();
            ctx.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9);
            ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
            ctx.stroke();
          }
        }
      }
    } else if (variant === "amber-ribbon") {
      const grad = ctx.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, "#c97828");
      grad.addColorStop(1, "#9c5214");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(255, 240, 210, 0.28)";
      ctx.lineWidth = 4;
      for (let i = -256; i < 512; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 256, 256);
        ctx.stroke();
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
     3. 3D WEBGL SCENE, COMFORTABLE ANTI-GLARE LIGHTING & BLOOM
     ========================================================================== */
  const renderer = new THREE.WebGLRenderer({
    canvas: els.sceneCanvas,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040917);
  scene.fog = new THREE.FogExp2(0x040917, 0.016);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ("environmentIntensity" in scene) {
    scene.environmentIntensity = 0.48;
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
  controls.autoRotateSpeed = 0.4;

  // Comfortable Anti-Glare Bloom (only sparkles, wave ribbon & star tips bloom softly)
  let composer = null;
  let bloomPass = null;
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.34,
      0.48,
      0.68
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch (err) {
    composer = null;
  }

  scene.add(new THREE.HemisphereLight(0x88aae8, 0x070d20, 0.38));
  const rimDir = new THREE.DirectionalLight(0xffdfb0, 0.72);
  rimDir.position.set(6, 12, 8);
  scene.add(rimDir);

  const treeWarmLow = new THREE.PointLight(0xffb85c, 1.9, 9.5, 1.7);
  treeWarmLow.position.set(0, 1.8, 0);
  scene.add(treeWarmLow);

  const treeWarmMid = new THREE.PointLight(0xffcf78, 1.6, 9, 1.7);
  treeWarmMid.position.set(0, 4.7, 0);
  scene.add(treeWarmMid);

  const starPointLight = new THREE.PointLight(0xffe096, 1.5, 8.5, 1.6);
  starPointLight.position.set(0, 7.9, 0);
  scene.add(starPointLight);

  const glowSprite = makeGlowSpriteTexture();
  const snowflakeSprite = makeSnowflakeSpriteTexture();
  const shaderUniforms = {
    uTime: { value: 0 },
    uMorph: { value: state.morphValue },
    uRippleTime: { value: -10.0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uTreeBright: { value: LOCKED_VISUAL.treeBright },
    uRibbonBright: { value: LOCKED_VISUAL.spiralBright },
    uStarBright: { value: LOCKED_VISUAL.starBright }
  };

  /* ==========================================================================
     4. ETHEREAL MIDNIGHT COSMOS, GALAXY-RIPPLE FLOOR & MISTY FOREST
     ========================================================================== */
  // 2,000 Twinkling Cosmos Stars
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
      else if (pick < 0.78) c.setHex(0xffe0a2);
      else c.setHex(0xa2d2ff);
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
          gl_PointSize = (16.0 + 10.0 * sin(uTime * 1.8 + aPhase)) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = 0.4 + 0.5 * sin(uTime * 2.1 + aPhase);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float a = exp(-d * d * 4.5);
          gl_FragColor = vec4(vColor, a * vAlpha * 0.72);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  // Crescent Moon + Soft Translucent Aurora Sky Curtain
  (() => {
    const moonPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 6.2),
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
          vec3 col = mix(vec3(0.12, 0.55, 0.52), vec3(0.48, 0.3, 0.64), wave);
          gl_FragColor = vec4(col, vert * horiz * 0.18);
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

  // Seamless Midnight Ground Disc + 6,000 Galaxy-Ripple Snow Floor Particles
  (() => {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(19, 64),
      new THREE.MeshBasicMaterial({
        map: glowSprite,
        color: 0x09142e,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      })
    );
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
      size[i] = 9.0 + Math.random() * 12.0;

      if (r < 4.2 && Math.random() < 0.65) {
        c.setHex(0xf2cb75);
      } else if (Math.random() < 0.45) {
        c.setHex(0x9bd4f5);
      } else {
        c.setHex(0xeaf2ff);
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
          vAlpha = distFade * (0.3 + 0.55 * (0.5 + 0.5 * sin(uTime * 2.2 + aPhase)));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 7.5);
          float halo = exp(-d * d * 2.0) * 0.3;
          gl_FragColor = vec4(vColor, (core + halo) * vAlpha * 0.65);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  // Ethereal Distant Starlight Pine Forest (3,800 Soft Horizon Tree Particles)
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
          c.setHex(0x88ced9);
        } else {
          c.setHSL(0.45, 0.65, 0.24 + f * 0.16);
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
          vAlpha = 0.28 + 0.3 * sin(uTime * 2.0 + aPhase);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float a = exp(-d * d * 2.8);
          gl_FragColor = vec4(vColor, a * vAlpha * 1.15);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Points(geo, mat));
  })();

  /* ==========================================================================
     5. 52,000 PINE TREE + 3,200 FAIRY PINPOINTS + 10,750 GOLDEN WAVE RIBBON
     ========================================================================== */
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  function treeRadiusAtY(y) {
    const t = THREE.MathUtils.clamp((y - 0.72) / 7.0, 0, 1);
    const tierWave = 1 + 0.08 * Math.sin(t * Math.PI * 12);
    return Math.max(0.08, 2.48 * Math.pow(1 - t, 0.88) * tierWave);
  }

  (() => {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.28, 0.95, 14),
      new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.9 })
    );
    trunk.position.y = 0.47;
    treeGroup.add(trunk);
  })();

  // A. 52,000 Ultra-Dense Fractal Pine-Needle Particles (Locked Tuned Settings)
  (() => {
    const count = LOCKED_VISUAL.treeDensity;
    const targetPos = new Float32Array(count * 3);
    const chaosPos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const c = new THREE.Color();

    const whorls = 15;
    for (let i = 0; i < count; i++) {
      const wIdx = i % whorls;
      const wFrac = wIdx / (whorls - 1);
      const whorlBaseY = 0.78 + wFrac * 6.74 + (Math.random() - 0.5) * 0.44;
      const maxBranchLen = 2.48 * Math.pow(1 - wFrac * 0.92, 0.86);
      const branchesInWhorl = Math.max(5, Math.round(12 - wFrac * 6));
      const bIdx = Math.floor(Math.random() * branchesInWhorl);
      const bAngle = (bIdx / branchesInWhorl) * Math.PI * 2 + wIdx * 0.55;

      const u = Math.pow(Math.random(), 0.72);
      const spread = (1 - u * 0.35) * (0.28 + (1 - wFrac) * 0.22);
      const subAngle = bAngle + (Math.random() - 0.5) * spread * 1.8;
      const r = u * maxBranchLen * (0.82 + Math.random() * 0.3);
      const droop = -Math.pow(u, 1.55) * (0.36 * (1 - wFrac * 0.65));
      const needleThick = (Math.random() - 0.5) * (0.26 * (1 - u * 0.45));
      const y = THREE.MathUtils.clamp(whorlBaseY + droop + needleThick, 0.72, 7.72);

      targetPos[i * 3] = Math.cos(subAngle) * r;
      targetPos[i * 3 + 1] = y;
      targetPos[i * 3 + 2] = Math.sin(subAngle) * r;

      const cr = 2.6 + Math.random() * 5.8;
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(Math.random() * 2 - 1);
      chaosPos[i * 3] = cr * Math.sin(cPhi) * Math.cos(cTheta);
      chaosPos[i * 3 + 1] = 4.2 + cr * Math.cos(cPhi) * 0.72;
      chaosPos[i * 3 + 2] = cr * Math.sin(cPhi) * Math.sin(cTheta);

      phase[i] = Math.random() * Math.PI * 2;

      if (u > 0.9 && Math.random() < 0.26) {
        // Subtle frost-kissed outer spruce tip
        c.setHSL(0.49, 0.38, 0.42 + Math.random() * 0.08);
      } else {
        // Deep rich Nordic evergreen inside -> emerald spruce outer
        const hue = THREE.MathUtils.lerp(0.39, 0.44, u);
        const sat = THREE.MathUtils.lerp(0.76, 0.62, u * 0.6);
        const lit = THREE.MathUtils.lerp(0.11, 0.28, Math.pow(u, 1.2));
        c.setHSL(hue, sat, lit);
      }

      size[i] = 17.0 + Math.random() * 14.0;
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

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uMorph: shaderUniforms.uMorph,
        uRippleTime: shaderUniforms.uRippleTime,
        uPixelRatio: shaderUniforms.uPixelRatio,
        uTreeBright: shaderUniforms.uTreeBright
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
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float m = smoothstep(0.0, 1.0, uMorph);
          vec3 p = mix(aChaosPos, position, m);

          float swirl = (1.0 - m) * 3.4;
          float cs = cos(swirl);
          float sn = sin(swirl);
          p.xz = mat2(cs, -sn, sn, cs) * p.xz;

          float sway = max(0.0, p.y - 1.0) * 0.008 * m;
          p.x += sin(uTime * 1.2 + aPhase) * sway;
          p.z += cos(uTime * 1.0 + aPhase) * sway;

          float age = uTime - uRippleTime;
          float waveY = 7.9 - age * 4.5;
          float waveBoost = exp(-pow((p.y - waveY) * 1.4, 2.0)) * step(0.0, age) * smoothstep(2.4, 0.0, age);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aSize * (0.95 + waveBoost * 0.35) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;

          vColor = mix(aColor, vec3(0.95, 0.84, 0.52), waveBoost * 0.65);
          vAlpha = 0.78 + 0.16 * sin(uTime * 1.8 + aPhase);
        }
      `,
      fragmentShader: `
        uniform float uTreeBright;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float a = exp(-d * d * 3.4) * vAlpha;
          gl_FragColor = vec4(vColor * uTreeBright, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    treeGroup.add(new THREE.Points(geo, mat));
  })();

  // B. 3,200 Delicate Twinkling Fairy-Light Pinpoints (Cozy & Non-Glaring)
  (() => {
    const count = 3200;
    const targetPos = new Float32Array(count * 3);
    const chaosPos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const f = Math.random();
      const y = 0.84 + f * 6.72;
      const r = treeRadiusAtY(y) * (0.72 + Math.random() * 0.32);
      const a = Math.random() * Math.PI * 2;
      targetPos[i * 3] = Math.cos(a) * r;
      targetPos[i * 3 + 1] = y;
      targetPos[i * 3 + 2] = Math.sin(a) * r;

      const cr = 2.8 + Math.random() * 5.2;
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.acos(Math.random() * 2 - 1);
      chaosPos[i * 3] = cr * Math.sin(cPhi) * Math.cos(cTheta);
      chaosPos[i * 3 + 1] = 4.2 + cr * Math.cos(cPhi) * 0.72;
      chaosPos[i * 3 + 2] = cr * Math.sin(cPhi) * Math.sin(cTheta);

      phase[i] = Math.random() * Math.PI * 2;
      size[i] = 9.0 + Math.random() * 7.0;

      const pick = Math.random();
      if (pick < 0.56) c.setHex(0xffd782);
      else if (pick < 0.8) c.setHex(0xffa6c4);
      else c.setHex(0xd6f0ff);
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

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uMorph: shaderUniforms.uMorph,
        uPixelRatio: shaderUniforms.uPixelRatio,
        uTreeBright: shaderUniforms.uTreeBright
      },
      vertexShader: `
        uniform float uTime;
        uniform float uMorph;
        uniform float uPixelRatio;
        attribute vec3 aChaosPos;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float m = smoothstep(0.0, 1.0, uMorph);
          vec3 p = mix(aChaosPos, position, m);
          float swirl = (1.0 - m) * 3.4;
          p.xz = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * p.xz;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float tw = 0.45 + 0.55 * sin(uTime * 3.0 + aPhase);
          gl_PointSize = aSize * (0.75 + 0.4 * tw) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = 0.4 + 0.6 * tw;
        }
      `,
      fragmentShader: `
        uniform float uTreeBright;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float a = exp(-d * d * 7.2) * vAlpha;
          gl_FragColor = vec4(vColor * 1.05 * uTreeBright, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    treeGroup.add(new THREE.Points(geo, mat));
  })();

  // C. Crystal-Clear Undulating Golden Stardust Wave Ribbon (10,750 Particles)
  (() => {
    const count = LOCKED_VISUAL.spiralDensity;
    const phase = new Float32Array(count);
    const offset = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const pos = new Float32Array(count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      phase[i] = Math.random();
      offset[i * 3] = (Math.random() - 0.5) * 0.11; // tight crisp radial ribbon width
      offset[i * 3 + 1] = (Math.random() - 0.5) * 0.14; // tight crisp vertical ribbon height
      offset[i * 3 + 2] = 11.0 + Math.random() * 11.0;

      const pick = Math.random();
      if (pick < 0.62) c.setHex(0xffdf85);
      else if (pick < 0.88) c.setHex(0xffb852);
      else c.setHex(0xfff5d6);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geo.setAttribute("aOffset", new THREE.BufferAttribute(offset, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uMorph: shaderUniforms.uMorph,
        uPixelRatio: shaderUniforms.uPixelRatio,
        uRibbonBright: shaderUniforms.uRibbonBright
      },
      vertexShader: `
        uniform float uTime;
        uniform float uMorph;
        uniform float uPixelRatio;
        attribute float aPhase;
        attribute vec3 aOffset;
        attribute vec3 aColor;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float t = fract(aPhase + uTime * 0.03);
          float wave = sin(t * 32.0 - uTime * 2.5) * 0.08;
          float y = 0.78 + t * 6.97 + wave + aOffset.y;
          float m = smoothstep(0.0, 1.0, uMorph);
          float baseR = mix(4.6, max(0.14, 2.48 * pow(1.0 - t, 0.88)) + 0.19, m) + aOffset.x;
          float angle = t * 32.67 + uTime * 0.25;
          vec3 p = vec3(cos(angle) * baseR, y, sin(angle) * baseR);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = aOffset.z * (0.8 + 0.3 * sin(uTime * 4.0 + aPhase * 30.0)) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = sin(t * 3.14159) * (0.65 + 0.35 * sin(uTime * 4.5 + aPhase * 40.0));
        }
      `,
      fragmentShader: `
        uniform float uRibbonBright;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 8.5);
          float halo = exp(-d * d * 2.4) * 0.4;
          gl_FragColor = vec4(vColor * 1.12 * uRibbonBright, (core + halo) * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    treeGroup.add(new THREE.Points(geo, mat));
  })();

  /* ==========================================================================
     6. DECLUTTERED & INTERACTIVE ORNAMENTS (WITH INDIVIDUAL HOVER GLOW!)
     ========================================================================== */
  const interactiveMeshes = [];
  const baubleItems = [];
  const bellItems = [];
  const stockingItems = [];

  (() => {
    // 16 Curated Glossy Jewel Baubles (Red, Pink, Champagne Gold, Sapphire)
    const baubleGeo = new THREE.SphereGeometry(0.115, 20, 20);
    const capGeo = new THREE.CylinderGeometry(0.028, 0.034, 0.04, 10);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf4cc6e, metalness: 0.92, roughness: 0.16 });
    const baubleSpecs = [
      { color: 0xd11f48, emissive: 0x700c24 },
      { color: 0xe87ea4, emissive: 0x7a2646 },
      { color: 0xeec058, emissive: 0x7a560e },
      { color: 0x2c74cc, emissive: 0x103266 }
    ];

    for (let i = 0; i < 16; i++) {
      const frac = (i + 0.5) / 16;
      const y = 1.35 + frac * 5.55;
      const r = treeRadiusAtY(y) * 0.96;
      const theta = i * 2.39996 + 0.35;
      const spec = baubleSpecs[i % baubleSpecs.length];

      const mat = new THREE.MeshPhysicalMaterial({
        color: spec.color,
        emissive: spec.emissive,
        emissiveIntensity: 0.12,
        metalness: 0.72,
        roughness: 0.12,
        clearcoat: 1.0
      });

      const g = new THREE.Group();
      const ball = new THREE.Mesh(baubleGeo, mat);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.115;

      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.userData = { type: "bauble", index: i, colorHex: spec.color };
      interactiveMeshes.push(hit);

      g.add(ball, cap, hit);
      g.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      const baseScale = 0.92 + (1 - frac) * 0.28;
      g.scale.setScalar(baseScale);
      treeGroup.add(g);

      baubleItems.push({
        group: g,
        mat,
        baseScale,
        baseEmissive: 0.12,
        hoverEmissive: 1.35,
        bouncePower: 0,
        colorHex: spec.color
      });
    }

    // 8 Tiny Crystal Snowflakes (Subtle Accents)
    const flakeGeo = new THREE.OctahedronGeometry(0.082, 0);
    const flakeMat = new THREE.MeshStandardMaterial({
      color: 0xdff5ff,
      emissive: 0x5ab8eb,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.15
    });
    for (let i = 0; i < 8; i++) {
      const y = 1.8 + (i / 8) * 4.8;
      const r = treeRadiusAtY(y) + 0.08;
      const a = i * 2.55 + 0.7;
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

    // 5 Metallic Golden Bells (Individually Cloned Material for Hover Glow + Click "Ting!")
    const bellPts = [
      new THREE.Vector2(0.01, 0.16),
      new THREE.Vector2(0.055, 0.13),
      new THREE.Vector2(0.08, 0.04),
      new THREE.Vector2(0.125, -0.07),
      new THREE.Vector2(0.145, -0.095),
      new THREE.Vector2(0.105, -0.095)
    ];
    const bellGeo = new THREE.LatheGeometry(bellPts, 20);
    const bowMat = new THREE.MeshStandardMaterial({ color: 0xc91e42, roughness: 0.38 });

    for (let i = 0; i < 5; i++) {
      const y = 1.85 + (i / 5) * 4.2;
      const r = treeRadiusAtY(y) + 0.08;
      const a = i * 2.5 + 0.25;
      const bellMat = new THREE.MeshStandardMaterial({
        color: 0xf7cf6d,
        metalness: 0.94,
        roughness: 0.15,
        emissive: 0x8a520a,
        emissiveIntensity: 0.22
      });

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
      bellItems.push({
        group: g,
        mat: bellMat,
        baseEmissive: 0.22,
        hoverEmissive: 1.45,
        basePhase: i * 0.9,
        ringPower: 0
      });
    }

    // 4 Velvet Stockings (Individually Cloned Material for Hover Glow + Click Mini Wish)
    const sockLegGeo = new THREE.CylinderGeometry(0.064, 0.06, 0.21, 12);
    const sockToeGeo = new THREE.CapsuleGeometry(0.058, 0.075, 6, 10);
    const cuffGeo = new THREE.TorusGeometry(0.066, 0.026, 8, 16);
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xfff3e2, roughness: 0.75 });
    const sockSpecs = [
      { color: 0xc91e42, emissive: 0x6b0b20 },
      { color: 0x167854, emissive: 0x0a3d2a },
      { color: 0xd48e24, emissive: 0x6b4308 },
      { color: 0xc91e42, emissive: 0x6b0b20 }
    ];

    for (let i = 0; i < 4; i++) {
      const y = 2.0 + (i / 4) * 3.85;
      const r = treeRadiusAtY(y) + 0.09;
      const a = i * 1.65 + 1.05;
      const sp = sockSpecs[i % sockSpecs.length];
      const sMat = new THREE.MeshStandardMaterial({
        color: sp.color,
        emissive: sp.emissive,
        emissiveIntensity: 0.1,
        roughness: 0.62
      });

      const g = new THREE.Group();
      const leg = new THREE.Mesh(sockLegGeo, sMat);
      const toe = new THREE.Mesh(sockToeGeo, sMat);
      toe.rotation.z = Math.PI / 2;
      toe.position.set(0.052, -0.09, 0);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.105;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData = { type: "stocking", index: i };
      interactiveMeshes.push(hit);

      g.add(leg, toe, cuff, hit);
      g.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      g.rotation.y = -a;
      treeGroup.add(g);
      stockingItems.push({
        group: g,
        mat: sMat,
        baseEmissive: 0.1,
        hoverEmissive: 1.25,
        basePhase: i * 1.1,
        wigglePower: 0
      });
    }
  })();

  // Crisp Cross-Flared Diamond-Gold Star Topper (Gentle & Non-Glaring, Hoverable!)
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
      roughness: 0.16,
      emissive: 0xd99224,
      emissiveIntensity: 0.48
    });
    const mainStar = new THREE.Mesh(starGeo, starMat);
    const crossStar = mainStar.clone();
    crossStar.rotation.y = Math.PI / 2;
    starCoreGroup.add(mainStar, crossStar);
    starGroup.add(starCoreGroup);

    crossFlareMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: shaderUniforms.uTime,
        uUnlocked: { value: 0.0 },
        uHover: { value: 0.0 },
        uStarBright: shaderUniforms.uStarBright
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
        uniform float uHover;
        uniform float uStarBright;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          if (d > 1.0) discard;

          float hSpike = exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 2.8);
          float vSpike = exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 2.8);
          vec2 dp = vec2(p.x + p.y, p.x - p.y) * 0.7071;
          float d1 = exp(-abs(dp.y) * 40.0) * exp(-abs(dp.x) * 4.8);
          float d2 = exp(-abs(dp.x) * 40.0) * exp(-abs(dp.y) * 4.8);
          float core = exp(-d * d * 20.0) * 0.55;
          float softAura = exp(-d * d * 5.0) * 0.10;

          float shimmer = 0.88 + 0.12 * sin(uTime * 3.0);
          float starScale = uStarBright / 0.75;
          float boost = (1.0 + uUnlocked * 0.3 + uHover * 0.45) * starScale;
          float intensity = (hSpike + vSpike + (d1 + d2) * 0.48 + core + softAura) * shimmer * boost;
          vec3 col = mix(vec3(0.95, 0.78, 0.38), vec3(1.0, 0.94, 0.82), clamp(core + hSpike + vSpike, 0.0, 1.0));
          gl_FragColor = vec4(col * 0.88 * starScale, clamp(intensity, 0.0, 0.96));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const flarePlane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), crossFlareMat);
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
     7. ETHEREAL STARLIGHT-PARTICLE FLYING REINDEER & SLEIGH INTRO
     ========================================================================== */
  const reindeerRig = new THREE.Group();
  let reindeerPoints = null;
  let reindeerLegMeta = null;

  function buildStarlightReindeerSleigh() {
    const pts = [];
    const cols = [];
    const legGroup = [];
    const basePts = [];
    const c = new THREE.Color();

    function pushParticle(x, y, z, hex, lg = 0) {
      pts.push(x, y, z);
      basePts.push(x, y, z);
      legGroup.push(lg);
      c.setHex(hex);
      cols.push(c.r, c.g, c.b);
    }

    for (let i = 0; i < 450; i++) {
      const u = Math.random();
      if (i < 160) {
        const side = i % 2 === 0 ? -0.32 : 0.32;
        const rz = THREE.MathUtils.lerp(-0.65, 0.65, u);
        const ry = u > 0.78 ? Math.pow((u - 0.78) / 0.22, 1.6) * 0.28 : 0.0;
        pushParticle(side, ry, rz, 0xf7d278, 0);
      } else {
        const side = (Math.random() - 0.5) * 0.66;
        const rz = THREE.MathUtils.lerp(-0.55, 0.5, u);
        const ry = 0.12 + (u < 0.22 ? 0.36 * (1 - u / 0.22) : Math.random() * 0.26);
        const hex = Math.abs(side) > 0.27 || ry > 0.34 ? 0xf7db8e : 0xff6b91;
        pushParticle(side, ry, rz, hex, 0);
      }
    }

    function addReindeerParticles(zOffset, isRudolph, legPhaseOffset) {
      for (let i = 0; i < 160; i++) {
        const u = Math.random() * Math.PI * 2;
        const v = (Math.random() - 0.5) * 0.55;
        pushParticle(Math.cos(u) * 0.14, 0.34 + Math.sin(u) * 0.14, zOffset + v, 0xf7dc99, 0);
      }
      for (let i = 0; i < 110; i++) {
        const f = Math.random();
        pushParticle(
          (Math.random() - 0.5) * 0.13,
          0.38 + f * 0.38,
          zOffset + 0.26 + f * 0.24 + (Math.random() - 0.5) * 0.08,
          0xfff0c8,
          0
        );
      }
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
      [-1, 1].forEach((side) => {
        for (let i = 0; i < 45; i++) {
          const f = Math.random();
          pushParticle(
            side * (0.06 + f * 0.18 + (Math.random() - 0.5) * 0.04),
            0.8 + f * 0.34,
            zOffset + 0.32 - f * 0.1 + (Math.random() - 0.5) * 0.06,
            0xffd778,
            0
          );
        }
      });
      [
        [-0.08, 0.24, zOffset + 0.18, 1 + legPhaseOffset],
        [0.08, 0.24, zOffset + 0.18, 2 + legPhaseOffset],
        [-0.08, 0.24, zOffset - 0.18, 3 + legPhaseOffset],
        [0.08, 0.24, zOffset - 0.18, 4 + legPhaseOffset]
      ].forEach(([lx, ly, lz, lId]) => {
        for (let i = 0; i < 30; i++) {
          const f = Math.random();
          pushParticle(
            lx + (Math.random() - 0.5) * 0.03,
            ly - f * 0.3,
            lz + (Math.random() - 0.5) * 0.03,
            0xf7dc99,
            lId
          );
        }
      });
    }

    addReindeerParticles(1.35, false, 0);
    addReindeerParticles(2.42, true, 4);

    [-0.2, 0.2].forEach((rx) => {
      for (let i = 0; i < 45; i++) {
        const f = i / 45;
        pushParticle(rx * (1 - f * 0.65), 0.38 + f * 0.24, 0.45 + f * 2.3, 0xffd272, 0);
      }
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(cols), 3));
    reindeerLegMeta = { basePts, legGroup, count: pts.length / 3 };

    const mat = new THREE.PointsMaterial({
      size: 0.15,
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
     8. 6 DISTINCT LUXURY CLEARCOAT 3D GIFT BOXES (WITH HOVER GLOW!)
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

    bowGroup.scale.setScalar(0.82);
    parent.add(bowGroup);
  }

  function buildDistinctGiftBoxes() {
    const placements = [
      { angle: 0.0, radius: 2.38 },
      { angle: -0.68, radius: 2.18 },
      { angle: 0.68, radius: 2.18 },
      { angle: -1.38, radius: 2.32 },
      { angle: 1.38, radius: 2.32 },
      { angle: -2.08, radius: 2.14 },
      { angle: 2.08, radius: 2.14 },
      { angle: -2.76, radius: 2.28 },
      { angle: 2.76, radius: 2.28 }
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
        emissive: 0x1a1208,
        emissiveIntensity: 0.05,
        roughness: variant === "gold-chest" || variant === "rosegold-hex" ? 0.22 : 0.34,
        metalness: variant === "gold-chest" || variant === "rosegold-hex" ? 0.65 : 0.18,
        clearcoat: 0.85,
        clearcoatRoughness: 0.18
      });
      const ribbonColors = {
        "crimson-tower": 0xf7cf6d,
        "emerald-round": 0xf7cf6d,
        "gold-chest": 0xc21d42,
        "rosegold-hex": 0xfff5e4,
        "sapphire-star": 0xf7d67e,
        "plaid-holly": 0xa81838,
        "velvet-plum": 0xf5d47a,
        "frost-pearl": 0xc8254a,
        "amber-ribbon": 0x166e4a
      };
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: ribbonColors[variant] || 0xf7cf6d,
        metalness: 0.72,
        roughness: 0.18,
        emissive: ribbonColors[variant] || 0xf7cf6d,
        emissiveIntensity: 0.12
      });

      const lidGroup = new THREE.Group();
      let topY = 0.85;

      if (variant === "crimson-tower") {
        const w = 0.58, h = 0.78, d = 0.58;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.11), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.13, d + 0.06), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, 0.11), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, d + 0.08), ribbonMat);
        lidGroup.position.y = h + 0.03;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.075, ribbonMat, "classic");
        topY = h + 0.21;
      } else if (variant === "emerald-round") {
        const r = 0.36, h = 0.48;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), boxMat);
        body.position.y = h / 2;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.09, 28), ribbonMat);
        band.position.y = h * 0.5;
        root.add(body, band);

        const lid = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.12, 28), boxMat);
        const trim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.04, 0.018, 8, 28), ribbonMat);
        trim.rotation.x = Math.PI / 2;
        trim.position.y = -0.05;
        lidGroup.position.y = h + 0.025;
        lidGroup.add(lid, trim);
        addSculptedBow(lidGroup, 0.065, ribbonMat, "rosette");
        topY = h + 0.19;
      } else if (variant === "gold-chest") {
        const w = 0.78, h = 0.4, d = 0.56;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.11), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.11, d + 0.06), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.12, 0.11), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, d + 0.08), ribbonMat);
        lidGroup.position.y = h + 0.025;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.065, ribbonMat, "classic");
        topY = h + 0.18;
      } else if (variant === "rosegold-hex") {
        const r = 0.36, h = 0.54;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), boxMat);
        body.position.y = h / 2;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.09, 6), ribbonMat);
        band.position.y = h * 0.5;
        root.add(body, band);

        const lid = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.12, 6), boxMat);
        lidGroup.position.y = h + 0.025;
        lidGroup.add(lid);
        addSculptedBow(lidGroup, 0.065, ribbonMat, "rosette");
        topY = h + 0.19;
      } else if (variant === "sapphire-star") {
        const w = 0.62, h = 0.6, d = 0.62;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.1), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.12, d + 0.06), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.13, 0.1), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, d + 0.08), ribbonMat);
        lidGroup.position.y = h + 0.03;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.065, ribbonMat, "classic");
        topY = h + 0.19;
      } else if (variant === "velvet-plum") {
        const r = 0.34, h = 0.56;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 8), boxMat);
        body.position.y = h / 2;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.01, r + 0.01, 0.09, 8), ribbonMat);
        band.position.y = h * 0.5;
        root.add(body, band);

        const lid = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.12, 8), boxMat);
        lidGroup.position.y = h + 0.025;
        lidGroup.add(lid);
        addSculptedBow(lidGroup, 0.065, ribbonMat, "rosette");
        topY = h + 0.19;
      } else if (variant === "frost-pearl") {
        const w = 0.58, h = 0.52, d = 0.58;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.1), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.12, d + 0.06), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.13, 0.1), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, d + 0.08), ribbonMat);
        lidGroup.position.y = h + 0.025;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.065, ribbonMat, "classic");
        topY = h + 0.19;
      } else if (variant === "amber-ribbon") {
        const w = 0.7, h = 0.44, d = 0.52;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.1), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.11, d + 0.06), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.12, 0.1), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, d + 0.08), ribbonMat);
        lidGroup.position.y = h + 0.025;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.065, ribbonMat, "holly");
        topY = h + 0.18;
      } else {
        const w = 0.68, h = 0.5, d = 0.58;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
        body.position.y = h / 2;
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.01, 0.11), ribbonMat);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, h + 0.01, d + 0.02), ribbonMat);
        r1.position.y = r2.position.y = h / 2;
        root.add(body, r1, r2);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.12, d + 0.06), boxMat);
        const lr1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.13, 0.11), ribbonMat);
        const lr2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, d + 0.08), ribbonMat);
        lidGroup.position.y = h + 0.025;
        lidGroup.add(lid, lr1, lr2);
        addSculptedBow(lidGroup, 0.065, ribbonMat, "holly");
        topY = h + 0.19;
      }

      root.add(lidGroup);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 0.48, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffd77d,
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
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe494 })
      );
      openedMarker.position.y = topY + 0.26;
      openedMarker.visible = false;
      root.add(openedMarker);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.96, 0.92),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.48;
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
        boxMat,
        ribbonMat,
        ring,
        openedMarker,
        popTimer: 0
      });
    });
  }

  buildDistinctGiftBoxes();

  /* ==========================================================================
     9. HEAVY 3D SNOWFALL (2,600 FLAKES) & DYNAMIC 3D BURST PARTICLES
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
          gl_PointSize = (aParam.y * 48.0) * uPixelRatio / -mv.z;
          gl_Position = projectionMatrix * mv;
          float heightFade = smoothstep(-0.5, 1.0, p.y) * smoothstep(18.5, 15.0, p.y);
          vAlpha = heightFade * 0.68;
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
    size: 0.22,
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
    state.bloomBoost = 0.14;
    spawn3DBurst(new THREE.Vector3(0, 7.92, 0), 100, [0xffe084, 0xd8f4ff, 0xffa6c9], 0.95, 0.55);
  }

  function launch3DFireworks() {
    state.bloomBoost = 0.18;
    [
      new THREE.Vector3(-2.6, 8.6, -1.2),
      new THREE.Vector3(2.8, 8.9, -0.8),
      new THREE.Vector3(0, 9.5, -1.8)
    ].forEach((pt, idx) => {
      setTimeout(() => {
        spawn3DBurst(pt, 100, [0xffe084, 0xff85b3, 0x8ae2ff, 0xfff3d1], 1.25, 0.4);
      }, idx * 240);
    });
  }

  /* ==========================================================================
     10. 2D SCREEN-SPACE HEARTS OVERLAY (FOR "THẢ TIM" BUTTON)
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
     11. LOCK SCREEN, HOVER & CLICK RAYCASTING, POLAROID DOCK & MODALS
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

    const tilts = ["-4.5deg", "3.2deg", "-2.5deg", "4deg", "-3.5deg", "2.8deg", "-4deg", "3deg", "-2.2deg"];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini-polaroid";
    btn.dataset.giftIdx = String(idx);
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
    const nextSibling = Array.from(els.photoDock.children).find(
      (child) => Number(child.dataset.giftIdx) > idx
    );
    if (nextSibling) els.photoDock.insertBefore(btn, nextSibling);
    else els.photoDock.appendChild(btn);
  }

  function updateGiftNavButtons() {
    const canCycle = state.openedOrder.length > 1;
    els.btnPrevGift.disabled = !canCycle;
    els.btnNextGift.disabled = !canCycle;
  }

  function navigateOpenedGift(delta) {
    if (state.openedOrder.length <= 1) return;
    const pos = state.openedOrder.indexOf(state.activeGiftIndex);
    const basePos = pos === -1 ? 0 : pos;
    const nextPos = (basePos + delta + state.openedOrder.length) % state.openedOrder.length;
    openGiftModal(state.openedOrder[nextPos]);
  }

  function openGiftModal(idx) {
    const gift = CONFIG.gifts[idx];
    if (!gift) return;
    state.activeGiftIndex = idx;
    state.hovered = null;
    els.sceneCanvas.style.cursor = "grab";

    if (!state.openedGifts.has(gift.id)) {
      state.openedGifts.add(gift.id);
      state.openedOrder.push(idx);
      state.openedOrder.sort((a, b) => a - b);
    }
    const entry = giftEntries[idx];
    if (entry) entry.openedMarker.visible = true;
    pinPhotoToCorner(gift, idx);
    updateGiftNavButtons();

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
      spawn3DBurst(worldPos, 100, [0xffe084, 0xff7aa8, 0xdcf4ff], 0.9, 1.8);
      setTimeout(() => openGiftModal(idx), 420);
    } else {
      openGiftModal(idx);
    }
  }

  function openSecretLetter() {
    state.hovered = null;
    els.sceneCanvas.style.cursor = "grab";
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

  function raycastScene(clientX, clientY) {
    const rect = els.sceneCanvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    return hits.length ? hits[0] : null;
  }

  els.sceneCanvas.addEventListener("pointermove", (e) => {
    if (!state.unlocked || !els.giftModal.hidden || !els.letterModal.hidden) {
      if (state.hovered) {
        state.hovered = null;
        els.sceneCanvas.style.cursor = "grab";
      }
      return;
    }
    const now = performance.now();
    if (now - state.lastHoverCheck < 35) return;
    state.lastHoverCheck = now;

    const hit = raycastScene(e.clientX, e.clientY);
    if (hit) {
      const { type, index } = hit.object.userData;
      state.hovered = { type, index };
      els.sceneCanvas.style.cursor = "pointer";
    } else {
      state.hovered = null;
      els.sceneCanvas.style.cursor = "grab";
    }
  });

  els.sceneCanvas.addEventListener("pointerleave", () => {
    state.hovered = null;
    els.sceneCanvas.style.cursor = "grab";
  });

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

    const hit = raycastScene(e.clientX, e.clientY);
    if (!hit) return;

    const hitData = hit.object.userData;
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
      hit.object.getWorldPosition(wp);
      spawn3DBurst(wp, 34, [0xffe084, 0xfff5d1], 0.55, 0.5);
    } else if (hitData.type === "stocking") {
      sound.playStockingPop();
      const s = stockingItems[hitData.index];
      if (s) s.wigglePower = 1;
      const wp = new THREE.Vector3();
      hit.object.getWorldPosition(wp);
      spawn3DBurst(wp, 30, [0xff8fb3, 0xffe084], 0.5, 0.5);
      showToast(CONFIG.stockingNotes[hitData.index % CONFIG.stockingNotes.length], 4200);
    } else if (hitData.type === "bauble") {
      sound.playBaubleChime();
      const ba = baubleItems[hitData.index];
      if (ba) ba.bouncePower = 1;
      const wp = new THREE.Vector3();
      hit.object.getWorldPosition(wp);
      spawn3DBurst(wp, 28, [hitData.colorHex || 0xffe084, 0xffffff], 0.48, 0.45);
      showToast(CONFIG.baubleNotes[hitData.index % CONFIG.baubleNotes.length], 4200);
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

    els.btnPrevGift.addEventListener("click", () => navigateOpenedGift(-1));
    els.btnNextGift.addEventListener("click", () => navigateOpenedGift(1));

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
     12. ANIMATION LOOP (WITH SMOOTH PER-OBJECT HOVER GLOW LERP)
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
          const swing = Math.sin(t * 8.5 + lg * 1.1) * 0.12;
          posAttr.setXYZ(i, bx, by + Math.abs(swing) * 0.25, bz + swing);
        }
      }
      posAttr.needsUpdate = true;
    }

    if (spawnTrail && Math.random() < 0.78) {
      spawn3DBurst(flightPos, 4, [0xffe084, 0xd8f4ff, 0xff9eb8], 0.32, -0.2);
    }
  }

  function isHovered(type, index) {
    return state.hovered && state.hovered.type === type && state.hovered.index === index;
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const lerpAmt = Math.min(1, dt * 10);
    shaderUniforms.uTime.value = t;
    shaderUniforms.uRippleTime.value = state.starRippleTime;

    treeGroup.rotation.z = Math.sin(t * 0.8) * 0.008;
    treeGroup.rotation.x = Math.cos(t * 0.6) * 0.005;

    if (state.dollyActive) {
      state.dollyProgress = Math.min(1, state.dollyProgress + dt / 3.4);
      const ease = 1 - Math.pow(1 - state.dollyProgress, 3);
      const targetZ = camera.aspect < 0.72 ? 17.4 : 16.3;
      const targetY = camera.aspect < 0.72 ? 5.15 : 5.05;
      camera.position.z = THREE.MathUtils.lerp(18.0, targetZ, ease);
      camera.position.y = THREE.MathUtils.lerp(5.2, targetY, ease);
      if (state.dollyProgress >= 1) state.dollyActive = false;
    }

    if (state.morphActive) {
      state.morphProgress = Math.min(1, state.morphProgress + dt / 6.2);
      const eased = 1 - Math.pow(1 - state.morphProgress, 3);
      state.morphValue = 0.24 + eased * 0.76;
      shaderUniforms.uMorph.value = state.morphValue;
      if (state.morphProgress >= 1) {
        state.morphActive = false;
        state.morphValue = 1.0;
        shaderUniforms.uMorph.value = 1.0;
      }
    }

    if (state.introActive) {
      state.introProgress = Math.min(1, state.introProgress + dt / 6.8);
      updateStarlightReindeerFlight(introCurve, state.introProgress, t, true);
      if (state.introProgress >= 1) {
        state.introActive = false;
        reindeerRig.visible = false;
        triggerStarRipple();
      }
    } else if (state.unlocked) {
      if (state.flybyActive) {
        state.flybyProgress = Math.min(1, state.flybyProgress + dt / 8.0);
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

    // Star Topper Hover Glow & Rotation
    const starHover = state.hovered && state.hovered.type === "star" ? 1 : 0;
    const starScale = LOCKED_VISUAL.starBright / 0.75;
    starCoreGroup.rotation.y = t * 0.6;
    if (starMat) {
      const targetStarEm = ((state.letterUnlocked ? 0.65 : 0.48) + starHover * 0.62 + Math.sin(t * 2.5) * 0.08) * starScale;
      starMat.emissiveIntensity = THREE.MathUtils.lerp(starMat.emissiveIntensity, targetStarEm, lerpAmt);
    }
    if (crossFlareMat) {
      crossFlareMat.uniforms.uHover.value = THREE.MathUtils.lerp(crossFlareMat.uniforms.uHover.value, starHover, lerpAmt);
    }
    const targetStarScale = starHover ? 1.14 : 1.0;
    starCoreGroup.scale.setScalar(THREE.MathUtils.lerp(starCoreGroup.scale.x, targetStarScale, lerpAmt));
    starPointLight.intensity = ((state.letterUnlocked ? 2.0 : 1.5) + starHover * 0.9 + Math.sin(t * 2.5) * 0.25) * starScale;

    // 16 Baubles Hover Glow & Click Bounce
    baubleItems.forEach((ba, idx) => {
      const hov = isHovered("bauble", idx);
      if (ba.bouncePower > 0) ba.bouncePower = Math.max(0, ba.bouncePower - dt * 2.2);
      const bounceScale = Math.sin(ba.bouncePower * Math.PI) * 0.24;
      const targetScale = ba.baseScale * (hov ? 1.2 : 1.0) + bounceScale;
      ba.group.scale.setScalar(THREE.MathUtils.lerp(ba.group.scale.x, targetScale, lerpAmt));
      const targetEm = hov ? ba.hoverEmissive : ba.baseEmissive;
      ba.mat.emissiveIntensity = THREE.MathUtils.lerp(ba.mat.emissiveIntensity, targetEm, lerpAmt);
    });

    // 5 Bells Hover Glow & Ring Swing
    bellItems.forEach((b, idx) => {
      const hov = isHovered("bell", idx);
      if (b.ringPower > 0) b.ringPower = Math.max(0, b.ringPower - dt * 1.2);
      const amp = 0.05 + b.ringPower * 0.42;
      const freq = b.ringPower > 0 ? 15 : 2.0;
      b.group.rotation.z = Math.sin(t * freq + b.basePhase) * amp;
      const targetScale = hov ? 1.2 : 1.0;
      b.group.scale.setScalar(THREE.MathUtils.lerp(b.group.scale.x, targetScale, lerpAmt));
      const targetEm = hov ? b.hoverEmissive : b.baseEmissive;
      b.mat.emissiveIntensity = THREE.MathUtils.lerp(b.mat.emissiveIntensity, targetEm, lerpAmt);
    });

    // 4 Stockings Hover Glow & Wiggle
    stockingItems.forEach((s, idx) => {
      const hov = isHovered("stocking", idx);
      if (s.wigglePower > 0) s.wigglePower = Math.max(0, s.wigglePower - dt * 1.4);
      const amp = 0.04 + s.wigglePower * 0.34;
      const freq = s.wigglePower > 0 ? 12 : 1.8;
      s.group.rotation.z = Math.sin(t * freq + s.basePhase) * amp;
      const targetScale = hov ? 1.2 : 1.0;
      s.group.scale.setScalar(THREE.MathUtils.lerp(s.group.scale.x, targetScale, lerpAmt));
      const targetEm = hov ? s.hoverEmissive : s.baseEmissive;
      s.mat.emissiveIntensity = THREE.MathUtils.lerp(s.mat.emissiveIntensity, targetEm, lerpAmt);
    });

    // 6 Gift Boxes Hover Glow & Lid-Pop
    giftEntries.forEach((entry, idx) => {
      const hov = isHovered("gift", idx);
      const targetRingOp = hov ? 0.72 : 0.2 + 0.14 * Math.sin(t * 2.4 + idx);
      entry.ring.material.opacity = THREE.MathUtils.lerp(entry.ring.material.opacity, targetRingOp, lerpAmt);
      entry.ribbonMat.emissiveIntensity = THREE.MathUtils.lerp(
        entry.ribbonMat.emissiveIntensity,
        hov ? 0.85 : 0.12,
        lerpAmt
      );
      entry.boxMat.emissiveIntensity = THREE.MathUtils.lerp(
        entry.boxMat.emissiveIntensity,
        hov ? 0.25 : 0.05,
        lerpAmt
      );
      entry.root.scale.setScalar(THREE.MathUtils.lerp(entry.root.scale.x, hov ? 1.06 : 1.0, lerpAmt));

      if (entry.openedMarker.visible) entry.openedMarker.rotation.y = t * 1.8 + idx;
      if (state.unlocked && !entry.openedMarker.visible && Math.random() < 0.025) {
        const wp = new THREE.Vector3();
        entry.root.getWorldPosition(wp);
        spawn3DBurst(
          new THREE.Vector3(wp.x + (Math.random() - 0.5) * 0.5, 0.7, wp.z + (Math.random() - 0.5) * 0.5),
          1,
          [0xffe084, 0xffa6c9],
          0.16,
          0.42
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
        burstCol[i * 3] = p.r * p.life * 1.25;
        burstCol[i * 3 + 1] = p.g * p.life * 1.25;
        burstCol[i * 3 + 2] = p.b * p.life * 1.25;
      } else {
        burstPos[i * 3 + 1] = -999;
      }
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstGeo.attributes.color.needsUpdate = true;

    // Comfortable anti-glare Bloom
    if (bloomPass) {
      if (state.bloomBoost > 0) state.bloomBoost = Math.max(0, state.bloomBoost - dt * 0.6);
      bloomPass.strength = 0.34 + state.bloomBoost;
    }

    controls.update();
    if (composer) composer.render();
    else renderer.render(scene, camera);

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
