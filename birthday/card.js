/* qen.us Birthday Greeting Card — logic (US English only; no Korean hardcoded in file).
   User runtime input (?from name, ?msg blessing) may be any language; rendered via textContent only. */
'use strict';

const DEFAULT_CONFIG = {
  occasion: "birthday",
  background: "assets/bg.jpg",
  backgroundOff: "assets/bg_off.jpg",
  songs: [
    { id: "1", label: "Candlelight Music Box", file: "assets/song1.mp3" },
    { id: "2", label: "Midnight Velvet Piano", file: "assets/song2.mp3" },
    { id: "3", label: "Golden Celebration Chimes", file: "assets/song3.mp3" }
  ],
  palette: { base: "#120b24", accent1: "#ff7aa2", gold: "#ffd54a", text: "#fff6fb" },
  trigger: { object: "gift", hint: "Tap the gift to open" },
  secondTrigger: { object: "spark", hint: "Tap the spark to light the candles" },
  starTopPct: 33.5,
  lightUp: true,
  shootingStar: true,
  title: "Happy Birthday",
  blessingDefault: "Wishing you a year filled with joy, laughter, and bright moments.",
  signature: "With love, {name}",
  maxName: 20,
  maxMsg: 60,
  homeUrl: "../index.html"
};

let CONFIG = structuredClone(DEFAULT_CONFIG);
const BAD_WORDS = ["fuck", "shit", "bitch", "asshole"];
const reduceMotion = matchMedia("(prefers-reduced-motion:reduce)").matches;
const $ = (id) => document.getElementById(id);

function clean(v, max) {
  let s = (v || "").toString().slice(0, max).trim();
  for (const w of BAD_WORDS) s = s.replace(new RegExp(w, "ig"), "*".repeat(w.length));
  return s;
}

function trackEvent(name, eventParams) {
  if (typeof gtag === "function") {
    gtag("event", name, eventParams || {});
  }
}

function detectMsgLang(msg) {
  const s = (msg || "").trim();
  if (!s) return "default_en";
  if (/[\uac00-\ud7af\u3131-\u318e]/.test(s)) return "ko";
  if (/[\u3040-\u30ff]/.test(s)) return "ja";
  if (/[\u4e00-\u9fff]/.test(s)) return "zh";
  if (/[\u0600-\u06ff]/.test(s)) return "ar";
  if (/[\u0400-\u04ff]/.test(s)) return "cyrillic";
  return "latin_custom";
}

function getSongObj(id) {
  return (CONFIG.songs || []).find((s) => s.id === String(id)) || (CONFIG.songs && CONFIG.songs[0]);
}

function getStudioEventParams() {
  const msgEl = $("stMsg");
  const msgVal = clean(msgEl ? msgEl.value : "", CONFIG.maxMsg);
  const songObj = getSongObj(selectedSongId);
  return {
    occasion: CONFIG.occasion || "birthday",
    song_id: String(selectedSongId || "1"),
    song_label: songObj ? songObj.label : "Song " + String(selectedSongId || "1"),
    msg_lang: detectMsgLang(msgVal),
    has_custom_msg: Boolean(msgVal),
    ui_lang: (navigator.language || "unknown").slice(0, 10)
  };
}

const params = new URLSearchParams(location.search);
let fromName = clean(params.get("from"), DEFAULT_CONFIG.maxName) || "Friend";
let customMsg = clean(params.get("msg"), DEFAULT_CONFIG.maxMsg);
let selectedSongId = params.get("song") || "1";
let isStudioMode = params.get("make") === "1";

/* ================= Audio: BGM + Web Audio Bell/Candle SFX ================= */
const bgm = $("bgm");
bgm.loop = true;
const soundToggle = $("soundToggle");
const replayBtn = $("replayBtn");
const makeOwnBtn = $("makeOwnBtn");
let isMuted = false;
let bgmStarted = false;
let bgmFadeTimer = null;
let stateTimers = [];
let hasGesture = false;
let sfxAc = null;
let sfxMaster = null;

