/* ==========================================================================
   MC-Supervisor — website script
   Zero dependencies. All interactive behavior for the landing page.
   ========================================================================== */

// ============================================================
// INSTALLER — metadata for the latest release. Keep the visible
// text in index.html, versions.html and releases.html in sync
// when shipping a new version.
//
// Primary URL: the v1.1.1-beta installer in the Cloudflare R2 bucket
//              (see website/README.md for the R2 + Pages guide).
// Mirror URL:  the same installer on the GitHub Release.
// ============================================================
const INSTALLER_VERSION = "v1.1.1-beta";
const INSTALLER_SIZE = "9.18 MB"; // 9,628,182 bytes
const INSTALLER_URL = "https://pub-bf3b57ab37c447b883d0e576e4da8b0e.r2.dev/MC-Supervisor-v1.1.1-beta-setup.exe";
const INSTALLER_MIRROR_URL = "https://github.com/Piyolo/MC-Supervisor/releases/download/v1.1.1-beta/MC-Supervisor-v1.1.1-beta-setup.exe";

// SHA-256 of MC-Supervisor-v1.1.1-beta-setup.exe (keep the visible text in
// index.html and versions.html in sync when recompiling).
const INSTALLER_SHA256 = "88b49d8dc66dea1dbe13794517aa639eb77c58778405c45cab56162f4d6ba59e";

