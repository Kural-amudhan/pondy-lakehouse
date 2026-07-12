/* LAKE HOUSE — motion choreography (vanilla, GPU-safe, reduced-motion aware) */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- scroll reveals (IntersectionObserver, staggered) ----------
     A slow timer sweep backs IO up: rAF/IO delivery pauses in hidden or
     occluded documents (embedded webviews, background tabs), and content
     must never stay invisible because of that. Timers always run. */
  var rv = Array.prototype.slice.call(document.querySelectorAll(".rv"));
  function inView(el) {
    var r = el.getBoundingClientRect();
    return r.top < innerHeight * 0.96 && r.bottom > 0;
  }
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rv.forEach(function (el) { io.observe(el); });
    (function sweep() {
      rv = rv.filter(function (el) { return !el.classList.contains("in"); });
      rv.forEach(function (el) { if (inView(el)) el.classList.add("in"); });
      if (rv.length) setTimeout(sweep, 700);
    })();
  } else {
    rv.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- hero title line mask reveal (timer fallback for hidden docs) ---------- */
  var heroTitle = document.querySelector(".hero__title");
  if (heroTitle) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { heroTitle.classList.add("play"); });
    });
    setTimeout(function () { heroTitle.classList.add("play"); }, 500);
  }

  /* ---------- fluid menu overlay + hamburger morph ---------- */
  var burger = document.querySelector(".burger");
  var menu = document.querySelector(".menu");
  if (burger && menu) {
    function setMenu(open) {
      burger.setAttribute("aria-expanded", String(open));
      menu.classList.toggle("open", open);
      document.body.style.overflow = open ? "hidden" : "";
    }
    burger.addEventListener("click", function () {
      setMenu(burger.getAttribute("aria-expanded") !== "true");
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (!reduced && matchMedia("(pointer:fine)").matches) {
    document.querySelectorAll(".btn").forEach(function (btn) {
      var raf = null;
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) / r.width;
        var y = (e.clientY - r.top - r.height / 2) / r.height;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          btn.style.transform = "translate(" + x * 7 + "px," + y * 5 + "px)";
        });
      });
      btn.addEventListener("pointerleave", function () {
        if (raf) cancelAnimationFrame(raf);
        btn.style.transform = "";
      });
    });
  }

  /* ---------- rooms rail: drag to scroll ---------- */
  var rail = document.querySelector(".rooms__rail");
  if (rail) {
    var down = false, startX = 0, startL = 0, moved = false;
    rail.addEventListener("pointerdown", function (e) {
      down = true; moved = false; startX = e.clientX; startL = rail.scrollLeft;
      rail.classList.add("dragging");
    });
    window.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      rail.scrollLeft = startL - dx;
    });
    window.addEventListener("pointerup", function () {
      down = false; rail.classList.remove("dragging");
    });
    rail.addEventListener("click", function (e) { if (moved) e.preventDefault(); }, true);
  }

  /* ---------- hero canvas: still-water pointer ripples ---------- */
  var canvas = document.getElementById("ripple-canvas");
  var heroArt = document.querySelector(".hero__art");
  if (canvas && heroArt && !reduced) {
    var ctx = canvas.getContext("2d");
    var ripples = [];
    var running = false, visible = true, dpr = Math.min(window.devicePixelRatio || 1, 2);

    function size() {
      var r = heroArt.getBoundingClientRect();
      canvas.width = r.width * dpr; canvas.height = r.height * dpr;
      canvas.style.width = r.width + "px"; canvas.style.height = r.height + "px";
    }
    size();
    window.addEventListener("resize", size);

    heroArt.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      if (ripples.length > 14) return;
      ripples.push({ x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr, r: 4 * dpr, a: 0.5 });
      if (!running) { running = true; requestAnimationFrame(tick); }
    });

    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; })
      .observe(heroArt);

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ripples = ripples.filter(function (p) { return p.a > 0.01; });
      ripples.forEach(function (p) {
        p.r += 1.7 * dpr; p.a *= 0.955;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r, p.r * 0.45, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(247,238,216," + p.a + ")";
        ctx.lineWidth = 1.4 * dpr;
        ctx.stroke();
      });
      if (ripples.length && visible) requestAnimationFrame(tick);
      else { running = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
    }
  }

  /* ---------- hero art gentle parallax float ---------- */
  var artShell = document.querySelector(".hero__art .shell");
  if (artShell && !reduced && "IntersectionObserver" in window) {
    var heroSeen = true, rafP = null;
    new IntersectionObserver(function (en) { heroSeen = en[0].isIntersecting; })
      .observe(artShell);
    window.addEventListener("scroll", function () {
      if (!heroSeen || rafP) return;
      rafP = requestAnimationFrame(function () {
        var y = Math.min(window.scrollY, 800);
        artShell.style.transform = "rotate(" + (1.6 - y / 500) + "deg) translateY(" + y * 0.06 + "px)";
        rafP = null;
      });
    }, { passive: true });
  }

  /* ---------- FAQ: only one open at a time ---------- */
  var faqs = document.querySelectorAll(".faq details");
  faqs.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) faqs.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- nav: hide on scroll down, return on scroll up ---------- */
  var nav = document.querySelector(".nav");
  if (nav && !reduced) {
    var lastY = 0, rafN = null;
    window.addEventListener("scroll", function () {
      if (rafN) return;
      rafN = requestAnimationFrame(function () {
        var y = window.scrollY;
        var hide = y > 380 && y > lastY;
        nav.style.transform = "translateX(-50%) translateY(" + (hide ? "-140%" : "0") + ")";
        lastY = y; rafN = null;
      });
    }, { passive: true });
  }
})();