function addStateTimer(fn, ms) {
  const id = setTimeout(fn, ms);
  stateTimers.push(id);
  return id;
}
function clearStateTimers() {
  while (stateTimers.length) clearTimeout(stateTimers.pop());
}

function getSfxCtx() {
  if (isMuted) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!sfxAc || sfxAc.state === "closed") {
      sfxAc = new AC();
      sfxMaster = sfxAc.createGain();
      sfxMaster.gain.value = isMuted ? 0 : 1.0;
      sfxMaster.connect(sfxAc.destination);
    }
    if (sfxAc.state === "suspended") {
      sfxAc.resume().catch(() => {});
    }
    return { ac: sfxAc, master: sfxMaster };
  } catch (e) {
    return null;
  }
}

function playBellNote(ctxObj, freq, startTime, peak, dur) {
  const { ac, master } = ctxObj;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.exponentialRampToValueAtTime(peak, startTime + 0.014);
  g.gain.exponentialRampToValueAtTime(0.0007, startTime + dur);
  osc.connect(g).connect(master);
  osc.start(startTime);
  osc.stop(startTime + dur + 0.06);

  const over = ac.createOscillator();
  const og = ac.createGain();
  over.type = "sine";
  over.frequency.value = freq * 2;
  og.gain.setValueAtTime(0.0001, startTime);
  og.gain.exponentialRampToValueAtTime(peak * 0.22, startTime + 0.012);
  og.gain.exponentialRampToValueAtTime(0.0005, startTime + dur * 0.55);
  over.connect(og).connect(master);
  over.start(startTime);
  over.stop(startTime + dur * 0.65);
}

function startBgm(songId) {
  const s = getSongObj(songId || selectedSongId);
  if (!s) return;
  if (bgm.getAttribute("src") !== s.file) {
    bgm.src = s.file;
  }
  if (isMuted) return;
  bgm.volume = 0.02;
  bgm.play().then(() => {
    bgmStarted = true;
    clearInterval(bgmFadeTimer);
    let v = 0.02;
    bgmFadeTimer = setInterval(() => {
      v = Math.min(0.8, v + 0.03);
      bgm.volume = v;
      if (v >= 0.8) clearInterval(bgmFadeTimer);
    }, 100);
  }).catch(() => {});
}

soundToggle.addEventListener("click", () => {
  hasGesture = true;
  isMuted = !isMuted;
  soundToggle.textContent = isMuted ? "\uD83D\uDD07" : "\uD83D\uDD0A";
  bgm.muted = isMuted;
  if (sfxMaster && sfxAc) {
    sfxMaster.gain.setTargetAtTime(isMuted ? 0 : 1.0, sfxAc.currentTime, 0.02);
  }
  if (!isMuted && bgmStarted && bgm.paused) {
    bgm.play().catch(() => {});
  }
});

function playGiftAppearSfx() {
  if (isMuted) return;
  if (!hasGesture && !(navigator.userActivation && navigator.userActivation.hasBeenActive)) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const now = ctxObj.ac.currentTime + 0.02;
  playBellNote(ctxObj, 880, now, 0.22, 0.5);
  playBellNote(ctxObj, 1318.5, now + 0.12, 0.22, 0.66);
}

function playShootingStarSfx() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const { ac, master } = ctxObj;
  const now = ac.currentTime + 0.02;

  const glide = ac.createOscillator();
  const gg = ac.createGain();
  glide.type = "sine";
  glide.frequency.setValueAtTime(1568, now);
  glide.frequency.exponentialRampToValueAtTime(784, now + 0.54);
  gg.gain.setValueAtTime(0.0001, now);
  gg.gain.exponentialRampToValueAtTime(0.24, now + 0.07);
  gg.gain.exponentialRampToValueAtTime(0.0007, now + 0.62);
  glide.connect(gg).connect(master);
  glide.start(now);
  glide.stop(now + 0.7);

  playBellNote(ctxObj, 1318.5, now + 0.4, 0.24, 0.68);
  playBellNote(ctxObj, 1760, now + 0.54, 0.2, 0.76);
}

