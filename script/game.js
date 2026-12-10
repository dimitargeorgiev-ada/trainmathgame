/* Train Math - Kaplay scenes and gameplay.
   Twelve storyboard frames: title, routes, train shed, departure, cruising,
   red signal, platform approach, station question, correct / retry,
   countryside and results. */

loadAllEmoji();
loadAllArt();

function goto(sceneName, ...args) {
  TrainAudio.stop();
  Sfx.stopMusic();
  setCursor("default");
  go(sceneName, ...args);
}

/* ---------- small drawing helpers ---------- */

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function hash(n) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function panel(x, y, w, h, opts = {}) {
  const comps = [
    rect(w, h, { radius: opts.radius === undefined ? 4 : opts.radius }),
    pos(x, y),
    color(COLORS.panel.r, COLORS.panel.g, COLORS.panel.b),
    opacity(opts.opacity === undefined ? 0.94 : opts.opacity),
    outline(opts.outline === undefined ? 1 : opts.outline, opts.border || COLORS.yellow),
    z(opts.z === undefined ? 0 : opts.z),
  ];
  if (opts.fixed) comps.push(fixed());
  if (opts.tag) comps.push(opts.tag);
  return add(comps);
}

function label(str, x, y, size, opts = {}) {
  const comps = [
    text(str, { size: size, align: opts.align || "left", width: opts.width }),
    pos(x, y),
    anchor(opts.anchor || "topleft"),
    color((opts.color || COLORS.white).r, (opts.color || COLORS.white).g, (opts.color || COLORS.white).b),
    opacity(opts.opacity === undefined ? 1 : opts.opacity),
    z(opts.z === undefined ? 5 : opts.z),
  ];
  if (opts.fixed) comps.push(fixed());
  if (opts.tag) comps.push(opts.tag);
  return add(comps);
}

function emo(name, x, y, size, opts = {}) {
  const tint = opts.tint || rgb(255, 255, 255);
  const comps = [
    sprite(emojiKey(name)),
    pos(x, y),
    anchor(opts.anchor || "center"),
    scale(size / 128),
    rotate(opts.angle || 0),
    color(tint.r, tint.g, tint.b),
    opacity(opts.opacity === undefined ? 1 : opts.opacity),
    z(opts.z === undefined ? 5 : opts.z),
  ];
  if (opts.fixed) comps.push(fixed());
  if (opts.tag) comps.push(opts.tag);
  return add(comps);
}

/* Custom sprite helper. `height` is the on-screen height; width follows the
   sprite's real aspect ratio so trains and buildings are never squashed. */
function art(name, x, y, height, opts = {}) {
  const info = ART[name];
  if (!info) throw new Error("Unknown art sprite: " + name);
  const tint = opts.tint || rgb(255, 255, 255);
  const comps = [
    sprite(artKey(name)),
    pos(x, y),
    anchor(opts.anchor || "center"),
    scale(height / info.h),
    rotate(opts.angle || 0),
    color(tint.r, tint.g, tint.b),
    opacity(opts.opacity === undefined ? 1 : opts.opacity),
    z(opts.z === undefined ? 5 : opts.z),
  ];
  if (opts.fixed) comps.push(fixed());
  if (opts.tag) comps.push(opts.tag);
  return add(comps);
}

/* On-screen height for a sprite that must stay within maxW wide and maxH tall.
   Width always follows the sprite's real aspect ratio, so long realistic trains
   (e.g. the reference-cropped Class 375) are scaled down to fit instead of
   being squashed or overflowing their card. */
function fitHeight(name, maxW, maxH) {
  const info = ART[name];
  if (!info) return maxH;
  return Math.min(maxH, maxW * info.h / info.w);
}

function neonButton(caption, x, y, w, h, action, opts = {}) {
  const zVal = opts.z === undefined ? 6 : opts.z;
  const border = opts.border || COLORS.yellow;
  const boxComps = [
    rect(w, h, { radius: 4 }),
    pos(x, y),
    color(COLORS.panel.r, COLORS.panel.g, COLORS.panel.b),
    opacity(0.96),
    outline(2, border),
    area(),
    z(zVal),
  ];
  if (opts.fixed) boxComps.push(fixed());
  if (opts.tag) boxComps.push(opts.tag);
  const box = add(boxComps);
  const icon = opts.icon
    ? emo(opts.icon, x + 34, y + h / 2, Math.min(38, h * 0.56), {
        z: zVal + 1, tag: opts.tag, fixed: opts.fixed,
      })
    : null;
  const txt = label(caption, x + (icon ? 64 : 26), y + h / 2, opts.size || 24, {
    color: opts.textColor || COLORS.white,
    anchor: "left",
    z: zVal + 1,
    tag: opts.tag,
    fixed: opts.fixed,
  });
  box.onHover(() => {
    box.color = rgb(border.r, border.g, border.b);
    box.opacity = 0.86;
    txt.color = rgb(9, 22, 30);
    setCursor("pointer");
    Sfx.play("hover");
  });
  box.onHoverEnd(() => {
    box.color = rgb(COLORS.panel.r, COLORS.panel.g, COLORS.panel.b);
    box.opacity = 0.96;
    txt.color = rgb(COLORS.white.r, COLORS.white.g, COLORS.white.b);
    setCursor("default");
  });
  box.onClick(() => {
    Sfx.ensure();
    Sfx.play("click");
    action();
  });
  return box;
}

function starRow(x, y, count, size = 42) {
  for (let i = 0; i < 3; i++) {
    emo("star", x + i * (size + 12), y, size, {
      tint: i < count ? rgb(255, 255, 255) : rgb(72, 88, 98),
    });
  }
}

function popText(msg, x, y, col) {
  const o = label(msg, x, y, 30, { color: col || COLORS.yellow, anchor: "center", z: 95 });
  let t = 0;
  o.onUpdate(() => {
    t += dt();
    o.pos.y -= 58 * dt();
    o.opacity = Math.max(0, 1 - t / 0.9);
    if (t > 0.9) o.destroy();
  });
}

function clearTagged(tag) { get(tag).forEach((o) => o.destroy()); }

/* ---------- menu backdrop (city station / countryside) ---------- */

function addMenuBackdrop(getT) {
  add([
    z(-100),
    {
      draw() {
        const t = getT ? getT() : 0;
        drawRect({ pos: vec2(0, 0), width: width(), height: height(), color: rgb(72, 116, 151) });
        drawSprite({ sprite: artKey("atmosphere"), pos: vec2(0, 0), width: 1280, height: 720 });
        for (let i = 0; i < 7; i++) {
          const x = ((i * 230 - t * 22) % 1610 + 1610) % 1610 - 160;
          const y = 80 + hash(i) * 120;
          drawCircle({ pos: vec2(x, y), radius: 34, color: rgb(236, 246, 250), opacity: 0.55 });
          drawCircle({ pos: vec2(x + 40, y - 12), radius: 26, color: rgb(236, 246, 250), opacity: 0.5 });
        }
        const base = Math.floor(t * 12 / 150);
        for (let k = -1; k < 11; k++) {
          const idx = base + k;
          const x = idx * 150 - t * 12;
          const h = 90 + hash(idx + 3) * 190;
          drawRect({ pos: vec2(x, GROUND - h), width: 116, height: h, color: rgb(48, 73, 96), opacity: 0.85 });
          drawRect({ pos: vec2(x + 20, GROUND - h + 22), width: 16, height: 20, color: rgb(255, 221, 130), opacity: 0.55 });
        }
        drawRect({ pos: vec2(0, GROUND), width: width(), height: height() - GROUND, color: rgb(101, 82, 64) });
        drawRect({ pos: vec2(0, 548), width: width(), height: 68, color: rgb(198, 191, 173) });
        drawRect({ pos: vec2(0, 548), width: width(), height: 6, color: COLORS.yellow });
        for (let x = 0; x < width(); x += 512) {
          drawSprite({ sprite: artKey("ballast"), pos: vec2(x, GROUND), width: 512, height: 104 });
        }
      },
    },
  ]);
}

