// Transform for capture-scroll.mjs (--transform): the Flow Party page has two looping <video>s,
// which run on real time and so cannot follow the capture's virtual clock. This appends a few
// lines to the site's own script that keep every video paused on its poster: a held state.
// The archive's snapshot also lacks a few images; an <img> that failed to load is hidden, so the
// browser's broken-image mark and alt text are not filmed.
const HOLD = `
;(() => {
  if (window.__fpHold) return;
  window.__fpHold = true;
  const hold = () => document.querySelectorAll("video").forEach((v) => { v.autoplay = false; if (!v.paused) v.pause(); });
  const missing = () => document.querySelectorAll("img").forEach((i) => { if (i.complete && i.naturalWidth === 0) i.style.visibility = "hidden"; });
  setInterval(() => { hold(); missing(); }, 50);
})();
`;
export default (url, body) => (url.includes("flow-party-on-demand") ? body + HOLD : body);