function playLightupChime() {
  if (isMuted) return;
  const ctxObj = getSfxCtx();
  if (!ctxObj) return;
  const notes = [880, 1046.5, 1318.5, 1567.98, 1760, 2093];
  const now = ctxObj.ac.currentTime + 0.05;
  const step = Math.max(0.11, (SWEEP_MS / 1000) / (notes.length + 1));
  notes.forEach((f, i) => {
    playBellNote(ctxObj, f, now + i * step, 0.25, 0.88);
  });
}

/* ================= Canvas particles & candle-light glints ================= */
const cv = $("fx"), ctx = cv.getContext("2d");
let W = 390, H = 844, dpr = 1;

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = cv.clientWidth || innerWidth;
  H = cv.clientHeight || innerHeight;
  cv.width = W * dpr;
  cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize);

function sprite(color) {
  const s = 40, c = document.createElement("canvas");
  c.width = c.height = s;
  const g = c.getContext("2d"), grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, color);
  grd.addColorStop(0.35, color.replace("1)", ".55)"));
  grd.addColorStop(1, color.replace("1)", "0)"));
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  return c;
}
const dotGold = sprite("rgba(255,220,130,1)");
const dotRose = sprite("rgba(255,148,186,1)");
const dotWarm = sprite("rgba(255,248,220,1)");

let bokeh = [], embers = [], glints = [], shoot = null;
let embersOn = false;
let sweepActive = false, sweepStart = 0;
const SWEEP_MS = reduceMotion ? 300 : 2800;

function initParticles() {
  resize();
  const n = reduceMotion ? 40 : 90;
  bokeh = Array.from({ length: n }, () => {
    const big = Math.random() < 0.35;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: big ? 6 + Math.random() * 10 : 1.4 + Math.random() * 2.4,
      o: big ? 0.08 + Math.random() * 0.1 : 0.25 + Math.random() * 0.35,
      vy: -(0.14 + Math.random() * 0.32),
      vx: (Math.random() - 0.5) * 0.2,
      rose: Math.random() < 0.32
    };
  });
}

function getBgImgRect() {
  const Z = 1.08; /* keep in sync with .bg-layer size (108%) */
  const SY = 0.02;
  const ratio = 1080 / 1920;
  const viewRatio = W / H;
  let x, y, w, h;
  if (viewRatio > ratio) {
    w = W; h = W / ratio; x = 0; y = (H - h) / 2;
  } else {
    h = H; w = H * ratio; x = (W - w) / 2; y = 0;
  }
  const cx = W / 2, cy = H / 2;
  x = cx - (cx - x) * Z;
  y = cy - (cy - y) * Z + SY * H;
  return { x, y, w: w * Z, h: h * Z };
}

function fireShootingStar() {
  if (!CONFIG.shootingStar) return;
  playShootingStarSfx();
  const rect = getBgImgRect();
  const targetX = rect.x + rect.w * 0.50;
  const targetY = rect.y + rect.h * ((CONFIG.starTopPct || 33.5) / 100);
  const startX = W * 0.88;
  const startY = H * 0.06;
  shoot = {
    x: startX, y: startY,
    sx: startX, sy: startY,
    tx: targetX, ty: targetY,
    p: 0, trail: []
  };
}

