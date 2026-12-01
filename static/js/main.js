// ActiveMoMa project page: start videos when they come into view, keep the two comparison runs in step, copy the BibTeX.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const play = (v) => { const p = v.play(); if (p) p.catch(() => {}); };

  // The title section's background clip is decorative: stopped when the reader asks for reduced motion.
  const hero = document.querySelector(".hero-bg");
  if (hero && reduce) { hero.removeAttribute("autoplay"); hero.pause(); }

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
