/* Animation controllers for each concept. Plain HTML5 Canvas 2D only.
   Each controller exposes: start(), stop(), replay(), renderStatic(), redraw(). */
"use strict";

const Animations = (() => {
  const ACCENT = "#4fd1e0";
  const WARM = "#f0b35c";
  const DIM = "rgba(169,184,207,0.85)";
  const INK = "#e8eef7";

  function fit(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 600;
    const h = canvas.clientHeight || 280;
    const bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw; canvas.height = bh;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function baseController(canvas, drawFn, cycleMs, staticT) {
    let raf = 0, running = false, lastT = 0;
    const frame = (t) => {
      if (!running) return;
      lastT = t;
      drawFn(fit(canvas), t);
      raf = requestAnimationFrame(frame);
    };
    const ctrl = {
      start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
      stop() { running = false; cancelAnimationFrame(raf); },
      replay() { lastT = 0; drawFn(fit(canvas), 0); if (!running) running = false; },
      renderStatic() { running = false; cancelAnimationFrame(raf); drawFn(fit(canvas), staticT == null ? cycleMs : staticT); },
      redraw() { drawFn(fit(canvas), lastT); },
      isRunning: () => running
    };
    window.addEventListener("resize", () => ctrl.redraw());
    return ctrl;
  }

  function drawSatellite(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = INK;
    ctx.fillRect(-7, -4, 14, 8);
    ctx.fillStyle = ACCENT;
    ctx.fillRect(-20, -2, 11, 4);
    ctx.fillRect(9, -2, 11, 4);
    ctx.beginPath();
    ctx.moveTo(0, 4); ctx.lineTo(5, 12); ctx.lineTo(-5, 12); ctx.closePath();
    ctx.fillStyle = WARM; ctx.fill();
    ctx.restore();
  }

  /* 6.0 Hero: satellite and echoes */
  function hero(canvas) {
    const draw = ({ ctx, w, h }, t) => {
      const p = (t % 3000) / 3000;
      ctx.clearRect(0, 0, w, h);
      const orbitY = h * 0.26, groundY = h * 0.8;
      ctx.strokeStyle = "rgba(169,184,207,0.45)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(20, orbitY);
      ctx.quadraticCurveTo(w / 2, orbitY - 20, w - 20, orbitY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#16233c";
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.strokeStyle = "rgba(79,209,224,0.4)";
      ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();

      const period = 400, n = Math.floor(t / period), maxR = groundY - orbitY;
      for (let i = Math.max(0, n - 7); i <= n; i++) {
        const age = t - i * period;
        const sx = 20 + (((i * period) % 3000) / 3000) * (w - 40);
        const r = age * 0.28;
        if (r < maxR) {
          ctx.strokeStyle = "rgba(79,209,224,0.85)";
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(sx, orbitY, r, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
        } else {
          const back = age - maxR / 0.28;
          ctx.strokeStyle = "rgba(240,179,92,0.6)";
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(sx, groundY, back * 0.2, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
          const glow = Math.max(0, 1 - back / 700);
          if (glow > 0) {
            const g = ctx.createRadialGradient(sx, groundY, 0, sx, groundY, 26);
            g.addColorStop(0, `rgba(240,179,92,${0.55 * glow})`);
            g.addColorStop(1, "rgba(240,179,92,0)");
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(sx, groundY, 26, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      const satX = 20 + p * (w - 40);
      drawSatellite(ctx, satX, orbitY);
      ctx.fillStyle = DIM; ctx.font = "12px sans-serif";
      ctx.fillText("orbit", 24, orbitY - 26);
      ctx.fillText("ground swath", 24, groundY + 18);
    };
    return baseController(canvas, draw, 3000);
  }

  /* 6.1 Stage 0: filling the echo matrix */
  function matrix(canvas) {
    const COLS = 44, ROWS = 26;
    const noise = new Float32Array(COLS * ROWS);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random();
    const draw = ({ ctx, w, h }, t) => {
      const p = (t % 5000) / 5000;
      ctx.clearRect(0, 0, w, h);
      const cw = w / COLS, ch = h / ROWS;
      const visRows = Math.min(ROWS, Math.floor(p * ROWS + 0.999));
      for (let r = 0; r < visRows; r++) {
        for (let c = 0; c < COLS; c++) {
          const n = noise[r * COLS + c];
          const d = c - (6 + r * 1.25);
          const target = Math.exp(-(d * d) / 18);
          const base = 28 + n * 55;
          const warm = target * 190;
          ctx.fillStyle = `rgb(${Math.min(255, base + warm)},${Math.min(255, base + warm * 0.62)},${base})`;
          ctx.fillRect(c * cw + 0.5, r * ch + 0.5, cw - 1, ch - 1);
        }
      }
    };
    return baseController(canvas, draw, 5000);
  }

  /* 6.2 Step 1: chirp and matched filter */
  function chirp(canvas) {
    const draw = ({ ctx, w, h }, t) => {
      const p = (t % 4500) / 4500;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(36,52,79,0.9)";
      ctx.beginPath(); ctx.moveTo(0, h * 0.42); ctx.lineTo(w, h * 0.42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, h * 0.72); ctx.lineTo(w, h * 0.72); ctx.stroke();

      const cy = h * 0.21, amp = h * 0.11;
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 1.6; ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const u = x / w;
        const y = cy - amp * Math.sin(2 * Math.PI * (5 * u + 26 * u * u));
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = DIM; ctx.font = "12px sans-serif";
      ctx.fillText("transmitted chirp: frequency rises along the pulse", 14, 16);

      const xt = w * 0.62, ey = h * 0.56, ew = w * 0.17;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const env = 0.30 * Math.exp(-(((x - xt) / ew) ** 2));
        const y = ey - env * h * 0.16 * Math.abs(Math.sin(x * 0.11));
        if (x === 0) ctx.moveTo(x, ey); else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, ey); ctx.lineTo(0, ey); ctx.closePath();
      ctx.fillStyle = "rgba(79,209,224,0.25)"; ctx.fill();
      ctx.strokeStyle = "rgba(79,209,224,0.7)"; ctx.stroke();

      const kw = w * 0.16, kx = 16 + p * (w - 32 - kw);
      ctx.strokeStyle = WARM; ctx.lineWidth = 1.5;
      ctx.strokeRect(kx, ey - h * 0.13, kw, h * 0.2);
      ctx.beginPath();
      for (let x = 0; x <= kw; x += 2) {
        const u = x / kw;
        const y = ey - h * 0.06 - h * 0.05 * Math.sin(2 * Math.PI * (2 * u + 8 * u * u));
        if (x === 0) ctx.moveTo(kx + x, y); else ctx.lineTo(kx + x, y);
      }
      ctx.strokeStyle = WARM; ctx.stroke();

      const outBase = h * 0.94, outAmp = h * 0.15;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const v = Math.exp(-(((x - xt) / (kw * 0.42)) ** 2));
        const y = outBase - v * outAmp;
        if (x === 0) ctx.moveTo(x, outBase); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(169,184,207,0.4)"; ctx.lineWidth = 1; ctx.stroke();
      const cx = kx + kw / 2;
      const val = Math.exp(-(((cx - xt) / (kw * 0.42)) ** 2));
      const py = outBase - val * outAmp;
      const aligned = Math.abs(cx - xt) < kw * 0.3;
      ctx.fillStyle = aligned ? WARM : ACCENT;
      ctx.beginPath(); ctx.arc(cx, py, aligned ? 5 : 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = aligned ? WARM : DIM;
      ctx.font = "13px sans-serif";
      ctx.fillText(aligned ? "pulse compressed" : "correlating with the chirp replica", 14, h * 0.72 - 8);
      ctx.fillStyle = DIM; ctx.font = "12px sans-serif";
      ctx.fillText("matched-filter output", 14, outBase + 0 - h * 0.0 + 0);
    };
    return baseController(canvas, draw, 4500, 4500 * 0.66);
  }

  /* 6.3 Step 2: range cell migration, with an Apply RCMC toggle */
  function rcmc(canvas, toggleBtn) {
    const state = { u: 0, uTarget: 0 };
    const targets = [
      { c: 7, walk: 5, curv: 9 },
      { c: 15, walk: -4, curv: 11 },
      { c: 23, walk: 6, curv: 8 },
      { c: 31, walk: -5, curv: 10 },
      { c: 38, walk: 4, curv: 7 }
    ];
    const draw = ({ ctx, w, h }, t) => {
      state.u += (state.uTarget - state.u) * 0.05;
      if (Math.abs(state.uTarget - state.u) < 0.01) state.u = state.uTarget;
      ctx.clearRect(0, 0, w, h);
      const cols = 44, rows = 26;
      const ox = w * 0.09, oy = h * 0.12, gw = w * 0.86, gh = h * 0.76;
      ctx.fillStyle = "rgba(14,22,38,0.6)";
      ctx.fillRect(ox, oy, gw, gh);
      ctx.strokeStyle = "rgba(36,52,79,0.9)";
      ctx.strokeRect(ox, oy, gw, gh);
      ctx.fillStyle = DIM; ctx.font = "12px sans-serif";
      ctx.fillText("range", ox + gw - 40, oy + gh + 18);
      ctx.save(); ctx.translate(ox - 34, oy + gh / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText("azimuth", -30, 0); ctx.restore();

      const drift = Math.sin(t / 1600) * 0.7;
      for (const tj of targets) {
        let prev = null;
        for (let r = 0; r < rows; r++) {
          const u2 = r / (rows - 1);
          const curved = tj.c + tj.walk * u2 + tj.curv * u2 * u2;
          const col = curved * (1 - state.u) + tj.c * state.u;
          const x = ox + ((col + drift * (1 - state.u)) / cols) * gw;
          const y = oy + u2 * gh;
          if (prev) {
            ctx.strokeStyle = state.u > 0.5 ? ACCENT : WARM;
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.9;
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(x, y); ctx.stroke();
            ctx.globalAlpha = 1;
          }
          prev = [x, y];
        }
      }
      ctx.fillStyle = state.u > 0.5 ? ACCENT : DIM; ctx.font = "13px sans-serif";
      ctx.fillText(state.u > 0.5 ? "after RCMC: each target lies in one range cell" : "before RCMC: curved migration tracks", ox + 4, oy - 6 < 14 ? 14 : oy - 6);
    };
    const ctrl = baseController(canvas, draw, 8000, 8000);
    ctrl.setRCMC = (on) => { state.uTarget = on ? 1 : 0; };
    ctrl.renderStatic = () => { state.u = 1; state.uTarget = 1; ctrl.redraw(); draw(fit(canvas), 8000); };
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const on = state.uTarget < 0.5;
        ctrl.setRCMC(on);
        toggleBtn.textContent = on ? "Undo RCMC" : "Apply RCMC";
      });
    }
    return ctrl;
  }

  /* 6.4 Step 3: synthetic aperture and Doppler sweep */
  function aperture(canvas) {
    const blur = document.createElement("canvas");
    blur.width = blur.height = 16;
    const bx = blur.getContext("2d");
    const bimg = bx.createImageData(16, 16);
    for (let i = 0; i < bimg.data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      bimg.data[i] = v; bimg.data[i + 1] = v; bimg.data[i + 2] = Math.min(255, v + 20); bimg.data[i + 3] = 255;
    }
    bx.putImageData(bimg, 0, 0);

    const draw = ({ ctx, w, h }, t) => {
      const p = (t % 5000) / 5000;
      ctx.clearRect(0, 0, w, h);
      const pathY = h * 0.22, tx = w * 0.5, ty = h * 0.68;
      ctx.fillStyle = "#16233c";
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      ctx.strokeStyle = "rgba(79,209,224,0.35)";
      ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
      ctx.strokeStyle = "rgba(169,184,207,0.4)"; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(20, pathY); ctx.lineTo(w - 20, pathY); ctx.stroke(); ctx.setLineDash([]);

      const satX = 20 + p * (w - 40);
      for (let k = 6; k >= 0; k--) {
        const pi = p - k * 0.045;
        if (pi <= 0) continue;
        const sx = 20 + pi * (w - 40);
        const mx = (sx + tx) / 2, my = (pathY + ty) / 2;
        ctx.strokeStyle = `rgba(79,209,224,${0.12 + 0.1 * (1 - k / 7)})`;
        ctx.beginPath(); ctx.ellipse(mx, my, 26, 9, 0, 0, Math.PI * 2); ctx.stroke();
      }
      const focus = Math.exp(-(((p - 0.5) / 0.09) ** 2));
      if (focus > 0.02) {
        ctx.strokeStyle = `rgba(240,179,92,${0.25 + 0.75 * focus})`;
        ctx.lineWidth = 2 + 2 * focus;
        ctx.beginPath(); ctx.ellipse(tx, (pathY + ty) / 2 + 6, 30, 11, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = WARM;
      ctx.beginPath(); ctx.arc(tx, ty, 4 + 2 * focus, 0, Math.PI * 2); ctx.fill();
      drawSatellite(ctx, satX, pathY);

      const fD = -((satX - tx) / (w / 2 - 20)); // +1 approach, -1 recede
      const ax = w - 46, ay0 = h * 0.1, ay1 = h * 0.46;
      ctx.strokeStyle = "rgba(36,52,79,0.9)";
      ctx.beginPath(); ctx.moveTo(ax, ay0); ctx.lineTo(ax, ay1); ctx.stroke();
      const my = (ay0 + ay1) / 2 - (fD / 2) * (ay1 - ay0);
      const hue = 240 - ((fD + 1) / 2) * 240;
      ctx.fillStyle = `hsl(${hue},85%,60%)`;
      ctx.beginPath(); ctx.arc(ax, Math.max(ay0, Math.min(ay1, my)), 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = DIM; ctx.font = "12px sans-serif";
      ctx.fillText("Doppler", ax - 24, ay0 - 8);
      ctx.fillText(`${(fD * 600).toFixed(0)} Hz`, ax - 30, ay1 + 18);

      const bx0 = 16, by0 = 16, bs = 64;
      const blurAmt = Math.max(0, Math.min(1, Math.abs(p - 0.5) * 5));
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = blurAmt;
      ctx.drawImage(blur, bx0, by0, bs, bs);
      ctx.globalAlpha = 1 - blurAmt;
      ctx.fillStyle = "#0a1120"; ctx.fillRect(bx0, by0, bs, bs);
      const g = ctx.createRadialGradient(bx0 + bs / 2, by0 + bs / 2, 0, bx0 + bs / 2, by0 + bs / 2, 14);
      g.addColorStop(0, "rgba(240,179,92,0.95)"); g.addColorStop(1, "rgba(240,179,92,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx0 + bs / 2, by0 + bs / 2, 14, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(36,52,79,0.9)"; ctx.strokeRect(bx0, by0, bs, bs);
    };
    return baseController(canvas, draw, 5000, 2500);
  }

  /* 6.5 Step 4: speckle and multilook, slider-driven */
  function speckle(canvas, slider, valueLabel) {
    const SIZE = 160, LOOKS = 8;
    const looks = [];
    for (let l = 0; l < LOOKS; l++) {
      const c = document.createElement("canvas");
      c.width = c.height = SIZE;
      const x = c.getContext("2d");
      const img = x.createImageData(SIZE, SIZE);
      const coarse = new Float32Array(12 * 12);
      for (let i = 0; i < coarse.length; i++) coarse[i] = Math.random();
      for (let y = 0; y < SIZE; y++) {
        for (let xx = 0; xx < SIZE; xx++) {
          const gx = (xx / SIZE) * 11, gy = (y / SIZE) * 11;
          const x0 = Math.floor(gx), y0 = Math.floor(gy);
          const fx = gx - x0, fy = gy - y0;
          const c00 = coarse[y0 * 12 + x0], c10 = coarse[y0 * 12 + Math.min(11, x0 + 1)];
          const c01 = coarse[Math.min(11, y0 + 1) * 12 + x0], c11 = coarse[Math.min(11, y0 + 1) * 12 + Math.min(11, x0 + 1)];
          const cb = c00 * (1 - fx) * (1 - fy) + c10 * fx * (1 - fy) + c01 * (1 - fx) * fy + c11 * fx * fy;
          let v = 0.45 * cb + 0.55 * Math.random();
          v = Math.pow(v, 1.5);
          const g = Math.min(255, Math.floor(v * 320));
          const o = (y * SIZE + xx) * 4;
          img.data[o] = g; img.data[o + 1] = g; img.data[o + 2] = Math.min(255, g + 18); img.data[o + 3] = 255;
        }
      }
      x.putImageData(img, 0, 0);
      looks.push(img);
    }
    let current = 1;
    const render = () => {
      const { ctx, w, h } = fit(canvas);
      ctx.clearRect(0, 0, w, h);
      const side = Math.min(w, h);
      const out = ctx.createImageData(SIZE, SIZE);
      for (let i = 0; i < out.data.length; i += 4) {
        let r = 0, g = 0, b = 0;
        for (let l = 0; l < current; l++) {
          r += looks[l].data[i]; g += looks[l].data[i + 1]; b += looks[l].data[i + 2];
        }
        out.data[i] = r / current; out.data[i + 1] = g / current;
        out.data[i + 2] = b / current; out.data[i + 3] = 255;
      }
      const tmp = document.createElement("canvas");
      tmp.width = tmp.height = SIZE;
      tmp.getContext("2d").putImageData(out, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(tmp, (w - side) / 2, (h - side) / 2, side, side);
      if (valueLabel) valueLabel.textContent = String(current);
    };
    const ctrl = {
      start() { render(); },
      stop() {},
      replay() { render(); },
      renderStatic() { current = LOOKS; if (slider) slider.value = LOOKS; render(); },
      redraw: render,
      isRunning: () => false,
      setLooks(n) { current = Math.max(1, Math.min(LOOKS, n)); render(); }
    };
    window.addEventListener("resize", render);
    if (slider) slider.addEventListener("input", () => ctrl.setLooks(Number(slider.value)));
    return ctrl;
  }

  const factories = { hero, matrix, chirp, rcmc, aperture, speckle };

  return {
    create(id, canvas, ui) {
      const f = factories[id];
      if (!f) return null;
      if (id === "rcmc") return f(canvas, ui && ui.toggle);
      if (id === "speckle") return f(canvas, ui && ui.slider, ui && ui.valueLabel);
      return f(canvas);
    }
  };
})();

if (typeof module !== "undefined" && module.exports) { module.exports = Animations; }