function drawGlint(x, y, size, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#fff8dc";
  ctx.beginPath();
  const inner = size * 0.18;
  ctx.moveTo(0, -size);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(size, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, size);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-size, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function scheduleCandleGlints() {
  glints = [];
  const rect = getBgImgRect();
  /* 5 candle flame spots across center cake */
  const candleSpots = [
    { xn: 0.34, yn: 0.365, d: 180, s: 11 },
    { xn: 0.405, yn: 0.382, d: 340, s: 12 },
    { xn: 0.502, yn: 0.348, d: 60, s: 15 },
    { xn: 0.598, yn: 0.380, d: 280, s: 12 },
    { xn: 0.662, yn: 0.366, d: 440, s: 11 }
  ];
  candleSpots.forEach((c) => {
    glints.push({
      x: rect.x + rect.w * c.xn,
      y: rect.y + rect.h * c.yn,
      triggerT: c.d,
      size: c.s
    });
  });
  for (let i = 0; i < 12; i++) {
    glints.push({
      x: rect.x + rect.w * (0.28 + Math.random() * 0.44),
      y: rect.y + rect.h * (0.45 + Math.random() * 0.18),
      triggerT: 650 + i * 110,
      size: 4 + Math.random() * 4.5
    });
  }
}

function startPhotoSweep() {
  const bgOn = $("bgOn");
  if (!CONFIG.lightUp) {
    bgOn.classList.add("full");
    return;
  }
  bgOn.classList.remove("full");
  bgOn.style.setProperty("--sweep", "24%");
  bgOn.classList.add("lit");
  sweepStart = performance.now();
  sweepActive = true;
  scheduleCandleGlints();
}

function draw(t) {
  ctx.clearRect(0, 0, W, H);

  if (sweepActive) {
    const elapsed = performance.now() - sweepStart;
    const raw = Math.min(1, elapsed / SWEEP_MS);
    const eased = 1 - Math.pow(1 - raw, 1.85);
    const pct = 24 + eased * 88;
    $("bgOn").style.setProperty("--sweep", pct.toFixed(2) + "%");
    if (raw >= 1) {
      sweepActive = false;
      $("bgOn").classList.add("full");
    }
  }

  /* floating champagne & rose-gold bokeh */
  for (const f of bokeh) {
    f.y += f.vy;
    f.x += f.vx + Math.sin((t + f.y) / 1100) * 0.12;
    if (f.y < -24) { f.y = H + 24; f.x = Math.random() * W; }
    ctx.globalAlpha = f.o * (embersOn ? 1.35 : 0.75);
    const img = f.rose ? dotRose : dotGold;
    ctx.drawImage(img, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
  }

  /* warm candle embers rising after reveal */
  if (embersOn) {
    if (embers.length < (reduceMotion ? 10 : 28) && Math.random() < 0.28) {
      embers.push({
        x: W * 0.5 + (Math.random() - 0.5) * W * 0.42,
        y: H * 0.46 + Math.random() * H * 0.18,
        r: 1.6 + Math.random() * 2.2,
        o: 0.48 + Math.random() * 0.35,
        vy: 0.28 + Math.random() * 0.42
      });
    }
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.y -= e.vy;
      e.o -= 0.0045;
      if (e.o <= 0) { embers.splice(i, 1); continue; }
      ctx.globalAlpha = e.o;
      ctx.drawImage(dotWarm, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
    }
  }

  /* shooting wish spark gliding to center candle */
  if (shoot) {
    shoot.p += 0.024;
    const ease = 1 - Math.pow(1 - Math.min(1, shoot.p), 3);
    shoot.x = shoot.sx + (shoot.tx - shoot.sx) * ease;
    shoot.y = shoot.sy + (shoot.ty - shoot.sy) * ease - Math.sin(ease * Math.PI) * 26;
    shoot.trail.push({ x: shoot.x, y: shoot.y });
    if (shoot.trail.length > 20) shoot.trail.shift();

    const fade = shoot.p > 0.85 ? Math.max(0, (1 - shoot.p) / 0.15) : 1;
    for (let i = 0; i < shoot.trail.length; i++) {
      const pt = shoot.trail[i], a = (i / shoot.trail.length) * fade * 0.72;
      ctx.globalAlpha = a;
      ctx.drawImage(dotGold, pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = fade;
    ctx.drawImage(dotWarm, shoot.x - 9, shoot.y - 9, 18, 18);
    drawGlint(shoot.x, shoot.y, 10, fade);
    if (shoot.p >= 1) shoot = null;
  }

  /* candle ignition glints */
  if (glints.length) {
    const elapsed = performance.now() - sweepStart;
    let alive = false;
    for (const g of glints) {
      const age = elapsed - g.triggerT;
      if (age < 0) { alive = true; continue; }
      if (age > 700) continue;
      alive = true;
      const pulse = Math.sin((age / 700) * Math.PI);
      drawGlint(g.x, g.y, g.size * (0.6 + 0.45 * pulse), pulse * 0.92);
    }
    if (!alive) glints = [];
  }

  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}

/* ================= State machine ================= */
let state = "intro";
const card = $("card"), share = $("share"), hint = $("hint"), trigger = $("trigger"), star = $("star");
const senderTop = $("senderTop"), studio = $("studio"), studioBackdrop = $("studioBackdrop");

function applyCardContent() {
  document.documentElement.style.setProperty("--base", CONFIG.palette.base);
  document.documentElement.style.setProperty("--accent1", CONFIG.palette.accent1);
  document.documentElement.style.setProperty("--gold", CONFIG.palette.gold);
  document.documentElement.style.setProperty("--text", CONFIG.palette.text);

  const bgOff = $("bgOff");
  const bgOn = $("bgOn");
  bgOff.onerror = () => { bgOff.style.display = "none"; };
  bgOn.onerror = () => { bgOn.style.display = "none"; };
  bgOff.src = CONFIG.backgroundOff || CONFIG.background;
  bgOn.src = CONFIG.background;

  senderTop.textContent = fromName + " sent you a birthday card";
  hint.textContent = CONFIG.trigger.hint;
  $("title").textContent = CONFIG.title;
  $("blessing").textContent = customMsg || CONFIG.blessingDefault;
  $("signature").textContent = CONFIG.signature.replace("{name}", fromName);
  $("backHome").href = CONFIG.homeUrl || "../index.html";

  const rect = getBgImgRect();
  const ax = rect.x + rect.w * 0.50;
  const ay = rect.y + rect.h * ((CONFIG.starTopPct || 33.5) / 100);
  star.style.left = (ax / W * 100).toFixed(2) + "%";
  star.style.top = (ay / H * 100).toFixed(2) + "%";
}

function resetExperienceToIntro() {
  clearStateTimers();
  clearInterval(bgmFadeTimer);
  bgm.pause();
  bgm.currentTime = 0;
  bgmStarted = false;

  state = "intro";
  embersOn = false;
  embers = [];
  sweepActive = false;
  glints = [];
  shoot = null;
  applyCardContent();

  const bgOn = $("bgOn");
  bgOn.classList.remove("lit", "full");
  bgOn.style.setProperty("--sweep", "-12%");

  senderTop.classList.remove("hide");
  senderTop.classList.add("show");

  replayBtn.hidden = true;
  makeOwnBtn.hidden = false;
  trigger.style.display = "";
  star.hidden = true;
  star.style.display = "";
  hint.style.display = "";
  hint.classList.remove("star-hint");
  hint.textContent = CONFIG.trigger.hint;

  card.classList.remove("show");
  card.setAttribute("aria-hidden", "true");
  share.classList.remove("show");
  share.setAttribute("aria-hidden", "true");

  if (!isStudioMode) {
    playGiftAppearSfx();
  }
}

function toStarFalling() {
  if (state !== "intro") return;
  hasGesture = true;
  state = "starFalling";
  trackEvent("card_open", {
    occasion: CONFIG.occasion || "birthday",
    song_id: String(selectedSongId || "1"),
    has_custom_msg: Boolean(customMsg),
    has_from_name: Boolean(params.get("from"))
  });
  replayBtn.hidden = false;
  makeOwnBtn.hidden = true;
  trigger.style.display = "none";
  senderTop.classList.add("hide");

  startBgm(selectedSongId);
  fireShootingStar();

  hint.textContent = "";
  addStateTimer(() => {
    star.hidden = false;
    hint.classList.add("star-hint");
    hint.textContent = CONFIG.secondTrigger.hint;
  }, reduceMotion ? 200 : 850);
}

function toRevealed() {
  if (state !== "starFalling") return;
  hasGesture = true;
  state = "revealed";
  trackEvent("card_candles_lit", {
    occasion: CONFIG.occasion || "birthday",
    song_id: String(selectedSongId || "1")
  });
  replayBtn.hidden = false;
  makeOwnBtn.hidden = true;
  star.style.display = "none";
  hint.style.display = "none";

  startPhotoSweep();
  playLightupChime();
  embersOn = true;

  addStateTimer(() => {
    card.classList.add("show");
    card.setAttribute("aria-hidden", "false");
  }, reduceMotion ? 250 : 2800);

  addStateTimer(() => {
    share.classList.add("show");
    share.setAttribute("aria-hidden", "false");
  }, reduceMotion ? 600 : 3350);
}

trigger.addEventListener("click", toStarFalling);
star.addEventListener("click", toRevealed);
replayBtn.addEventListener("click", () => {
  hasGesture = true;
  resetExperienceToIntro();
});

/* ================= URL Builder & Share ================= */
function buildCardUrl(nameVal, msgVal, songVal) {
  const name = clean(nameVal, CONFIG.maxName);
  const msg = clean(msgVal, CONFIG.maxMsg);
  const u = new URL(location.origin + location.pathname);
  if (name) u.searchParams.set("from", name);
  if (msg) u.searchParams.set("msg", msg);
  if (songVal && String(songVal) !== "1") u.searchParams.set("song", String(songVal));
  return u.toString();
}

function showToast(el, txt) {
  el.textContent = txt;
  el.hidden = false;
}

$("create").addEventListener("click", () => {
  const val = clean($("nameInput").value, CONFIG.maxName);
  if (!val) {
    $("nameInput").focus();
    showToast($("toast"), "Please enter your name first.");
    return;
  }
  $("shareBtns").hidden = false;
  showToast($("toast"), "Your card link is ready below.");
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "birthday",
    method: "quick_send",
    song_id: "1"
  });
});

async function handleShare(url, toastEl) {
  if (navigator.share) {
    try {
      await navigator.share({ title: CONFIG.title, text: "A Birthday card for you", url });
      return;
    } catch (e) { /* user cancelled */ }
  }
  await navigator.clipboard.writeText(url);
  showToast(toastEl, "Link copied! Paste it anywhere.");
}

$("shareBtn").addEventListener("click", () => {
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "birthday",
    method: "quick_share",
    song_id: "1"
  });
  handleShare(buildCardUrl($("nameInput").value, "", "1"), $("toast"));
});
$("copyBtn").addEventListener("click", async () => {
  trackEvent("card_share", {
    occasion: CONFIG.occasion || "birthday",
    method: "quick_copy",
    song_id: "1"
  });
  await navigator.clipboard.writeText(buildCardUrl($("nameInput").value, "", "1"));
  showToast($("toast"), "Link copied! Paste it anywhere.");
});

