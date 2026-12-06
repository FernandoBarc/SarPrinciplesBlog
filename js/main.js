/* Page bootstrap: builds the DOM from CONTENT, renders formulas with KaTeX,
   wires the step navigation, progress bar, scroll reveals, and animation lifecycle. */
"use strict";

(function () {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = reducedMotion.matches;
  reducedMotion.addEventListener("change", () => {
    reduced = reducedMotion.matches;
    syncAnimations();
  });

  const $ = (sel) => document.querySelector(sel);

  function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- build static chrome ---------- */
  $("#site-title").textContent = CONTENT.site.title;
  $("#site-subtitle").textContent = CONTENT.site.subtitle;

  const nav = $("#step-nav");
  const navLinks = [];
  CONTENT.sections.forEach((s) => {
    const a = el("a", null, s.nav);
    const id = s.id;
    a.href = "#" + id;
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      document.getElementById(id).scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
      history.replaceState(null, "", "#" + id);
    });
    nav.appendChild(a);
    navLinks.push({ a, id });
  });

  /* ---------- hero ---------- */
  const heroContent = $("#hero-content");
  const hp = el("p", "reveal", CONTENT.hero.paragraphs[0]);
  hp.innerHTML = CONTENT.hero.paragraphs[0];
  heroContent.appendChild(hp);
  const ul = el("ul", "reveal d1");
  CONTENT.hero.bullets.forEach((b) => {
    const li = el("li");
    li.innerHTML = b;
    ul.appendChild(li);
  });
  heroContent.appendChild(ul);
  const ha = el("div", "analogy reveal d2");
  const hs = el("strong", null, "Analogy. ");
  ha.appendChild(hs);
  ha.appendChild(document.createTextNode(CONTENT.hero.analogy));
  heroContent.appendChild(ha);

  const chain = $("#chain");
  chain.appendChild(el("span", null, CONTENT.hero.chainIntro));
  CONTENT.hero.chain.forEach((step, i) => {
    if (i > 0) chain.appendChild(el("span", "arrow", "→"));
    chain.appendChild(el("span", "node" + (i === CONTENT.hero.chain.length - 1 ? " final" : ""), step));
  });

  /* ---------- concept sections ---------- */
  const sectionsHost = $("#concept-sections");
  const controllers = {};

  CONTENT.sections.forEach((s) => {
    const sec = el("section", "concept");
    sec.id = s.id;
    sec.dataset.anim = s.animation;

    sec.appendChild(el("p", "kicker reveal", s.kicker));
    sec.appendChild(el("h2", "reveal d1", s.title));

    const why = el("div", "reveal d2");
    why.appendChild(el("h3", null, "Why"));
    const wp = el("p"); wp.innerHTML = s.why; why.appendChild(wp);
    sec.appendChild(why);

    const how = el("div", "reveal d2");
    how.appendChild(el("h3", null, "How"));
    const hp2 = el("p"); hp2.innerHTML = s.how; how.appendChild(hp2);
    sec.appendChild(how);

    const prin = el("div", "reveal d2");
    prin.appendChild(el("h3", null, "SAR principle"));
    const pp = el("p"); pp.innerHTML = s.principle; prin.appendChild(pp);
    sec.appendChild(prin);

    const an = el("div", "analogy reveal d2");
    const as = el("strong", null, "Analogy. ");
    an.appendChild(as);
    an.appendChild(document.createTextNode(s.analogy));
    sec.appendChild(an);

    const wrap = el("div", "canvas-wrap reveal d2");
    const canvas = el("canvas");
    canvas.id = "anim-" + s.animation;
    canvas.setAttribute("aria-label", "Animation for " + s.title);
    wrap.appendChild(canvas);
    const replay = el("button", "replay-btn", "Replay");
    replay.type = "button";
    replay.dataset.replay = s.animation;
    wrap.appendChild(replay);
    let ui = {};
    if (s.animation === "rcmc") {
      const tog = el("button", "rcmc-toggle", s.toggleLabel || "Apply RCMC");
      tog.type = "button";
      tog.style.right = "90px";
      wrap.appendChild(tog);
      ui.toggle = tog;
    }
    if (s.animation === "speckle") {
      const box = el("label", "look-slider");
      box.appendChild(document.createTextNode((s.sliderLabel || "Number of looks") + ": "));
      const slider = document.createElement("input");
      slider.type = "range"; slider.min = "1"; slider.max = "8"; slider.value = "1";
      slider.setAttribute("aria-label", s.sliderLabel || "Number of looks");
      box.appendChild(slider);
      const val = el("span", null, "1");
      box.appendChild(val);
      wrap.appendChild(box);
      ui.slider = slider; ui.valueLabel = val;
    }
    sec.appendChild(wrap);
    sec.appendChild(el("p", "canvas-caption reveal d2", s.caption));

    if (s.formulas && s.formulas.length) {
      const fbox = el("div", "formulas reveal d2");
      s.formulas.forEach((f) => {
        const holder = el("span", "formula");
        holder.textContent = "$$" + f.tex + "$$";
        fbox.appendChild(holder);
        if (f.note) {
          const note = el("span", "formula-note");
          note.textContent = "$$" + f.note + "$$";
          fbox.appendChild(note);
        }
      });
      sec.appendChild(fbox);
    }

    sectionsHost.appendChild(sec);
  });

  /* ---------- worked numbers ---------- */
  const worked = $("#worked-content");
  worked.appendChild(el("h2", "reveal", CONTENT.worked.title));
  const wi = el("p", "reveal d1"); wi.innerHTML = CONTENT.worked.intro;
  worked.appendChild(wi);
  const table = el("table", "reveal d2");
  const thead = el("thead");
  const htr = el("tr");
  CONTENT.worked.table.headers.forEach((h) => htr.appendChild(el("th", null, h)));
  thead.appendChild(htr); table.appendChild(thead);
  const tbody = el("tbody");
  CONTENT.worked.table.rows.forEach((row) => {
    const tr = el("tr");
    row.forEach((cell) => {
      const td = el("td");
      td.textContent = cell;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  worked.appendChild(table);

  const chart = $("#resolution-chart");
  chart.appendChild(el("h3", null, CONTENT.worked.chart.title));
  CONTENT.worked.chart.bars.forEach((b) => {
    const row = el("div", "bar-row");
    row.appendChild(el("span", "bar-label", b.label));
    const track = el("div", "bar-track");
    const fill = el("div", "bar-fill");
    fill.dataset.width = (b.value / CONTENT.worked.chart.max) * 100;
    track.appendChild(fill);
    row.appendChild(track);
    row.appendChild(el("span", "bar-val", b.display));
    chart.appendChild(row);
  });

  /* ---------- inputs ---------- */
  const inputs = $("#inputs-content");
  inputs.appendChild(el("h2", "reveal", CONTENT.inputs.title));
  const ii = el("p", "reveal d1"); ii.textContent = CONTENT.inputs.intro;
  inputs.appendChild(ii);
  const il = el("ul", "reveal d2");
  CONTENT.inputs.items.forEach((it) => {
    const li = el("li");
    const t = el("strong", null, it.term + ": ");
    li.appendChild(t);
    const s = el("span", "src", it.source);
    li.appendChild(s);
    il.appendChild(li);
  });
  inputs.appendChild(il);
  const io = el("p", "reveal d2", CONTENT.inputs.outro);
  inputs.appendChild(io);

  /* ---------- references ---------- */
  const refs = $("#references");
  refs.appendChild(el("h2", null, CONTENT.references.title));
  const rl = el("ul");
  CONTENT.references.links.forEach((r) => {
    const li = el("li");
    if (r.url) {
      const a = el("a", null, r.label);
      a.href = r.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      li.appendChild(a);
    } else {
      li.textContent = r.label;
    }
    rl.appendChild(li);
  });
  refs.appendChild(rl);

  /* ---------- KaTeX ---------- */
  function renderMath() {
    if (window.renderMathInElement && window.katex) {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\(", right: "\\)", display: false }
        ],
        throwOnError: false
      });
    }
  }
  renderMath();

  /* ---------- animations ---------- */
  const animCanvases = { hero: $("#anim-hero") };
  document.querySelectorAll(".concept").forEach((sec) => {
    animCanvases[sec.dataset.anim] = sec.querySelector("canvas");
  });

  Object.keys(animCanvases).forEach((id) => {
    const canvas = animCanvases[id];
    const ui = {};
    const wrap = canvas.closest(".canvas-wrap");
    const tog = wrap.querySelector(".rcmc-toggle");
    const slider = wrap.querySelector('input[type="range"]');
    const val = wrap.querySelector(".look-slider span");
    if (tog) ui.toggle = tog;
    if (slider) { ui.slider = slider; ui.valueLabel = val; }
    controllers[id] = Animations.create(id, canvas, ui);
  });

  function syncAnimations() {
    Object.values(controllers).forEach((c) => {
      if (!c) return;
      if (reduced) { c.stop(); c.renderStatic(); }
    });
  }

  const animObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const canvas = en.target.querySelector("canvas") || en.target;
      const id = canvas.id.replace("anim-", "");
      const c = controllers[id];
      if (!c) return;
      if (en.isIntersecting && !reduced) c.start();
      else c.stop();
    });
  }, { threshold: 0.15 });

  document.querySelectorAll(".canvas-wrap").forEach((w) => animObserver.observe(w));

  document.querySelectorAll("[data-replay]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = controllers[btn.dataset.replay];
      if (!c) return;
      if (reduced) c.renderStatic();
      else { c.replay(); c.start(); }
    });
  });

  if (reduced) syncAnimations();

  /* ---------- scroll reveals ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add("visible");
        revealObserver.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((e) => revealObserver.observe(e));

  /* ---------- nav active state + progress bar ---------- */
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        navLinks.forEach((n) => n.a.classList.toggle("active", n.id === en.target.id));
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  ["hero", "worked", "inputs"].concat(CONTENT.sections.map((s) => s.id))
    .map((id) => document.getElementById(id))
    .forEach((s) => { if (s) sectionObserver.observe(s); });

  const bar = $("#progress-bar");
  function onScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const chartObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        document.querySelectorAll(".bar-fill").forEach((f) => {
          if (f.dataset.width) f.style.width = f.dataset.width + "%";
        });
        chartObserver.disconnect();
      }
    });
  }, { threshold: 0.3 });
  chartObserver.observe($("#resolution-chart"));
})();
