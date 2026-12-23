// The desk mascot at the top is a tappable 25-minute timer. Nothing is saved.
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LENGTH = 25 * 60, left = LENGTH, running = false, started = false, tick;
  var button = $(".mascot"), picture = $(".mascot img");

  function clock() {
    $("[data-time]").textContent = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
  }

  // The animation is large, so the small still picture shows until it has loaded.
  var ready = {}, wanted;
  function show(name) {
    var src = wanted = "img/mascot/" + name + ".webp";
    if (ready[src]) { if (picture.getAttribute("src") !== src) picture.src = src; return; }
    var load = new Image();
    load.onload = function () { ready[src] = true; if (wanted === src) picture.src = src; };
    load.src = src;
  }

  function paint() {
    show(started && !running ? "paused" : still ? "working-still" : "working");
    $("[data-hint]").innerHTML = running ? "← we're focusing!<br>tap to pause" : started ? "← paused.<br>tap to carry on" : "← psst, tap me<br>to start a timer";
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

  // Gentle rise on scroll. Skipped for reduced motion, and the content is visible without JS.
  var items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || still) {
    items.forEach(function (el) { el.classList.add("in"); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach(function (el) { io.observe(el); });
})();