/* ---------- FRAME 01: title screen ---------- */

scene("title", () => {
  Sfx.startMusic("menu");
  let t = 0;
  addMenuBackdrop(() => t);
  onUpdate(() => { t += dt(); });

  // The Class 375 sprites are cropped from the real reference, so they are long
  // and low; place the driving car at the front and abut one carriage behind it.
  const titleLocoH = fitHeight(currentTrain().art, 560, 146);
  const titleLocoW = ART[currentTrain().art].w * titleLocoH / ART[currentTrain().art].h;
  const titleCarH = titleLocoH;
  const titleCarW = ART[currentTrain().carArt].w * titleCarH / ART[currentTrain().carArt].h;
  const titleLocoX = 990;
  const titleLocoY = GROUND + 21 - titleLocoH / 2;
  const titleCarX = titleLocoX - titleLocoW / 2 - titleCarW / 2;
  const titleCarY = GROUND + 21 - titleCarH / 2;
  const loco = art(currentTrain().art, titleLocoX, titleLocoY, titleLocoH, { z: 8 });
  const car = art(currentTrain().carArt, titleCarX, titleCarY, titleCarH, { z: 7 });
   loco.onUpdate(() => { loco.pos.y = titleLocoY; });
   car.onUpdate(() => { car.pos.y = titleCarY; });
  art("station", 756, 488, 102, { z: 6 });

  panel(62, 74, 600, 392, { border: COLORS.yellow, z: 4 });
  label("TRAIN", 100, 108, 84, { color: COLORS.yellow, z: 8 });
  label("MATH", 100, 196, 92, { color: COLORS.white, z: 8 });
  label("R A I L W A Y   A C A D E M Y", 104, 308, 24, { color: COLORS.cyan, z: 8 });
  label("Take the controls. Learn on the line. Ages 7-10.", 104, 348, 19, { color: COLORS.muted, z: 8 });
  label("SOUTHEASTERN ROUTES  /  REAL TRAINS  /  STATION MATHS", 104, 386, 16, { color: COLORS.muted, z: 8 });

  neonButton("PLAY", 100, 418, 246, 62, () => goto("routes"),
    { icon: "ticket", border: COLORS.green, z: 9 });
  neonButton("ROUTES", 364, 418, 246, 62, () => goto("routes"),
    { icon: "track", border: COLORS.yellow, z: 9 });
  neonButton("TRAINS", 100, 494, 246, 58, () => goto("trains", 0),
    { icon: "locomotive", border: COLORS.cyan, z: 9 });
  neonButton("HOW TO PLAY", 364, 494, 246, 58, () => goto("tutorial", "title"),
    { icon: "book", border: COLORS.cyan, size: 21, z: 9 });
  neonButton("SETTINGS", 100, 566, 246, 54, () => goto("settings"),
    { icon: "gear", size: 21, z: 9 });

  panel(700, 122, 470, 230, { border: COLORS.cyan, z: 5 });
  emo("trophy", 744, 166, 48, { z: 8 });
  label("TOP SCORES", 784, 144, 30, { color: COLORS.yellow, z: 8 });
  if (save.leaderboard.length === 0) {
    label("Finish a route to set a record!", 742, 212, 20, { color: COLORS.muted, z: 8 });
  } else {
    save.leaderboard.slice(0, 3).forEach((row, i) => {
      const rname = ROUTES[row.route] ? ROUTES[row.route].name : "Route";
      label((i + 1) + ".  " + String(row.score).padStart(5, "0") + "  -  " + rname,
        742, 204 + i * 42, 21, { color: i === 0 ? COLORS.yellow : COLORS.white, z: 8 });
    });
  }
  label("Points: " + save.points + "   |   Routes: " + save.unlockedRoutes.length + "/3",
    742, 318, 18, { color: COLORS.cyan, z: 8 });

  label("v1.0  -  Prototype for PC  -  All sprites from OpenMoji", 70, 676, 15,
    { color: rgb(228, 238, 244), z: 8 });
  label("Keyboard: W / S drive  -  E doors  -  H horn  -  1-4 answer  -  ESC pause",
    70, 700, 14, { color: rgb(218, 232, 240), z: 8 });

  onKeyPress("enter", () => goto("routes"));
});

/* ---------- FRAME 02: route select ---------- */

scene("routes", () => {
  let t = 0;
  addMenuBackdrop(() => t);
  onUpdate(() => { t += dt(); });

  label("SELECT A ROUTE", 64, 36, 46, { color: COLORS.yellow, z: 10 });
  label("Finish routes to earn points, then unlock the next line.", 66, 94, 20,
    { color: COLORS.white, z: 10 });
  emo("coin", 1084, 60, 44, { z: 10 });
  const ptsText = label(String(save.points), 1114, 38, 30, { color: COLORS.yellow, z: 10 });
  neonButton("BACK", 64, 630, 180, 54, () => goto("title"),
    { icon: "home", size: 21, z: 10 });

  ROUTES.forEach((r, i) => {
    const x = 64 + i * 400;
    const y = 140;
    const unlocked = isRouteUnlocked(i);
    const affordable = save.points >= r.price;
    const border = unlocked ? COLORS.green : (affordable ? COLORS.yellow : COLORS.muted);
    panel(x, y, 372, 434, { border: border, z: 4 });
    emo(unlocked ? "track" : "lock", x + 60, y + 66, 64, { z: 7 });
    label(r.name.toUpperCase(), x + 108, y + 30, 25, {
      color: unlocked ? COLORS.white : COLORS.muted, width: 250, z: 7,
    });
    label(r.stops.length - 1 + " STOPS / " + (r.stops[r.stops.length-1].d/1000).toFixed(1) + " km", x + 108, y + 72, 17,
      { color: COLORS.cyan, z: 7 });

    label(r.stops[0].name + "\n  to\n" + r.stops[r.stops.length - 1].name,
      x + 24, y + 122, 24, { color: COLORS.white, width: 324, z: 7 });
    label("Shortened journeys / no time limit", x + 24, y + 224, 15, { color: COLORS.muted, z: 7 });
    label(r.tip, x + 24, y + 256, 16, { color: COLORS.white, width: 324, z: 7 });
    label("Questions: " + (r.tier === 1 ? "Easy" : r.tier === 2 ? "Medium" : "Hard"),
      x + 24, y + 322, 18, { color: COLORS.cyan, z: 7 });

    const best = save.best[r.id];
    if (best) {
      starRow(x + 24, y + 366, best.stars, 30);
      label("BEST " + best.score, x + 150, y + 362, 18, { color: COLORS.yellow, z: 7 });
    }

    if (unlocked) {
      label("OPEN - CLICK TO BOARD", x + 24, y + 400, 18, { color: COLORS.green, z: 7 });
    } else {
      label(r.price + " POINTS", x + 24, y + 400, 20, {
        color: affordable ? COLORS.yellow : COLORS.muted, z: 7,
      });
    }

    const hit = add([
      rect(372, 434, { radius: 16 }), pos(x, y), area(), opacity(0), z(9),
    ]);
    hit.onHover(() => setCursor("pointer"));
    hit.onHoverEnd(() => setCursor("default"));
    hit.onClick(() => chooseRoute(i));
    onKeyPress(String(i + 1), () => chooseRoute(i));

    function chooseRoute(idx) {
      Sfx.ensure();
      if (unlocked) { Sfx.play("click"); goto("trains", idx); return; }
      if (save.points < r.price) {
        Sfx.play("locked");
        popText("NEED " + (r.price - save.points) + " MORE", x + 186, y + 200, COLORS.red);
        return;
      }
      save.points -= r.price;
      save.unlockedRoutes.push(r.id);
      storeSave();
      Sfx.play("buy");
      ptsText.text = String(save.points);
      goto("trains", idx);
    }
  });
});

