/*
 * The moving background, the same one the Bear Agent panel greets you with: motes drifting along a
 * slowly turning flow field, leaving soft trails and linking up when they pass close, in the active
 * theme's accent colours. Calm by design (slow, sparse, low contrast); a single still frame when the
 * visitor prefers reduced motion, and paused while the tab is hidden.
 */
(function () {
  "use strict";

  var LINK_DISTANCE = 120;
  var FALLBACK = [[245, 165, 36], [224, 118, 26]];

  function toRgb(css, scratch) {
    if (!css) return null;
    scratch.clearRect(0, 0, 1, 1);
    scratch.fillStyle = "#000";
    scratch.fillStyle = css;
    scratch.fillRect(0, 0, 1, 1);
    var d = scratch.getImageData(0, 0, 1, 1).data;
    return d[3] === 0 ? null : [d[0], d[1], d[2]];
  }

  /* The theme's two accents, read through a probe so var() and color-mix() resolve. */
  function themeAccents(scratch) {
    var probe = document.createElement("span");
    probe.style.display = "none";
    document.body.appendChild(probe);
    function read(value) {
      probe.style.color = value;
      return toRgb(getComputedStyle(probe).color, scratch);
    }
    var a = read("var(--honey)") || FALLBACK[0];
    var b = read("var(--honey-deep)") || FALLBACK[1];
    probe.remove();
    return [a, b];
  }

  function spawn(w, h) {
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      speed: 0.15 + Math.random() * 0.3,
      size: 0.6 + Math.random() * 1.4,
      hue: Math.random() < 0.65 ? 0 : 1,
    };
  }

  /* Direction of the flow at (x, y) and time t: two interfering waves, so currents curl and drift. */
  function flowAngle(x, y, t) {
    return (
      Math.sin(x * 0.0021 + t * 0.00011) * 1.6 +
      Math.cos(y * 0.0026 - t * 0.00009) * 1.6 +
      Math.sin((x + y) * 0.0008 + t * 0.00005)
    );
  }

  function start(canvas) {
    var ctx = canvas.getContext("2d");
    var scratch = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!ctx || !scratch) return;

    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var width = 0;
    var height = 0;
    var motes = [];
    var accents = themeAccents(scratch);
    var frame = 0;
    var running = false;

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.round(Math.min(110, Math.max(40, (width * height) / 16000)));
      motes = [];
      for (var i = 0; i < count; i++) motes.push(spawn(width, height));
      if (still) draw(0);
    }

    function draw(t) {
      // Fade the previous frame instead of clearing it: that fade is the trail.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0, 0, 0, " + (still ? 1 : 0.11) + ")";
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";

      var i, j, m;
      for (i = 0; i < motes.length; i++) {
        m = motes[i];
        var angle = flowAngle(m.x, m.y, t);
        m.x += Math.cos(angle) * m.speed;
        m.y += Math.sin(angle) * m.speed;
        if (m.x < -20 || m.x > width + 20 || m.y < -20 || m.y > height + 20) {
          var n = spawn(width, height);
          m.x = n.x; m.y = n.y; m.speed = n.speed; m.size = n.size; m.hue = n.hue;
        }
      }

      ctx.lineWidth = 0.6;
      for (i = 0; i < motes.length; i++) {
        var a = motes[i];
        for (j = i + 1; j < motes.length; j++) {
          var b = motes[j];
          var dx = a.x - b.x;
          var dy = a.y - b.y;
          var d2 = dx * dx + dy * dy;
          if (d2 > LINK_DISTANCE * LINK_DISTANCE) continue;
          var c = accents[a.hue];
          var alpha = (1 - Math.sqrt(d2) / LINK_DISTANCE) * 0.1;
          ctx.strokeStyle = "rgba(" + c[0] + ", " + c[1] + ", " + c[2] + ", " + alpha + ")";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (i = 0; i < motes.length; i++) {
        m = motes[i];
        var col = accents[m.hue];
        ctx.fillStyle = "rgba(" + col[0] + ", " + col[1] + ", " + col[2] + ", 0.42)";
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(t) {
      draw(t);
      frame = requestAnimationFrame(loop);
    }

    function play() {
      if (still || running) return;
      running = true;
      frame = requestAnimationFrame(loop);
    }

    function pause() {
      running = false;
      cancelAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) pause();
      else play();
    });
    // The theme picker announces a change; re-read the colours so the motes follow it.
    document.addEventListener("bear:theme", function () {
      accents = themeAccents(scratch);
      if (still) draw(0);
    });

    if (still) draw(0);
    else play();
  }

  function init() {
    var canvas = document.querySelector(".backdrop canvas");
    if (canvas) start(canvas);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
