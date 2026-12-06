// Motion, when its vendored libraries arrived and the visitor does not prefer reduced motion.
// Lenis eases wheel scroll, display headings rise out of a line mask, counts/chart/rules animate
// once on sight, and Fig. 04 transitions the Museu CR7 lockup into the painted mark on the jet.
const root = document.documentElement;
const show = () => root.classList.remove("reveal-pending");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!window.gsap || !window.ScrollTrigger) {
  show();
} else {
  if (reducedMotion) {
    show();
  } else {
    const Lenis = (await import("./vendor/lenis-1.2.3.min.mjs").catch(() => null))?.default;
    gsap.registerPlugin(ScrollTrigger);

    if (Lenis) {
      const lenis = new Lenis();
      const tick = (time) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      // A clicked link to a place on the page is scrolled to by Lenis, to under the topbar. One followed
      // from the keyboard jumps, as the browser does it, so that Tab goes on from where it landed.
      addEventListener("click", (event) => {
        const link = event.target.closest?.('a[href^="#"]');
        const target = link && document.getElementById(link.hash.slice(1));
        const plain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
        if (!target || !plain || event.detail === 0 || !root.classList.contains("lenis")) return;
        event.preventDefault();
        history.pushState(null, "", link.hash);
        lenis.scrollTo(target.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0));
      });
    }

    const SPLIT = { lines: { duration: 0.8, stagger: 0.08 }, words: { duration: 0.6, stagger: 0.06 }, chars: { duration: 0.4, stagger: 0.01 } };
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (!root.classList.contains("reveal-pending")) return;
      show();
      if (window.SplitText) gsap.registerPlugin(SplitText);
      for (const heading of window.SplitText ? document.querySelectorAll('[data-split="heading"]') : []) {
        const type = heading.dataset.splitReveal || "lines";
        SplitText.create(heading, {
          type: type === "lines" ? "lines" : type === "words" ? "lines, words" : "lines, words, chars",
          mask: "lines",
          autoSplit: true,
          aria: /^H\d$/.test(heading.tagName) ? "auto" : "none",
          linesClass: "split-line",
          wordsClass: "split-word",
          charsClass: "split-letter",
          onSplit: (split) => gsap.from(split[type], {
            yPercent: 110,
            duration: SPLIT[type].duration,
            stagger: SPLIT[type].stagger,
            ease: "expo.out",
            scrollTrigger: {
              trigger: heading,
              start: "clamp(top 80%)",
              once: true,
              onRefresh: (self) => self.scroll() >= self.start && self.animation.play(),
            },
          }),
        });
      }

      const sight = new Map();
      const watcher = (options) => new IntersectionObserver((entries, self) => {
        for (const entry of entries) if (entry.isIntersecting) { self.unobserve(entry.target); sight.get(entry.target).play(); }
      }, options);
      const seen = watcher({ rootMargin: "0px 0px -20% 0px" });
      const whole = watcher({ threshold: 1 });
      const onSight = (target, tween, by = seen) => { sight.set(target, tween); by.observe(target); };
      const finish = () => { for (const tween of sight.values()) tween.progress(1); };
      addEventListener("beforeprint", finish);

      for (const figure of document.querySelectorAll("[data-count]")) {
        const printed = figure.textContent, at = { n: 0 };
        figure.innerHTML = `<span aria-hidden="true">0</span><span class="ds-sr">${printed}</span>`;
        onSight(figure, gsap.to(at, {
          n: Number(printed.replace(/,/g, "")), duration: 1.4, ease: "expo.out", paused: true,
          onUpdate: () => { if (figure.childElementCount) figure.firstChild.textContent = Math.round(at.n).toLocaleString("en-US"); },
          onComplete: () => { figure.textContent = printed; },
        }), whole);
      }

      const plot = document.querySelector(".chart__plot");
      const bars = [...plot.children].map((bar, i) => bar.animate({ transform: ["scaleY(0)", "none"] }, { duration: 900, delay: i * 12, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" }));
      for (const bar of bars) bar.pause();
      onSight(plot, { play: () => bars.forEach((bar) => bar.play()), progress: () => bars.forEach((bar) => bar.finish()) });

      for (const head of document.querySelectorAll(".ds-section-head")) {
        head.classList.add("is-drawn");
        onSight(head.querySelector("h2"), gsap.fromTo(head, { "--drawn": "0%" }, { "--drawn": "100%", duration: 1.2, ease: "expo.out", paused: true }));
      }

      const track = document.querySelector(".line__track");
      track.classList.add("is-drawn");
      onSight(track, gsap.timeline({ paused: true, onComplete: () => track.classList.remove("is-drawn") })
        .fromTo(track, { "--drawn": "0%" }, { "--drawn": "100%", duration: 1.4, ease: "expo.out" })
        .from(track.children, { autoAlpha: 0, y: 12, duration: 0.6, ease: "expo.out", stagger: 0.09, clearProps: "all" }, 0.05));
    }));
  }

  // Fig. 04: the museum's lockup, then the same mark on the jet. Under reduced motion it stays on the
  // still until the visitor clicks Play.
  {
    const plate = document.querySelector(".mark__plate");
    const clip = plate.querySelector("video"), cover = plate.querySelector(".mark__lockup"), svg = cover.firstElementChild, art = svg.firstElementChild;
    const word = plate.querySelector(".mark__museu"), letters = [...word.children];
    const button = plate.querySelector(".mark__play");
    const signed = svg.getAttribute("viewBox");
    let inView = false, playing = !reducedMotion, phase = "lockup", live = !reducedMotion, wasLive = live;
    const run = () => {
      const on = live && inView && playing && clip.readyState >= 2;
      if (phase === "lockup") intro.paused(!on);
      else if (phase === "landed") outro.paused(!on);
      else if (on) clip.play().catch((no) => { if (no.name === "NotAllowedError") still(); });
      else clip.pause();
    };
    const intro = gsap.timeline({ paused: true, onComplete: () => { phase = "flight"; run(); } })
      .to(letters, { strokeDashoffset: (i, letter) => letter.getTotalLength(), duration: 0.45, ease: "expo.in", stagger: { each: 0.07, from: "end" } }, 1.5)
      .set(word, { autoAlpha: 0 })
      .to(cover, { "--cut": 1, duration: 1.1, ease: "expo.inOut" }, "+=0.4");
    const outro = gsap.timeline({ paused: true, onComplete: () => { clip.currentTime = 0; phase = "lockup"; intro.pause(0); run(); } })
      .set(cover, { "--cut": 0, autoAlpha: 0 }, 2.4)
      .set(word, { autoAlpha: 1 }, 2.4)
      .set(letters, { strokeDashoffset: 0 }, 2.4)
      .to(cover, { autoAlpha: 1, duration: 0.7, ease: "expo.out" }, 2.4);
    const loadClip = () => { if (clip.preload === "none") { clip.preload = "auto"; clip.load(); } };
    const near = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && playing) loadClip();
      inView = entry.intersectionRatio >= 0.5;
      run();
    }, { threshold: [0, 0.5] });
    const dress = (on) => {
      plate.classList.toggle("is-live", on);
      svg.setAttribute("viewBox", on ? `0 0 ${clip.width} ${clip.height}` : signed);
      if (on) art.setAttribute("transform", clip.dataset.markFit);
      else art.removeAttribute("transform");
    };
    const rest = () => { wasLive = live; live = false; run(); dress(false); };
    const back = () => { if (!wasLive) return; live = true; dress(true); run(); };
    const still = () => {
      removeEventListener("afterprint", back);
      near.disconnect();
      rest();
      intro.kill();
      outro.kill();
      gsap.set([cover, word, ...letters], { clearProps: "all" });
      button.hidden = true;
    };
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    dress(live);
    for (const letter of letters) letter.style.strokeDasharray = letter.getTotalLength();
    for (const ready of ["loadeddata", "seeked"]) clip.addEventListener(ready, run);
    clip.addEventListener("ended", () => { phase = "landed"; outro.pause(0); run(); });
    for (const failing of [clip, clip.lastElementChild]) failing.addEventListener("error", still);
    button.textContent = playing ? "Pause" : "Play";
    button.hidden = false;
    button.addEventListener("click", () => {
      playing = !playing;
      if (playing && !live) { live = true; dress(true); loadClip(); }
      button.textContent = playing ? "Pause" : "Play";
      run();
    });
    near.observe(plate.firstElementChild);
    addEventListener("beforeprint", rest);
    addEventListener("afterprint", back);
  }
}