(function () {
  "use strict";

  /* ---------- Download + mirror buttons ---------- */
  document.querySelectorAll("#download-btn, [data-download]").forEach(function (el) {
    el.setAttribute("href", INSTALLER_URL);
  });
  document.querySelectorAll("[data-mirror]").forEach(function (el) {
    el.setAttribute("href", INSTALLER_MIRROR_URL);
  });
  document.querySelectorAll("[data-installer-version]").forEach(function (el) {
    el.textContent = INSTALLER_VERSION;
  });
  document.querySelectorAll("[data-installer-size]").forEach(function (el) {
    el.textContent = INSTALLER_SIZE;
  });

  /* ---------- Copy SHA-256 ---------- */
  const copyShaBtn = document.getElementById("copy-sha");
  const copyFeedback = document.getElementById("copy-feedback");

  function showFeedback(message) {
    if (!copyFeedback) return;
    copyFeedback.textContent = message;
    window.clearTimeout(showFeedback._t);
    showFeedback._t = window.setTimeout(function () {
      copyFeedback.textContent = "";
    }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    // Fallback for file:// or older browsers.
    return new Promise(function (resolve, reject) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy") ? resolve() : reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  if (copyShaBtn) {
    const copyLabel = copyShaBtn.querySelector("span");
    const copyDefault = copyLabel ? copyLabel.textContent : "";

    copyShaBtn.addEventListener("click", function () {
      // Instant feedback on the button itself, before the clipboard resolves.
      if (copyLabel) {
        copyLabel.textContent = "Copied ✓";
        copyShaBtn.classList.add("is-copied");
        window.clearTimeout(copyShaBtn._revert);
        copyShaBtn._revert = window.setTimeout(function () {
          copyLabel.textContent = copyDefault;
          copyShaBtn.classList.remove("is-copied");
        }, 2200);
      }

      copyText(INSTALLER_SHA256)
        .then(function () {
          showFeedback("SHA-256 copied to clipboard.");
        })
        .catch(function () {
          // Clipboard blocked — revert the optimistic label and explain.
          if (copyLabel) {
            window.clearTimeout(copyShaBtn._revert);
            copyLabel.textContent = copyDefault;
            copyShaBtn.classList.remove("is-copied");
          }
          showFeedback("Could not copy — select the hash manually.");
        });
    });
  }

  /* ---------- Release-notes row toggles (versions.html) ----------
     Rows are open by default (no-JS fallback); on load we collapse them and
     wire each chevron button to a smooth height fold. The fold runs on the
     Web Animations API: CSS grid-template-rows transitions stall for ~600ms
     inside table rows in Chromium. */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const FOLD_MS = 150;
  const FOLD_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";

  document.querySelectorAll(".vrow-btn").forEach(function (btn) {
    const row = document.getElementById(btn.getAttribute("aria-controls"));
    const clip = row && row.querySelector(".vrow-fold-clip");
    if (!clip) return;

    // Collapse on load (rows ship open for no-JS readers).
    clip.style.height = "0px";
    btn.setAttribute("aria-expanded", "false");

    btn.addEventListener("click", function () {
      const opening = btn.getAttribute("aria-expanded") !== "true";
      const from = Math.round(clip.getBoundingClientRect().height);
      clip.getAnimations().forEach(function (a) { a.cancel(); });

      if (opening) {
        row.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
        const to = clip.scrollHeight; // natural content height
        if (reduceMotion.matches) { clip.style.height = ""; return; }
        clip.style.height = ""; // underlying value = natural height
        clip.animate(
          [{ height: from + "px" }, { height: to + "px" }],
          { duration: FOLD_MS, easing: FOLD_EASE }
        );
      } else {
        row.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
        if (reduceMotion.matches) { clip.style.height = "0px"; return; }
        clip.style.height = ""; // underlying = natural until the fold lands
        const anim = clip.animate(
          [{ height: from + "px" }, { height: "0px" }],
          { duration: FOLD_MS, easing: FOLD_EASE, fill: "forwards" }
        );
        anim.onfinish = function () {
          clip.style.height = "0px"; // pin collapsed, then release the fill
          anim.cancel();
        };
      }
    });
  });

  /* ---------- Smooth <details> folds (Browser & SmartScreen notes) -----
     The content (everything but the summary) is wrapped in a .note-clip
     element whose height is animated on the Web Animations API — the same
     proven fold as the release-row toggles. Without JS the native instant
     toggle still works; reduced motion gets an instant toggle too. */
  document.querySelectorAll("details.smartnote").forEach(function (details) {
    const summary = details.querySelector("summary");
    if (!summary) return;

    const clip = document.createElement("div");
    clip.className = "note-clip";
    Array.prototype.slice.call(details.children).forEach(function (child) {
      if (child.tagName !== "SUMMARY") clip.appendChild(child);
    });
    details.appendChild(clip);

    summary.addEventListener("click", function (e) {
      e.preventDefault(); // drive the toggle ourselves for a smooth fold
      const opening = !details.open;
      // NB: a closed <details>'s content keeps its natural rect in Chromium
      // (skipped rendering), so only trust the measurement while open.
      const from = details.open ? Math.round(clip.getBoundingClientRect().height) : 0;
      clip.getAnimations().forEach(function (a) { a.cancel(); });

      if (opening) {
        details.open = true;
        if (reduceMotion.matches) return;
        const to = clip.scrollHeight; // natural content height
        clip.style.height = ""; // underlying value = natural height
        clip.animate(
          [{ height: from + "px" }, { height: to + "px" }],
          { duration: FOLD_MS, easing: FOLD_EASE }
        );
      } else {
        if (reduceMotion.matches) { details.open = false; return; }
        clip.style.height = ""; // underlying = natural until the fold lands
        const anim = clip.animate(
          [{ height: from + "px" }, { height: "0px" }],
          { duration: FOLD_MS, easing: FOLD_EASE, fill: "forwards" }
        );
        anim.onfinish = function () {
          details.open = false; // pin closed, then release the fill
          anim.cancel();
        };
      }
    });
  });

  /* ---------- Mobile nav toggle ---------- */
  const navToggle = document.getElementById("nav-toggle");
  const navMenu = document.getElementById("nav-menu");

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", function () {
      const open = navMenu.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    // Close the menu after tapping a link (mobile).
    navMenu.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        navMenu.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Scrollspy: highlight active nav link ---------- */
  /* (Removed — nav links now point to separate pages with per-page active state.) */

})();

/* ---------- Home hero workflow progression (index.html) ----------
   Advances the CURRENT highlight through the three step cards every 2.6s:
   active card, "STEP 0N · CURRENT" pill text, data-stage, and the
   connector segments that fill top-down as the flow progresses. Pauses on
   hover/focus/hidden tab; static under prefers-reduced-motion. Only
   class toggles here — all motion lives in CSS transitions. */
(function () {
  var flow = document.getElementById("promo-card");
  if (!flow) return;

  var INTERVAL = 2600;
  var steps = flow.querySelectorAll(".flow-step");
  var links = flow.querySelectorAll(".flow-link");
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var total = steps.length;
  var index = 0;
  var timer = 0;
  var paused = false;

  function paint(i) {
    index = i;
    flow.setAttribute("data-stage", String(i + 1));
    for (var s = 0; s < total; s += 1) {
      var on = s === i;
      steps[s].classList.toggle("is-active", on);
      var label = steps[s].querySelector(".flow-label");
      if (label) label.textContent = "STEP 0" + (s + 1) + (on ? " \u00b7 CURRENT" : "");
    }
    // Connector segments fill top-down as the flow progresses past them.
    for (var l = 0; l < links.length; l += 1) {
      links[l].classList.toggle("is-filled", l < i);
    }
  }

  function schedule(ms) {
    window.clearTimeout(timer);
    if (paused || reduceMQ.matches) return;
    timer = window.setTimeout(tick, ms);
  }

  function tick() {
    paint((index + 1) % total);
    schedule(INTERVAL);
  }

  function pause() {
    if (paused || reduceMQ.matches) return;
    paused = true;
    window.clearTimeout(timer);
  }

  function resume() {
    if (!paused) return;
    paused = false;
    if (reduceMQ.matches) return;
    schedule(INTERVAL);
  }

  function applyReduce() {
    if (reduceMQ.matches) {
      window.clearTimeout(timer);
      paused = false;
      paint(0); // static STEP 01
    } else {
      schedule(INTERVAL);
    }
  }

  flow.addEventListener("mouseenter", pause);
  flow.addEventListener("mouseleave", resume);
  flow.addEventListener("focusin", pause);
  flow.addEventListener("focusout", resume);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pause();
    else resume();
  });
  if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", applyReduce);

  paint(0);
  if (!reduceMQ.matches) schedule(INTERVAL);
})();