/* ---------- FRAME 03: train shed ---------- */

scene("trains", (routeIndex = 0) => {
  routeIndex = clamp(Number(routeIndex) || 0, 0, ROUTES.length - 1);
  let t = 0;
  addMenuBackdrop(() => t);
  onUpdate(() => { t += dt(); });

  label("TRAIN SHED", 64, 36, 46, { color: COLORS.yellow, z: 10 });
  label("Choose your train for " + ROUTES[routeIndex].name.toUpperCase() + ".", 66, 94, 20,
    { color: COLORS.white, z: 10 });
  emo("coin", 1084, 60, 44, { z: 10 });
  const ptsText = label(String(save.points), 1114, 38, 30, { color: COLORS.yellow, z: 10 });
  neonButton("BACK", 64, 630, 180, 54, () => goto("routes"),
    { icon: "home", size: 21, z: 10 });

  TRAINS.forEach((tr, i) => {
    const cardW = 278;
    const x = 64 + i * 296;
    const y = 142;
    const owned = isTrainOwned(i);
    const selected = save.selectedTrain === tr.id;
    const affordable = save.points >= tr.price;
    panel(x, y, cardW, 420, { border: selected ? COLORS.green : (owned ? COLORS.cyan : (affordable ? COLORS.yellow : COLORS.muted)), z: 4 });
    const previewH = fitHeight(tr.art, 252, 132);
    art(tr.art, x + cardW / 2, y + 116, previewH, { z: 7 });
    label(tr.name.toUpperCase(), x + 18, y + 212, 24, { color: tr.accent, z: 7 });
    label(tr.desc, x + 18, y + 252, 17, { color: COLORS.white, width: 240, z: 7 });
    label("TOP SPEED " + tr.topSpeed + " mph", x + 18, y + 310, 16, { color: COLORS.cyan, z: 7 });

    if (selected) {
      label("SELECTED", x + 24, y + 348, 24, { color: COLORS.green, z: 7 });
      emo("check", x + 244, y + 350, 30, { z: 8 });
    } else if (owned) {
      label("OWNED - SELECT", x + 24, y + 348, 18, { color: COLORS.cyan, z: 7 });
    } else {
      label(tr.price + " POINTS", x + 24, y + 348, 22, {
        color: affordable ? COLORS.yellow : COLORS.muted, z: 7,
      });
    }

    const hit = add([rect(cardW, 420, { radius: 4 }), pos(x, y), area(), opacity(0), z(9)]);
    hit.onHover(() => setCursor("pointer"));
    hit.onHoverEnd(() => setCursor("default"));
    hit.onClick(() => {
      Sfx.ensure();
      if (owned || selected) {
        save.selectedTrain = tr.id;
        storeSave();
        Sfx.play("click");
        goto("trains", routeIndex);
        return;
      }
      if (save.points < tr.price) {
        Sfx.play("locked");
        popText("NEED " + (tr.price - save.points) + " MORE", x + 179, y + 190, COLORS.red);
        return;
      }
      save.points -= tr.price;
      save.ownedTrains.push(tr.id);
      save.selectedTrain = tr.id;
      storeSave();
      Sfx.play("buy");
      ptsText.text = String(save.points);
      goto("trains", routeIndex);
    });
  });

  neonButton("DEPART", 880, 630, 320, 58, () => {
    if (save.seenTutorial) goto("game", routeIndex);
    else goto("tutorial", "game", routeIndex);
  }, { icon: "flag", border: COLORS.green, z: 10 });
});

/* ---------- focus-group feedback: tutorial ---------- */

scene("tutorial", (nextScene = "title", ...rest) => {
  let t = 0;
  addMenuBackdrop(() => t);
  onUpdate(() => { t += dt(); });

  label("HOW TO PLAY", 64, 36, 46, { color: COLORS.yellow, z: 10 });
  label("A 20-second quick guide. Take your time at question cards.", 66, 94, 20,
    { color: COLORS.white, z: 10 });

  const rows = [
    ["train", "DRIVE", "W / UP: power. S / DOWN: brake. E: close doors. R: change direction at rest."],
    ["track", "ROUTE", "Drive at your own pace. Follow the speed boards and call at every station."],
    ["station", "STATIONS", "Stop inside the green zone, then press E to open the doors."],
    ["abacus", "QUESTION", "Answer with keys 1-4 or click a tile. Wrong answers cost 10 points."],
    ["star", "SCORE", "Avoid speeding, skipped stops and wrong answers. Beat your best!"],
  ];
  rows.forEach((row, i) => {
    const y = 138 + i * 88;
    panel(64, y, 1152, 76, { border: i % 2 ? COLORS.cyan : COLORS.yellow, z: 4 });
    emo(row[0], 112, y + 38, 52, { z: 7 });
    label(row[1], 158, y + 12, 23, { color: COLORS.green, z: 7 });
    label(row[2], 158, y + 44, 20, { color: COLORS.white, z: 7 });
  });
  label("H = horn   |   Z / X = exterior camera with doors open   |   ESC = pause   |   No time limit",
    66, 600, 17, { color: COLORS.muted, z: 8 });

  function done() {
    save.seenTutorial = true;
    storeSave();
    goto(nextScene || "title", ...rest);
  }
  neonButton("GOT IT", 960, 636, 250, 56, done,
    { icon: "check", border: COLORS.green, z: 10 });
  onKeyPress("enter", done);
});

/* ---------- settings ---------- */

scene("settings", () => {
  let t = 0;
  let confirmReset = false;
  addMenuBackdrop(() => t);
  onUpdate(() => { t += dt(); });

  label("SETTINGS", 64, 36, 46, { color: COLORS.yellow, z: 10 });
  panel(64, 116, 1152, 480, { border: COLORS.cyan, z: 4 });

  emo(Sfx.muted ? "mute" : "volume", 126, 184, 56, { z: 7 });
  label("Sound and music", 184, 154, 28, { color: COLORS.white, z: 7 });
  label(Sfx.muted ? "OFF" : "ON", 184, 194, 20, { color: Sfx.muted ? COLORS.muted : COLORS.green, z: 7 });
  neonButton("TOGGLE", 940, 164, 240, 58, () => {
    Sfx.toggleMute();
    goto("settings");
  }, { border: Sfx.muted ? COLORS.muted : COLORS.green, icon: Sfx.muted ? "mute" : "volume", z: 8 });

  emo("alarm", 126, 286, 56, { z: 7 });
  label("Untimed journeys", 184, 256, 28, { color: COLORS.white, z: 7 });
  label("Complete every station task at your own pace. Full points.",
    184, 296, 20, { color: COLORS.cyan, z: 7 });

  emo("book", 126, 388, 56, { z: 7 });
  label("Question topics", 184, 358, 28, { color: COLORS.white, z: 7 });
  label(save.topics === "mixed" ? "MIXED - maths, English, general knowledge, railway fun"
    : "MATHS ONLY - addition, subtraction, times tables, shapes",
    184, 398, 20, { color: COLORS.yellow, z: 7 });
  neonButton("CHANGE", 940, 368, 240, 58, () => {
    save.topics = save.topics === "mixed" ? "maths" : "mixed";
    storeSave();
    goto("settings");
  }, { border: COLORS.yellow, icon: "abacus", z: 8 });

  emo("warn", 126, 490, 56, { z: 7 });
  label("Reset progress", 184, 460, 28, { color: COLORS.white, z: 7 });
  label(confirmReset ? "Press RESET again to clear points, unlocks and records."
    : "Clears points, unlocked routes, trains and best scores.",
    184, 500, 19, { color: confirmReset ? COLORS.red : COLORS.muted, z: 7 });
  neonButton(confirmReset ? "CONFIRM" : "RESET", 940, 470, 240, 58, () => {
    if (!confirmReset) { confirmReset = true; goto("settings"); return; }
    save = JSON.parse(JSON.stringify(DEFAULT_SAVE));
    storeSave();
    Sfx.muted = false;
    goto("title");
  }, { border: COLORS.red, icon: "warn", z: 8 });

  neonButton("BACK", 64, 630, 180, 54, () => goto("title"),
    { icon: "home", size: 21, z: 10 });
});

