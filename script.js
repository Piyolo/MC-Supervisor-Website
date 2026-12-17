/* ==========================================================================
   MC-Supervisor — website script
   Zero dependencies. All interactive behavior for the landing page.
   ========================================================================== */

// ============================================================
// INSTALLER — metadata for the latest release. Keep the visible
// text in index.html, versions.html and releases.html in sync
// when shipping a new version.
//
// Primary URL: the v1.0.2 GitHub Release asset.
// Mirror URL:  the same installer in the Cloudflare R2 bucket
//              (see website/README.md for the R2 + Pages guide).
// ============================================================
const INSTALLER_VERSION = "v1.0.2";
const INSTALLER_SIZE = "8.92 MB"; // 9,352,866 bytes
const INSTALLER_URL = "https://github.com/Piyolo/MC-Supervisor/releases/download/v1.0.2/MC-Supervisor-v1.0.2-setup.exe";
const INSTALLER_MIRROR_URL = "https://pub-bf3b57ab37c447b883d0e576e4da8b0e.r2.dev/MC-Supervisor-v1.0.2-setup.exe";

// SHA-256 of MC-Supervisor-v1.0.2-setup.exe (keep the visible text in
// index.html and versions.html in sync when recompiling).
const INSTALLER_SHA256 = "4df509ee100c20851ead2f75bb6d7dc3979d6e67b4c2c4a31aebad4b7b233e1a";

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
  const FOLD_MS = 340;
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

/* ==========================================================================
   Coordinate-grid background
   Faint blueprint grid + cursor proximity illumination + slow ambient
   intersection pulses, drawn on #bg-grid. Zero dependencies.
   ========================================================================== */
