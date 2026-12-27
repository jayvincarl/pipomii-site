// The desk mascot at the top is a tappable 25-minute timer. Nothing is saved.
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LENGTH = 25 * 60, left = LENGTH, running = false, started = false, tick;
  var button = $(".mascot"), picture = $(".mascot img");

  function clock() {
    $("[data-time]").textContent = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
  }

  // The animations are large, so each one's small still picture shows until it has loaded.
  var ready = {}, wanted;
  function load(name, then) {
    if (ready[name]) return then && then();
    var file = new Image();
    file.onload = function () { ready[name] = true; if (then) then(); };
    file.src = "img/mascot/" + name + ".webp";
  }
  function put(name) {
    var src = "img/mascot/" + name + ".webp";
    if (picture.getAttribute("src") !== src) picture.src = src;
  }
  function show(name) {
    wanted = name;
    if (name === "afk") return load(name, function () { if (wanted === name) put(name); });
    if (still || !ready[name]) load(name + "-still", function () { if (wanted === name && (still || !ready[name])) put(name + "-still"); });
    if (!still) load(name, function () { if (wanted === name) put(name); });
  }

  var glyph = $("[data-glyph]");
  var PLAY = "M25 8L62 29L62 71L25 92ZM62 29L99 50L99 50L62 71Z";
  var PAUSE = "M13 8L17 8L17 92L13 92ZM83 8L87 8L87 92L83 92Z";

  function paint() {
    // Set both: the CSS property morphs where it is supported, the attribute covers Safari.
    var d = running ? PAUSE : PLAY;
    glyph.setAttribute("d", d);
    glyph.style.d = 'path("' + d + '")';
    show(running ? "working" : started ? "afk" : "waiting");
    $("[data-hint]").innerHTML = running ? "we're focusing!<br>tap to pause" : started ? "paused.<br>tap to start over" : "psst, tap me<br>to start a timer";
    button.setAttribute("aria-label", running ? "Pause timer" : started ? "Reset timer" : "Start timer");
  }

  button.addEventListener("click", function () {
    // Each tap moves on: working, paused, then back to waiting.
    if (running) running = false;
    else if (started) { started = false; left = LENGTH; }
    else running = started = true;
    clearInterval(tick); clock();
    if (running) tick = setInterval(function () {
      left -= 1;
      if (left <= 0) { clearInterval(tick); running = started = false; left = LENGTH; paint(); }
      clock();
    }, 1000);
    paint();
  });
  $("[data-chip]").addEventListener("click", function () { button.click(); });
  paint();
  // Fetched ahead, so a tap changes the picture at once.
  load("working-still"); load("afk");
  if (!still) ["pointerenter", "focus"].forEach(function (on) { button.addEventListener(on, function () { load("working"); }, { once: true }); });
})();

// Phones and art glide into place as you scroll, easing toward the scroll position.
// Text never moves or hides, the page keeps its normal scrolling, and reduced motion turns this off.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var frame, last, items = [].map.call(document.querySelectorAll("[data-glide]"), function (el) {
    return { el: el, y: +el.dataset.glide, x: +el.dataset.slide || 0, tilt: +el.dataset.tilt || 0, zoom: +el.dataset.zoom || 0, now: null };
  });

  // Layout positions, ignoring transforms, so the motion never feeds back into itself.
  function measure() {
    var view = innerHeight, max = document.documentElement.scrollHeight - view;
    var scale = innerWidth < 760 ? 0.45 : 1;
    items.forEach(function (it) {
      var top = 0, node = it.el;
      while (node) { top += node.offsetTop; node = node.offsetParent; }
      it.scale = scale;
      it.end = Math.min(top - view * 0.35, max);
      it.start = Math.min(top - view, it.end - 1);
    });
    wake();
  }

  function step(time) {
    var ease = 1 - Math.exp(-(Math.min(time - (last || time - 16), 50)) / 110), moving = false;
    last = time;
    items.forEach(function (it) {
      var p = Math.min(1, Math.max(0, (scrollY - it.start) / (it.end - it.start)));
      var goal = Math.pow(1 - p, 2);
      if (it.now === null) it.now = goal;
      it.now += (goal - it.now) * ease;
      if (Math.abs(goal - it.now) < 0.0005) it.now = goal; else moving = true;
      var k = it.now * it.scale;
      it.el.style.transform = k ? "translate3d(" + it.x * k + "px," + it.y * k + "px,0) rotate(" + it.tilt * it.now + "deg) scale(" + (1 + it.zoom * it.now) + ")" : "none";
    });
    frame = moving ? requestAnimationFrame(step) : 0;
    if (!moving) last = 0;
  }
  function wake() { if (!frame) frame = requestAnimationFrame(step); }

  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", measure);
  addEventListener("load", measure);
  measure();
})();

