#!/usr/bin/env bash
# Footage of the IMACX site: three takes of the live site in real time, the site's own intro film,
# and the chapter's two takes: `car`, the car's stage as a function of scroll position, and `page`,
# the page from the printed car to the production matrix, one frame per frame of the film.
# Output is not versioned (video/public/captures/); run this once before rendering a clip that uses it.
# The chapter (src/clips/ImacxSite.tsx) uses only `car` and `page`, and src/clips/imacx-site/car.json
# and page.json, which this script also writes. ONLY=car or ONLY=page films just that take (`page`
# needs `car` to have run: it starts on the picture `car` ends on); ONLY=page-data writes page.json
# again from the takes on disk.
# Usage: [ONLY=car|page|page-data] bash scripts/capture-imacx-site.sh [path to the imacx-homepage repo]
set -euo pipefail
cd "$(dirname "$0")/.."
# www.imacx.pt is the production domain of the same Vercel project (same bytes as imacx-homepage.vercel.app)
url="https://www.imacx.pt/en/"
site="${1:-D:/Projects/Imacx/imacx-homepage}"
dest="public/captures/imacx-site"
mkdir -p "$dest"
work="work/imacx-site"
mkdir -p "$work" src/clips/imacx-site
if [ -z "${ONLY:-}" ]; then
  cp "$site/assets/intro/intro-1080.mp4" "$dest/intro.mp4"
  mkdir -p "$dest/intro"
  ffmpeg -loglevel error -y -i "$dest/intro.mp4" -q:v 2 -start_number 0 "$dest/intro/f%05d.jpg"
  take() { # name, then the capture-scroll arguments
    local name="$1"; shift
    node scripts/capture-scroll.mjs --url "$url" --out "work/takes/$name" --fps 60 "$@"
    mkdir -p "$dest/$name"
    ffmpeg -loglevel error -y -start_number 0 -i "work/takes/$name/f%05d.png" -q:v 2 -start_number 0 "$dest/$name/f%05d.jpg"
  }
  take hero      --from 0    --to 760  --seconds 2.4 --ease inout  --settle 2.5 --hold 0.4
  take f1        --from 1500 --to 5650 --seconds 5   --ease linear --settle 1.5 --hold 1.0
  take statement --from 5700 --to 7150 --seconds 2.6 --ease inout  --settle 1.5 --hold 0.4
fi

# ---- car: one frame per scroll position, with the page at rest
# The site scrubs the car's timeline 0.25 s behind the scroll, so a real-time take lags its own
# scroll position. This take scrolls to each position and steps the page's clock until the timeline
# has caught up; the count the clip prints then matches the picture. It runs from the top of the
# car's section to just before the site hands the car over to drag-to-rotate (4,610 px).
if [ -z "${ONLY:-}" ] || [ "$ONLY" = car ]; then
cat > "$work/film-car.mjs" <<'FILM'
// Film the car's assembly as a function of scroll position, not of time.
// For each frame the page is scrolled to its position and the virtual clock is stepped until the
// site's scrubbed timeline (scrub 0.25 s) has caught up, so frame i shows exactly what the page
// shows at rest at scroll y(i). Writes PNGs at device scale 1.4 and a manifest of what was read
// from the page (section start and end, timeline length, the timeline time behind every frame).
//   node film-car.mjs <out dir> <manifest.json> <frames> <last scroll y> <url>
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
const [out, manifestPath, framesArg, lastArg, url] = process.argv.slice(2);
const frames = Number(framesArg);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1.4, locale: "en-US" });
const page = await context.newPage();
await page.addInitScript(() => {
  const real = { raf: window.requestAnimationFrame.bind(window), now: performance.now.bind(performance), date: Date.now };
  let on = false, now = 0, epoch = 0, seq = 0;
  const queue = new Map();
  window.__clock = {
    enable() { now = real.now(); epoch = real.date() - now; on = true; },
    step(ms) { now += ms; const run = [...queue.values()]; queue.clear(); for (const cb of run) { try { cb(now); } catch (err) { console.error(err); } } },
  };
  performance.now = () => (on ? now : real.now());
  Date.now = () => (on ? Math.round(epoch + now) : real.date());
  window.requestAnimationFrame = (cb) => { if (!on) return real.raf(cb); queue.set(++seq, cb); return 1e9 + seq; };
  const cancel = window.cancelAnimationFrame.bind(window);
  window.cancelAnimationFrame = (id) => (id > 1e9 ? queue.delete(id - 1e9) : cancel(id));
});
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const skip = page.getByRole("button", { name: /skip|saltar/i });
if (await skip.count()) await skip.first().click().catch(() => {});
await page.waitForTimeout(2500);
const scrollTo = (y) => page.evaluate((v) => window.__imxLenis.scrollTo(v, { immediate: true, force: true }), y);
const read = () => page.evaluate(() => {
  const ix = document.querySelector("#impossivel");
  const st = ScrollTrigger.getAll().find((s) => s.trigger === ix && s.animation && s.animation.getChildren);
  return { start: st.start, end: st.end, duration: st.animation.duration(), time: st.animation.time(), y: window.scrollY };
});
const first = (await read()).start;
const last = Number(lastArg);
// let the printed car (three.js, loaded when the section arrives) load on the real clock, then go back to the start
await scrollTo(last - 20);
await page.waitForTimeout(8000);
await page.screenshot({ path: `${out}/../car-loaded-check.png` });
await scrollTo(first);
await page.waitForTimeout(1500);
await page.evaluate(() => window.__clock.enable());
await page.waitForTimeout(200);
const settle = async () => { for (let i = 0; i < 10; i++) await page.evaluate(() => window.__clock.step(50)); };
for (let i = 0; i < 6; i++) await settle();
const rows = [];
const started = Date.now();
for (let f = 0; f < frames; f++) {
  const y = Math.round(first + ((last - first) * f) / (frames - 1));
  await scrollTo(y);
  await settle();
  const r = await read();
  rows.push({ y: r.y, time: Number(r.time.toFixed(4)) });
  await page.screenshot({ path: `${out}/f${String(f).padStart(5, "0")}.png` });
  if (f === 0) console.log(JSON.stringify(r));
}
const info = await read();
writeFileSync(manifestPath, JSON.stringify({ url, read: new Date().toISOString().slice(0, 10), sectionStart: info.start, sectionEnd: info.end, timelineSeconds: info.duration, firstY: first, lastY: last, frames, rows }));
console.log(`frames ${frames}, ${((Date.now() - started) / frames).toFixed(0)} ms per frame; last ${JSON.stringify(rows.at(-1))}`);
await browser.close();
FILM
cat > "$work/car-data.py" <<'DATA'
# Facts for the IMACX site chapter, read from the site's repo and from the take's manifest.
#   python car-data.py <imacx-homepage repo> <take manifest.json> <out json>
import collections, json, re, subprocess, sys
site, manifest_path, out = sys.argv[1:4]
choreo = json.load(open(f"{site}/assets/f1/choreo.json", encoding="utf-8"))
take = json.load(open(manifest_path, encoding="utf-8"))
page = open(f"{site}/dist/en/index.html", encoding="utf-8").read()
git = lambda *a: subprocess.run(["git", "-C", site, *a], capture_output=True, text=True, check=True).stdout.strip()

