// Little UI sounds. Off until the header speaker is tapped, and the choice is remembered.
// The clips are only fetched once sound is on. Scrolling, animations and text stay quiet.
(function () {
  var Audio = window.AudioContext || window.webkitAudioContext;
  var toggle = document.querySelector("[data-sound-toggle]");
  if (!Audio || !toggle || !window.fetch) return;

  var KEY = "pipomii.sound.v1";
  var NAMES = ["click", "close", "home", "hover", "jump", "mail", "off", "on", "open", "pause", "reset", "start"];
  var FOLDER = new URL("sounds/", document.currentScript.src).href;
  var enabled = false, ctx, voice, latest = 0, lastName, lastAt = -1000, lastHover = -1000, busyUntil = 0, hoverTimer;
  var files = {}, buffers = {};

  function stored() { try { return localStorage.getItem(KEY) === "on"; } catch (e) { return false; } }

  function file(name) {
    if (!files[name]) files[name] = fetch(FOLDER + name + ".wav").then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    }).catch(function (e) { delete files[name]; throw e; });
    return files[name];
  }
  function buffer(name) {
    if (!buffers[name]) buffers[name] = file(name).then(function (data) {
      return new Promise(function (ok, no) { ctx.decodeAudioData(data.slice(0), ok, no); });
    }).catch(function (e) { delete buffers[name]; throw e; });
    return buffers[name];
  }
  function preload() { NAMES.forEach(function (name) { file(name).catch(function () {}); }); }

  // Browsers only let audio start from a tap, click or key press.
  function unlock() {
    try {
      if (!ctx) ctx = new Audio();
      if (ctx.state !== "running") ctx.resume().catch(function () {});
      NAMES.forEach(function (name) { buffer(name).catch(function () {}); });
    } catch (e) {}
  }

  // One sound at a time: a new one replaces the last, and a hover never interrupts.
  function play(name) {
    if (!enabled || document.hidden) return;
    var now = performance.now(), hover = name === "hover";
    if (hover) {
      if (!ctx || ctx.state !== "running" || now < busyUntil || now - lastHover < 350) return;
      lastHover = now;
    } else {
      if (name === lastName && now - lastAt < 80) return;
      lastName = name; lastAt = now;
      unlock();
    }
    if (!ctx) return;
    var turn = hover ? latest : ++latest;
    Promise.all([buffer(name), ctx.state === "running" ? null : ctx.resume()]).then(function (ready) {
      // A late sound would be a surprise, so it is dropped.
      if (turn !== latest || performance.now() - now > 400) return;
      if (voice) voice.stop();
      var source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = ready[0];
      gain.gain.value = hover ? 0.6 : 1;
      source.connect(gain); gain.connect(ctx.destination);
      source.start();
      voice = source;
      busyUntil = performance.now() + source.buffer.duration * 1000;
    }).catch(function () {});
  }

  function show() { toggle.setAttribute("aria-pressed", String(enabled)); }
  function set(value) {
    clearTimeout(hoverTimer);
    if (!value) play("off"); // While sound is still on.
    enabled = value;
    try { localStorage.setItem(KEY, value ? "on" : "off"); } catch (e) {}
    if (value) { unlock(); play("on"); }
    show();
    toggle.classList.remove("pop"); void toggle.offsetWidth; toggle.classList.add("pop");
  }

  function target(e) { return e.target.closest && e.target.closest("a[href], button, summary, [data-sound]"); }
  function quiet(el) { return !el || el.closest('.skip, [disabled], [aria-disabled="true"], [data-sound="none"]'); }
  // Read before the page reacts, so the mascot and the questions still say what they are about to do.
  function pick(el) {
    if (el.dataset.sound) return el.dataset.sound;
    if (el.matches(".mascot")) {
      var label = el.getAttribute("aria-label");
      return /reset/i.test(label) ? "reset" : /pause/i.test(label) ? "pause" : "start";
    }
    if (el.matches("summary")) return el.parentElement.open ? "close" : "open";
    if (el.matches(".brand")) return "home";
    if (el.protocol === "mailto:") return "mail";
    if (el.matches("nav a") && el.hash) return "jump";
    return "click";
  }

  addEventListener("click", function (e) {
    clearTimeout(hoverTimer);
    var el = target(e);
    if (el === toggle) return set(!enabled);
    if (!quiet(el)) play(pick(el));
  }, true);

  // Leaving the page would cut the sound off, so with sound on, a page link waits a beat.
  addEventListener("click", function (e) {
    var el = target(e);
    if (!enabled || !ctx || quiet(el) || !el.matches("a[href]") || e.defaultPrevented) return;
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || el.target || el.hasAttribute("download")) return;
    if (el.origin !== location.origin || (el.hash && el.pathname === location.pathname)) return;
    e.preventDefault();
    setTimeout(function () { location.assign(el.href); }, 180);
  });

  // A returning visitor's first tap or key press wakes the audio.
  ["pointerdown", "keydown"].forEach(function (on) {
    addEventListener(on, function () { if (enabled) unlock(); }, true);
  });

  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    addEventListener("pointerover", function (e) {
      var el = target(e);
      if (!enabled || e.pointerType !== "mouse" || quiet(el) || el.contains(e.relatedTarget)) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () { if (el.matches(":hover")) play("hover"); }, 100);
    }, true);
    addEventListener("pointerout", function (e) {
      var el = target(e);
      if (el && !el.contains(e.relatedTarget)) clearTimeout(hoverTimer);
    }, true);
  }

  // The choice can change in another tab, or before coming back with the Back button.
  function sync() { enabled = stored(); show(); if (enabled) preload(); }
  addEventListener("pageshow", sync);
  addEventListener("storage", function (e) { if (e.key === KEY) sync(); });

  sync();
  toggle.hidden = false;
})();