// A small spark where the mouse clicks. Mouse only, and off under reduced motion.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !Element.prototype.animate) return;
  addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    var spark = document.createElement("span");
    spark.className = "spark";
    spark.setAttribute("aria-hidden", "true");
    spark.style.left = e.clientX + "px";
    spark.style.top = e.clientY + "px";
    // Degrees clockwise from straight up. The arrow sits between 90 and 180.
    [-125, -85, -45, -5, 35].forEach(function (angle) {
      var ray = spark.appendChild(document.createElement("i")), turn = "rotate(" + angle + "deg) ";
      ray.animate([
        { transform: turn + "translateY(-7px) scaleY(.3)", opacity: 1 },
        { transform: turn + "translateY(-13px) scaleY(1)", opacity: 1, offset: 0.65 },
        { transform: turn + "translateY(-18px) scaleY(.2)", opacity: 0 }
      ], { duration: 460, easing: "cubic-bezier(.3,.5,.5,1)", fill: "both" });
    });
    document.body.appendChild(spark);
    setTimeout(function () { spark.remove(); }, 480);
  });
})();

// The checks in the Free and Pro card pop and draw once, as each row scrolls into view.
// Without this script, or under reduced motion, they are simply there.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
  var watch = new IntersectionObserver(function (entries) {
    entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
      e.target.style.setProperty("--row", i * 120 + "ms");
      e.target.classList.replace("waiting", "pop");
      watch.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -15% 0px", threshold: 1 });
  document.querySelectorAll(".compare tbody tr").forEach(function (row) {
    if (!row.querySelector(".check")) return;
    row.classList.add("waiting");
    watch.observe(row);
  });
})();