/* ================= Studio Mode (?make=1) ================= */
let previewAudio = new Audio();
let previewingId = null;

function stopPreviewAudio() {
  previewAudio.pause();
  previewAudio.currentTime = 0;
  previewingId = null;
  renderSongList();
}

function renderSongList() {
  const list = $("songList");
  list.innerHTML = "";
  (CONFIG.songs || []).forEach((s) => {
    const row = document.createElement("div");
    row.className = "song-item" + (String(s.id) === String(selectedSongId) ? " active" : "");

    const pickBtn = document.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = "song-pick";
    pickBtn.setAttribute("role", "radio");
    pickBtn.setAttribute("aria-checked", String(s.id) === String(selectedSongId) ? "true" : "false");

    const dot = document.createElement("span");
    dot.className = "song-dot";
    const lbl = document.createElement("span");
    lbl.textContent = s.label;
    pickBtn.append(dot, lbl);

    pickBtn.addEventListener("click", () => {
      selectedSongId = String(s.id);
      renderSongList();
    });

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "song-play";
    const isPlaying = previewingId === String(s.id);
    playBtn.textContent = isPlaying ? "Stop" : "Listen";
    playBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      selectedSongId = String(s.id);
      if (isPlaying) {
        stopPreviewAudio();
      } else {
        previewAudio.src = s.file;
        previewAudio.volume = 0.8;
        previewingId = String(s.id);
        previewAudio.play().catch(() => {});
        renderSongList();
      }
    });

    row.append(pickBtn, playBtn);
    list.appendChild(row);
  });
}