# every part stops moving at the start of its flash; parts that seat together share a tick
seats = collections.Counter(round(f["t0"], 4) for f in choreo["flash"])
assert len(choreo["parts"]) == sum(seats.values())
# index.html: the timeline runs the 14 s choreography from 1.3 s, over 10 x --dur-xl (1.1 s) of timeline
assert "const P0 = 1.3 / 14" in page and "CAR = M.s.xl * 10" in page and "--dur-xl:1100ms" in page
# the take must show the page at rest: the timeline time read behind each frame equals the scroll fraction
span = take["sectionEnd"] - take["sectionStart"]
worst = max(abs(r["time"] - (r["y"] - take["sectionStart"]) / span * take["timelineSeconds"]) for r in take["rows"])
assert worst < 0.002, worst
statement = re.search(r'<p class="ix-payoff"[^>]*>([^<]+)</p>', page).group(1)
json.dump({
    "source": "generated by scripts/capture-imacx-site.sh; do not edit",
    "read": take["read"],
    "parts": len(choreo["parts"]),
    "seats": [[t, n] for t, n in sorted(seats.items())],
    "order": [[f["id"], round(f["t0"], 4)] for f in sorted(choreo["flash"], key=lambda f: f["t0"])],
    "assembledAt": choreo["header"]["assembledAt"],
    "choreoStart": 1.3,
    "choreoPerTimelineSecond": 14 / 11,
    "sectionStart": take["sectionStart"],
    "sectionEnd": take["sectionEnd"],
    "timelineSeconds": take["timelineSeconds"],
    "take": {"frames": take["frames"], "firstY": take["firstY"], "lastY": take["lastY"]},
    "statement": statement,
    "commits": int(git("rev-list", "--count", "HEAD")),
    "firstCommit": git("log", "--reverse", "--format=%ad", "--date=short").splitlines()[0],
}, open(out, "w", encoding="utf-8"), indent=1)
print(f"car.json: {len(choreo['parts'])} parts, {len(seats)} ticks, worst timeline error {worst:.4f} s")
DATA
node "$work/film-car.mjs" "$work/takes/car" "$work/car-take.json" 431 4600 "$url"
# cut to the plate's own size, 1402 x 763, at 0.9 of the page (filmed at device scale 1.4) and centred
# on the assembled car, so the clip shows the frames pixel for pixel
mkdir -p "$dest/car"
ffmpeg -loglevel error -y -start_number 0 -i "$work/takes/car/f%05d.png" -vf "crop=2181:1187:153:203,scale=1402:763:flags=lanczos" -q:v 2 -start_number 0 "$dest/car/f%05d.jpg"
python "$work/car-data.py" "$site" "$work/car-take.json" src/clips/imacx-site/car.json
fi
[ "${ONLY:-}" = car ] && exit 0

