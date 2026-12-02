// ActiveMoMa project page: smooth scrolling, the title section's reel of real-robot runs with its call log, chapter
// navigation, content that rises into view, videos that play when seen, the two comparison runs kept in step, BibTeX copy.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const play = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const nav = document.getElementById("topnav");
  const navH = () => (nav ? nav.offsetHeight : 0);

  // Smooth scrolling (Lenis, MIT; static/js/lenis.min.js) for the mouse wheel; touch keeps the browser's own scrolling.
  // Not used when the reader asks for reduced motion.
  let lenis = null;
  if (!reduce && typeof window.Lenis === "function") {
    lenis = new window.Lenis({ autoRaf: true, lerp: 0.09, wheelMultiplier: 0.95, smoothWheel: true });
  }
  const ease = (x) => 1 - Math.pow(1 - x, 4);
  const scrollToY = (y) => {
    if (lenis) lenis.scrollTo(y, { duration: 1.3, easing: ease });
    else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  };

  // In-page links: an eased scroll that stops below the chapter bar.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = decodeURIComponent(a.getAttribute("href").slice(1));
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    scrollToY(id === "top" ? 0 : el.getBoundingClientRect().top + window.scrollY - navH());
    history.replaceState(null, "", id === "top" ? location.pathname + location.search : `#${id}`);
    if (e.detail === 0) { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }   // keyboard: move focus
  });

  // ------------------------------------------------------------------------------------------------ the title section
  const hero = $(".hero");
  const video = $(".hero-bg");
  let heroSeen = true;
  if (video && reduce) { video.removeAttribute("autoplay"); video.pause(); }
  if (hero && video && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      heroSeen = e.isIntersecting;
      if (reduce) return;
      if (heroSeen) play(video); else video.pause();
    }).observe(hero);
  }

  // The reel: five runs one after another (data-start, data-end: seconds of hero.mp4). The marks under the title show
  // which run plays and how far it has got, and jump to a run when clicked; the panel beside them names the run and,
  // for the first two, lists its calls as the clip shows each report (data-t, seconds of hero.mp4), three at a time.
  const reel = $(".hero-reel");
  const panel = $(".hero-now");
  if (video && reel && panel) {
    const runs = $$("button[data-run]", reel).map((btn) => {
      const block = $(`.now[data-run="${btn.dataset.run}"]`, panel);
      return {
        btn, block, start: parseFloat(btn.dataset.start), end: parseFloat(btn.dataset.end),
        log: block ? $$("li[data-t]", block).map((li) => ({ li, t: parseFloat(li.dataset.t) })) : [],
      };
    });
    const last = runs[runs.length - 1];
    let cur = -1;
    const show = () => {
      let t = video.currentTime || 0;
      if (t >= last.end) t = 0;                       // the reel's last moments fade into its first run
      let i = runs.findIndex((r) => t >= r.start && t < r.end);
      if (i < 0) i = 0;
      if (i !== cur) {
        cur = i;
        runs.forEach((r, j) => {
          r.btn.classList.toggle("active", j === i);
          r.btn.setAttribute("aria-pressed", String(j === i));
          if (r.block) r.block.classList.toggle("on", j === i);
        });
      }
      runs.forEach((r, j) => {
        const p = j < i ? 1 : j > i ? 0 : Math.min(1, Math.max(0, (t - r.start) / (r.end - r.start)));
        r.btn.style.setProperty("--p", p.toFixed(4));
      });
      const log = runs[i].log;
      if (log.length) {
        let k = 0;
        log.forEach((e, n) => { if (e.t <= t) k = n; });
        log.forEach((e, n) => {
          const age = k - n;
          const on = age >= 0 && age < 3;
          e.li.classList.toggle("on", on);
          if (on) e.li.dataset.age = String(age); else delete e.li.dataset.age;
        });
      }
    };
    let raf = 0;
    const tick = () => { show(); raf = !video.paused && heroSeen ? requestAnimationFrame(tick) : 0; };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    video.addEventListener("play", kick);
    video.addEventListener("playing", kick);
    video.addEventListener("seeked", show);
    video.addEventListener("timeupdate", () => { if (!raf) show(); });
    runs.forEach((r) => r.btn.addEventListener("click", () => {
      video.currentTime = r.start + 0.05;
      if (!reduce) play(video);
      show();
    }));
    panel.classList.add("js");
    reel.classList.add("js");
    show();
  }

  // ------------------------------------------------------------------------------- scroll: chapter bar and parallax
  const inner = $(".hero-inner");
  const fades = $$(".hero-now, .hero-reel, .scroll-cue");
  const bar = nav ? $(".topnav-progress", nav) : null;
  const links = nav ? $$(".chapter", nav) : [];
  const chapters = $("#topnav-links");
  const sections = $$("section[data-chapter]");
  let ink = null;
  if (chapters && links.length) {
    ink = document.createElement("span");
    ink.className = "chapter-ink";
    ink.setAttribute("aria-hidden", "true");
    chapters.appendChild(ink);
    chapters.classList.add("has-ink");
  }
  let active = null;
  const placeInk = () => {
    if (!ink) return;
    const a = links.find((l) => l.classList.contains("active"));
    if (!a) { ink.style.opacity = "0"; return; }
    ink.style.opacity = "1";
    ink.style.width = `${a.offsetWidth - 24}px`;
    ink.style.transform = `translateX(${a.offsetLeft + 12}px)`;
  };
  let pending = false;
  const update = () => {
    pending = false;
    const y = window.scrollY;
    const h = hero ? hero.offsetHeight : 0;
    if (nav) nav.classList.toggle("scrolled", y > (h ? h - navH() - 8 : 40));
    if (bar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max).toFixed(4) : 0})`;
    }
    const line = window.innerHeight * 0.35;
    let current = null;
    sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s.dataset.chapter; });
    if (current !== active) {
      active = current;
      links.forEach((a) => {
        const on = a.dataset.chapter === current;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
      placeInk();
    }
    // the title section drifts and fades as it leaves: text a little faster than the clip behind it
    if (!reduce && hero && inner && video && y <= h) {
      const p = h ? y / h : 0;
      inner.style.transform = y ? `translate3d(0, ${(y * 0.3).toFixed(1)}px, 0)` : "";
      inner.style.opacity = y ? Math.max(0, 1 - p * 1.4).toFixed(3) : "";
      video.style.transform = y ? `translate3d(0, ${(y * 0.38).toFixed(1)}px, 0) scale(${(1 + p * 0.07).toFixed(4)})` : "";
      fades.forEach((el) => { el.style.opacity = y ? Math.max(0, 1 - p * 2.6).toFixed(3) : ""; });
    }
  };
  const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", () => { placeInk(); schedule(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeInk);
  update();

  // The chapter menu on small screens.
  if (nav && chapters) {
    const toggle = $(".topnav-toggle", nav);
    const close = () => { chapters.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); };
    toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", String(chapters.classList.toggle("open"))));
    links.forEach((a) => a.addEventListener("click", close));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  // ------------------------------------------------------------------------- content rises into view as it is reached
  if (!reduce && "IntersectionObserver" in window) {
    const items = [];
    const add = (el, delay = 0) => {
      if (!el || el.classList.contains("reveal")) return;
      el.classList.add("reveal");
      if (delay) el.style.setProperty("--d", `${delay}s`);
      items.push(el);
    };
    $$("main .head").forEach((el) => add(el));
    $$("main .lead, main .prose > p, main .prose > h3, main .prose-col > *").forEach((el) => add(el));
    $$("main .figure, main .table-card, main .video-frame, main .bib, main .note").forEach((el) => add(el));
    $$("main .compare, main .tasks").forEach((g) => [...g.children].forEach((c, n) => add(c, n * 0.12)));
    $$("main .split > .clip-card").forEach((el) => add(el, 0.12));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    }), { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    items.forEach((el) => io.observe(el));
  }

  // ------------------------------------------------------------------------------------------- videos further down
  const loops = $$("video.loop");
  const groups = $$(".sync");
  if (reduce || !("IntersectionObserver" in window)) {
    // No autoplay: every clip gets its controls instead.
    [...loops, ...$$("video.sync-v")].forEach((v) => { v.controls = true; });
  } else {
    // Loops load nothing before they are seen (preload="none") and pause when they leave the screen.
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) play(e.target); else e.target.pause();
    }), { threshold: 0.25 });
    loops.forEach((v) => io.observe(v));

    // The two comparison runs start together and restart together once both have ended, so they show the same moment.
    groups.forEach((group) => {
      const vs = $$("video.sync-v", group);
      let visible = false;
      vs.forEach((v) => v.addEventListener("ended", () => {
        if (!vs.every((x) => x.ended)) return;
        vs.forEach((x) => { x.currentTime = 0; });
        if (visible) vs.forEach(play);
      }));
      vs[0].addEventListener("timeupdate", () => {       // keep the second within a few frames of the first
        const [a, b] = vs;
        if (!a.paused && !b.ended && Math.abs(a.currentTime - b.currentTime) > 0.25) b.currentTime = a.currentTime;
      });
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        vs.forEach((v) => (visible ? play(v) : v.pause()));
      }, { threshold: 0.3 }).observe(group);
    });
  }

  $$("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
    const el = document.getElementById(btn.dataset.copy);
    try {
      await navigator.clipboard.writeText(el.innerText);
      btn.textContent = "Copied";
    } catch (err) {
      const r = document.createRange(); r.selectNodeContents(el);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      btn.textContent = "Selected";
    }
    setTimeout(() => { btn.textContent = "Copy"; }, 1600);
  }));
})();