function openStudio() {
  isStudioMode = true;
  replayBtn.hidden = true;
  studioBackdrop.hidden = false;
  studioBackdrop.setAttribute("aria-hidden", "false");
  studio.hidden = false;
  studio.setAttribute("aria-hidden", "false");
  if (params.get("from")) $("stName").value = clean(params.get("from"), CONFIG.maxName);
  if (params.get("msg")) $("stMsg").value = clean(params.get("msg"), CONFIG.maxMsg);
  $("stCount").textContent = ($("stMsg").value.length) + "/" + CONFIG.maxMsg;
  renderSongList();
}

function closeStudio() {
  stopPreviewAudio();
  isStudioMode = false;
  studioBackdrop.hidden = true;
  studioBackdrop.setAttribute("aria-hidden", "true");
  studio.hidden = true;
  studio.setAttribute("aria-hidden", "true");
}

$("stMsg").addEventListener("input", () => {
  $("stCount").textContent = $("stMsg").value.length + "/" + CONFIG.maxMsg;
});

$("openStudio").addEventListener("click", (e) => {
  e.preventDefault();
  bgm.pause();
  openStudio();
});

makeOwnBtn.addEventListener("click", () => {
  hasGesture = true;
  bgm.pause();
  openStudio();
});

$("studioClose").addEventListener("click", () => {
  closeStudio();
});

