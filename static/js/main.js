// ActiveMoMa project page: chapter navigation, start videos when they come into view, keep the two comparison runs in
// step, copy the BibTeX.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const play = (v) => { const p = v.play(); if (p) p.catch(() => {}); };

  // The title section's background clip is decorative: stopped when the reader asks for reduced motion.
  const hero = document.querySelector(".hero-bg");
  if (hero && reduce) { hero.removeAttribute("autoplay"); hero.pause(); }

  // The clip plays only while the title section is in view.
  if (hero && !reduce && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? play(hero) : hero.pause())).observe(hero);
  }

  // The call log beside the clip: each call of the run appears when the clip shows its report. The clip's first 0.8 s
  // fade in from its last moment, so the log starts at the end of the run as well.
  const log = document.querySelector(".hero-log");
  if (log && hero) {
    const items = [...log.querySelectorAll("li")];
    const at = items.map((li) => parseFloat(li.dataset.t));
    let last = -1;
    const show = (t) => {
      let i = 0;
      while (i + 1 < items.length && at[i + 1] <= t) i += 1;
      if (i === last) return;
      last = i;
      items.forEach((li, j) => {
        const age = i - j;
        li.classList.toggle("on", age >= 0 && age < 3);
        if (age >= 0 && age < 3) li.dataset.age = String(age); else delete li.dataset.age;
      });
    };
    const sync = () => show(hero.currentTime < 0.4 ? Infinity : hero.currentTime);
    log.classList.add("js");
    sync();
    hero.addEventListener("timeupdate", sync);
    hero.addEventListener("seeked", sync);
  }

  // Chapter navigation: light once the title section is passed, the chapter in view marked, a menu on small screens.
  const nav = document.getElementById("topnav");
  if (nav) {
    const links = [...nav.querySelectorAll(".chapter")];
    const panel = document.getElementById("topnav-links");
    const toggle = nav.querySelector(".topnav-toggle");
    const sections = [...document.querySelectorAll("section[data-chapter]")];
    const top = document.querySelector(".hero");
    let pending = false;
    const update = () => {
      pending = false;
      nav.classList.toggle("scrolled", window.scrollY > (top ? top.offsetHeight - nav.offsetHeight - 8 : 40));
      const line = window.innerHeight * 0.35;
      let current = null;
      sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s.dataset.chapter; });
      links.forEach((a) => {
        const on = a.dataset.chapter === current;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
    };
    const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    const close = () => { panel.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); };
    toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", String(panel.classList.toggle("open"))));
    links.forEach((a) => a.addEventListener("click", close));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  const loops = [...document.querySelectorAll("video.loop")];
  const groups = [...document.querySelectorAll(".sync")];
  if (reduce || !("IntersectionObserver" in window)) {
    // No autoplay: every clip gets its controls instead.
    [...loops, ...document.querySelectorAll("video.sync-v")].forEach((v) => { v.controls = true; });
  } else {
    // Loops load nothing before they are seen (preload="none") and pause when they leave the screen.
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) play(e.target); else e.target.pause();
    }), { threshold: 0.25 });
    loops.forEach((v) => io.observe(v));

    // The two comparison runs start together and restart together once both have ended, so they show the same moment.
    groups.forEach((group) => {
      const vs = [...group.querySelectorAll("video.sync-v")];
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

  document.querySelectorAll("[data-copy]").forEach((btn) => btn.addEventListener("click", async () => {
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