/* ---------- FRAMES 04-11: the route ---------- */

scene("game", (routeIndex = 0) => {
  routeIndex = clamp(Number(routeIndex) || 0, 0, ROUTES.length - 1);
  const route = ROUTES[routeIndex];
  const train = currentTrain();
  const drivingHeight = fitHeight(train.art, 545, 148);
  const drivingWidth = ART[train.art].w * drivingHeight / ART[train.art].h;
  const trailerWidth = ART[train.carArt].w * drivingHeight / ART[train.carArt].h;
  const formationLength = train.formation ? drivingWidth * 2 + trailerWidth * (train.formation - 2)
    : drivingWidth + trailerWidth * 2;
  const stopTolerance = 16;
  const stops = route.stops.map((s) => ({ ...s, cleared: false, missed: false, penalized: false }));
  const sigStates = route.signals.map(() => ({ passed: false, released: false, dwell: 0 }));

  let distance = 0;
  let speed = 0;
  let doorsOpen = false;
  let cleared = 0;
  let score = 0;
  let penalties = 0;
  let timeLeft = route.timeLimit;
  let elapsed = 0;
  let phase = "drive";            // drive | question | paused | cooldown | finished
  let questionPhase = "asking";
  let banked = false;
  let camSlot = 0;
  let hornFlash = 0;
  let overCooldown = 1.2;
  let warnCooldown = 0;
  let msgTimer = 0;
  let driveMusicSwapped = false;
  let currentAnswer = null;
  let reverse = false;
  let control = "COASTING";
  let traction = 0;
  let brakePressure = 0;


  Sfx.startMusic(distance > route.length * 0.7 ? "country" : "drive");

  /* ---- scrolling background ---- */

  addSky(() => ({ route: route, stops: stops, distance: distance }));

  function addSky(getState) {
    add([
      z(-100),
      {
        draw() {
          const st = getState();
          const d = st.distance;
          const scroll = d * PX_PER_M - camSlot * 140;
          const mix = clamp(d / st.route.length, 0, 1);
          let sky;
          if (st.route.theme === "sea") sky = mixRGB(COLORS.skySea, COLORS.skyDusk, mix * 0.55);
          else if (st.route.theme === "country") sky = mixRGB(COLORS.skyCity, COLORS.skyDusk, mix * 0.82);
          else sky = mixRGB(COLORS.skyCity, COLORS.skyField, mix);
          drawRect({ pos: vec2(0, 0), width: width(), height: height(), color: sky });
          drawSprite({ sprite: artKey("atmosphere"), pos: vec2(0, 0), width: 1280, height: 720, opacity: 0.82 });
          const landOffset = (scroll * 0.12) % 2048;
          for (let x = -landOffset; x < width(); x += 2048) {
            drawSprite({ sprite: artKey("landscape"), pos: vec2(x, 310), width: 2048, height: 320 });
          }

          drawCircle({
            pos: vec2(1060 - mix * 170, 132 + mix * 36), radius: 46,
            color: rgb(255, 234, 162), opacity: 0.62 + 0.3 * mix,
          });

          for (let i = 0; i < 6; i++) {
            const cx = ((i * 280 - scroll * 0.1) % 1680 + 1680) % 1680 - 160;
            const cy = 84 + hash(i + 2) * 110;
            drawCircle({ pos: vec2(cx, cy), radius: 30, color: rgb(240, 248, 252), opacity: 0.5 });
            drawCircle({ pos: vec2(cx + 36, cy - 10), radius: 22, color: rgb(240, 248, 252), opacity: 0.45 });
          }

          const cityAlpha = st.route.theme === "sea" ? 0.2 : clamp(1 - mix * 1.2, 0, 1);
          if (cityAlpha > 0.02) {
            const base = Math.floor(scroll * 0.28 / 150);
            for (let k = -1; k < 11; k++) {
              const idx = base + k;
              const x = idx * 150 - scroll * 0.28;
              const h = 72 + hash(idx + 7) * 172;
              drawRect({ pos: vec2(x, GROUND - h), width: 112, height: h, color: rgb(48, 72, 96), opacity: cityAlpha * 0.8 });
              drawRect({ pos: vec2(x + 18, GROUND - h + 20), width: 14, height: 18, color: rgb(255, 220, 120), opacity: cityAlpha * 0.5 });
            }
          }

          const hillAlpha = st.route.theme === "country"
            ? clamp(0.42 + mix * 0.55, 0, 1)
            : clamp((mix - 0.42) * 1.5, 0, 0.8);
          if (hillAlpha > 0.02) {
            const base = Math.floor(scroll * 0.16 / 270);
            for (let k = -1; k < 7; k++) {
              const idx = base + k;
              const x = idx * 270 - scroll * 0.16;
              const r = 160 + hash(idx + 19) * 70;
              drawCircle({
                pos: vec2(x, GROUND + 72), radius: r,
                color: mixRGB(COLORS.grass, rgb(62, 112, 84), hash(idx) * 0.7),
                opacity: hillAlpha,
              });
            }
          }

          if (st.route.theme === "sea") {
            drawRect({ pos: vec2(0, 470), width: width(), height: GROUND - 470, color: rgb(58, 150, 190), opacity: 0.85 });
          }

          drawRect({
            pos: vec2(0, GROUND), width: width(), height: height() - GROUND,
            color: mixRGB(COLORS.brown, COLORS.grass, mix * 0.85),
          });

          for (let x = -(scroll % 512); x < width(); x += 512) {
            drawSprite({ sprite: artKey("ballast"), pos: vec2(x, GROUND), width: 512, height: 104 });
          }
          // Third-rail territory: lineside fence and cable trough, no catenary.
          drawLine({ p1: vec2(0, 595), p2: vec2(width(), 595), width: 3, color: rgb(102, 108, 99) });
          for (let x = -(scroll % 180); x < width(); x += 180) {
            drawLine({ p1: vec2(x, 565), p2: vec2(x, 611), width: 3, color: rgb(80, 85, 79) });
          }

          drawRailwayScenery(scroll, st.route.theme);
          for (const stn of st.stops) {
            const nose = TRAIN_CAB_X + camSlot * 140 + (stn.d - d) * PX_PER_M + drivingWidth / 2;
            const x1 = nose - formationLength - 65;
            const x2 = nose + 65;
            if (x2 < -80 || x1 > width() + 80) continue;
            drawStationPlatform(x1, x2, nose, stn.name, train.formation || 3, stn.cleared, train.id);
          }

          for (const sig of st.route.signals) {
            const sx = TRAIN_CAB_X + camSlot * 140 + (sig - d) * PX_PER_M;
            if (sx < -60 || sx > width() + 60) continue;
            drawRect({ pos: vec2(sx - 3, 470), width: 6, height: GROUND - 470, color: rgb(88, 96, 102) });
          }
          for (const section of st.route.speedSections) {
            // Keep speed boards clear of the full platform footprint and ends.
            const atStation = st.stops.some(station => {
              const platformEnd = station.d + (drivingWidth / 2 + 65) / PX_PER_M;
              const platformStart = platformEnd - (formationLength + 130) / PX_PER_M;
              return section.d >= platformStart - 5 && section.d <= platformEnd + 5;
            });
            if (atStation) continue;
            const sx = TRAIN_CAB_X + camSlot * 140 + (section.d - d) * PX_PER_M;
            if (sx < -40 || sx > width()+40) continue;
            drawRect({pos:vec2(sx-2,516),width:4,height:100,color:rgb(161,167,163)});
            drawCircle({pos:vec2(sx,507),radius:21,color:COLORS.white});
            drawCircle({pos:vec2(sx,507),radius:21,fill:false,outline:{width:3,color:COLORS.red}});
            drawText({text:String(section.mph),pos:vec2(sx-14,499),size:18,color:rgb(22,27,29)});
          }
        },
      },
    ]);
  }

  /* ---- world sprites ---- */

  const world = [];
  function worldArt(name, wd, y, height, opts = {}) {
    const o = art(name, -1000, y, height, Object.assign({ anchor: "bot" }, opts));
    world.push({ o: o, d: wd, xoff: opts.xoff || 0 });
    return o;
  }
  function worldLabel(str, wd, xoff, y, size, opts = {}) {
    const o = label(str, -1000, y, size, opts);
    world.push({ o: o, d: wd, xoff: xoff });
    return o;
  }
  function updateWorld() {
    for (const w of world) {
      w.o.pos.x = TRAIN_CAB_X + camSlot * 140 + (w.d - distance) * PX_PER_M + w.xoff;
      w.o.hidden = w.o.pos.x < -150 || w.o.pos.x > width() + 150;
    }
  }

  /* Scenery and station structures now share one architectural renderer.
     Keep the old sprite set bundled for menus, but avoid mixed world scales. */
  for (let d = 160; d < 0; d += 132) {
    const h = hash(d);
    let name;
    if (route.theme === "city") {
      name = d < route.length * 0.72 ? (h > 0.45 ? "office" : "building") : (h > 0.5 ? "tree" : "pine");
    } else if (route.theme === "sea") {
      name = h > 0.55 ? "wave" : (h > 0.25 ? "beach" : "pine");
    } else {
      name = h > 0.45 ? "tree" : (h > 0.2 ? "pine" : "house");
    }
    const onTheWater = name === "wave" || name === "beach";
    worldArt(name, d, onTheWater ? 604 : 598, onTheWater ? 46 + hash(d + 3) * 14 : 84 + hash(d + 3) * 36,
      { z: 4, opacity: 0.95 });
  }
  for (let d = 300; d < 0; d += 270) {
    if (hash(d + 11) > 0.48) worldArt("cow", d, 596, 52, { z: 5 });
  }
  const signalLamps = route.signals.map((sig) =>
      worldArt("signalRed", sig, 478, 32, { z: 8, anchor: "center" })
  );

  /* ---- the train ---- */

  const cabX = () => TRAIN_CAB_X + camSlot * 140;
  // The Class 375 sprites are long and low (cropped from the real reference).
  // Size the driving car so it never gets wider than ~545 px, then run the
  // carriages at the same height so the whole set's wheels sit on the rails.
  const locoH = fitHeight(train.art, 545, 148);
  const locoW = ART[train.art].w * locoH / ART[train.art].h;
  const carH = locoH;
  const carW = ART[train.carArt].w * carH / ART[train.carArt].h;
   // Wheel contact is the bright rail head in the side-elevation texture.
   const trainBottom = GROUND + 21;
  const locoY = trainBottom - locoH / 2;
  const carY = trainBottom - carH / 2;
  const car1X = () => cabX() - locoW / 2 - carW / 2;
  const car2X = () => cabX() - locoW / 2 - carW * 1.5;
  const loco = art(train.art, cabX(), locoY, locoH, { z: 22 });
  const car1 = art(train.carArt, car1X(), carY, carH, { z: 21 });
  const car2 = art(train.carArt, car2X(), carY, carH, { z: 21 });
  const extraCars = [];
  for (let i = 3; i < (train.formation || 3); i++) {
    const tail = i === train.formation - 1;
    const o = art(tail ? train.art : train.carArt, -1000, tail ? locoY : carY,
      tail ? locoH : carH, { z: 21 });
    if (tail) o.flipX = true;
    extraCars.push({ o, i, tail });
  }
  const doorIcon = emo("door", cabX() + 72, 488, 34, { z: 24 });
  const hornIcon = emo("horn", cabX() + 126, 420, 46, { z: 24 });
  hornIcon.hidden = true;
  const puffs = [];
  for (let i = 0; i < 7; i++) {
    puffs.push({ obj: art("steam", -100, 500, 52, { z: 20, opacity: 0 }), age: i / 7 });
  }

  function refreshTrain(d) {
    const tx = cabX();
    const bob = Math.sin(distance * 0.8) * Math.min(0.5, Math.abs(speed) / 150);
    loco.pos.x = tx; loco.pos.y = locoY + bob;
    car1.pos.x = car1X(); car1.pos.y = carY + bob;
    car2.pos.x = car2X(); car2.pos.y = carY + bob;
    for (const car of extraCars) {
      car.o.pos.x = tx - locoW / 2 - carW * (car.i - 1) - (car.tail ? locoW : carW) / 2;
      car.o.pos.y = (car.tail ? locoY : carY) + bob;
    }
    doorIcon.pos.x = tx + 72; doorIcon.hidden = !doorsOpen;
    hornIcon.pos.x = tx + 126;
    hornIcon.hidden = hornFlash <= 0;
    if (hornFlash > 0) hornFlash -= d;
    for (const p of puffs) {
      p.age += d * (0.65 + Math.abs(speed) / 80);
      if (p.age >= 1) p.age = 0;
      p.obj.pos.x = tx - 112 - p.age * 190;
      p.obj.pos.y = 504 - Math.sin(p.age * Math.PI) * 72;
      p.obj.opacity = 0; // Electric multiple units do not emit steam.
    }
  }

  /* ---- HUD ---- */

  panel(12, 10, 390, 62, { border: COLORS.yellow, z: 30, fixed: true });
  const routeText = label(route.name.toUpperCase(), 28, 18, 21, { color: COLORS.white, z: 31, fixed: true });
  const stopText = label("", 28, 46, 17, { color: COLORS.muted, z: 31, fixed: true });

  panel(412, 10, 218, 62, { border: COLORS.cyan, z: 30, fixed: true });
  emo("stopwatch", 440, 41, 36, { z: 31, fixed: true });
  const speedText = label("0 mph", 466, 24, 26, { color: COLORS.white, z: 31, fixed: true });
  const limitText = label("LIMIT 45", 466, 52, 16, { color: COLORS.cyan, z: 31, fixed: true });

  panel(640, 10, 362, 62, { border: COLORS.cyan, z: 30, fixed: true });
  label("NEXT STATION", 656, 18, 14, {color: COLORS.muted, z:31, fixed:true});
  const nextStopText = label("", 656, 42, 18, {color: COLORS.white, z:31, fixed:true});

  panel(1012, 10, 256, 62, { border: COLORS.yellow, z: 30, fixed: true });
  emo("coin", 1040, 41, 34, { z: 31, fixed: true });
  const pointsText = label(String(save.points), 1068, 26, 23, { color: COLORS.yellow, z: 31, fixed: true });
  const pointsSub = label("BANKED POINTS", 1068, 54, 14, { color: COLORS.muted, z: 31, fixed: true });

  add([rect(1256, 12, { radius: 6 }), pos(12, 82), color(24, 42, 52), z(29), fixed()]);
  const progressFill = add([rect(0, 12, { radius: 6 }), pos(12, 82), color(COLORS.green.r, COLORS.green.g, COLORS.green.b), z(30), fixed()]);
  const progressText = label("0%", 1190, 76, 17, { color: COLORS.green, z: 31, fixed: true });

  const warnPanel = add([rect(920, 48, { radius: 10 }), pos(180, 104), color(COLORS.red.r, COLORS.red.g, COLORS.red.b), opacity(0), z(39), fixed()]);
  const warnText = label("", 640, 116, 21, { color: COLORS.white, anchor: "center", opacity: 0, z: 40, fixed: true });
  const msgPanel = add([rect(740, 48, { radius: 10 }), pos(270, 160), color(COLORS.panel.r, COLORS.panel.g, COLORS.panel.b), opacity(0), outline(2, COLORS.yellow), z(41), fixed()]);
  const msgText = label("", 640, 172, 23, { color: COLORS.yellow, anchor: "center", opacity: 0, z: 42, fixed: true });
  const promptText = label("", 640, 652, 22, { color: COLORS.yellow, anchor: "center", z: 42, fixed: true });
  label("W POWER / S BRAKE   R DIRECTION   E DOORS   H HORN   Z / X CAMERA   ESC PAUSE",
    640, 694, 15, { color: COLORS.white, anchor: "center", z: 31, fixed: true });

  function showMsg(str, col, dur = 1.7) {
    msgText.text = str;
    msgText.color = col || COLORS.yellow;
    msgPanel.opacity = 0.92;
    msgText.opacity = 1;
    msgTimer = dur;
  }

  function refreshHud() {
    const limit = speedLimitAt(route, distance);
    routeText.text = route.name.toUpperCase();
    stopText.text = "STOP " + clamp(cleared + 1, 1, stops.length - 1) + " / " + (stops.length - 1)
      + "   -   RUN " + score + " PTS";
    speedText.text = Math.round(Math.abs(speed)) + " mph";
    speedText.color = Math.abs(speed) > limit ? COLORS.red : COLORS.white;
    const change = nextSpeedSection(route, distance);
    limitText.text = "LIMIT " + limit + (change && change.d-distance <= 800
      ? " >" + change.mph + " " + Math.round(change.d-distance) + "m" : " MPH");
    const nextStop = stops.slice(1).find(st => !st.cleared);
    nextStopText.text = nextStop ? nextStop.name : "SERVICE COMPLETE";
    pointsText.text = String(save.points);
    const pct = Math.round((cleared / (stops.length - 1)) * 100);
    progressFill.width = (1256 * pct) / 100;
    progressText.text = pct + "%";
  }

  /* ---- station question (frames 08-10) ---- */

  let currentQuestion = null;

  function openQuestion(st) {
    TrainAudio.update(train.id, false, speed, 1);
    phase = "question";
    questionPhase = "asking";
    doorsOpen = true;
    Sfx.startMusic("menu");
    currentQuestion = pickQuestion(route.tier, save.topics);
    const q = currentQuestion;
    const tag = "questionUI";
    add([rect(width(), height()), pos(0, 0), color(COLORS.panel.r, COLORS.panel.g, COLORS.panel.b),
      opacity(0.84), z(70), fixed(), tag]);
    panel(176, 62, 928, 596, { border: COLORS.yellow, z: 71, fixed: true, tag });
    emo(q.topic === "maths" ? "abacus" : (q.topic === "rail" ? "ticket" : "book"),
      242, 126, 66, { z: 73, fixed: true, tag });
    label("STATION LEARNING TASK", 298, 86, 32, { color: COLORS.yellow, z: 73, fixed: true, tag });
    label(st.name.toUpperCase() + "  -  " + topicLabel(q.topic), 300, 136, 20,
      { color: COLORS.cyan, z: 73, fixed: true, tag });

    const qSize = q.q.length > 42 ? 38 : (q.q.length > 30 ? 46 : 56);
    label(q.q, 244, 190, qSize, { color: COLORS.white, width: 800, z: 73, fixed: true, tag });
    label("Press 1-4 or click a tile. No timer - take your time.", 246, 276, 19,
      { color: COLORS.muted, z: 73, fixed: true, tag });
    emo("bulb", 252, 330, 34, { z: 73, fixed: true, tag });
    label("Hint: " + q.hint, 280, 314, 19, { color: COLORS.yellow, width: 760, z: 73, fixed: true, tag });

    const tiles = [];
    const places = [
      [246, 372], [670, 372], [246, 494], [670, 494],
    ];
    q.answers.forEach((ans, i) => {
      const x = places[i][0];
      const y = places[i][1];
      const tile = panel(x, y, 360, 98, { border: COLORS.cyan, z: 72, fixed: true, tag });
      tiles.push(tile);
      emo("blue", x + 44, y + 49, 40, { z: 74, fixed: true, tag });
      label(String(i + 1), x + 44, y + 49, 21,
        { color: COLORS.white, anchor: "center", z: 75, fixed: true, tag });
      label(ans, x + 84, y + 32, 30, { color: COLORS.white, z: 75, fixed: true, tag });
      const hit = add([
        rect(360, 98, { radius: 16 }), pos(x, y), area(), opacity(0), z(76), fixed(), tag,
      ]);
      hit.onHover(() => setCursor("pointer"));
      hit.onHoverEnd(() => setCursor("default"));
      hit.onClick(() => answer(i));
    });

    const status = label("", 640, 620, 23,
      { color: COLORS.white, anchor: "center", z: 76, fixed: true, tag });

    function answer(i) {
      if (phase !== "question" || questionPhase !== "asking") return;
      if (i !== q.correct) {
        score = Math.max(0, score - 10);
        penalties++;
        tiles[i].color = rgb(COLORS.red.r, COLORS.red.g, COLORS.red.b);
        emo("cross", places[i][0] + 306, places[i][1] + 49, 44,
          { z: 77, fixed: true, tag });
        status.text = "NOT QUITE - TRY AGAIN (-10)";
        status.color = COLORS.red;
        Sfx.play("wrong");
        refreshHud();
        return;
      }
      questionPhase = "done";
      score += 50;
      tiles[i].color = rgb(COLORS.green.r, COLORS.green.g, COLORS.green.b);
      emo("check", places[i][0] + 306, places[i][1] + 49, 44,
        { z: 77, fixed: true, tag });
      status.text = "CORRECT! +50 POINTS";
      status.color = COLORS.green;
      Sfx.play("correct");
      popText("+50 POINTS", 900, 330, COLORS.green);
      refreshHud();
      wait(0.85, () => closeQuestion(st));
    }
    currentAnswer = answer;
  }

  function closeQuestion(st) {
    if (phase !== "question") return;
    clearTagged("questionUI");
    currentQuestion = null;
    phase = "drive";
    doorsOpen = false;
    if (!TrainAudio.doors(train.id, false)) Sfx.play("door");
    Sfx.startMusic(distance > route.length * 0.7 ? "country" : "drive");
    showMsg("Doors closing...", COLORS.yellow);
    if (stops.every((s) => s === stops[0] || s.cleared)) {
      phase = "cooldown";
    }
  }

  /* ---- driving actions ---- */

  function toggleDoors() {
    if (phase !== "drive") return;
    if (Math.abs(speed) > 0.5) {
      showMsg("TOO FAST - BRAKE FIRST", COLORS.red);
      return;
    }
    const here = stops.slice(1).find((st) => !st.cleared && Math.abs(distance - st.d) <= stopTolerance);
    if (here) {
      speed = 0;
      doorsOpen = true;
      here.cleared = true;
      here.missed = false;
      cleared++;
      score += 25;
      refreshHud();
      if (!TrainAudio.doors(train.id, true)) Sfx.play("door");
      openQuestion(here);
      return;
    }
    if (distance <= 34) {
      doorsOpen = !doorsOpen;
      if (!TrainAudio.doors(train.id, doorsOpen)) Sfx.play("door");
      showMsg(doorsOpen ? "DOORS OPEN - PRESS E TO CLOSE, THEN W"
        : "Doors closing...", COLORS.yellow);
      return;
    }
    if (doorsOpen) {
      doorsOpen = false;
      if (!TrainAudio.doors(train.id, false)) Sfx.play("door");
      showMsg("Doors closing...", COLORS.yellow);
    } else {
      Sfx.play("locked");
      showMsg("NO PLATFORM HERE", COLORS.muted);
    }
  }

  function flashRed() {
    const flash = add([rect(width(), height()), pos(0, 0), color(COLORS.red.r, COLORS.red.g, COLORS.red.b),
      opacity(0.26), z(60), fixed()]);
    wait(0.16, () => flash.destroy());
  }

  function finishRoute(timeUp) {
    if (banked) return;
    banked = true;
    phase = "finished";
    Sfx.stopMusic();
    Sfx.play(timeUp ? "wrong" : "fanfare");

    const timeBonus = 0;
    const mult = 1;
    const finalScore = Math.max(0, Math.round((score + timeBonus) * mult));
    bankPoints(finalScore);

    let stars = 0;
    if (!timeUp) {
      stars = 1;
      if (penalties === 0) stars = 2;
      if (penalties === 0) stars = 3;
    }
    const prev = save.best[route.id];
    if (!prev || finalScore > prev.score) {
      save.best[route.id] = {
        stars: Math.max(stars, prev ? prev.stars : 0),
        score: finalScore,
        time: Math.ceil(elapsed),
      };
    } else {
      prev.stars = Math.max(prev.stars, stars);
    }
    storeSave();
    addLeaderboardScore(finalScore, routeIndex, stars, timeUp);

    goto("result", {
      routeIndex: routeIndex,
      score: finalScore,
      runScore: score,
      timeBonus: Math.round(timeBonus * mult),
      penalties: penalties,
      cleared: cleared,
      totalStops: stops.length - 1,
      stars: stars,
      timeUp: timeUp,
      timeLeft: timeLeft,
      totalPoints: save.points,
    });
  }

  function togglePause() {
    if (phase === "drive") {
      phase = "paused";
      TrainAudio.stop();
      const tag = "pauseUI";
      add([rect(width(), height()), pos(0, 0), color(COLORS.panel.r, COLORS.panel.g, COLORS.panel.b),
        opacity(0.82), z(70), fixed(), tag]);
      panel(430, 194, 420, 340, { border: COLORS.cyan, z: 71, fixed: true, tag });
      emo("pause", 488, 238, 54, { z: 73, fixed: true, tag });
      label("PAUSED", 532, 214, 36, { color: COLORS.cyan, z: 73, fixed: true, tag });
      label("Take a break. Resume when ready.", 474, 286, 19,
        { color: COLORS.muted, z: 73, fixed: true, tag });
      neonButton("RESUME", 478, 324, 324, 56, togglePause,
        { border: COLORS.green, z: 73, fixed: true, tag });
      neonButton("RESTART", 478, 392, 324, 52, () => goto("game", routeIndex),
        { border: COLORS.yellow, size: 21, z: 73, fixed: true, tag });
      neonButton("ROUTES", 478, 456, 324, 48, () => goto("routes"),
        { border: COLORS.cyan, size: 20, z: 73, fixed: true, tag });
    } else if (phase === "paused") {
      clearTagged("pauseUI");
      phase = "drive";
    }
  }

  /* ---- main loop ---- */

  let wasDoorsClosing = false;
  onUpdate(() => {
    const closing = TrainAudio.doorsClosing(train.id);
    if (closing) {
      showMsg("Doors closing...", COLORS.yellow);
    } else if (wasDoorsClosing) {
      showMsg(doorsOpen ? "DOORS OPEN" : "DOORS CLOSED - HOLD W TO DEPART", COLORS.green);
    }
    wasDoorsClosing = closing;
    if (phase === "cooldown" && !closing) finishRoute(false);
  });

  onUpdate(() => {
    const d = dt();
    if (phase === "paused" || phase === "question" || phase === "cooldown" || phase === "finished") {
      if (phase === "paused") refreshTrain(0);
      return;
    }

    elapsed += d;

    const cameraMode = Math.abs(speed) < 1 && doorsOpen;
    const accelHeld = isKeyDown("w") || (isKeyDown("up") && !cameraMode);
    const brakeHeld = isKeyDown("s") || (isKeyDown("down") && !cameraMode);

    const doorsClosing = TrainAudio.doorsClosing(train.id);
    control = brakeHeld ? "BRAKING" : accelHeld ? (doorsOpen || doorsClosing ? "DOOR INTERLOCK" : "POWER APPLIED") : "COASTING";
    const powerRequested = accelHeld && !brakeHeld && !doorsOpen && !doorsClosing;
    if (doorsClosing) { traction = 0; speed = 0; }
    // Short, game-friendly control ramps retain weight without sluggishness.
    // Values below are mph/s, not metres/s squared.
    traction += clamp((powerRequested ? 1 : 0) - traction, -d * 12, d * 4);
    brakePressure += clamp((brakeHeld ? 1 : 0) - brakePressure, -d * 8, d * 6);
    TrainAudio.update(train.id, powerRequested && brakePressure < 0.1, speed, d, brakeHeld);
    const absSpeed = Math.abs(speed);
    const resistance = absSpeed > 0 ? 0.025 + 0.000018 * absSpeed * absSpeed : 0;
    // Constant tractive effort at low speed, approximately constant power
    // above base speed, then a soft taper near the game speed cap.
    const baseSpeed = train.id === 'class700' ? 32 : 28;
    const taper = clamp((train.topSpeed - absSpeed) / 8, 0, 1);
    const effort = train.accel * Math.min(1, baseSpeed / Math.max(1, absSpeed)) * taper;
    const drive = brakePressure < 0.1 ? traction * effort : 0;
    const direction = reverse ? -1 : 1;
    const retardation = train.brake * brakePressure + resistance;
    if (absSpeed > 0) {
      const signedDrive = direction * drive;
      const next = speed + (signedDrive - Math.sign(speed) * retardation) * d;
      speed = Math.sign(next) !== Math.sign(speed) ? 0 : next;
    } else if (drive > retardation) {
      speed = direction * (drive - retardation) * d;
    }
    speed = clamp(speed, -18, train.topSpeed);

    const prevDistance = distance;
    distance = clamp(distance + speed * 0.44704 * d, 0, route.length + 200);

    const limit = speedLimitAt(route, distance);
    if (Math.abs(speed) > limit + 2) {
      overCooldown -= d;
      if (overCooldown <= 0) {
        score = Math.max(0, score - 20);
        penalties++;
        overCooldown = 3.2;
        showMsg("OVER SPEED -20", COLORS.red);
        if (!Sfx.muted) Sfx.play("warning");
      }
    } else {
      overCooldown = Math.min(overCooldown, 0.6);
    }

    route.signals.forEach((sig, i) => {
      const st = sigStates[i];
      if (!st.released && sig-distance >= 0 && sig-distance <= 35 && Math.abs(speed) < 0.5) {
        st.dwell += d;
        if (st.dwell >= 1.2) {
          st.released = true;
          signalLamps[i].use(sprite(artKey("signalGreen")));
          showMsg("SIGNAL CLEARED - PROCEED", COLORS.green);
        }
      } else if (!st.released) st.dwell = 0;
      if (!st.passed && prevDistance < sig && distance >= sig) {
        st.passed = true;
        signalLamps[i].use(sprite(artKey("signalGreen")));
        if (!st.released) {
          score = Math.max(0, score - 50);
          penalties++;
          Sfx.play("spad");
          flashRed();
          showMsg("SPAD! PASSED RED SIGNAL -50", COLORS.red, 2.2);
        } else {
          score += 10;
          showMsg("SIGNAL CLEARED +10", COLORS.green);
        }
      }
    });

    stops.forEach((st, i) => {
      if (i === 0 || st.cleared) return;
      if (!st.missed && !st.penalized && distance > st.d + 80) {
        st.missed = true;
        st.penalized = true;
        score = Math.max(0, score - 40);
        penalties++;
        Sfx.play("wrong");
        showMsg("SKIPPED " + st.name.toUpperCase() + " -40", COLORS.red, 2.2);
      }
      if (st.missed && distance < st.d - 80) {
        st.missed = false;
        showMsg("BACK ON TRACK - STOP AT " + st.name.toUpperCase(), COLORS.yellow);
      }
    });

    // Warning board for the next red signal.
    let warningDistance = null;
    route.signals.forEach((sig, i) => {
      if (!sigStates[i].passed && !sigStates[i].released && sig >= distance && sig - distance < 260) {
        if (warningDistance === null || sig < warningDistance) warningDistance = sig;
      }
    });
    if (warningDistance !== null) {
      warnPanel.opacity = 0.88;
      warnText.opacity = 1;
      warnText.text = "RED SIGNAL IN " + Math.round(warningDistance - distance) + " m - BRAKE NOW (-50)";
      warnCooldown -= d;
      if (warnCooldown <= 0) {
        warnCooldown = 0.85;
        Sfx.play("warning");
      }
    } else {
      warnPanel.opacity = 0;
      warnText.opacity = 0;
      warnText.text = "";
      warnCooldown = 0;
    }

    // Stop-zone prompt.
    const nearest = stops.slice(1).filter((st) => !st.cleared)
      .sort((a, b) => Math.abs(a.d - distance) - Math.abs(b.d - distance))[0];
    if (nearest) {
      const remain = Math.round(nearest.d - distance);
      if (Math.abs(remain) <= 240) {
        promptText.text = Math.abs(remain) <= stopTolerance && Math.abs(speed) <= 0.5
          ? "PRESS E TO OPEN DOORS - " + nearest.name.toUpperCase()
          : (remain < -stopTolerance ? "STOP BOARD PASSED - REVERSE " : "STOP BOARD IN ") + Math.abs(remain) + " m - " + nearest.name.toUpperCase();
        promptText.color = Math.abs(remain) <= stopTolerance && Math.abs(speed) <= 0.5 ? COLORS.green : COLORS.yellow;
      } else {
        promptText.text = "NEXT: " + nearest.name.toUpperCase() + " / " + (Math.abs(remain)/1000).toFixed(1) + " km";
        promptText.color = COLORS.muted;
      }
    } else {
      promptText.text = "";
    }

    if (msgTimer > 0) {
      msgTimer -= d;
      msgPanel.opacity = clamp(msgTimer * 1.6, 0, 0.92);
      msgText.opacity = clamp(msgTimer * 1.6, 0, 1);
    } else {
      msgPanel.opacity = 0;
      msgText.opacity = 0;
    }

    if (distance > route.length * 0.7 && !driveMusicSwapped) {
      // One gentle swap to the calmer countryside layer.
      driveMusicSwapped = true;
      if (!Sfx.muted) Sfx.startMusic("country");
    }

    updateWorld();
    refreshTrain(d);
    refreshHud();
  });

  onKeyPress("e", toggleDoors);
  onKeyPress("r", () => {
    if (phase !== "drive") return;
    if (Math.abs(speed) > 0.5) { showMsg("STOP BEFORE CHANGING DIRECTION", COLORS.yellow); return; }
    reverse = !reverse;
    showMsg(reverse ? "REVERSE SELECTED - W TO MOVE" : "FORWARD SELECTED", COLORS.cyan);
  });
  onKeyPress("h", () => {
    if (phase !== "drive") return;
    hornFlash = 1.1;
    if (!TrainAudio.soundHorn(train.id)) Sfx.play("horn");
    showMsg("TWO-TONE HORN", COLORS.yellow, 0.8);
  });
  onKeyPress("z", () => {
    if (phase === "drive" && Math.abs(speed) < 1 && doorsOpen) camSlot = Math.max(0, camSlot - 1);
  });
  onKeyPress("x", () => {
    if (phase === "drive" && Math.abs(speed) < 1 && doorsOpen) camSlot = Math.min((train.formation || 3) * 4, camSlot + 1);
  });
  onKeyPress("up", () => {
    if (phase === "drive" && Math.abs(speed) < 1 && doorsOpen) camSlot = Math.min((train.formation || 3) * 4, camSlot + 1);
  });
  onKeyPress("down", () => {
    if (phase === "drive" && Math.abs(speed) < 1 && doorsOpen) camSlot = Math.max(0, camSlot - 1);
  });
  for (let i = 1; i <= 4; i++) {
    onKeyPress(String(i), () => {
      if (phase === "question" && questionPhase === "asking" && currentAnswer) {
        currentAnswer(i - 1);
      }
    });
  }
  onKeyPress("escape", () => {
    if (phase === "drive" || phase === "paused") togglePause();
  });

  updateWorld();
  refreshTrain(0);
  refreshHud();
  showMsg("PRESS E TO OPEN THE DOORS", COLORS.yellow, 3.2);
});