# ---- page: the site after the car, one take on a virtual clock (scripts/capture-imacx-site-page.mjs)
# It starts at the moment of the car's timeline the car take ends on, in a browser window shaped
# like the plate it is shown in. page-data.py then measures how the first frame must be laid over
# the plate for the car in it to coincide with the car take's last frame, so the clip can pass from
# one take to the other inside a move, and adds a Lighthouse run of the live page (desktop preset;
# the report is kept in work/: remove it to measure again).
cat > "$work/page-data.py" <<'DATA'
# The page take's data for the IMACX site chapter.
#   python page-data.py <take manifest.json> <car take's last jpg> <page take's first jpg> <lighthouse.json> <out json>
import json, sys
import numpy as np
from PIL import Image
manifest_path, plate_jpg, page_jpg, lighthouse_path, out = sys.argv[1:6]
take = json.load(open(manifest_path, encoding="utf-8"))
assert abs(take["firstTime"] - take["matchTime"]) < 0.01, (take["firstTime"], take["matchTime"])

# How wide, and from which corner of the plate, the page take's first frame must be shown for the car
# in it to coincide with the car in the plate: the scale and offset at which the two pictures' edges
# correlate best, searched coarse to fine.
plate, shot = Image.open(plate_jpg), Image.open(page_jpg)
def edges(img):
    gy, gx = np.gradient(np.asarray(img.convert("L")).astype(float))
    return np.hypot(gx, gy)
def best(scales, shrink):
    a = edges(plate.resize((plate.width // shrink, plate.height // shrink), Image.LANCZOS))
    found = None
    for s in scales:
        w, h = round(shot.width * s / shrink), round(shot.height * s / shrink)
        b = edges(shot.resize((w, h), Image.LANCZOS))
        b[: int(h * 0.1)] = 0  # the site's header, which the plate does not show
        shape = (a.shape[0] + h, a.shape[1] + w)
        corr = np.fft.irfft2(np.fft.rfft2(a, shape) * np.conj(np.fft.rfft2(b, shape)), shape)
        at = np.unravel_index(np.argmax(corr), corr.shape)
        dy, dx = [int(v - n if v > n // 2 else v) for v, n in zip(at, shape)]
        score = float(corr[at] / (np.linalg.norm(a) * np.linalg.norm(b)))
        if found is None or score > found[0]:
            found = (score, float(s), dx * shrink, dy * shrink)
    return found
score, s, dx, dy = best(np.linspace(0.6, 1.4, 81), 4)
score, s, dx, dy = best(np.linspace(s - 0.012, s + 0.012, 25), 2)
score, s, dx, dy = best(np.linspace(s - 0.0015, s + 0.0015, 7), 1)
assert score > 0.8, score
match = {"w": round(shot.width * s, 2), "x": dx, "y": dy}

report = json.load(open(lighthouse_path, encoding="utf-8"))
points = lambda key: round(report["categories"][key]["score"] * 100)
take.pop("firstTime")
take["match"] = match
take["lighthouse"] = {"url": report["finalDisplayedUrl"], "read": report["fetchTime"][:10], "performance": points("performance"), "accessibility": points("accessibility"), "bestPractices": points("best-practices"), "seo": points("seo")}
json.dump(take, open(out, "w", encoding="utf-8"), indent=1)
print(f"page.json: {take['frames']} frames, page {take['pageHeight']} px, match {match} (correlation {score:.3f}), lighthouse {take['lighthouse']}")
DATA
if [ "${ONLY:-}" != page-data ]; then
  match="$(python -c "import json; c = json.load(open('src/clips/imacx-site/car.json')); print(round((c['take']['lastY'] - c['sectionStart']) / (c['sectionEnd'] - c['sectionStart']) * c['timelineSeconds'], 4))")"
  mkdir -p "$dest/page"
  find "$dest/page" -name "f*.jpg" -delete
  node scripts/capture-imacx-site-page.mjs --url "$url" --out "$dest/page" --data "$work/page-take.json" --match "$match"
fi
if [ ! -f "$work/lh/desktop.json" ]; then
  mkdir -p "$work/lh"
  npx --yes lighthouse "$url" --preset=desktop --output=json --output-path="$work/lh/desktop.json" --chrome-flags="--headless=new" --quiet
fi
python "$work/page-data.py" "$work/page-take.json" "$dest/car/f00430.jpg" "$dest/page/f00000.jpg" "$work/lh/desktop.json" src/clips/imacx-site/page.json