/* ---------- Sliding nav indicator (all pages) ----------
   Adds an animated line under the active top-nav label. On internal
   navigations the line starts where the previous page's label was (matched
   via document.referrer — the nav markup is identical on every page, so the
   label positions match) and slides to the current label; on direct loads it
   just fades in. Desktop only — the line is display:none with the dropdown
   nav below 820px. Without JS the static CSS underline (box-shadow) stays. */
(function () {
  var menu = document.getElementById("nav-menu");
  if (!menu) return;
  var active = menu.querySelector("a.active");
  if (!active) return;

  var ind = document.createElement("span");
  ind.className = "nav-ind is-hidden";
  ind.setAttribute("aria-hidden", "true");
  menu.appendChild(ind);
  document.documentElement.classList.add("has-nav-ind");

  function set(link) {
    var m = menu.getBoundingClientRect();
    var r = link.getBoundingClientRect();
    ind.style.width = r.width + "px";
    ind.style.top = r.top - m.top + r.height - 2 + "px";
    ind.style.transform = "translateX(" + (r.left - m.left) + "px)";
  }
  function snap() {
    ind.classList.add("no-anim");
    set(active);
    void ind.offsetWidth;
    ind.classList.remove("no-anim");
  }

  // Previous page's label, when we came from another page on this site.
  var from = active;
  try {
    if (document.referrer) {
      var u = new URL(document.referrer);
      if (u.origin === location.origin) {
        var path = u.pathname.split("/").pop() || "index.html";
        var prev = menu.querySelector('a[href="' + path + '"]');
        if (prev) from = prev;
      }
    }
  } catch (e) {
    /* external or opaque referrer — fade in at the active label instead */
  }

  set(from); // hidden: snap to the old label with no transition
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      void ind.offsetWidth; // commit the "from" geometry
      ind.classList.remove("is-hidden"); // fade in …
      set(active); // … while sliding to the active label
    });
  });

  window.addEventListener("resize", snap);
})();
