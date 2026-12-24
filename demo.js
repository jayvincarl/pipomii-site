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

  function paint() {
    show(running ? "working" : started ? "afk" : "waiting");
    $("[data-hint]").innerHTML = running ? "we're focusing!<br>tap to pause" : started ? "paused.<br>tap to carry on" : "psst, tap me<br>to start a timer";
    button.setAttribute("aria-label", running ? "Pause timer" : "Start timer");
  }

  button.addEventListener("click", function () {
    running = !running; started = true; clearInterval(tick);
    if (running) tick = setInterval(function () {
      left -= 1;
      if (left <= 0) { clearInterval(tick); running = started = false; left = LENGTH; paint(); }
      clock();
    }, 1000);
    paint();
  });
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