(function () {
  "use strict";

  const canvas = document.getElementById("bg-grid");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const CELL = 32;           // block-unit grid pitch (one Minecraft block), CSS px
  const RADIUS = 220;        // cursor illumination radius, CSS px
  const EDGE_FADE = 132;     // band over which the grid fades at viewport edges
  const LINE_ALPHA = 0.022;  // base grid line opacity (subtle, spec:0.022)
  const CURSOR_ALPHA = 0.22; // emerald peak opacity around the cursor
  const PULSE_ALPHA = 0.08;  // ambient pulse peak opacity
  const EMERALD = "16, 185, 129";
  const PULSE_COUNT = 4;

  /* Voxel atmosphere — chunk borders + drifting block particles.
     Chunk = 16 grid cells (a Minecraft chunk is 16×16 blocks); the borders are
     drawn once into the static grid cache. Particles are tiny pixel-aligned
     squares that drift upward like XP orbs / enchantment particles. */
  const CHUNK_CELLS = 16;
  const CHUNK_ALPHA_V = 0.08; // vertical chunk hairlines (emerald)
  const CHUNK_ALPHA_H = 0.08; // horizontal chunk hairlines (cyan)
  const PARTICLE_COUNT = 28;
  const PARTICLE_COLORS = [
    "16, 185, 129",   // XP-orb emerald
    "132, 204, 22",   // XP-orb lime
    "56, 189, 248",   // diamond-cyan
    "245, 158, 11",   // amber (redstone / torch)
  ];

  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarseMQ = window.matchMedia("(pointer: coarse)");

  // Offscreen cache of the static grid (device pixels, rebuilt on resize).
  const layer = document.createElement("canvas");
  const lctx = layer.getContext("2d");

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, alpha: 0, active: false, init: false };
  const pulses = [];
  const particles = [];

  let viewW = 0;
  let viewH = 0;
  let dpr = 1;
  let rafId = 0;
  let resizeRaf = 0;
  let lastT = 0;
  let elapsed = 0;
  let prevRects = [];   // FX regions painted last frame (restored from the grid cache)
  let needsFull = true; // force a full repaint after start / resize

  function smoothstep(edge0, edge1, x) {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  // 0 at the viewport border, 1 once inside the fade band.
  // The band shrinks on narrow viewports so the grid stays visible on mobile.
  function fadeBand() {
    return Math.max(24, Math.min(EDGE_FADE, Math.min(viewW, viewH) * 0.16));
  }

  function edgeFade(x, y) {
    const band = fadeBand();
    return Math.min(
      smoothstep(0, band, x),
      smoothstep(0, band, viewW - x),
      smoothstep(0, band, y),
      smoothstep(0, band, viewH - y)
    );
  }

  // CSS-px offset of the first grid line, matching buildGrid()'s pixel snap.
  function lineOffset() {
    const weight = Math.max(1, Math.round(dpr));
    return (weight % 2 === 1 ? 0.5 : 0) / dpr;
  }

  function buildGrid() {
    const w = Math.max(1, Math.round(viewW * dpr));
    const h = Math.max(1, Math.round(viewH * dpr));
    layer.width = w;
    layer.height = h;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.clearRect(0, 0, w, h);

    // Draw in device pixels so hairlines land on whole pixels at any DPR.
    const step = CELL * dpr;
    const weight = Math.max(1, Math.round(dpr));
    const offset = weight % 2 === 1 ? 0.5 : 0;
    lctx.lineWidth = weight;
    lctx.strokeStyle = "rgba(255, 255, 255, " + LINE_ALPHA + ")";

    lctx.beginPath();
    for (let x = offset; x <= w; x += step) {
      lctx.moveTo(x, 0);
      lctx.lineTo(x, h);
    }
    for (let y = offset; y <= h; y += step) {
      lctx.moveTo(0, y);
      lctx.lineTo(w, y);
    }
    lctx.stroke();

    // Chunk borders: brighter emerald/cyan hairlines every 16 cells
    // (F3+G chunk-grid reference), snapped to the same base-grid lines.
    const chunkStep = CELL * CHUNK_CELLS * dpr;
    lctx.lineWidth = weight;
    lctx.strokeStyle = "rgba(16, 185, 129, " + CHUNK_ALPHA_V + ")";
    lctx.beginPath();
    for (let x = offset; x <= w; x += chunkStep) {
      lctx.moveTo(x, 0);
      lctx.lineTo(x, h);
    }
    lctx.stroke();

    lctx.strokeStyle = "rgba(56, 189, 248, " + CHUNK_ALPHA_H + ")";
    lctx.beginPath();
    for (let y = offset; y <= h; y += chunkStep) {
      lctx.moveTo(0, y);
      lctx.lineTo(w, y);
    }
    lctx.stroke();

    // Fade the grid gently toward every edge (two multiplied linear masks).
    const stop = Math.min(0.45, (fadeBand() * dpr) / w);
    lctx.globalCompositeOperation = "destination-in";
    let mask = lctx.createLinearGradient(0, 0, w, 0);
    mask.addColorStop(0, "rgba(0, 0, 0, 0)");
    mask.addColorStop(stop, "rgba(0, 0, 0, 1)");
    mask.addColorStop(1 - stop, "rgba(0, 0, 0, 1)");
    mask.addColorStop(1, "rgba(0, 0, 0, 0)");
    lctx.fillStyle = mask;
    lctx.fillRect(0, 0, w, h);

    const vStop = Math.min(0.45, (fadeBand() * dpr) / h);
    mask = lctx.createLinearGradient(0, 0, 0, h);
    mask.addColorStop(0, "rgba(0, 0, 0, 0)");
    mask.addColorStop(vStop, "rgba(0, 0, 0, 1)");
    mask.addColorStop(1 - vStop, "rgba(0, 0, 0, 1)");
    mask.addColorStop(1, "rgba(0, 0, 0, 0)");
    lctx.fillStyle = mask;
    lctx.fillRect(0, 0, w, h);
    lctx.globalCompositeOperation = "source-over";
  }

  function drawStaticFrame() {
    if (!layer.width || !layer.height) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.drawImage(layer, 0, 0, viewW, viewH);
    prevRects = [];
    needsFull = false;
  }

  function addRect(list, x, y, w, h) {
    const x0 = Math.max(0, Math.floor(x - 2));
    const y0 = Math.max(0, Math.floor(y - 2));
    const x1 = Math.min(viewW, Math.ceil(x + w + 2));
    const y1 = Math.min(viewH, Math.ceil(y + h + 2));
    if (x1 > x0 && y1 > y0) list.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }

  // Bounding boxes of everything the dynamic layer paints this frame.
  function collectRects() {
    const rects = [];
    const off = lineOffset();
    if (pointer.alpha * edgeFade(pointer.x, pointer.y) >= 0.01) {
      addRect(rects, pointer.x - RADIUS, pointer.y - RADIUS, RADIUS * 2, RADIUS * 2);
    }
    for (let i = 0; i < pulses.length; i += 1) {
      const px = off + Math.round(pulses[i].x) * CELL;
      const py = off + Math.round(pulses[i].y) * CELL;
      addRect(rects, px - 46, py - 46, 92, 92);
    }
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (p.y < -12 || p.y > viewH + 12) continue;
      if (particleAlpha(p) < 0.012) continue;
      addRect(rects, p.x, p.y, p.size, p.size);
    }
    return rects;
  }

  // Erase a region and repaint the cached static grid underneath it.
  function restoreRects(rects) {
    for (let i = 0; i < rects.length; i += 1) {
      const r = rects[i];
      ctx.clearRect(r.x, r.y, r.w, r.h);
      const sx = Math.floor(r.x * dpr);
      const sy = Math.floor(r.y * dpr);
      const sw = Math.min(layer.width - sx, Math.ceil(r.w * dpr) + 1);
      const sh = Math.min(layer.height - sy, Math.ceil(r.h * dpr) + 1);
      if (sw <= 0 || sh <= 0) continue;
      ctx.drawImage(layer, sx, sy, sw, sh, sx / dpr, sy / dpr, sw / dpr, sh / dpr);
    }
  }

  function createPulse() {
    const cols = Math.max(2, Math.floor(viewW / CELL));
    const rows = Math.max(2, Math.floor(viewH / CELL));
    const dir = Math.random() * Math.PI * 2;
    const speed = 0.25 + Math.random() * 0.35; // cells per second
    return {
      x: 1 + Math.random() * (cols - 2),
      y: 1 + Math.random() * (rows - 2),
      vx: Math.cos(dir) * speed,
      vy: Math.sin(dir) * speed,
      phase: Math.random() * Math.PI * 2,
      rate: 0.35 + Math.random() * 0.35,
    };
  }

  function clampPulses() {
    const maxX = Math.max(1, Math.floor(viewW / CELL) - 1);
    const maxY = Math.max(1, Math.floor(viewH / CELL) - 1);
    for (let i = 0; i < pulses.length; i += 1) {
      pulses[i].x = Math.min(maxX, Math.max(1, pulses[i].x));
      pulses[i].y = Math.min(maxY, Math.max(1, pulses[i].y));
    }
  }

  function updatePulses(dt) {
    const maxX = Math.max(1, Math.floor(viewW / CELL) - 1);
    const maxY = Math.max(1, Math.floor(viewH / CELL) - 1);
    for (let i = 0; i < pulses.length; i += 1) {
      const p = pulses[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 1) { p.x = 1; p.vx = Math.abs(p.vx); }
      else if (p.x > maxX) { p.x = maxX; p.vx = -Math.abs(p.vx); }
      if (p.y < 1) { p.y = 1; p.vy = Math.abs(p.vy); }
      else if (p.y > maxY) { p.y = maxY; p.vy = -Math.abs(p.vy); }
    }
  }

  /* ---------- Voxel particles (XP-orb style drift) ---------- */

  function createParticle(atBottom) {
    const bx = Math.random() * viewW;
    return {
      bx: bx,                                                  // base x (sway center)
      x: bx,
      y: atBottom ? viewH + 8 + Math.random() * 48 : Math.random() * viewH,
      size: Math.random() < 0.6 ? 4 : 6,                     // crisp 4×4 / 6×6 px
      color: PARTICLE_COLORS[(Math.random() * PARTICLE_COLORS.length) | 0],
      speed: 6 + Math.random() * 9,                           // px/s upward
      sway: 5 + Math.random() * 13,                           // horizontal drift amplitude
      swayRate: 0.18 + Math.random() * 0.34,                  // sway frequency
      phase: Math.random() * Math.PI * 2,
      base: 0.1 + Math.random() * 0.16,                       // opacity 0.10–0.26
      twinkle: 0.35 + Math.random() * 0.55,
    };
  }

  function updateParticles(dt) {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.y -= p.speed * dt;
      if (p.y < -12) {
        particles[i] = createParticle(true);
        continue;
      }
      if (p.bx < -24) p.bx = viewW + 16;
      else if (p.bx > viewW + 24) p.bx = -16;
      p.x = p.bx + Math.sin(elapsed * p.swayRate + p.phase) * p.sway;
    }
  }

  function particleAlpha(p) {
    const tw = 0.75 + 0.25 * Math.sin(elapsed * p.twinkle + p.phase * 2);
    return p.base * tw * edgeFade(p.x, p.y);
  }

  function drawParticles() {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const alpha = particleAlpha(p);
      if (alpha < 0.012 || p.y < -12) continue;
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      ctx.fillStyle = "rgb(" + p.color + ")";
      // Soft square glow (cheap halo pass; fits the2px rect padding in collectRects).
      ctx.globalAlpha = Math.min(1, alpha * 0.3);
      ctx.fillRect(x - 2, y - 2, p.size + 4, p.size + 4);
      // Crisp pixel-aligned core, rounded to whole CSS px at any DPR.
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.fillRect(x, y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function clampParticles() {
    for (let i = 0; i < particles.length; i += 1) {
      particles[i].bx = Math.min(Math.max(particles[i].bx, 4), Math.max(4, viewW - 4));
    }
  }

  function drawPulses() {
    const off = lineOffset();
    for (let i = 0; i < pulses.length; i += 1) {
      const p = pulses[i];
      const px = off + Math.round(p.x) * CELL;
      const py = off + Math.round(p.y) * CELL;
      const fade = edgeFade(px, py);
      if (fade < 0.01) continue;

      const breath = 0.5 + 0.5 * Math.sin(elapsed * p.rate + p.phase);
      const alpha = PULSE_ALPHA * (0.25 + 0.75 * breath) * fade;
      if (alpha < 0.004) continue;

      const glow = ctx.createRadialGradient(px, py, 0, px, py, 44);
      glow.addColorStop(0, "rgba(" + EMERALD + ", " + alpha.toFixed(4) + ")");
      glow.addColorStop(0.5, "rgba(" + EMERALD + ", " + (alpha * 0.35).toFixed(4) + ")");
      glow.addColorStop(1, "rgba(" + EMERALD + ", 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(px - 44, py - 44, 88, 88);

      const tick = 5;
      ctx.strokeStyle = "rgba(" + EMERALD + ", " + (alpha * 0.9).toFixed(4) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px - tick, py);
      ctx.lineTo(px + tick, py);
      ctx.moveTo(px, py - tick);
      ctx.lineTo(px, py + tick);
      ctx.stroke();
    }
  }

  // Faint emerald fill + 1px border on the grid cell under the cursor.
  function drawCellHighlight() {
    const k = pointer.alpha * edgeFade(pointer.x, pointer.y);
    if (k < 0.02) return;

    const off = lineOffset();
    const x = off + Math.floor((pointer.x - off) / CELL) * CELL;
    const y = off + Math.floor((pointer.y - off) / CELL) * CELL;

    ctx.fillStyle = "rgba(" + EMERALD + ", " + (0.04 * k).toFixed(4) + ")";
    ctx.fillRect(x, y, CELL, CELL);

    ctx.strokeStyle = "rgba(" + EMERALD + ", " + (0.28 * k).toFixed(4) + ")";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, CELL, CELL);
  }

  // Emerald grid lines and intersection crosses near the cursor.
  function drawCursorInfluence() {
    const k = pointer.alpha * edgeFade(pointer.x, pointer.y);
    if (k < 0.01) return;

    const px = pointer.x;
    const py = pointer.y;
    const off = lineOffset();
    const startX = off + Math.floor((px - RADIUS - off) / CELL) * CELL;
    const endX = off + Math.ceil((px + RADIUS - off) / CELL) * CELL;
    const startY = off + Math.floor((py - RADIUS - off) / CELL) * CELL;
    const endY = off + Math.ceil((py + RADIUS - off) / CELL) * CELL;

    ctx.lineWidth = 1;

    // Vertical lines, brightest closest to the cursor column.
    for (let lx = startX; lx <= endX; lx += CELL) {
      const dist = Math.abs(lx - px);
      if (dist > RADIUS) continue;
      const fall = 1 - dist / RADIUS;
      const alpha = CURSOR_ALPHA * fall * fall * k;
      if (alpha < 0.003) continue;
      const grad = ctx.createLinearGradient(0, py - RADIUS, 0, py + RADIUS);
      grad.addColorStop(0, "rgba(" + EMERALD + ", 0)");
      grad.addColorStop(0.5, "rgba(" + EMERALD + ", " + alpha.toFixed(4) + ")");
      grad.addColorStop(1, "rgba(" + EMERALD + ", 0)");
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(lx, py - RADIUS);
      ctx.lineTo(lx, py + RADIUS);
      ctx.stroke();
    }

    // Horizontal lines.
    for (let ly = startY; ly <= endY; ly += CELL) {
      const dist = Math.abs(ly - py);
      if (dist > RADIUS) continue;
      const fall = 1 - dist / RADIUS;
      const alpha = CURSOR_ALPHA * fall * fall * k;
      if (alpha < 0.003) continue;
      const grad = ctx.createLinearGradient(px - RADIUS, 0, px + RADIUS, 0);
      grad.addColorStop(0, "rgba(" + EMERALD + ", 0)");
      grad.addColorStop(0.5, "rgba(" + EMERALD + ", " + alpha.toFixed(4) + ")");
      grad.addColorStop(1, "rgba(" + EMERALD + ", 0)");
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(px - RADIUS, ly);
      ctx.lineTo(px + RADIUS, ly);
      ctx.stroke();
    }

    // "+" ticks on every intersection inside the radius.
    const tick = 4;
    for (let ix = startX; ix <= endX; ix += CELL) {
      const ndx = (ix - px) / RADIUS;
      if (ndx <= -1 || ndx >= 1) continue;
      for (let iy = startY; iy <= endY; iy += CELL) {
        const ndy = (iy - py) / RADIUS;
        const d2 = ndx * ndx + ndy * ndy;
        if (d2 >= 1) continue;
        const fall = 1 - Math.sqrt(d2);
        const alpha = CURSOR_ALPHA * fall * fall * k;
        if (alpha < 0.004) continue;
        ctx.strokeStyle = "rgba(" + EMERALD + ", " + alpha.toFixed(4) + ")";
        ctx.beginPath();
        ctx.moveTo(ix - tick, iy);
        ctx.lineTo(ix + tick, iy);
        ctx.moveTo(ix, iy - tick);
        ctx.lineTo(ix, iy + tick);
        ctx.stroke();
      }
    }
  }

  function frame(now) {
    rafId = 0;
    if (!shouldAnimate()) {
      drawStaticFrame();
      return;
    }

    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
    lastT = now;
    elapsed += dt;

    // Frame-rate independent easing toward the real cursor position.
    const posEase = 1 - Math.pow(0.00005, dt);
    const alphaEase = 1 - Math.pow(0.0001, dt);
    pointer.x += (pointer.tx - pointer.x) * posEase;
    pointer.y += (pointer.ty - pointer.y) * posEase;
    pointer.alpha += ((pointer.active ? 1 : 0) - pointer.alpha) * alphaEase;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    updatePulses(dt);
    updateParticles(dt);

    if (needsFull) {
      ctx.clearRect(0, 0, viewW, viewH);
      ctx.drawImage(layer, 0, 0, viewW, viewH);
      needsFull = false;
      prevRects = [];
    }

    // Repaint only the FX regions: last frame's and this frame's footprints.
    const rects = collectRects();
    restoreRects(prevRects.concat(rects));
    prevRects = rects;

    drawPulses();
    drawParticles();
    drawCellHighlight();
    drawCursorInfluence();

    rafId = requestAnimationFrame(frame);
  }

  function shouldAnimate() {
    return !document.hidden && !reduceMQ.matches && !coarseMQ.matches;
  }

  function start() {
    if (rafId) return;
    if (!shouldAnimate()) {
      drawStaticFrame();
      return;
    }
    needsFull = true;
    lastT = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(1, window.innerWidth);
    viewH = Math.max(1, window.innerHeight);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    buildGrid();
    clampPulses();
    clampParticles();
    needsFull = true;
    if (!rafId) drawStaticFrame();
  }

  function onPointerMove(e) {
    if (!shouldAnimate()) return;
    pointer.tx = e.clientX;
    pointer.ty = e.clientY;
    if (!pointer.init) {
      pointer.x = pointer.tx;
      pointer.y = pointer.ty;
      pointer.init = true;
    }
    pointer.active = true;
  }

  function onPointerLeave() {
    pointer.active = false;
  }

  function restart() {
    stop();
    resize();
    start();
  }

  // Initial paint: static grid first, then ambient pulses if motion is allowed.
  resize();
  for (let i = 0; i < PULSE_COUNT; i += 1) pulses.push(createPulse());
  for (let i = 0; i < PARTICLE_COUNT; i += 1) particles.push(createParticle(false));

  window.addEventListener("resize", function () {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = 0;
      resize();
    });
  });
  document.addEventListener("mousemove", onPointerMove);
  document.addEventListener("mouseleave", onPointerLeave);
  window.addEventListener("mouseout", function (e) {
    if (!e.relatedTarget && !e.toElement) onPointerLeave();
  });
  window.addEventListener("blur", onPointerLeave);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });

  if (reduceMQ.addEventListener) {
    reduceMQ.addEventListener("change", restart);
    coarseMQ.addEventListener("change", restart);
  }

  start();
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