/* ---------- FRAME 12: results ---------- */

scene("result", (data) => {
  let t = 0;
  addMenuBackdrop(() => t);
  onUpdate(() => { t += dt(); });
  Sfx.startMusic("win");

  const R = ROUTES[data.routeIndex] || ROUTES[0];
  panel(180, 54, 920, 610, { border: data.timeUp ? COLORS.red : COLORS.green, z: 4 });
  emo(data.timeUp ? "alarm" : "trophy", 274, 128, 88, { z: 8 });
  label(data.timeUp ? "TIME UP!" : "ROUTE COMPLETE", 344, 82, 48,
    { color: data.timeUp ? COLORS.red : COLORS.green, z: 8 });
  label(R.name.toUpperCase() + "  -  " + data.cleared + "/" + data.totalStops + " STOPS CLEARED",
    346, 144, 21, { color: COLORS.white, z: 8 });

  starRow(250, 214, data.stars, 62);
  label(String(data.score), 640, 250, 76, { color: COLORS.yellow, z: 8 });
  label("POINTS EARNED", 640, 332, 21, { color: COLORS.muted, z: 8, anchor: "center" });

  const rows = [
    ["check", "Stop arrivals and correct answers", "+" + data.runScore],
    ["station", "Station tasks completed", data.cleared + "/" + data.totalStops],
    ["warn", "Penalties (speeding / answers / skips)", String(data.penalties)],
    ["coin", "Banked total", String(data.totalPoints)],
  ];
  rows.forEach((row, i) => {
    const y = 372 + i * 46;
    emo(row[0], 248, y + 16, 32, { z: 8 });
    label(row[1], 286, y, 20, { color: COLORS.white, z: 8 });
    label(row[2], 900, y, 22, { color: i === 2 ? COLORS.red : COLORS.yellow, z: 8 });
  });

  const nextLocked = ROUTES.find((r) => !save.unlockedRoutes.includes(r.id));
  if (nextLocked) {
    const need = Math.max(0, nextLocked.price - save.points);
    label(need === 0
      ? nextLocked.name.toUpperCase() + " IS READY TO UNLOCK IN ROUTE SELECT!"
      : nextLocked.name.toUpperCase() + " NEEDS " + need + " MORE POINTS",
      250, 566, 20, { color: need === 0 ? COLORS.green : COLORS.cyan, z: 8 });
  } else {
    label("ALL ROUTES UNLOCKED - TRY FOR THREE STARS!", 250, 566, 20,
      { color: COLORS.green, z: 8 });
  }

  neonButton("REPLAY", 222, 610, 240, 54, () => goto("trains", data.routeIndex),
    { icon: "flag", border: COLORS.yellow, size: 21, z: 9 });
  neonButton("ROUTES", 482, 610, 240, 54, () => goto("routes"),
    { icon: "track", border: COLORS.cyan, size: 21, z: 9 });
  neonButton("MENU", 742, 610, 240, 54, () => goto("title"),
    { icon: "home", border: COLORS.green, size: 21, z: 9 });
  onKeyPress("enter", () => goto("routes"));
});

/* Start the first storyboard frame on load. */
goto("title");
