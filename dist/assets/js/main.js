/* =========================================================
   NAVADURGA ELECTRICALS — "VOLTAGE" interaction layer
   ========================================================= */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WA = "917349034720";

  /* ---------- Opening loader ---------- */
  var loader = document.querySelector(".loader");
  if (loader) {
    var loadStart = Date.now();
    var loaderDone = false;
    var hideLoader = function () {
      if (loaderDone) return;
      loaderDone = true;
      var wait = Math.max(0, 750 - (Date.now() - loadStart));
      setTimeout(function () {
        document.documentElement.classList.remove("is-loading");
        document.documentElement.classList.add("loaded");
        setTimeout(function () { loader.style.display = "none"; }, 900);
      }, wait);
    };
    window.addEventListener("load", hideLoader);
    setTimeout(hideLoader, 2200);
  }

  /* ---------- Header + progress ---------- */
  var header = document.querySelector(".site-header");
  var progress = document.querySelector(".progress");

  var scrollPick = 0;
  var scrollQueued = false;
  var moving = false;
  var lastDrawY = -1;
  function paintScroll() {
    scrollQueued = false;
    var y = scrollPick;
    if (header) header.classList.toggle("stuck", y > 24);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;
      progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
  }
  function onScroll() {
    scrollPick = window.scrollY || window.pageYOffset;
    moving = true;
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(paintScroll);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var burger = document.querySelector(".burger");
  var menu = document.querySelector(".mobile-menu");
  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        document.body.classList.remove("menu");
        burger.setAttribute("aria-expanded", "false");
      });
    });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        document.body.classList.remove("menu");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Reveals (progressive enhancement + fail-safe) ---------- */
  var reveals = Array.prototype.slice.call(
    document.querySelectorAll("[data-reveal]"),
  );
  function showAll() {
    document.documentElement.classList.remove("js-anim");
    reveals.forEach(function (el) {
      el.classList.add("in");
    });
  }
  if (reveals.length && "IntersectionObserver" in window && !reduce) {
    document.documentElement.classList.add("js-anim");
    var io = new IntersectionObserver(
      function (entries) {
        var batch = entries.filter(function (entry) {
          return entry.isIntersecting;
        });
        batch.forEach(function (entry, i) {
          var el = entry.target;
          var delay = Math.min(i * 80, 320);
          if (delay) {
            el.style.transitionDelay = delay + "ms";
            setTimeout(function () {
              el.style.transitionDelay = "";
            }, delay + 1100);
          }
          el.classList.add("in");
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
    setTimeout(function () {
      if (!document.querySelector("[data-reveal].in")) showAll();
    }, 1500);
  } else {
    showAll();
  }

  /* ---------- Coverage map: start on view, pause off-screen ---------- */
  var mapSvg = document.querySelector(".map");
  if (mapSvg) {
    var mapBox = mapSvg.closest(".map-card") || mapSvg;
    var hasSmil = typeof mapSvg.pauseAnimations === "function";
    if (reduce) {
      if (hasSmil) mapSvg.pauseAnimations();
    } else if ("IntersectionObserver" in window) {
      mapSvg.classList.add("map--anim", "map--off");
      if (hasSmil) mapSvg.pauseAnimations();
      var mapIO = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              mapSvg.classList.remove("map--off");
              mapSvg.classList.add("map--live");
              if (hasSmil) mapSvg.unpauseAnimations();
            } else {
              mapSvg.classList.add("map--off");
              if (hasSmil) mapSvg.pauseAnimations();
            }
          });
        },
        { threshold: 0.15 },
      );
      mapIO.observe(mapBox);
    }
  }

  /* ---------- Counters ---------- */
  var counters = Array.prototype.slice.call(
    document.querySelectorAll("[data-count]"),
  );
  function runCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var start = null;
    function tick(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 1300, 1);
      el.textContent = Math.round(
        target * (1 - Math.pow(1 - p, 3)),
      ).toLocaleString("en-IN");
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (counters.length) {
    counters.forEach(function (el) {
      el.textContent = "0";
    });
    if ("IntersectionObserver" in window && !reduce) {
      var cio = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) {
              runCounter(e.target);
              cio.unobserve(e.target);
            }
          });
        },
        { threshold: 0.5 },
      );
      counters.forEach(function (el) {
        cio.observe(el);
      });
      setTimeout(function () {
        counters.forEach(function (el) {
          if (el.textContent === "0") {
            el.textContent = el.getAttribute("data-count");
          }
        });
      }, 1800);
    } else {
      counters.forEach(function (el) {
        el.textContent = el.getAttribute("data-count");
      });
    }
  }

  /* ---------- Parallax + magnetic ---------- */
  var layers = Array.prototype.slice.call(
    document.querySelectorAll("[data-speed]"),
  );
  var imgs = Array.prototype.slice.call(document.querySelectorAll(".parallax"));
  var mx = 0,
    my = 0,
    sx = 0,
    sy = 0;
  var parallaxQueued = false;
  function queueParallax() {
    if (reduce || document.hidden || parallaxQueued) return;
    parallaxQueued = true;
    requestAnimationFrame(loop);
  }

  window.addEventListener(
    "mousemove",
    function (e) {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
      queueParallax();
    },
    { passive: true },
  );

  function loop() {
    parallaxQueued = false;
    if (!document.hidden && !reduce) {
      var vh = window.innerHeight;
      var y = scrollPick;
      var mouseBusy = Math.abs(mx - sx) > 0.0004 || Math.abs(my - sy) > 0.0004;
      if (moving || y !== lastDrawY || mouseBusy) {
        moving = false;
        lastDrawY = y;
        sx += (mx - sx) * 0.085;
        sy += (my - sy) * 0.085;

        layers.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          var speed = parseFloat(el.getAttribute("data-speed")) || 0.1;
          el.style.transform =
            "translate3d(0," +
            ((r.top + r.height / 2 - vh / 2) * -speed).toFixed(2) +
            "px,0)";
        });

        imgs.forEach(function (img) {
          var r = img.getBoundingClientRect();
          if (r.bottom < -100 || r.top > vh + 100) return;
          var p = (r.top + r.height / 2 - vh / 2) / vh;
          img.style.transform =
            "translate3d(0," + (p * -7).toFixed(2) + "%,0) scale(1.1)";
        });

        var scene = document.querySelector("[data-scene]");
        if (scene) scene.mouse = { x: sx, y: sy };
        if (mouseBusy) queueParallax();
      }
    }
  }
  window.addEventListener("scroll", queueParallax, { passive: true });
  document.addEventListener("visibilitychange", queueParallax);
  queueParallax();

  /* Magnetic buttons */
  if (!reduce && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".btn").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        btn.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.18 - 2).toFixed(1) + "px)";
      });
      btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
    });
  }

  /* ---------- FAQ ---------- */
  /* ---------- Photo lightbox (gallery) ---------- */
  var shots = Array.prototype.slice.call(document.querySelectorAll("[data-lightbox]"));
  if (shots.length) {
    var lb = document.createElement("div");
    lb.className = "lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Photo viewer");
    lb.innerHTML =
      '<button class="lb__close" type="button" aria-label="Close photo">\u00d7</button>' +
      '<figure><div style="display:grid;place-items:center;min-height:0;overflow:hidden"><img alt=""></div><figcaption></figcaption></figure>' +
      '<div class="lb__bar"><button type="button" data-lb-prev aria-label="Previous photo">\u2039</button><button type="button" data-lb-next aria-label="Next photo">\u203a</button></div>';
    document.body.appendChild(lb);

    var lbImg = lb.querySelector("img");
    var lbCap = lb.querySelector("figcaption");
    var lbClose = lb.querySelector(".lb__close");
    var lbIndex = 0;
    var lbLastFocus = null;

    var showShot = function (i) {
      lbIndex = (i + shots.length) % shots.length;
      var link = shots[lbIndex];
      var cap = link.getAttribute("data-cap") || link.getAttribute("aria-label") || "";
      lbImg.src = link.getAttribute("href");
      lbImg.alt = cap;
      lbCap.textContent = cap + "  ·  " + (lbIndex + 1) + " / " + shots.length;
    };

    var openLb = function (i) {
      lbLastFocus = document.activeElement;
      showShot(i);
      lb.classList.add("open");
      document.body.classList.add("no-scroll");
      lbClose.focus();
    };

    var closeLb = function () {
      lb.classList.remove("open");
      document.body.classList.remove("no-scroll");
      lbImg.removeAttribute("src");
      if (lbLastFocus && lbLastFocus.focus) lbLastFocus.focus();
    };

    shots.forEach(function (link, i) {
      link.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        openLb(i);
      });
    });

    lbClose.addEventListener("click", closeLb);
    lb.querySelector("[data-lb-prev]").addEventListener("click", function () {
      showShot(lbIndex - 1);
    });
    lb.querySelector("[data-lb-next]").addEventListener("click", function () {
      showShot(lbIndex + 1);
    });
    lb.addEventListener("click", function (e) {
      if (e.target === lb || e.target.tagName === "FIGURE" || e.target.parentNode === lb.querySelector("figure")) closeLb();
    });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") showShot(lbIndex - 1);
      if (e.key === "ArrowRight") showShot(lbIndex + 1);
    });
  }

  document.querySelectorAll(".faq__item").forEach(function (item) {
    var q = item.querySelector(".faq__q");
    var a = item.querySelector(".faq__a");
    if (!q || !a) return;
    q.setAttribute("aria-expanded", "false");
    q.addEventListener("click", function () {
      var open = item.classList.contains("open");
      item.parentElement
        .querySelectorAll(".faq__item.open")
        .forEach(function (o) {
          if (o !== item) {
            o.classList.remove("open");
            o.querySelector(".faq__a").style.height = "0px";
            o.querySelector(".faq__q").setAttribute("aria-expanded", "false");
          }
        });
      item.classList.toggle("open", !open);
      q.setAttribute("aria-expanded", !open ? "true" : "false");
      a.style.height = open ? "0px" : a.scrollHeight + "px";
    });
  });

  /* ---------- Lead form -> WhatsApp ---------- */
  document.querySelectorAll("form[data-lead]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var d = new FormData(form);
      var val = function (k) {
        return (d.get(k) || "").toString().trim();
      };
      var text = [
        "New enquiry from the website",
        "",
        "Name: " + val("name"),
        "Phone: " + val("phone"),
        val("email") ? "Email: " + val("email") : "",
        "Service: " + val("service"),
        val("location") ? "Site: " + val("location") : "",
        val("message") ? "Details: " + val("message") : "",
      ]
        .filter(Boolean)
        .join("\n");
      var ok = form.querySelector(".form-ok");
      if (ok) ok.style.display = "block";
      window.open(
        "https://wa.me/" + WA + "?text=" + encodeURIComponent(text),
        "_blank",
        "noopener",
      );
    });
  });

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* =========================================================
     Canvas: realistic "power field" scene
     Dusk sky, layered hills, grass field, grounded lattice
     towers, solar array, transformer station and live lines.
     ========================================================= */
  (function () {
    var canvas = document.querySelector("[data-scene]");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var PI2 = Math.PI * 2;
    var W = 0, H = 0, DPR = 1, t = 0;
    var inView = true;
    var grass = [], flecks = [], stars = [], fireflies = [], clouds = [];
    var NEAR, FAR, STATION, SOLAR, wires;
    var camPos, fwdV, rightV, upV, ox, oy, focal;

    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function rgb(c) { return "rgb(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + ")"; }
    function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")"; }
    function mix(a, b, k) {
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
    function hash(x, z) {
      var n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
      return n - Math.floor(n);
    }
    function makeRng(seed) {
      var s = seed >>> 0;
      return function () {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    }

    function palette() {
      if (document.documentElement.getAttribute("data-theme") === "light") {
        return {
          light: true,
          skyTop: "#f3f3ed", skyMid: "#eef1e5", skyLow: "#e3ebd7", skyHorizon: "#d6e1c9",
          sun: "rgba(255,238,178,0.85)", sunSoft: "rgba(255,236,178,0)",
          haze: [232, 238, 224],
          ridgeFar: "#dde5d1", ridgeMid: "#cad6bc", ridgeNear: "#b3c4a2",
          ridgeLine: "rgba(255,255,255,0.75)",
          groundA: [148, 170, 128], groundB: [196, 210, 170], groundLight: [236, 232, 188],
          fleckDark: "rgba(60,84,52,0.32)", fleckLight: "rgba(240,246,220,0.45)",
          shadow: [34, 48, 30], shadowA: 0.3,
          concreteTop: "#f2f3ea", concreteFront: "#d3d8c8", concreteSide: "#b6bfab",
          concreteEdge: "rgba(11,12,11,0.35)",
          towerSteel: "rgba(20,25,20,0.88)", towerShadow: "rgba(20,25,20,0.2)", towerBrace: "rgba(20,25,20,0.3)",
          towerArm: "rgba(128,95,0,0.95)", insulator: "rgba(30,36,30,0.72)",
          wire: "rgba(110,82,0,0.55)", wireHi: "rgba(255,225,120,0.4)",
          route: "rgba(122,90,0,0.32)",
          grassDark: "rgba(64,98,54,0.96)", grassMid: "rgba(102,132,74,0.95)", grassLime: "rgba(150,170,66,0.95)", grassTip: "rgba(190,202,112,0.9)",
          boxFront: "#e6e9db", boxSide: "#c7cebb", boxTop: "#f2f4e9", boxEdge: "rgba(11,12,11,0.42)",
          fins: "rgba(11,12,11,0.32)", bolt: "rgba(122,90,0,0.92)",
          panelHi: "#3d6874", panelLo: "#152f36", panelFrame: "rgba(11,12,11,0.7)", panelLine: "rgba(236,242,226,0.4)", sheen: "rgba(255,255,255,0.4)",
          pulse: "rgba(160,116,0,0.95)", pulseMid: "rgba(200,150,0,0.4)", pulseEnd: "rgba(200,150,0,0)",
          dot: "rgba(255,250,210,1)",
          beacon: "rgba(120,150,20,0.95)", beaconMid: "rgba(120,150,20,0.32)", beaconEnd: "rgba(120,150,20,0)",
          groundGlow: "rgba(255,236,170,0.24)", groundGlowEnd: "rgba(255,236,170,0)",
          vignette: "rgba(30,40,26,0.14)"
        };
      }
      return {
        light: false,
        skyTop: "#000000", skyMid: "#010408", skyLow: "#03121a", skyHorizon: "#0a2419",
        sun: "rgba(255,186,80,0.15)", sunSoft: "rgba(255,186,80,0)",
        haze: [22, 48, 34],
        ridgeFar: "#07130f", ridgeMid: "#0a1d15", ridgeNear: "#0d271a",
        ridgeLine: "rgba(150,196,142,0.22)",
        groundA: [9, 20, 13], groundB: [28, 54, 28], groundLight: [150, 130, 56],
        fleckDark: "rgba(0,0,0,0.35)", fleckLight: "rgba(160,205,120,0.14)",
        shadow: [0, 0, 0], shadowA: 0.7,
        concreteTop: "#8b9686", concreteFront: "#556056", concreteSide: "#39433b",
        concreteEdge: "rgba(205,230,190,0.28)",
        towerSteel: "rgba(228,238,220,0.88)", towerShadow: "rgba(0,0,0,0.55)", towerBrace: "rgba(185,208,172,0.3)",
        towerArm: "rgba(255,229,0,0.95)", insulator: "rgba(210,220,205,0.85)",
        wire: "rgba(255,229,0,0.42)", wireHi: "rgba(255,250,200,0.35)",
        route: "rgba(255,229,0,0.3)",
        grassDark: "rgba(24,62,30,0.96)", grassMid: "rgba(58,108,42,0.95)", grassLime: "rgba(156,204,74,0.95)", grassTip: "rgba(205,238,120,0.92)",
        boxFront: "#1c2c24", boxSide: "#0e1914", boxTop: "#2e4636", boxEdge: "rgba(205,230,190,0.4)",
        fins: "rgba(190,215,180,0.3)", bolt: "rgba(255,229,0,0.95)",
        panelHi: "#1f4a56", panelLo: "#07161c", panelFrame: "rgba(220,235,205,0.6)", panelLine: "rgba(255,229,0,0.38)", sheen: "rgba(255,255,255,0.2)",
        pulse: "rgba(245,255,170,0.95)", pulseMid: "rgba(255,229,0,0.45)", pulseEnd: "rgba(255,229,0,0)",
        dot: "rgba(255,252,215,0.98)",
        beacon: "rgba(170,255,90,0.95)", beaconMid: "rgba(160,255,80,0.35)", beaconEnd: "rgba(160,255,80,0)",
        groundGlow: "rgba(255,214,110,0.14)", groundGlowEnd: "rgba(255,214,110,0)",
        vignette: "rgba(0,0,0,0.45)"
      };
    }

    /* ---------- Camera ---------- */
    function setCamera(m) {
      var mx = clamp(m.x || 0, -1, 1);
      var my = clamp(m.y || 0, -1, 1);
      var yaw = -0.35 + mx * 0.14 + Math.sin(t * 0.28) * 0.02;
      var pivot = { x: 0, y: 1.0, z: -4.5 };
      var dist = 10.5;
      camPos = {
        x: pivot.x + dist * Math.sin(yaw),
        y: pivot.y + 3.15 + my * 0.2,
        z: pivot.z + dist * Math.cos(yaw),
      };
      var dx = pivot.x - camPos.x;
      var dy = pivot.y - camPos.y;
      var dz = pivot.z - camPos.z;
      var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      fwdV = { x: dx / len, y: dy / len, z: dz / len };
      var rl = Math.sqrt(fwdV.z * fwdV.z + fwdV.x * fwdV.x) || 1;
      rightV = { x: -fwdV.z / rl, y: 0, z: fwdV.x / rl };
      upV = {
        x: rightV.y * fwdV.z - rightV.z * fwdV.y,
        y: rightV.z * fwdV.x - rightV.x * fwdV.z,
        z: rightV.x * fwdV.y - rightV.y * fwdV.x,
      };
      ox = W * (W < 680 ? 0.58 : 0.6);
      oy = H * 0.52;
      focal = Math.min(W, H) * (W < 680 ? 1.0 : 0.95);
    }

    function project(p) {
      var dx = p.x - camPos.x;
      var dy = p.y - camPos.y;
      var dz = p.z - camPos.z;
      var depth = dx * fwdV.x + dy * fwdV.y + dz * fwdV.z;
      if (depth < 1.2) return null;
      var cx = dx * rightV.x + dz * rightV.z;
      var cy = dx * upV.x + dy * upV.y + dz * upV.z;
      var s = focal / depth;
      return { x: ox + cx * s, y: oy - cy * s, z: depth, s: s };
    }

    function depthAt(x, y, z) {
      return (x - camPos.x) * fwdV.x + (y - camPos.y) * fwdV.y + (z - camPos.z) * fwdV.z;
    }

    /* ---------- Drawing helpers ---------- */
    function poly(pts, fill, stroke, lw) {
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var q = project(pts[i]);
        if (!q) return;
        if (i === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      }
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
    }

    /* Filled polygon with a vertical gradient (lit top, darker base). */
    function polyShade(pts, cTop, cBottom, stroke, lw) {
      var minY = 1e9, maxY = -1e9;
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var q = project(pts[i]);
        if (!q) return;
        if (q.y < minY) minY = q.y;
        if (q.y > maxY) maxY = q.y;
        if (i === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      }
      ctx.closePath();
      var g = ctx.createLinearGradient(0, minY, 0, Math.max(maxY, minY + 1));
      g.addColorStop(0, cTop);
      g.addColorStop(1, cBottom);
      ctx.fillStyle = g;
      ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
    }

    function line3(a, b, color, lw) {
      var pa = project(a), pb = project(b);
      if (!pa || !pb) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw || 1;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }

    function strokeSegs(list, color, lw) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw || 1;
      ctx.beginPath();
      for (var i = 0; i < list.length; i++) {
        var pa = project(list[i][0]), pb = project(list[i][1]);
        if (!pa || !pb) continue;
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      }
      ctx.stroke();
    }

    function groundLine(a, b, color, alpha, lw) {
      var pa = project(a), pb = project(b);
      if (!pa || !pb) return;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw || 1;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    function softShadow(cx, cz, r, col, alpha) {
      var p = project({ x: cx, y: 0.02, z: cz });
      if (!p) return;
      var rr = p.s * r;
      if (rr < 2) return;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(1, 0.42);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rr);
      g.addColorStop(0, "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + alpha + ")");
      g.addColorStop(0.55, "rgba(" + col[0] + "," + col[1] + "," + col[2] + "," + (alpha * 0.45) + ")");
      g.addColorStop(1, "rgba(" + col[0] + "," + col[1] + "," + col[2] + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, PI2);
      ctx.fill();
      ctx.restore();
    }

    /* ---------- World ---------- */
    function makeTower(cx, cz, h, baseW, armSpan) {
      var steel = [], brace = [], arm = [], arms = [];
      var levels = [0, 0.16, 0.32, 0.48, 0.62, 0.75, 0.86, 0.94, 1];
      var corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      function half(l) { return baseW * (1 - l * 0.66); }
      function pt(sx, l, sz) {
        var w = half(l);
        return { x: cx + sx * w, y: l * h, z: cz + sz * w };
      }
      var i, k;
      for (i = 0; i < levels.length - 1; i++) {
        for (k = 0; k < 4; k++) {
          var c0 = corners[k], c1 = corners[(k + 1) % 4];
          steel.push([pt(c0[0], levels[i], c0[1]), pt(c0[0], levels[i + 1], c0[1])]);
          brace.push([pt(c0[0], levels[i], c0[1]), pt(c1[0], levels[i + 1], c1[1])]);
          brace.push([pt(c1[0], levels[i], c1[1]), pt(c0[0], levels[i + 1], c0[1])]);
        }
      }
      for (i = 1; i < levels.length; i++) {
        for (k = 0; k < 4; k++) {
          var cA = corners[k], cB = corners[(k + 1) % 4];
          brace.push([pt(cA[0], levels[i], cA[1]), pt(cB[0], levels[i], cB[1])]);
        }
      }
      [0.8, 0.93].forEach(function (lv, idx) {
        var y = lv * h;
        var span = idx === 0 ? armSpan : armSpan * 0.74;
        var left = { x: cx - span, y: y, z: cz };
        var right = { x: cx + span, y: y, z: cz };
        arm.push([left, right]);
        arm.push([left, { x: cx - span * 0.35, y: y + 0.18, z: cz }]);
        arm.push([right, { x: cx + span * 0.35, y: y + 0.18, z: cz }]);
        arm.push([{ x: cx - span * 0.35, y: y + 0.18, z: cz }, { x: cx + span * 0.35, y: y + 0.18, z: cz }]);
        brace.push([left, { x: cx, y: y - 0.26, z: cz }]);
        brace.push([right, { x: cx, y: y - 0.26, z: cz }]);
        var drop = 0.2;
        steel.push([left, { x: left.x, y: y - drop, z: cz }]);
        steel.push([right, { x: right.x, y: y - drop, z: cz }]);
        arms.push({
          leftLow: { x: left.x, y: y - drop, z: cz },
          rightLow: { x: right.x, y: y - drop, z: cz },
        });
      });
      return { cx: cx, cz: cz, h: h, baseW: baseW, steel: steel, brace: brace, arm: arm, arms: arms, top: { x: cx, y: h + 0.06, z: cz } };
    }

    function makeWire(a, b, sag) {
      return function (u) {
        return {
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u - sag * 4 * u * (1 - u),
          z: a.z + (b.z - a.z) * u,
        };
      };
    }

    function initWorld() {
      NEAR = makeTower(1.15, -3.2, 4.35, 0.62, 1.55);
      FAR = makeTower(-1.9, -8.0, 3.85, 0.52, 1.3);
      STATION = { x: 2.25, z: -2.1, w: 1.0, d: 0.72, h: 0.95, plinth: 0.12 };
      SOLAR = { x: -0.2, z: -1.5 };
      var n0 = NEAR.arms[0], n1 = NEAR.arms[1];
      var f0 = FAR.arms[0], f1 = FAR.arms[1];
      wires = [
        { fn: makeWire(n0.leftLow, f0.leftLow, 0.55), phase: 0.04 },
        { fn: makeWire(n0.rightLow, { x: 9.5, y: n0.rightLow.y - 0.15, z: -1.3 }, 0.45), phase: 0.3 },
        { fn: makeWire(n1.leftLow, f0.rightLow, 0.42), phase: 0.58 },
        { fn: makeWire(f0.leftLow, { x: -9.5, y: f0.leftLow.y - 0.1, z: -10.2 }, 0.5), phase: 0.8 },
        { fn: makeWire(n0.rightLow, { x: STATION.x + 0.27, y: STATION.plinth + STATION.h + 0.34, z: STATION.z }, 0.22), phase: 0.45 },
      ];
    }

    var ROUTES = [
      [{ x: 0.05, y: 0.03, z: -1.15 }, { x: 1.1, y: 0.03, z: -1.45 }, { x: 2.25, y: 0.03, z: -1.78 }],
      [{ x: 2.05, y: 0.03, z: -2.38 }, { x: 1.6, y: 0.03, z: -2.78 }, { x: 1.15, y: 0.03, z: -3.2 }],
    ];

    function routeAt(pts, u) {
      var segs = [], total = 0, i;
      for (i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        var len = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.z - a.z) * (b.z - a.z));
        segs.push({ a: a, b: b, len: len });
        total += len;
      }
      var d = u * total;
      for (i = 0; i < segs.length; i++) {
        if (d <= segs[i].len || i === segs.length - 1) {
          var k = segs[i].len ? Math.min(d / segs[i].len, 1) : 0;
          return {
            x: segs[i].a.x + (segs[i].b.x - segs[i].a.x) * k,
            y: segs[i].a.y,
            z: segs[i].a.z + (segs[i].b.z - segs[i].a.z) * k,
          };
        }
        d -= segs[i].len;
      }
      return pts[0];
    }

    /* ---------- Field data ---------- */
    function buildField() {
      var rnd = makeRng(20261412);
      grass = [];
      var count = W < 680 ? 120 : W < 1100 ? 210 : 290;
      function addTuft(x, z, hMin, hMax, nbMin, nbMax, bias) {
        var blades = [];
        var nb = nbMin + Math.floor(rnd() * (nbMax - nbMin + 1));
        for (var b = 0; b < nb; b++) {
          blades.push({
            dx: (rnd() * 2 - 1) * 0.2,
            dz: (rnd() * 2 - 1) * 0.12,
            h: hMin + rnd() * (hMax - hMin),
            lean: (rnd() * 2 - 1) * 0.26 + (bias || 0),
            phase: rnd() * PI2,
            lime: rnd() < 0.14,
            shade: rnd(),
          });
        }
        grass.push({ x: x, z: z, blades: blades });
      }
      var i;
      for (i = 0; i < count; i++) {
        addTuft((rnd() * 2 - 1) * 9.2, -0.4 - Math.pow(rnd(), 1.25) * 12.4, 0.24, 0.62, 3, 6, 0);
      }
      var fg = W < 680 ? 8 : 18;
      for (i = 0; i < fg; i++) {
        addTuft(0.15 + rnd() * 6.4, 0.5 + rnd() * 1.5, 0.5, 1.05, 4, 7, 0.12);
      }
      for (i = 0; i < Math.round(fg * 0.4); i++) {
        addTuft(-6.5 + rnd() * 4.5, 0.6 + rnd() * 1.2, 0.4, 0.85, 3, 5, -0.1);
      }
      flecks = [];
      for (i = 0; i < 230; i++) {
        flecks.push({
          x: (rnd() * 2 - 1) * 9.5,
          z: -0.4 - rnd() * 12.5,
          len: 0.08 + rnd() * 0.22,
          light: rnd() < 0.45,
          a: 0.25 + rnd() * 0.55,
        });
      }
      fireflies = [];
      for (i = 0; i < 16; i++) {
        fireflies.push({
          x: -1.5 + rnd() * 7,
          y: 0.25 + rnd() * 1.5,
          z: -1.5 - rnd() * 7,
          p: rnd() * PI2,
          sp: 0.3 + rnd() * 0.7,
          r: 0.6 + rnd() * 0.8,
        });
      }
      stars = [];
      for (i = 0; i < 90; i++) {
        stars.push({ x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.0, a: 0.25 + rnd() * 0.65, k: 0.3 + rnd() * 1.1, p: rnd() * PI2 });
      }
      clouds = [];
      for (i = 0; i < 5; i++) {
        clouds.push({ x: 0.35 + rnd() * 0.65, y: 0.1 + rnd() * 0.26, rx: 0.1 + rnd() * 0.14, ry: 0.02 + rnd() * 0.025, a: 0.3 + rnd() * 0.3 });
      }
    }

    /* ---------- Grass ---------- */
    function drawTuft(g, pal) {
      var fade = clamp((g.z + 13.8) / 7, 0.25, 1);
      for (var i = 0; i < g.blades.length; i++) {
        var b = g.blades[i];
        var gust = Math.sin(t * 0.6 + g.x * 0.18) * 0.06;
        var wind = Math.sin(t * 1.35 + b.phase + g.x * 0.45) * 0.17 + gust;
        var bx = g.x + b.dx, bz = g.z + b.dz;
        var tipX = bx + (b.lean + wind) * b.h;
        var tipZ = bz + b.lean * 0.12 * b.h;
        var midX = bx + (b.lean + wind) * b.h * 0.45;
        var midZ = bz + b.lean * 0.05 * b.h;
        var base = project({ x: bx, y: 0.02, z: bz });
        var mid = project({ x: midX, y: 0.02 + b.h * 0.55, z: midZ });
        var tip = project({ x: tipX, y: 0.02 + b.h, z: tipZ });
        if (!base || !mid || !tip) continue;
        var lw = clamp(base.s * 0.02, 0.7, 2.3);
        ctx.globalAlpha = fade;
        ctx.strokeStyle = b.shade < 0.55 ? pal.grassDark : pal.grassMid;
        ctx.lineWidth = lw * 1.25;
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
        ctx.stroke();
        ctx.strokeStyle = b.lime ? pal.grassLime : pal.grassMid;
        ctx.lineWidth = Math.max(0.6, lw * 0.8);
        ctx.beginPath();
        ctx.moveTo(mid.x, mid.y);
        ctx.quadraticCurveTo((mid.x + tip.x) / 2, (mid.y + tip.y) / 2, tip.x, tip.y);
        ctx.stroke();
        if (b.lime || g.z > -5) {
          ctx.globalAlpha = fade * 0.55;
          ctx.strokeStyle = pal.grassTip;
          ctx.lineWidth = Math.max(0.5, lw * 0.4);
          ctx.beginPath();
          ctx.moveTo((mid.x + tip.x) / 2, (mid.y + tip.y) / 2);
          ctx.lineTo(tip.x, tip.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- Sky and backdrop ---------- */
    function drawSky(pal) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, pal.skyTop);
      g.addColorStop(0.42, pal.skyMid);
      g.addColorStop(0.66, pal.skyLow);
      g.addColorStop(0.86, pal.skyHorizon);
      g.addColorStop(1, pal.skyHorizon);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      if (pal.light) {
        var sx = W * 0.78, sy = H * 0.2;
        var sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(W, H) * 0.5);
        sg.addColorStop(0, pal.sun);
        sg.addColorStop(1, pal.sunSoft);
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, W, H * 0.85);
        for (var c = 0; c < clouds.length; c++) {
          var cl = clouds[c];
          var cx = cl.x * W, cy = cl.y * H, rx = cl.rx * W, ry = cl.ry * H;
          var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
          cg.addColorStop(0, "rgba(255,255,255," + cl.a + ")");
          cg.addColorStop(1, "rgba(255,255,255,0)");
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(1, ry / rx);
          ctx.translate(-cx, -cy);
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cx, cy, rx, 0, PI2);
          ctx.fill();
          ctx.restore();
        }
      } else {
        var hx = W * 0.66, hy = H * 0.56;
        var hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, W * 0.55);
        hg.addColorStop(0, pal.sun);
        hg.addColorStop(1, pal.sunSoft);
        ctx.fillStyle = hg;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgb(235,242,255)";
        for (var i = 0; i < stars.length; i++) {
          var s = stars[i];
          var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + s.k) + s.p));
          ctx.globalAlpha = s.a * tw;
          ctx.beginPath();
          ctx.arc(s.x * W, s.y * H * 0.62, s.r, 0, PI2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    function drawRidge(z, base, amp, color, lineCol) {
      var top = [], x;
      for (x = -30; x <= 30; x += 2) {
        var y = base + Math.sin(x * 0.32 + z * 0.7) * amp + Math.sin(x * 0.13 + z) * amp * 0.9;
        if (y < 0.08) y = 0.08;
        top.push({ x: x, y: y, z: z });
      }
      poly(top.concat([{ x: 30, y: -3, z: z }, { x: -30, y: -3, z: z }]), color, null, 0);
      if (!lineCol) return;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      var started = false;
      for (var i = 0; i < top.length; i++) {
        var q = project(top[i]);
        if (!q) { started = false; continue; }
        if (started) ctx.lineTo(q.x, q.y);
        else { ctx.moveTo(q.x, q.y); started = true; }
      }
      ctx.stroke();
    }

    function drawBackdrop(pal) {
      drawRidge(-26, 0.55, 0.34, pal.ridgeFar, null);
      drawRidge(-22.5, 0.38, 0.30, pal.ridgeMid, null);
      drawRidge(-19.5, 0.26, 0.24, pal.ridgeNear, pal.ridgeLine);
    }

    /* ---------- Ground ---------- */
    function drawTerrain(pal) {
      var step = 1.8;
      for (var z = -16; z < 1.4; z += step) {
        for (var x = -11; x < 11; x += step) {
          var xa = x, xb = x + step, za = z, zb = z + step;
          var q00 = project({ x: xa, y: 0, z: za });
          var q10 = project({ x: xb, y: 0, z: za });
          var q11 = project({ x: xb, y: 0, z: zb });
          var q01 = project({ x: xa, y: 0, z: zb });
          if (!q00 || !q10 || !q11 || !q01) continue;
          var minX = Math.min(q00.x, q10.x, q11.x, q01.x);
          var maxX = Math.max(q00.x, q10.x, q11.x, q01.x);
          var minY = Math.min(q00.y, q10.y, q11.y, q01.y);
          var maxY = Math.max(q00.y, q10.y, q11.y, q01.y);
          if (maxX < -20 || minX > W + 20 || maxY < -20 || minY > H + 20) continue;
          var zc = (za + zb) / 2;
          var xc = (xa + xb) / 2;
          var kFar = clamp((-zc - 3.5) / 12.5, 0, 1);
          kFar = kFar * kFar * 0.92;
          var ddx = xc - 1.6, ddz = zc + 2.8;
          var glowK = clamp(1 - Math.sqrt(ddx * ddx + ddz * ddz) / 6.5, 0, 1) * 0.28;
          var v1 = clamp(0.5 + (hash(x + 3.1, z - 1.7) - 0.5) * 0.5 + glowK, 0, 1);
          var v2 = clamp(0.5 + (hash(x - 5.3, z + 2.9) - 0.5) * 0.5 + glowK, 0, 1);
          var c1 = mix(pal.groundA, pal.groundB, v1);
          var c2 = mix(pal.groundA, pal.groundB, v2);
          c1 = mix(mix(c1, pal.groundLight, glowK * 0.55), pal.haze, kFar);
          c2 = mix(mix(c2, pal.groundLight, glowK * 0.55), pal.haze, kFar);
          ctx.fillStyle = rgb(c1);
          ctx.strokeStyle = rgb(c1);
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(q00.x, q00.y);
          ctx.lineTo(q10.x, q10.y);
          ctx.lineTo(q11.x, q11.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = rgb(c2);
          ctx.strokeStyle = rgb(c2);
          ctx.beginPath();
          ctx.moveTo(q00.x, q00.y);
          ctx.lineTo(q11.x, q11.y);
          ctx.lineTo(q01.x, q01.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    function drawFlecks(pal) {
      for (var i = 0; i < flecks.length; i++) {
        var f = flecks[i];
        var a = project({ x: f.x, y: 0.015, z: f.z });
        var b = project({ x: f.x + f.len, y: 0.015, z: f.z + f.len * 0.25 });
        if (!a || !b) continue;
        var dfade = clamp((f.z + 13.5) / 8, 0.1, 1);
        ctx.globalAlpha = f.a * dfade * 0.8;
        ctx.strokeStyle = f.light ? pal.fleckLight : pal.fleckDark;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    function drawMist(pal) {
      var q = project({ x: 0, y: 0, z: -17 });
      if (!q) return;
      var y = q.y;
      var g = ctx.createLinearGradient(0, y - 34, 0, y + 70);
      g.addColorStop(0, rgba(pal.haze, 0));
      g.addColorStop(0.35, rgba(pal.haze, pal.light ? 0.5 : 0.3));
      g.addColorStop(1, rgba(pal.haze, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 34, W, 104);
    }

    function drawGroundLight(pal) {
      var p = project({ x: 1.25, y: 0.03, z: -2.5 });
      if (!p) return;
      var r = Math.max(90, p.s * 3.2);
      ctx.save();
      if (!pal.light) ctx.globalCompositeOperation = "lighter";
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, pal.groundGlow);
      g.addColorStop(0.5, pal.groundGlowEnd);
      g.addColorStop(1, pal.groundGlowEnd);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.4, 0, 0, PI2);
      ctx.fill();
      ctx.restore();
    }

    function drawRoute(pal) {
      ctx.save();
      ctx.strokeStyle = pal.route;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = -t * 16;
      ROUTES.forEach(function (route) {
        ctx.beginPath();
        var started = false;
        route.forEach(function (pt) {
          var q = project({ x: pt.x, y: pt.y, z: pt.z });
          if (!q) { started = false; return; }
          if (started) ctx.lineTo(q.x, q.y);
          else { ctx.moveTo(q.x, q.y); started = true; }
        });
        ctx.stroke();
      });
      ctx.restore();
    }

    function drawShadows(pal) {
      softShadow(NEAR.cx, NEAR.cz, 1.7, pal.shadow, pal.shadowA);
      softShadow(FAR.cx, FAR.cz, 1.4, pal.shadow, pal.shadowA);
      softShadow(STATION.x + 0.06, STATION.z + 0.1, 1.1, pal.shadow, pal.shadowA);
      softShadow(SOLAR.x, SOLAR.z + 0.08, 1.55, pal.shadow, pal.shadowA);
    }

    /* ---------- Props ---------- */
    function drawTower(tw, pal) {
      var i;
      /* concrete footings */
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
        var px = tw.cx + c[0] * tw.baseW, pz = tw.cz + c[1] * tw.baseW, s = 0.22, hgt = 0.16;
        polyShade([
          { x: px - s / 2, y: 0, z: pz + s / 2 },
          { x: px + s / 2, y: 0, z: pz + s / 2 },
          { x: px + s / 2, y: hgt, z: pz + s / 2 },
          { x: px - s / 2, y: hgt, z: pz + s / 2 },
        ], pal.concreteFront, pal.concreteSide, pal.concreteEdge, 0.8);
        poly([
          { x: px - s / 2, y: hgt, z: pz - s / 2 },
          { x: px - s / 2, y: hgt, z: pz + s / 2 },
          { x: px + s / 2, y: hgt, z: pz + s / 2 },
          { x: px + s / 2, y: hgt, z: pz - s / 2 },
        ], pal.concreteTop, null, 0);
      });

      var pbase = project({ x: tw.cx, y: 0, z: tw.cz });
      var lw = clamp((pbase ? pbase.s : 60) * 0.014, 0.8, 1.8);
      strokeSegs(tw.brace, pal.towerBrace, lw * 0.8);
      strokeSegs(tw.steel, pal.towerShadow, lw + 1.6);
      strokeSegs(tw.steel, pal.towerSteel, lw);
      strokeSegs(tw.arm, pal.towerShadow, lw * 1.3 + 1.6);
      strokeSegs(tw.arm, pal.towerArm, lw * 1.3);

      /* insulator strings under the arms */
      for (i = 0; i < tw.arms.length; i++) {
        [tw.arms[i].leftLow, tw.arms[i].rightLow].forEach(function (pt) {
          line3(pt, { x: pt.x, y: pt.y - 0.26, z: pt.z }, pal.towerSteel, lw * 0.6);
          for (var d = 0; d < 3; d++) {
            var q = project({ x: pt.x, y: pt.y - 0.06 - d * 0.075, z: pt.z });
            if (!q) continue;
            ctx.fillStyle = pal.insulator;
            ctx.beginPath();
            ctx.ellipse(q.x, q.y, Math.max(1.2, q.s * 0.045), Math.max(0.8, q.s * 0.018), 0, 0, PI2);
            ctx.fill();
          }
        });
      }

      var bp = project(tw.top);
      if (bp) {
        var pulse = 0.65 + 0.35 * Math.sin(t * 2.2 + tw.cx);
        var r = Math.max(5, bp.s * 0.09);
        var g = ctx.createRadialGradient(bp.x, bp.y, 0, bp.x, bp.y, r * 2.4);
        g.addColorStop(0, pal.beacon);
        g.addColorStop(0.35, pal.beaconMid);
        g.addColorStop(1, pal.beaconEnd);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, r * 2.4, 0, PI2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = pal.dot;
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, Math.max(1.4, r * 0.35), 0, PI2);
        ctx.fill();
      }
    }

    function drawStation(pal) {
      var st = STATION;
      var x = st.x, z = st.z, hw = st.w / 2, hd = st.d / 2, h = st.h, ph = st.plinth;
      var pw2 = hw + 0.1, pd2 = hd + 0.1;

      /* concrete plinth */
      polyShade([
        { x: x - pw2, y: 0, z: z + pd2 },
        { x: x + pw2, y: 0, z: z + pd2 },
        { x: x + pw2, y: ph, z: z + pd2 },
        { x: x - pw2, y: ph, z: z + pd2 },
      ], pal.concreteFront, pal.concreteSide, pal.concreteEdge, 0.8);
      polyShade([
        { x: x + pw2, y: 0, z: z - pd2 },
        { x: x + pw2, y: 0, z: z + pd2 },
        { x: x + pw2, y: ph, z: z + pd2 },
        { x: x + pw2, y: ph, z: z - pd2 },
      ], pal.concreteSide, pal.concreteSide, pal.concreteEdge, 0.8);
      poly([
        { x: x - pw2, y: ph, z: z - pd2 },
        { x: x - pw2, y: ph, z: z + pd2 },
        { x: x + pw2, y: ph, z: z + pd2 },
        { x: x + pw2, y: ph, z: z - pd2 },
      ], pal.concreteTop, null, 0);

      var y0 = ph, y1 = ph + h;
      var bFL = { x: x - hw, y: y0, z: z + hd };
      var bFR = { x: x + hw, y: y0, z: z + hd };
      var bBL = { x: x - hw, y: y0, z: z - hd };
      var tFL = { x: x - hw, y: y1, z: z + hd };
      var tFR = { x: x + hw, y: y1, z: z + hd };
      var tBR = { x: x + hw, y: y1, z: z - hd };
      var tBL = { x: x - hw, y: y1, z: z - hd };
      poly([bBL, bFL, tFL, tBL], pal.boxSide, pal.boxEdge, 1);
      polyShade([bFL, bFR, tFR, tFL], pal.boxFront, pal.boxSide, pal.boxEdge, 1);
      poly([tBL, tFL, tFR, tBR], pal.boxTop, pal.boxEdge, 1);

      var pbase = project({ x: x, y: 0, z: z });
      var s = pbase ? pbase.s : 80;
      var fw = clamp(s * 0.012, 0.7, 1.3);
      for (var i = 0; i < 6; i++) {
        var fx = x - 0.4 + i * 0.1;
        line3({ x: fx, y: y0 + 0.14, z: z + hd + 0.005 }, { x: fx, y: y1 - 0.16, z: z + hd + 0.005 }, pal.fins, fw);
        line3({ x: fx + 0.03, y: y0 + 0.14, z: z + hd + 0.006 }, { x: fx + 0.03, y: y1 - 0.16, z: z + hd + 0.006 }, pal.boxEdge, fw * 0.5);
      }

      var bx = x + 0.18, bz = z + hd + 0.007;
      var boltPts = [
        { x: bx + 0.07, y: y1 - 0.2, z: bz },
        { x: bx - 0.06, y: y0 + h * 0.54, z: bz },
        { x: bx + 0.03, y: y0 + h * 0.54, z: bz },
        { x: bx - 0.07, y: y0 + 0.22, z: bz },
      ];
      ctx.strokeStyle = pal.bolt;
      ctx.lineWidth = clamp(s * 0.02, 1, 2);
      ctx.beginPath();
      var started = false;
      boltPts.forEach(function (pt) {
        var q = project(pt);
        if (!q) { started = false; return; }
        if (started) ctx.lineTo(q.x, q.y);
        else { ctx.moveTo(q.x, q.y); started = true; }
      });
      ctx.stroke();

      /* bushings with insulator discs */
      [-0.27, 0, 0.27].forEach(function (dx) {
        var bx2 = x + dx, zb = z;
        var p0 = project({ x: bx2, y: y1, z: zb });
        var p1 = project({ x: bx2, y: y1 + 0.34, z: zb });
        if (p0 && p1) {
          line3({ x: bx2, y: y1, z: zb }, { x: bx2, y: y1 + 0.34, z: zb }, pal.towerSteel, clamp(s * 0.018, 1, 2));
          for (var d = 0; d < 4; d++) {
            var q = project({ x: bx2, y: y1 + 0.08 + d * 0.065, z: zb });
            if (!q) continue;
            ctx.fillStyle = pal.insulator;
            ctx.beginPath();
            ctx.ellipse(q.x, q.y, Math.max(1.6, q.s * 0.05), Math.max(0.8, q.s * 0.018), 0, 0, PI2);
            ctx.fill();
          }
          ctx.fillStyle = pal.towerArm;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, Math.max(1.2, s * 0.018), 0, PI2);
          ctx.fill();
        }
      });

      var lp = project({ x: x + hw - 0.13, y: y1 - 0.14, z: z + hd + 0.01 });
      if (lp) {
        var blink = 0.55 + 0.45 * Math.sin(t * 2.6);
        var rr = Math.max(6, s * 0.12);
        var g = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, rr);
        g.addColorStop(0, pal.beacon);
        g.addColorStop(1, pal.beaconEnd);
        ctx.globalAlpha = 0.35 + blink * 0.65;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, rr, 0, PI2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = pal.dot;
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, Math.max(1.4, s * 0.022), 0, PI2);
        ctx.fill();
      }
    }

    function drawSolar(pal) {
      var arr = SOLAR;
      var pw = 0.6, gap = 0.1;
      for (var i = 1; i >= -1; i--) {
        var px = arr.x + i * (pw + gap);
        var zF = arr.z + 0.26, zB = arr.z - 0.3;
        var yF = 0.24, yB = 0.62;
        var fl = { x: px - pw / 2, y: yF, z: zF };
        var fr = { x: px + pw / 2, y: yF, z: zF };
        var br = { x: px + pw / 2, y: yB, z: zB };
        var bl = { x: px - pw / 2, y: yB, z: zB };
        var p0 = project({ x: px, y: 0, z: arr.z });
        var s = p0 ? p0.s : 80;
        var legCol = pal.towerSteel;
        var legW = clamp(s * 0.012, 0.7, 1.4);
        line3({ x: fl.x, y: 0, z: zF }, { x: fl.x, y: yF, z: zF }, legCol, legW);
        line3({ x: fr.x, y: 0, z: zF }, { x: fr.x, y: yF, z: zF }, legCol, legW);
        line3({ x: bl.x, y: 0, z: zB }, { x: bl.x, y: yB, z: zB }, legCol, legW);
        line3({ x: br.x, y: 0, z: zB }, { x: br.x, y: yB, z: zB }, legCol, legW);
        line3({ x: bl.x, y: yB * 0.5, z: zB }, { x: bl.x, y: 0, z: zF + 0.02 }, legCol, legW * 0.8);
        line3({ x: br.x, y: yB * 0.5, z: zB }, { x: br.x, y: 0, z: zF + 0.02 }, legCol, legW * 0.8);
        polyShade([fl, fr, br, bl], pal.panelHi, pal.panelLo, pal.panelFrame, clamp(s * 0.015, 0.8, 1.6));
        var cells = [];
        [1 / 3, 2 / 3].forEach(function (u) {
          cells.push([
            { x: fl.x + (fr.x - fl.x) * u, y: yF, z: zF },
            { x: bl.x + (br.x - bl.x) * u, y: yB, z: zB },
          ]);
        });
        [1 / 4, 2 / 4, 3 / 4].forEach(function (v) {
          var yL = yF + (yB - yF) * v;
          var zL = zF + (zB - zF) * v;
          cells.push([{ x: fl.x, y: yL, z: zL }, { x: fr.x, y: yL, z: zL }]);
        });
        strokeSegs(cells, pal.panelLine, clamp(s * 0.01, 0.6, 1.1));
        line3(bl, br, pal.sheen, clamp(s * 0.012, 0.8, 1.4));
        if (i === 0) {
          var su = ((t * 0.16) % 1.4) - 0.2;
          if (su > 0 && su < 1) {
            var xa = fl.x + (fr.x - fl.x) * su;
            var xb = bl.x + (br.x - bl.x) * su;
            line3({ x: xa, y: yF, z: zF }, { x: xb, y: yB, z: zB }, pal.sheen, clamp(s * 0.04, 2, 4));
          }
        }
      }
    }

    function drawWires(pal) {
      wires.forEach(function (w) {
        var i, q, started = false;
        var pts = [];
        for (i = 0; i <= 24; i++) pts.push(project(w.fn(i / 24)));
        ctx.strokeStyle = pal.wire;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 3;
        ctx.beginPath();
        started = false;
        for (i = 0; i < pts.length; i++) {
          q = pts[i];
          if (!q) { started = false; continue; }
          if (started) ctx.lineTo(q.x, q.y);
          else { ctx.moveTo(q.x, q.y); started = true; }
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        started = false;
        for (i = 0; i < pts.length; i++) {
          q = pts[i];
          if (!q) { started = false; continue; }
          if (started) ctx.lineTo(q.x, q.y);
          else { ctx.moveTo(q.x, q.y); started = true; }
        }
        ctx.stroke();
      });
    }

    function glowDot(p, s, pal) {
      var r = Math.max(5, s * 0.09);
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, pal.pulse);
      g.addColorStop(0.32, pal.pulseMid);
      g.addColorStop(1, pal.pulseEnd);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, PI2);
      ctx.fill();
      ctx.fillStyle = pal.dot;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.3, r * 0.2), 0, PI2);
      ctx.fill();
    }

    function drawPulses(pal) {
      wires.forEach(function (w, wi) {
        for (var k = 0; k < 2; k++) {
          var u = (t * 0.11 + w.phase + k * 0.5 + wi * 0.08) % 1;
          var p = project(w.fn(u));
          if (p) glowDot(p, p.s, pal);
        }
      });
      [[NEAR, 0.04, 0.14], [NEAR, 0.54, 0.14], [FAR, 0.28, 0.12]].forEach(function (c) {
        var tw = c[0];
        var u = (t * c[2] + c[1]) % 1;
        var y = 0.15 + u * tw.h * 0.86;
        var w = tw.baseW * (1 - u * 0.66);
        var p = project({ x: tw.cx - w * 0.55, y: y, z: tw.cz + w * 0.45 });
        if (p) glowDot(p, p.s * 0.85, pal);
      });
      ROUTES.forEach(function (route, idx) {
        for (var k = 0; k < 2; k++) {
          var u = (t * 0.16 + idx * 0.37 + k * 0.5) % 1;
          var p = project(routeAt(route, u));
          if (p) glowDot(p, p.s * 0.6, pal);
        }
      });
    }

    function drawFireflies(pal) {
      if (pal.light) return;
      for (var i = 0; i < fireflies.length; i++) {
        var f = fireflies[i];
        var fx = f.x + Math.sin(t * f.sp + f.p) * 0.5;
        var fy = f.y + Math.sin(t * f.sp * 0.7 + f.p * 1.7) * 0.22;
        var fz = f.z + Math.cos(t * f.sp * 0.5 + f.p) * 0.4;
        var q = project({ x: fx, y: fy, z: fz });
        if (!q) continue;
        var pulse = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(t * 1.4 + f.p * 2)), 2);
        var r = Math.max(3, q.s * 0.05 * f.r);
        var g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 2.2);
        g.addColorStop(0, "rgba(214,255,120,0.85)");
        g.addColorStop(1, "rgba(214,255,120,0)");
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = pulse;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(q.x, q.y, r * 2.2, 0, PI2);
        ctx.fill();
        ctx.restore();
      }
    }

    function drawProps(pal) {
      var props = [];
      var i, pb, d;
      for (i = 0; i < grass.length; i++) {
        var g = grass[i];
        d = depthAt(g.x, 0.1, g.z);
        if (d < 1.6) continue;
        pb = project({ x: g.x, y: 0.1, z: g.z });
        if (!pb || pb.x < -60 || pb.x > W + 60) continue;
        props.push({ d: d, kind: "grass", o: g });
      }
      props.push({ d: depthAt(NEAR.cx, 0, NEAR.cz), kind: "tower", o: NEAR });
      props.push({ d: depthAt(FAR.cx, 0, FAR.cz), kind: "tower", o: FAR });
      props.push({ d: depthAt(STATION.x, 0, STATION.z), kind: "station", o: STATION });
      props.push({ d: depthAt(SOLAR.x, 0, SOLAR.z), kind: "solar", o: SOLAR });
      props.sort(function (a, b) { return b.d - a.d; });
      for (i = 0; i < props.length; i++) {
        var p = props[i];
        if (p.kind === "grass") drawTuft(p.o, pal);
        else if (p.kind === "tower") drawTower(p.o, pal);
        else if (p.kind === "station") drawStation(pal);
        else drawSolar(pal);
      }
    }

    function drawFinish(pal) {
      var g = ctx.createRadialGradient(W * 0.55, H * 0.48, Math.min(W, H) * 0.25, W * 0.55, H * 0.48, Math.max(W, H) * 0.78);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, pal.vignette);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    /* ---------- Frame ---------- */
    function draw() {
      if (document.hidden || !inView) {
        requestAnimationFrame(draw);
        return;
      }
      if (!reduce) t += 0.0055;
      var pal = palette();
      setCamera(canvas.mouse || { x: 0, y: 0 });
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      drawSky(pal);
      drawBackdrop(pal);
      drawTerrain(pal);
      drawFlecks(pal);
      drawMist(pal);
      drawGroundLight(pal);
      drawRoute(pal);
      drawShadows(pal);
      drawWires(pal);
      drawProps(pal);
      drawFireflies(pal);
      drawPulses(pal);
      drawFinish(pal);
      requestAnimationFrame(draw);
    }

    function size() {
      var r = canvas.getBoundingClientRect();
      DPR = Math.min(window.devicePixelRatio || 1, 1.75);
      W = Math.max(r.width, 1);
      H = Math.max(r.height, 1);
      canvas.width = W * DPR;
      canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildField();
    }

    initWorld();
    size();
    window.addEventListener("resize", size);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
      }, { threshold: 0.01 }).observe(canvas);
    }
    requestAnimationFrame(draw);
  })();
})();

/* ---------- Header "More" menu ---------- */
(function () {
  var more = document.querySelector(".nav__more");
  if (!more) return;
  var btn = more.querySelector(".nav__more-btn");
  function set(open) {
    more.classList.toggle("is-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  btn.addEventListener("click", function () {
    set(!more.classList.contains("is-open"));
  });
  document.addEventListener("click", function (e) {
    if (!more.contains(e.target)) set(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") set(false);
  });
})();

/* ---------- Theme switch ---------- */
(function () {
  var root = document.documentElement;
  var btns = document.querySelectorAll("[data-theme-toggle]");
  if (!btns.length) return;
  function sync() {
    var light = root.getAttribute("data-theme") === "light";
    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute("content", light ? "#f3f3ed" : "#07080a");
    Array.prototype.forEach.call(btns, function (b) {
      b.setAttribute("aria-pressed", light ? "true" : "false");
      b.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    });
  }
  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener("click", function () {
      var light = root.getAttribute("data-theme") === "light";
      if (light) {
        root.removeAttribute("data-theme");
      } else {
        root.setAttribute("data-theme", "light");
      }
      try {
        localStorage.setItem("nd-theme", light ? "dark" : "light");
      } catch (e) {}
      sync();
    });
  });
  sync();
})();
