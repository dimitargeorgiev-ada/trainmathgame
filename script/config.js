/* Train Math - shared configuration, saves, emoji loading and sound.
   Kaplay is initialised here so rgb(), loadSprite() etc. exist before COLORS is built. */

kaplay({
  width: 1280,
  height: 720,
  canvas: document.getElementById("game-content"),
  letterbox: true,
  background: [96, 142, 176],
  font: "sans-serif",
});

const stage = document.getElementById("stage");
const fullscreenButton = document.getElementById("fullscreen-toggle");
function syncFullscreenButton() {
  const active = document.fullscreenElement === stage || stage.classList.contains("expanded");
  fullscreenButton.textContent = active ? "Exit fullscreen" : "Fullscreen";
  fullscreenButton.setAttribute("aria-pressed", String(active));
}
async function toggleGameFullscreen() {
  if (stage.classList.contains("expanded")) {
    stage.classList.remove("expanded");
  } else if (document.fullscreenElement === stage) {
    await document.exitFullscreen();
  } else {
    try { await stage.requestFullscreen(); }
    catch { stage.classList.add("expanded"); }
  }
  syncFullscreenButton();
  document.getElementById("game-content").focus();
}
fullscreenButton.addEventListener("click", toggleGameFullscreen);
document.addEventListener("fullscreenchange", syncFullscreenButton);
document.addEventListener("keydown", event => {
  if (event.key.toLowerCase() !== "f" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  toggleGameFullscreen();
});

// Every sprite / icon below is a sprite from https://openmoji.org/
const EMOJI = {
  locomotive: "1F682",
  train: "1F686", station: "1F689", track: "1F6E4",
  ticket: "1F3AB", horn: "1F4EF",
  door: "1F6AA", mute: "1F507", volume: "1F50A",
  alarm: "23F0", stopwatch: "23F1",
  check: "2705", cross: "274C", warn: "26A0",
  lock: "1F512", star: "2B50", coin: "1FA99", trophy: "1F3C6",
  bulb: "1F4A1", book: "1F4D6", gear: "2699",
  home: "1F3E0", pause: "23F8", flag: "1F3C1",
  blue: "1F535", abacus: "1F9EE",
};

function emojiKey(name) { return "emoji_" + EMOJI[name]; }

function loadAllEmoji() {
  for (const name of Object.keys(EMOJI)) {
    loadSprite(emojiKey(name), "assets/emoji/" + EMOJI[name] + ".png");
  }
}

/* Railway rolling stock, station sprites and textured environment artwork.
   Emoji are kept for UI icons, answer badges and the tutorial / result rows. */
const ART = {
  trainNetworker: { file: "train_networker.png", w: 680, h: 119 },
  railCar465: { file: "rail_car_465.png", w: 643, h: 119 },
  atmosphere: { file: "sky_atmosphere.png", w: 1280, h: 720 },
  ballast: { file: "track_ballast.png", w: 512, h: 104 },
  landscape: { file: "landscape.png", w: 2048, h: 320 },
  trainCommuter: { file: "train_commuter.png", w: 622, h: 119 },
  trainHighSpeed: { file: "train_highspeed.png", w: 681, h: 188 },
  railCarSe: { file: "rail_car_se.png", w: 599, h: 119 },
  railCar700: { file: "rail_car_700.png", w: 666, h: 188 },
  station: { file: "station.png", w: 256, h: 160 },
};

function artKey(name) { return "art_" + name; }

function loadAllArt() {
  for (const name of Object.keys(ART)) {
    loadSprite(artKey(name), "assets/art/" + ART[name].file);
  }
}

const COLORS = {
  skyCity: rgb(86, 132, 169),
  skyField: rgb(147, 196, 218),
  skyDusk: rgb(248, 184, 126),
  skySea: rgb(89, 180, 219),
  panel: rgb(17, 24, 29),
  panelLight: rgb(34, 44, 49),
  yellow: rgb(226, 184, 91),
  green: rgb(126, 192, 156),
  red: rgb(255, 91, 92),
  cyan: rgb(143, 191, 207),
  white: rgb(240, 249, 255),
  muted: rgb(158, 178, 190),
  brown: rgb(105, 82, 61),
  grass: rgb(104, 160, 98),
  rail: rgb(74, 82, 88),
};

const PX_PER_M = 12.6;    // Slightly quicker scenery motion at the same indicated speed.
const TRAIN_CAB_X = 470;  // the cab stays here; the world scrolls past it
const GROUND = 616;       // top of the platforms / track bed
const SAVE_KEY = "train-math-save-v1";

const DEFAULT_SAVE = {
  points: 0,
  unlockedRoutes: ["city"],
  ownedTrains: ["class375"],
  selectedTrain: "class375",
  best: {},             // route id -> { stars, score, time }
  leaderboard: [],      // { score, route, stars, date, timeUp }
  muted: false,
  relaxed: false,       // removes the route clock but scores less
  topics: "maths",      // "maths" or "mixed"
  seenTutorial: false,
  asked: [],
};

let save = loadSave();
let regularSave = null;

function loadSave() {
  let data = null;
  try { data = getData(SAVE_KEY, null); } catch (e) { data = null; }
  const base = JSON.parse(JSON.stringify(DEFAULT_SAVE));
  if (!data || typeof data !== "object") return base;
  const merged = Object.assign(base, data);
  if (merged.selectedTrain === "heritage") merged.selectedTrain = "class375";
  merged.ownedTrains = merged.ownedTrains.filter(id => id !== "heritage");
  return merged;
}

function storeSave() {
  if (regularSave !== null) return;
  try { setData(SAVE_KEY, save); } catch (e) { /* private browsing: keep in memory */ }
}

function bankPoints(amount) {
  save.points = Math.max(0, save.points + Math.round(amount));
  storeSave();
}

function addLeaderboardScore(score, routeIndex, stars, timeUp) {
  save.leaderboard.push({
    score: Math.round(score),
    route: routeIndex,
    stars: stars,
    timeUp: !!timeUp,
    date: new Date().toLocaleDateString("en-GB"),
  });
  save.leaderboard.sort((a, b) => b.score - a.score);
  save.leaderboard = save.leaderboard.slice(0, 5);
  storeSave();
}

function mixRGB(a, b, t) {
  t = Math.max(0, Math.min(1, t));
  return rgb(
    Math.round(a.r + (b.r - a.r) * t),
    Math.round(a.g + (b.g - a.g) * t),
    Math.round(a.b + (b.b - a.b) * t)
  );
}

/* Recorded train audio plus synthesised UI effects. */
const BRAKE_TONES = {
  class375: { low: 105, high: 260, filter: 580 },
  class700: { low: 140, high: 340, filter: 760 },
};

const TrainAudio = {
  sets: {},
  activeTrain: null,
  powered: false,
  braking: false,
  syntheticBrake: null,
  brakeNoise: null,
  closingTrain: null,
  closingUntil: 0,
  init() {
    for (const id of ['class375', 'class465', 'class700']) {
      const set = {};
      const files = {motor:'accelerate', opening:'doors_open', closing:'doors_close', horn:'horn'};
      if (id === 'class465') files.deceleration = 'decelerate';
      for (const [key, file] of Object.entries(files)) {
        const audio = new Audio('assets/audio/' + id + '_' + file + '.ogg');
        audio.preload = 'auto';
        audio.volume = 0.65;
        audio.loop = key === 'motor' || key === 'deceleration';
        set[key] = audio;
      }
      this.sets[id] = set;
    }
  },
  play(audio) {
    const result = audio.play();
    if (result) result.catch(() => { /* Browser may require a key/click first. */ });
  },
  doors(trainId, open) {
    const set = this.sets[trainId];
    if (!set) return false;
    const audio = open ? set.opening : set.closing;
    set.opening.pause();
    set.closing.pause();
    audio.currentTime = 0;
    this.closingTrain = open ? null : trainId;
    this.closingUntil = open ? 0 : performance.now() + (Number.isFinite(audio.duration) ? audio.duration : 3) * 1000;
    if (Sfx.muted) return true;
    this.play(audio);
    return true;
  },
  doorsClosing(trainId) {
    if (this.closingTrain !== trainId) return false;
    const audio = this.sets[trainId].closing;
    if (audio.ended || audio.error) return false;
    return (!audio.paused && !Sfx.muted) || performance.now() < this.closingUntil;
  },
  soundHorn(trainId) {
    const set = this.sets[trainId];
    if (Sfx.muted) return;
    const horn = set?.horn;
    if (!horn || horn.error) { Sfx.play("horn"); return; }
    // Audio.update() switches sets on its first frame. Initialise it before
    // playing so a horn sounded just after entering a route isn't stopped.
    if (this.activeTrain !== trainId) {
      this.stop();
      this.activeTrain = trainId;
    }
    horn.currentTime = 0;
    horn.volume = 1;
    horn.play()?.catch(error => {
      if (error.name !== "AbortError" && this.activeTrain === trainId) Sfx.play("horn");
    });
  },
  updateSyntheticBrake(trainId, speedLevel, pressure) {
    const profile = BRAKE_TONES[trainId];
    if (!profile || pressure <= 0) {
      this.stopSyntheticBrake();
      return;
    }
    const ctx = Sfx.ensure();
    if (!ctx) return;
    if (!this.syntheticBrake) {
      if (!this.brakeNoise) {
        const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        this.brakeNoise = buffer;
      }
      const tone = ctx.createOscillator();
      tone.type = "triangle";
      const noise = ctx.createBufferSource();
      noise.buffer = this.brakeNoise;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = profile.filter;
      filter.Q.value = 0.7;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      noise.connect(filter).connect(gain);
      tone.connect(gain).connect(ctx.destination);
      tone.start();
      noise.start();
      this.syntheticBrake = { tone, noise, gain };
    }
    const { tone, gain } = this.syntheticBrake;
    const now = ctx.currentTime;
    tone.frequency.setTargetAtTime(profile.low + (profile.high - profile.low) * speedLevel, now, 0.06);
    gain.gain.setTargetAtTime(pressure * (0.025 + speedLevel * 0.07), now, 0.05);
  },
  stopSyntheticBrake(immediate = false) {
    if (!this.syntheticBrake) return;
    const { tone, noise, gain } = this.syntheticBrake;
    this.syntheticBrake = null;
    const now = Sfx.ctx.currentTime;
    if (immediate) gain.disconnect();
    else gain.gain.setTargetAtTime(0, now, 0.025);
    tone.stop(now + (immediate ? 0 : 0.12));
    noise.stop(now + (immediate ? 0 : 0.12));
  },
  update(trainId, powered, speed, delta, brakePressure = 0) {
    if (this.activeTrain !== trainId) {
      this.stop();
      this.activeTrain = trainId;
    }
    const set = this.sets[trainId];
    if (!set) return;
    const motor = set.motor;
    const moving = Math.abs(speed) > 0.5 && !Sfx.muted;
    const decelerating = moving && brakePressure > 0.02;
    const active = !Sfx.muted && !decelerating && (moving || powered);
    const speedLevel = Math.min(Math.abs(speed) / 100, 1);
    const target = active ? (powered ? 0.35 : 0.16) + speedLevel * 0.25 : 0;
    const recordedBrake = set.deceleration && !set.deceleration.error;
    this.updateSyntheticBrake(trainId, speedLevel, decelerating && !recordedBrake ? brakePressure : 0);
    // Keep playback position through changes in traction; crossfade between
    // power/coasting and braking rather than restarting the clip every frame.
    const brakeVolume = decelerating && recordedBrake ? brakePressure * (0.4 + speedLevel * 0.2) : 0;
    for (const [audio, volume] of [[motor, target], [set.deceleration, brakeVolume]]) {
      if (!audio) continue;
      if (volume > 0 && audio.paused) {
        audio.volume = 0;
        this.play(audio);
      }
      audio.volume += (volume - audio.volume) * Math.min(1, delta * 8);
      if (volume === 0 && audio.volume < 0.005) {
        audio.pause();
        audio.currentTime = 0;
      }
    }
    this.powered = active;
    this.braking = decelerating;
  },
  stop() {
    this.stopSyntheticBrake(true);
    for (const set of Object.values(this.sets)) {
      for (const audio of Object.values(set)) {
        audio.pause();
        audio.currentTime = 0;
      }
      set.motor.volume = 0;
      if (set.deceleration) set.deceleration.volume = 0;
    }
    this.powered = false;
    this.braking = false;
    this.activeTrain = null;
  },
};
TrainAudio.init();

const Sfx = {
  ctx: null,
  muted: !!save.muted,
  musicTimer: null,
  musicStep: 0,

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },

  tone(freq, dur, opts = {}) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type || "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (opts.slide) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freq + opts.slide), ctx.currentTime + dur
      );
    }
    const vol = opts.vol === undefined ? 0.045 : opts.vol;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  },

  noise(dur = 0.18, vol = 0.06) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const frames = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.buffer = buffer;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  },

  play(name) {
    switch (name) {
      case "click": this.tone(640, 0.06, { vol: 0.035 }); break;
      case "hover": this.tone(880, 0.03, { type: "sine", vol: 0.013 }); break;
      case "locked": this.tone(150, 0.20, { type: "sawtooth", vol: 0.04, slide: -70 }); break;
      case "door": this.noise(0.30, 0.05); this.tone(420, 0.16, { type: "sine", vol: 0.025 }); break;
      case "horn":
        this.tone(392, 0.28, { type: "sawtooth", vol: 0.045 });
        setTimeout(() => this.tone(523, 0.32, { type: "sawtooth", vol: 0.045 }), 150);
        break;
      case "warning": this.tone(760, 0.09, { type: "square", vol: 0.025 }); break;
      case "correct":
        this.tone(660, 0.10, { vol: 0.05 });
        setTimeout(() => this.tone(990, 0.18, { vol: 0.05 }), 95);
        break;
      case "wrong": this.tone(250, 0.16, { type: "sawtooth", vol: 0.035, slide: -90 }); break;
      case "coin":
        this.tone(980, 0.08, { vol: 0.035 });
        setTimeout(() => this.tone(1320, 0.10, { vol: 0.03 }), 55);
        break;
      case "buy":
        this.tone(740, 0.10, { vol: 0.04 });
        setTimeout(() => this.tone(1100, 0.14, { vol: 0.04 }), 85);
        break;
      case "fanfare":
        [523, 659, 784, 1047].forEach((f, i) =>
          setTimeout(() => this.tone(f, 0.20, { vol: 0.045 }), i * 115));
        break;
    }
  },

  startMusic(kind) {
    this.stopMusic();
    if (this.muted) return;
    if (kind === 'drive' || kind === 'country') return;
    const tracks = {
      menu: [262, 330, 392, 523, 392, 330],
      drive: [196, 247, 294, 392, 294, 247],
      country: [220, 277, 330, 440, 330, 277],
      win: [392, 523, 659, 784],
    };
    const notes = tracks[kind] || tracks.menu;
    const gap = kind === "drive" || kind === "country" ? 300 : 420;
    this.musicStep = 0;
    this.musicTimer = setInterval(() => {
      const f = notes[this.musicStep % notes.length];
      this.tone(f, gap / 1000 * 0.7, { type: "sine", vol: 0.014 });
      this.musicStep++;
    }, gap);
  },

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    save.muted = this.muted;
    storeSave();
    if (this.muted) { this.stopMusic(); TrainAudio.stop(); }
    else this.startMusic("menu");
    return this.muted;
  },
};
