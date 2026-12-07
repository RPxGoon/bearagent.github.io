/* Bear Agent website behaviour: nav, reveals, install tabs, copy buttons, chat demo, themes, contact, showcase. */
(function () {
  "use strict";

  var SITE = window.BEAR_SITE || {};
  var REPO_URL = "https://github.com/" + (SITE.repo || "RPxGoon/bear-agent");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ── Links from config ──────────────────────────────────────────────────── */

  function wireLinks() {
    $$("[data-link]").forEach(function (a) {
      var kind = a.getAttribute("data-link");
      var path = a.getAttribute("data-path") || "";
      if (kind === "discord" && SITE.discord) a.href = SITE.discord;
      if (kind === "repo") a.href = REPO_URL + path;
    });
    $$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  /* ── Theme ──────────────────────────────────────────────────────────────── */

  var THEME_KEY = "bear-site-theme";

  function applyTheme(name, announce) {
    var root = document.documentElement;
    if (!name || name === "honey") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", name);
    $$(".theme-card").forEach(function (card) {
      card.setAttribute("aria-pressed", String(card.getAttribute("data-theme-name") === (name || "honey")));
    });
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim() || "#110d0a");
    if (announce) document.dispatchEvent(new CustomEvent("bear:theme", { detail: name }));
  }

  function wireThemes() {
    $$(".theme-card").forEach(function (card) {
      card.addEventListener("click", function () {
        var name = card.getAttribute("data-theme-name");
        applyTheme(name, true);
        try { localStorage.setItem(THEME_KEY, name); } catch (e) { /* storage off: the theme lasts this visit */ }
        toast("Theme: " + card.querySelector(".theme-label").textContent + ". It's saved for your next visit.");
      });
    });
    applyTheme(document.documentElement.getAttribute("data-theme") || "honey", false);
  }

  /* ── Nav: scrolled state + mobile menu ──────────────────────────────────── */

  function wireNav() {
    var body = document.body;
    function onScroll() { body.classList.toggle("scrolled", window.scrollY > 12); }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    var btn = $(".menu-btn");
    if (!btn) return;
    function setOpen(open) {
      body.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", String(open));
    }
    btn.addEventListener("click", function () { setOpen(!body.classList.contains("menu-open")); });
    $$(".nav-links a").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  }

  /* ── Scroll reveal ──────────────────────────────────────────────────────── */

  function wireReveal() {
    var items = $$(".reveal, .preview");
    if (!("IntersectionObserver" in window) || reducedMotion) {
      items.forEach(function (el) { el.classList.add("in-view"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ── Card spotlight follows the pointer ─────────────────────────────────── */

  function wireSpotlight() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    document.addEventListener("pointermove", function (e) {
      var card = e.target.closest && e.target.closest(".card");
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }

  /* ── Install tabs ───────────────────────────────────────────────────────── */

  function detectOs() {
    var p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent;
    return /win/i.test(p) ? "windows" : "unix";
  }

  function wireTabs() {
    $$(".tabs").forEach(function (tabs) {
      var buttons = $$(".tab", tabs);
      var glider = $(".tab-glider", tabs);

      function select(btn, focus) {
        buttons.forEach(function (b) {
          var on = b === btn;
          b.setAttribute("aria-selected", String(on));
          b.tabIndex = on ? 0 : -1;
          var panel = document.getElementById(b.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
        if (glider) {
          glider.style.width = btn.offsetWidth + "px";
          glider.style.transform = "translateX(" + btn.offsetLeft + "px)";
        }
        if (focus) btn.focus();
      }

      buttons.forEach(function (b, i) {
        b.addEventListener("click", function () { select(b, false); });
        b.addEventListener("keydown", function (e) {
          var step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          select(buttons[(i + step + buttons.length) % buttons.length], true);
        });
      });

      var preferred = buttons.filter(function (b) { return b.getAttribute("data-os") === detectOs(); })[0];
      select(preferred || buttons[0], false);
      window.addEventListener("resize", function () {
        var current = buttons.filter(function (b) { return b.getAttribute("aria-selected") === "true"; })[0];
        if (current) select(current, false);
      });
    });
  }

  /* ── Copy buttons ───────────────────────────────────────────────────────── */

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      if (ok) resolve();
      else reject(new Error("copy failed"));
    });
  }

  function wireCopy() {
    $$(".copy").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var code = btn.parentElement.querySelector("[data-copy]");
        var text = code ? code.getAttribute("data-copy") : "";
        copyText(text).then(function () {
          btn.classList.add("copied");
          toast("Copied. Paste it into your terminal.");
          setTimeout(function () { btn.classList.remove("copied"); }, 1800);
        }, function () { toast("Couldn't copy. Select the text and copy it by hand."); });
      });
    });
  }

  /* ── The chat demo in the app preview ───────────────────────────────────── */

  function wireChatDemo() {
    var chat = $(".window-chat");
    if (!chat) return;
    var typing = $(".msg-typing", chat);
    var msgs = $$(".msg", chat).filter(function (m) { return m !== typing; });
    if (reducedMotion) {
      msgs.forEach(function (m) { m.classList.add("shown"); });
      if (typing) typing.remove();
      return;
    }

    function run() {
      var t = 300;
      msgs.forEach(function (m) {
        if (m.classList.contains("msg-bear") && typing) {
          setTimeout(function () { chat.insertBefore(typing, m); typing.classList.add("shown"); }, t);
          t += 1300;
          setTimeout(function () { typing.classList.remove("shown"); }, t - 150);
        }
        setTimeout(function () { m.classList.add("shown"); }, t);
        t += m.classList.contains("msg-bear") ? 1100 : 900;
      });
      setTimeout(function () { if (typing) typing.remove(); }, t);
    }

    if (!("IntersectionObserver" in window)) { run(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); run(); }
    }, { threshold: 0.35 });
    io.observe(chat);
  }

  /* ── Toast ──────────────────────────────────────────────────────────────── */

  var toastTimer = 0;
  function toast(text) {
    var el = $(".toast");
    if (!el) return;
    $(".toast-text", el).textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  /* ── Contact form ───────────────────────────────────────────────────────── */

  var TOPIC_LABELS = { question: "Question", bug: "Bug", idea: "Idea", partnership: "Partnership", other: "Message" };
  var ISSUE_LABELS = { bug: "bug", idea: "enhancement", question: "question" };

  function wireContact() {
    var form = $("#contact-form");
    if (!form) return;
    var els = form.elements;
    var email = (SITE.contactEmail || "").trim();
    var via = $("#send-via");
    if (via) {
      via.textContent = email
        ? "Sending opens your email app with the message ready to go."
        : "Sending opens a pre-filled GitHub issue: check it and press Create. You need a free GitHub account.";
    }

    var topic = new URLSearchParams(window.location.search).get("topic");
    if (topic && TOPIC_LABELS[topic]) els.topic.value = topic;

    function check(field) {
      var ok = field.checkValidity() && (!field.required || field.value.trim().length > 0);
      var wrap = field.closest(".field");
      if (wrap) wrap.classList.toggle("invalid", !ok);
      return ok;
    }

    $$("input, textarea", form).forEach(function (field) {
      field.addEventListener("blur", function () { if (field.value) check(field); });
      field.addEventListener("input", function () {
        var wrap = field.closest(".field");
        if (wrap && wrap.classList.contains("invalid")) check(field);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = $$("input, textarea", form).filter(function (f) { return !check(f); });
      if (bad.length) { bad[0].focus(); return; }

      var kind = els.topic.value;
      var from = els.email.value.trim();
      var title = "[" + TOPIC_LABELS[kind] + "] " + els.subject.value.trim();
      var body = [
        els.message.value.trim(),
        "",
        "---",
        "From: " + els.name.value.trim() + (from ? " <" + from + ">" : ""),
        "Sent from the Bear Agent website",
      ].join("\n");

      if (email) {
        window.location.href = "mailto:" + encodeURIComponent(email) +
          "?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
        toast("Opening your email app…");
        return;
      }
      var label = ISSUE_LABELS[kind];
      window.open(REPO_URL + "/issues/new?title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body) +
        (label ? "&labels=" + encodeURIComponent(label) : ""), "_blank", "noopener");
      toast("Opening GitHub in a new tab…");
    });
  }

  /* ── Showcase: click-to-zoom screenshots, calm videos for reduced motion ── */

  function wireShowcase() {
    var box = $(".lightbox");
    if (box) {
      var img = $("img", box);
      var opener = null;
      var close = function () {
        box.hidden = true;
        img.removeAttribute("src");
        document.body.style.overflow = "";
        if (opener) opener.focus();
      };
      $$(".shot-img").forEach(function (btn) {
        btn.addEventListener("click", function () {
          opener = btn;
          img.src = btn.getAttribute("data-full");
          img.alt = $("img", btn).alt;
          box.hidden = false;
          document.body.style.overflow = "hidden";
          $(".lightbox-x", box).focus();
        });
      });
      box.addEventListener("click", close);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) close(); });
    }
    if (reducedMotion) {
      $$(".sc-video").forEach(function (v) { v.removeAttribute("autoplay"); v.pause(); if (!v.closest("a")) v.controls = true; });
    }
  }

  function init() {
    wireLinks();
    wireThemes();
    wireNav();
    wireReveal();
    wireSpotlight();
    wireTabs();
    wireCopy();
    wireChatDemo();
    wireContact();
    wireShowcase();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
