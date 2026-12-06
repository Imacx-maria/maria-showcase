// Core page interactions: showcase film playback, Email Ops live scheme, grid overlay, section nav.
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// The film plays, muted, while half of it shows under the topbar (unless reduced motion is preferred).
// A ?t=<seconds> query parameter (used by VideoObject Clip key moments) seeks the player to that chapter.
const film = document.querySelector(".film video");
if (film) {
  const rawT = new URLSearchParams(location.search).get("t");
  const startSec = rawT !== null && rawT !== "" ? Number(rawT) : NaN;
  if (Number.isFinite(startSec) && startSec > 0) {
    const seek = () => {
      film.currentTime = Number.isFinite(film.duration) ? Math.min(startSec, film.duration) : startSec;
    };
    film.preload = "metadata";
    if (film.readyState >= 1) seek();
    else film.addEventListener("loadedmetadata", seek, { once: true });
  }
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && film.preload === "none") {
      film.preload = "metadata";
    }
    if (reducedMotion) return;
    if (entry.intersectionRatio < 0.5) film.pause();
    else film.play().catch(() => {});
  }, { rootMargin: "-48px 0px 0px 0px", threshold: [0, 0.5] }).observe(film);
}

// The scheme plays one round of Email Ops, a step at a time, while any of its figure shows under the
// topbar: the drawing, or the list of steps after it. A step can be picked by hand, which stops it.
(() => {
  const fig = document.getElementById("scheme");
  if (!fig) return;
  const drawings = [...fig.querySelectorAll("svg")];
  const parts = [...fig.querySelectorAll("[data-id]")];
  const steps = [...fig.querySelectorAll(".scheme__step")];
  const count = fig.querySelector(".scheme__count");
  const play = fig.querySelector(".scheme__play");
  // What each step lights, and the edges the red square travels.
  const ROUND = [
    { on: ["mailbox"], route: [] },
    { on: ["mailbox", "in", "read"], route: ["in", "in", "in"] },
    { on: ["read", "read-rebuild", "rebuild", "app", "appv2"], route: ["read-rebuild", "app"] },
    { on: ["rebuild", "rebuild-propose", "propose", "propose-grok", "grok", "grok-maria", "maria"], route: ["rebuild-propose", "propose-grok", "grok-maria"] },
    { on: ["maria", "maria-grok", "grok", "grok-propose", "propose", "propose-ticket", "ticket"], route: ["maria-grok", "grok-propose", "propose-ticket"] },
    { on: ["ticket", "ticket-mail", "mailbox"], route: ["ticket-mail"], min: 1500 },
    { on: ["ticket", "ticket-quote", "quote", "quote-desk", "desk"], route: ["ticket-quote", "quote-desk"] },
  ];
  const MIN = 1350, HOLD = 750, SPEED = 0.5;
  const pad = (n) => String(n).padStart(2, "0");
  let step = 1, playing = !reducedMotion, visible = false, timer = 0, raf = 0;

  const now = fig.querySelector(".scheme__plate").appendChild(document.createElement("div"));
  now.className = "scheme__now";
  now.setAttribute("aria-hidden", "true");
  for (const item of steps) now.appendChild(document.createElement("p")).innerHTML = `${item.firstElementChild.innerHTML}<span>${item.lastElementChild.innerHTML}</span>`;

  function halt() {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    fig.classList.remove("is-moving");
    for (const svg of drawings) svg.querySelector(".sc-token").setAttribute("visibility", "hidden");
  }
  function travel(route, min, done) {
    const svg = drawings.find((drawing) => drawing.getClientRects().length);
    if (!svg) { done(); return; }
    const token = svg.querySelector(".sc-token");
    const legs = route.map((id) => { const path = svg.querySelector(`[data-edge="${id}"]`); return { path, length: path.getTotalLength() }; });
    const times = legs.map((leg) => Math.max(240, leg.length / SPEED));
    const total = times.reduce((a, b) => a + b, 0);
    const start = performance.now();
    const frame = (ts) => {
      const t = Math.max(0, ts - start);
      if (t < total) {
        let before = 0, i = 0;
        while (i < times.length - 1 && t > before + times[i]) before += times[i++];
        const k = Math.min(1, (t - before) / times[i]);
        const eased = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        const at = legs[i].path.getPointAtLength(eased * legs[i].length);
        token.setAttribute("transform", `translate(${at.x} ${at.y})`);
        token.setAttribute("visibility", "visible");
      } else token.setAttribute("visibility", "hidden");
      if (t < Math.max(total, min)) raf = requestAnimationFrame(frame);
      else done();
    };
    raf = requestAnimationFrame(frame);
  }
  function show(n, advance) {
    halt();
    step = n;
    const { on, route, min = MIN } = ROUND[n - 1];
    fig.dataset.step = n;
    for (const part of parts) part.classList.toggle("is-on", on.includes(part.dataset.id));
    steps.forEach((item, i) => {
      item.classList.toggle("is-on", i === n - 1);
      if (i === n - 1) item.firstElementChild.setAttribute("aria-current", "step");
      else item.firstElementChild.removeAttribute("aria-current");
    });
    [...now.children].forEach((line, i) => line.classList.toggle("is-on", i === n - 1));
    count.textContent = `${pad(n)} / ${pad(steps.length)}`;
    if (!advance || !playing || !visible) return;
    const next = () => { timer = setTimeout(() => show(n % steps.length + 1, true), HOLD); };
    void fig.offsetWidth;
    fig.classList.add("is-moving");
    travel(route, min, next);
  }
  function setPlaying(on) {
    playing = on;
    play.textContent = on ? "Pause" : "Play";
    if (on) show(step, true);
    else halt();
  }

  fig.classList.add("is-live");
  fig.querySelector(".scheme__ctl").hidden = false;
  play.addEventListener("click", () => setPlaying(!playing));
  steps.forEach((item, i) => item.firstElementChild.addEventListener("click", () => { setPlaying(false); show(i + 1, false); }));
  document.addEventListener("visibilitychange", () => (document.hidden ? halt() : show(step, true)));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) show(step, true);
    else halt();
  }, { rootMargin: "-48px 0px 0px 0px" }).observe(fig);
  play.textContent = playing ? "Pause" : "Play";
  show(1, false);
})();

// The grid the page is set on, shown on request.
const overlay = document.querySelector(".ds-grid-overlay");
const toggle = document.querySelector("[data-grid]");
if (overlay && toggle) {
  toggle.addEventListener("click", () => {
    const on = overlay.hidden;
    overlay.hidden = !on;
    toggle.setAttribute("aria-pressed", String(on));
    toggle.lastElementChild.textContent = on ? "On" : "Off";
  });
}

// The topbar marks the section being read.
const links = [...document.querySelectorAll(".ds-topbar nav a")];
const inView = new Set();
const watch = new IntersectionObserver((entries) => {
  for (const entry of entries) inView[entry.isIntersecting ? "add" : "delete"](entry.target.id);
  const current = links.findLast((link) => inView.has(link.hash.slice(1)));
  for (const link of links) {
    if (link === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}, { rootMargin: "-48px 0px -55% 0px" });
for (const section of document.querySelectorAll("main section[id]")) watch.observe(section);