studioBackdrop.addEventListener("click", (e) => {
  if (e.target === studioBackdrop) closeStudio();
});

$("stPreview").addEventListener("click", () => {
  hasGesture = true;
  fromName = clean($("stName").value, CONFIG.maxName) || "Friend";
  customMsg = clean($("stMsg").value, CONFIG.maxMsg);
  closeStudio();
  resetExperienceToIntro();
});

$("stCreate").addEventListener("click", () => {
  const val = clean($("stName").value, CONFIG.maxName);
  if (!val) {
    $("stName").focus();
    showToast($("stToast"), "Please enter your name first.");
    return;
  }
  $("stShareBtns").hidden = false;
  showToast($("stToast"), "Your custom card link is ready below.");
  trackEvent("card_create", {
    action: "create_link",
    ...getStudioEventParams()
  });
});

$("stShareBtn").addEventListener("click", () => {
  trackEvent("card_share", {
    method: "studio_share",
    ...getStudioEventParams()
  });
  handleShare(buildCardUrl($("stName").value, $("stMsg").value, selectedSongId), $("stToast"));
});
$("stCopyBtn").addEventListener("click", async () => {
  const studioParams = getStudioEventParams();
  trackEvent("card_create", {
    action: "copy_link",
    ...studioParams
  });
  trackEvent("card_share", {
    method: "studio_copy",
    ...studioParams
  });
  await navigator.clipboard.writeText(buildCardUrl($("stName").value, $("stMsg").value, selectedSongId));
  showToast($("stToast"), "Link copied! Paste it anywhere.");
});

/* ================= Boot ================= */
async function boot() {
  try {
    const res = await fetch("config.json", { cache: "no-cache" });
    if (res.ok) {
      const loaded = await res.json();
      CONFIG = { ...DEFAULT_CONFIG, ...loaded, palette: { ...DEFAULT_CONFIG.palette, ...(loaded.palette || {}) } };
      fromName = clean(params.get("from"), CONFIG.maxName) || "Friend";
      customMsg = clean(params.get("msg"), CONFIG.maxMsg);
    }
  } catch (e) { /* file:// fallback uses DEFAULT_CONFIG */ }

  initParticles();
  requestAnimationFrame(draw);
  resetExperienceToIntro();

  if (isStudioMode) {
    openStudio();
  }
}

boot();