// The feature phones act out the app: checking off habits, running the timer, filling in the days, and the widgets.
// Each plays once when it scrolls into view and rests on its screenshot. Pointing at the section again,
// or scrolling away and back, replays it. Without this script, or under reduced motion, it is the screenshot.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
  var GRAY = "#EBEDF0", GREEN = "#067A33", W = 720, H = 1558;

  function part(t, start, length) { return Math.min(1, Math.max(0, (t - start) / length)); }
  function out(p) { return 1 - Math.pow(1 - p, 3); }
  function both(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2; }
  function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); }
  function square(c, x, y, size, r) {
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + size, y, x + size, y + size, r); c.arcTo(x + size, y + size, x, y + size, r);
    c.arcTo(x, y + size, x, y, r); c.arcTo(x, y, x + size, y, r); c.fill();
  }

  // A fingertip that glides between taps and presses in on each. stops: [time, x, y].
  function finger(c, t, stops) {
    var first = stops[0], last = stops[stops.length - 1];
    var show = part(t, first[0] - 550, 250) * (1 - part(t, last[0] + 200, 250));
    if (!show) return;
    var x = first[1], y = first[2] + 90 * (1 - out(part(t, first[0] - 550, 450))), press = 0;
    stops.forEach(function (s, i) {
      if (i) { var p = both(part(t, s[0] - 520, 420)); x += (s[1] - x) * p; y += (s[2] - y) * p; }
      press = Math.max(press, part(t, s[0] - 90, 90) * (1 - part(t, s[0] + 40, 180)));
    });
    c.fillStyle = "rgba(17,17,17," + (0.16 + 0.1 * press) * show + ")";
    dot(c, x, y, 38 - 8 * press); c.fill();
  }

  // Today: three habits get checked. Timings are the app's own (HabitRow.play).
  var ROWS = [[223, 256], [357, 389.5], [624, 657]], TAPS = [900, 1900, 2900];
  var tick = window.Path2D && new Path2D("M10.4 16.6 14.5 20.4 21.6 11.9");
  function today(c, t, sheet) {
    var done = TAPS.filter(function (at) { return t >= at; }).length;
    if (done < 3) c.drawImage(sheet, 0, 216 + 36 * done + 6, 320, 30, 36, 154, 320, 30);
    ROWS.forEach(function (row, i) {
      var u = t - TAPS[i], y = row[0];
      if (u < 0) return c.drawImage(sheet, 0, 72 * i, 320, 72, 36, y, 320, 72);
      var strike = both(part(u, 340, 300)), names = 84 + 236 * strike, fill = out(part(u, 0, 180)), draw = out(part(u, 140, 220));
      if (strike < 1) c.drawImage(sheet, names, 72 * i, 320 - names, 37, 36 + names, y, 320 - names, 37);
      if (draw === 1) return;
      c.fillStyle = GRAY; c.fillRect(38, y, 62, 72);
      c.globalAlpha = 1 - fill; c.strokeStyle = "#65656A"; c.lineWidth = 3.3; dot(c, 68.5, row[1], 24.6); c.stroke();
      c.globalAlpha = fill; c.fillStyle = GREEN; dot(c, 68.5, row[1], 26.2 * (0.6 + 0.4 * fill)); c.fill();
      c.globalAlpha = 1;
      if (!draw) return;
      c.save(); c.translate(42.5, row[1] - 26); c.scale(1.625, 1.625);
      c.strokeStyle = "#fff"; c.lineWidth = 4.2; c.lineCap = c.lineJoin = "round"; c.setLineDash([17 * draw, 40]); c.stroke(tick); c.restore();
    });
    finger(c, t, TAPS.map(function (at, i) { return [at, 76, ROWS[i][1] + 8]; }));
  }

  // Timer: Start is tapped, the mascot gets to work, and the clock counts down in real seconds.
  var GO = 1500;
  function timer(c, t, sheet, screen, pets) {
    var on = t >= GO, seconds = Math.floor((t - GO) / 1000), gone = part(t, GO, 220);
    c.fillStyle = GRAY; c.fillRect(140, 690, 440, 415);
    if (seconds < 7) c.drawImage(sheet, 0, 125 * Math.max(0, seconds), 400, 125, 160, 335, 400, 125);
    if (gone < 1) {
      c.globalAlpha = 1 - gone; c.fillRect(290, 1350, 140, 70);
      c.drawImage(sheet, 0, 875, 400, 140, 160, 470, 400, 140);
      c.drawImage(sheet, 0, 1015, 140, 140, 290, 1205, 140, 140);
      c.globalAlpha = 1;
    }
    pets[0].style.visibility = on ? "hidden" : ""; pets[1].style.visibility = on ? "" : "hidden";
    finger(c, t, [[GO, 366, 1290]]);
  }

  // Progress: the days fill in from the oldest to today. Squares are 23 wide, 27.77 apart.
  var STEP = 27.77, DAYS = 19 * 7 + 4;
  function progress(c, t, sheet, screen) {
    for (var i = 0; i < DAYS; i++) {
      var col = Math.floor(i / 7), x = 105.3 + STEP * col, y = 443.4 + STEP * (i % 7), today = i === DAYS - 1;
      var p = part(t, 500 + (today ? 2750 : 2300 * i / DAYS), today ? 420 : 260);
      if (p === 1) continue;
      var edge = today ? 5 : 3; // Today's square has an outline around it.
      c.fillStyle = "#fff"; c.fillRect(x - edge, y - edge, 22.5 + 2 * edge, 22.5 + 2 * edge);
      c.fillStyle = "#E2E4E9"; square(c, x, y, 23, 5.5);
      if (p) {
        var k = today ? 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2) : 0.5 + 0.5 * out(p), from = 22.5 + 2 * edge, size = from * k, off = (from - size) / 2 - edge;
        c.globalAlpha = Math.min(1, p * 2); c.drawImage(screen, x - edge, y - edge, from, from, x + off, y + off, size, size); c.globalAlpha = 1;
      }
      if (!col) { // The map fades out at its left edge.
        var fade = c.createLinearGradient(100, 0, 134, 0); fade.addColorStop(0, "#fff"); fade.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = fade; c.fillRect(x - 3, y - 3, 28.5, 28.5);
      }
    }
  }

  // Widgets: three habits are checked on the Home Screen, a swipe brings the heat map, then the phone locks with a timer running.
  // The sheet's top row is the wallpaper, the Lock Screen and the Lock Screen dimmed; below are the two pages and the small pieces.
  var CHECKS = [700, 1500, 2300], SWIPE = 3500, TODAY = 4500, SLEEP = 6500, WAKE = 7050, CARD = 7800;
  function widgets(c, t, sheet) {
    function piece(x, y, w, h, toX, toY) { c.drawImage(sheet, x, y, w, h, toX, toY, w, h); }
    if (t < WAKE) {
      var drag = both(part(t, SWIPE, 300)), slide = W * (0.45 * drag + 0.55 * out(part(t, SWIPE + 260, 420)));
      piece(0, 0, W, H, 0, 0);
      if (t >= SWIPE && t < SWIPE + 1500) piece(slide < W / 2 ? 1590 : 1740, 2260, 142, 58, 290, 1245);
      if (slide < W) {
        piece(0, H, W, 1140, -slide, 100);
        var done = CHECKS.filter(function (at) { return t >= at; }).length;
        if (done < 3) piece(1440 + 200 * done, 1840, 190, 45, 462 - slide, 183);
        CHECKS.forEach(function (at, i) {
          c.globalAlpha = 1 - part(t, at, 220);
          if (c.globalAlpha) piece(1440, H + 94 * i, 570, 94, 80 - slide, 236 + 95 * i);
        });
        c.globalAlpha = 1;
      }
      if (slide) {
        piece(W, H, W, 1140, W - slide, 100);
        // Today's square fills in, for the habits just checked.
        var p = part(t, TODAY, 420), x = 610.5 + W - slide, y = 348;
        if (p < 1) {
          c.fillStyle = "#E2E4E9"; square(c, x, y, 22.5, 5);
          var k = p && 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
          if (k) c.drawImage(sheet, W + 610.5, H + 248, 22.5, 22.5, x + 11.25 * (1 - k), y + 11.25 * (1 - k), 22.5 * k, 22.5 * k);
        }
      }
      finger(c, t, CHECKS.map(function (at, i) { return [at, 126, 291 + 95 * i]; }));
      var touch = part(t, SWIPE - 250, 200) * (1 - part(t, SWIPE + 260, 200));
      if (touch) { c.fillStyle = "rgba(17,17,17," + 0.26 * touch + ")"; dot(c, 540 - 324 * drag, 960, 32); c.fill(); }
      c.fillStyle = "rgba(0,0,0," + part(t, SLEEP, 220) + ")"; c.fillRect(0, 0, W, H);
      return;
    }
    // iOS dims the wallpaper as the timer slides up over it.
    var u = out(part(t, CARD, 560)), n = Math.floor((t - CARD) / 1000);
    c.save();
    piece(W, 0, W, H, 0, 0);
    c.globalAlpha = u; piece(2 * W, 0, W, H, 0, 0);
    c.globalAlpha = part(t, CARD, 220); c.translate(0, 110 * (1 - u));
    c.beginPath(); c.roundRect(22, 1087, 676, 254, 46); c.clip();
    piece(1440, 1985, W, 270, 0, 1080);
    if (n > 0) piece(1440 + 240 * Math.min(n, 2), 1890, 230, 90, 50, 1118);
    c.restore();
    c.fillStyle = "rgba(0,0,0," + (1 - part(t, WAKE, 380)) + ")"; c.fillRect(0, 0, W, H);
  }

  function phone(id, length, draw, sheetName, petNames) {
    var box = document.querySelector("#" + id + " .phone"), screen = box.querySelector("picture img");
    var layer = document.createElement("div"), stage = document.createElement("div"), canvas = document.createElement("canvas");
    var c = canvas.getContext("2d"), sheet = new Image(), pets = [], state = "loading", seen = false, begun, wait;
    layer.className = "play"; layer.setAttribute("aria-hidden", "true"); stage.className = "stage";
    canvas.width = W; canvas.height = H;
    stage.appendChild(canvas); layer.appendChild(stage);

    function paint(t) { c.clearRect(0, 0, W, H); draw(c, t, sheet, screen, pets); }
    function rewind() { state = "ready"; paint(0); stage.style.opacity = 1; }
    function frame(now) {
      if (state !== "playing") return;
      if (!begun) begun = now;
      if (now - begun >= length) { state = "done"; stage.style.opacity = 0; return; }
      paint(now - begun); requestAnimationFrame(frame);
    }
    function play() { state = "playing"; begun = 0; requestAnimationFrame(frame); }
    function replay() { if (state !== "done") return; rewind(); state = "waiting"; wait = setTimeout(play, 300); }

    function start() {
      box.insertBefore(layer, box.querySelector(".frame")); rewind();
      new IntersectionObserver(function (entries) {
        var e = entries[entries.length - 1];
        if (!e.isIntersecting) { seen = false; clearTimeout(wait); rewind(); }
        else if (e.intersectionRatio >= 0.5 && !seen) { seen = true; if (state === "ready") play(); }
      }, { threshold: [0, 0.5] }).observe(box);
      box.closest(".wrap").addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") replay(); });
    }

    // Fetched only as the section gets near.
    var near = new IntersectionObserver(function (entries) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      near.disconnect(); screen.loading = "eager";
      var files = [screen];
      if (sheetName) { sheet.src = "img/play/" + sheetName; files.push(sheet); }
      (petNames || []).forEach(function (src) {
        var pet = new Image(); pet.alt = ""; pet.src = src; pets.push(pet); stage.appendChild(pet); files.push(pet);
      });
      Promise.all(files.map(function (f) {
        return f.complete && f.naturalWidth ? 0 : new Promise(function (ok, no) { f.addEventListener("load", ok); f.addEventListener("error", no); });
      })).then(start, function () {});
    }, { rootMargin: "1200px 0px" });
    near.observe(box);
  }

  phone("today", 3900, today, "today-play.webp");
  phone("timer", GO + 7600, timer, "timer-play.webp", ["img/mascot/waiting.webp", "img/play/working-small.webp"]);
  phone("progress", 3750, progress);
  phone("widgets", CARD + 3000, widgets, "widgets-play.webp");
})();

// The privacy marks play when their card is scrolled to, and again after it has left the screen.
(function () {
  var card = document.querySelector(".private .card");
  if (!card || !window.IntersectionObserver) return;
  new IntersectionObserver(function (entries) {
    var e = entries[entries.length - 1];
    if (!e.isIntersecting) card.classList.remove("play");
    else if (e.intersectionRatio >= 0.6) card.classList.add("play");
  }, { threshold: [0, 0.6] }).observe(card);
})();
