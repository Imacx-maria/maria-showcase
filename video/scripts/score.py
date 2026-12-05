#!/usr/bin/env python
"""The film's score, written in code on the film's own grid.

100 bpm, one chord every two bars (Am7, Fmaj7, Cmaj7, Gadd9), arranged from src/film/cut.json:
each chapter has an energy from 0 to 3, a short riser before it and a low hit on its first beat.
A chapter may also name one beat inside it ("hit") where the picture cuts: the score builds to
that beat, lands on it, and comes home to C major after it.
It may also name a beat where something lands ("land"): a kick, a clap, the home chord again.
Every sound is synthesised here (sines, additive saws, filtered noise), so there is no sample
and no third-party audio to license. The same seed gives the same file.

Usage: python scripts/score.py            -> public/audio/score.wav
"""
import json
import pathlib
import re
import subprocess

import numpy as np
from scipy import signal
from scipy.io import wavfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000
BEAT = 60 / 100
BAR = 4 * BEAT
S16 = BEAT / 4
rng = np.random.default_rng(7)

cut = json.loads((ROOT / "src/film/cut.json").read_text(encoding="utf-8"))
BARS = sum(p["bars"] for p in cut)
N = int(round(BARS * BAR * SR))


def hz(note):
    """MIDI note number to frequency."""
    return 440.0 * 2 ** ((note - 69) / 12)


# chord per two bars: the pad's notes and the bass root (MIDI)
CHORDS = [
    {"pad": [57, 60, 64, 67], "root": 33},  # Am7
    {"pad": [53, 57, 60, 64], "root": 29},  # Fmaj7
    {"pad": [55, 60, 64, 71], "root": 36},  # Cmaj7 over G
    {"pad": [55, 59, 62, 69], "root": 31},  # Gadd9
]


def bus():
    return np.zeros((N, 2))


def add(buf, at, sig, gain=1.0, pan=0.0):
    """Mix a mono signal into a stereo bus at `at` seconds; pan from -1 to 1, equal power."""
    i = int(round(at * SR))
    if i >= N or i < 0:
        return
    sig = sig[: N - i]
    a = (pan + 1) * np.pi / 4
    buf[i : i + len(sig), 0] += sig * gain * np.cos(a)
    buf[i : i + len(sig), 1] += sig * gain * np.sin(a)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def filt(x, kind, freq, order=2):
    sos = signal.butter(order, freq, kind, fs=SR, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def fade(x, attack=0.004, release=0.02):
    env = np.ones(len(x))
    a, r = int(attack * SR), int(release * SR)
    if a:
        env[:a] = np.linspace(0, 1, a)
    if r:
        env[-r:] *= np.linspace(1, 0, r)
    return x * env


def saw(freq, t, top=3200.0):
    """Band-limited saw: harmonics up to `top` Hz."""
    out = np.zeros(len(t))
    for k in range(1, max(2, int(top / freq)) + 1):
        out += np.sin(2 * np.pi * k * freq * t) / k
    return out * 0.6


# ---- voices
def kick():
    t = tt(0.42)
    f = 46 + 95 * np.exp(-t / 0.032)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.15)
    click = filt(rng.standard_normal(len(t)), "low", 3500) * np.exp(-t / 0.003) * 0.25
    return fade(np.tanh(1.6 * body) + click, 0.0005, 0.03)


def hat(decay=0.028):
    t = tt(0.12)
    return filt(rng.standard_normal(len(t)), "high", 8500, 4) * np.exp(-t / decay)


def clap():
    t = tt(0.32)
    env = sum(np.where(t >= d, np.exp(-(t - d) / 0.008), 0) for d in (0.0, 0.011, 0.023)) * 0.5
    env = env + np.where(t >= 0.03, np.exp(-(t - 0.03) / 0.09), 0)
    return filt(rng.standard_normal(len(t)), "band", [900, 4200]) * env * 0.5


def rim():
    t = tt(0.06)
    return (np.sin(2 * np.pi * 1700 * t) + 0.4 * np.sin(2 * np.pi * 2900 * t)) * np.exp(-t / 0.012)


def bass(note, dur):
    t = tt(dur)
    f = hz(note)
    # the octave and the twelfth carry the note on speakers that cannot play the root
    x = 0.8 * np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * 2 * f * t) + 0.35 * np.sin(2 * np.pi * 3 * f * t) + 0.15 * np.sin(2 * np.pi * 4 * f * t)
    return fade(np.tanh(1.2 * x) * 0.8, 0.006, 0.04)


def pluck(note, dur=0.5, bright=1.0):
    """A plucked tone: every harmonic dies faster than the one below it."""
    t = tt(dur)
    f = hz(note)
    out = np.zeros(len(t))
    for k in range(1, int(min(20, 7000 / f)) + 1):
        out += np.sin(2 * np.pi * k * f * t) * np.exp(-t * (5 + 4 * k / bright)) / k
    return fade(out, 0.002, 0.03)


def pad(notes, dur, cutoff):
    """Three slightly detuned saws per note, low-passed, slow in and slow out; returns stereo."""
    t = tt(dur)
    left = np.zeros(len(t))
    right = np.zeros(len(t))
    for n in notes:
        f = hz(n)
        left += saw(f * 2 ** (-7 / 1200), t, cutoff * 2) + 0.5 * saw(f, t, cutoff * 2)
        right += saw(f * 2 ** (7 / 1200), t, cutoff * 2) + 0.5 * saw(f, t, cutoff * 2)
    x = filt(np.stack([left, right], axis=1), "low", cutoff, 2)
    env = np.ones(len(t))
    a, r = int(0.7 * SR), int(1.1 * SR)
    env[:a] = np.linspace(0, 1, a) ** 2
    env[-r:] *= np.linspace(1, 0, r) ** 2
    return x * env[:, None] / len(notes)


def riser(dur):
    """Noise that opens upward and swells; stops dead on the bar."""
    t = tt(dur)
    x = rng.standard_normal(len(t))
    out = np.zeros(len(t))
    steps = 24
    for s in range(steps):
        lo = 500 * (9000 / 500) ** (s / steps)
        seg = slice(int(s * len(t) / steps), int((s + 1) * len(t) / steps))
        out[seg] = filt(x, "band", [lo, lo * 1.8])[seg]
    return fade(out * (t / dur) ** 2.2, 0.01, 0.006)


def hit():
    """The first beat of a chapter: a low drop and a breath of noise."""
    t = tt(1.4)
    f = 34 + 60 * np.exp(-t / 0.09)
    low = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.42)
    air = filt(rng.standard_normal(len(t)), "low", 1800) * np.exp(-t / 0.2) * 0.2
    return fade(np.tanh(1.4 * low) + air, 0.001, 0.1)


# ---- the arrangement
kicks, basses, hats, claps, pads, plucks, fx = bus(), bus(), bus(), bus(), bus(), bus(), bus()
kick_times = []
KICK, HAT, CLAP, RIM, HIT = kick(), hat(), clap(), rim(), hit()
OPEN_HAT = hat(0.09)
ARP = [0, 2, 1, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 1, 3]
HOME = CHORDS[2]

bar0 = 0
for index, part in enumerate(cut):
    energy = part["energy"]
    start = bar0 * BAR
    last_part = index == len(cut) - 1
    if index > 0:
        add(fx, start - BEAT, riser(BEAT), 0.5)
        add(fx, start, HIT, 0.9)
    # a cut inside the chapter: four beats of riser, the hit, and the home chord struck whole
    hit_t = start + part["hit"] * BEAT if "hit" in part else None
    if hit_t is not None:
        add(fx, hit_t - 4 * BEAT, riser(4 * BEAT), 0.55)
        add(fx, hit_t, HIT, 1.0)
        add(kicks, hit_t, KICK)
        kick_times.append(hit_t)
        for k, n in enumerate(HOME["pad"]):
            add(plucks, hit_t, pluck(n + 12, 1.8, 1.5), 0.7, (-0.5, -0.2, 0.2, 0.5)[k])
        add(basses, hit_t, bass(HOME["root"], BEAT * 0.96), 0.7)
        x = pad(HOME["pad"], start + part["bars"] * BAR - hit_t + 0.5, 1700)
        i = int(round(hit_t * SR))
        x = x[: N - i]
        pads[i : i + len(x)] += x
    # something lands inside the chapter ("land"): a kick, a clap, the home chord struck again an octave up
    if "land" in part:
        land_t = start + part["land"] * BEAT
        add(kicks, land_t, KICK)
        kick_times.append(land_t)
        add(claps, land_t, CLAP, 0.8)
        for k, n in enumerate(HOME["pad"]):
            add(plucks, land_t, pluck(n + 24, 1.6, 1.6), 0.5, (-0.5, -0.2, 0.2, 0.5)[k])
    for b in range(part["bars"]):
        bar = bar0 + b
        t0 = bar * BAR
        chord = CHORDS[(bar // 2) % 4]
        last_bar = b == part["bars"] - 1
        # the pad: one chord per two bars, or what is left of them
        after = hit_t is not None and t0 >= hit_t  # the home chord is already ringing
        if (bar % 2 == 0 or b == 0) and not after:
            bars_left = min(2 - bar % 2, part["bars"] - b)
            cutoff = [900, 1200, 1700, 2300][energy]
            x = pad(chord["pad"], bars_left * BAR + 0.9, cutoff)
            i = int(round(t0 * SR))
            x = x[: N - i]
            pads[i : i + len(x)] += x
        for step in range(16):
            t = t0 + step * S16
            beat, sub = divmod(step, 4)
            # the last beat of a chapter is left open, so the cut can breathe
            gap = last_bar and beat == 3 and not last_part
            home = hit_t is not None and t >= hit_t - 1e-9
            breath = hit_t is not None and hit_t - BEAT - 1e-9 <= t < hit_t - 1e-9  # the beat before the cut
            if home:
                chord = HOME
            ending = last_part and last_bar
            if energy >= 2 and sub == 0 and not gap:
                add(kicks, t, KICK)
                kick_times.append(t)
            if energy == 1 and sub == 0 and beat in (0,) and not ending:
                held = BAR if hit_t is None or not t < hit_t < t + BAR else hit_t - BEAT - t
                add(basses, t, bass(chord["root"], held * 0.96), 0.7)
            if energy >= 2 and sub == 2 and not gap:
                add(basses, t, bass(chord["root"] + (12 if beat == 3 and energy == 3 else 0), S16 * 1.7))
            if energy >= 2 and sub == 2:
                add(hats, t, OPEN_HAT if (energy == 3 and beat == 3) else HAT, 1.0, 0.2)
            if energy == 3 and sub in (1, 3):
                add(hats, t, HAT, 0.35 if sub == 1 else 0.5, -0.25)
            if energy == 3 and sub == 0 and beat in (1, 3) and not gap:
                add(claps, t, CLAP)
            if energy == 2 and sub == 0 and beat in (1, 3) and not gap:
                add(claps, t, RIM, 0.5, 0.15)
            # the arpeggio: quarters when quiet, eighths, then sixteenths
            every = 4 if home else [4, 2, 2, 1][energy]
            if step % every == 0 and not ending and not breath and not (home and t < hit_t + 1e-9):
                note = chord["pad"][ARP[step]] + (12 if energy < 3 or step % 2 == 0 else 24)
                accent = 1.0 if sub == 0 else 0.6 if sub == 2 else 0.4
                pan = 0.45 * np.sin(step * 1.9 + bar)
                add(plucks, t, pluck(note, 0.6, 0.7 + 0.25 * energy), accent * [0.6, 0.7, 0.75, 0.8][energy], pan)
            if energy == 0 and sub == 0:
                add(claps, t, RIM, 0.22, -0.2 if beat % 2 else 0.2)
    bar0 += part["bars"]

# the kick pushes the pad and the bass down for a moment
duck = np.ones(N)
for t in kick_times:
    i = int(round(t * SR))
    seg = np.arange(min(int(0.3 * SR), N - i)) / SR
    duck[i : i + len(seg)] = np.minimum(duck[i : i + len(seg)], 1 - 0.55 * np.exp(-seg / 0.11))
pads *= duck[:, None]
basses *= (0.35 + 0.65 * duck)[:, None]

# an echo on the arpeggio, a dotted eighth apart, alternating sides
echo = np.zeros_like(plucks)
for k in range(1, 5):
    d = int(round(k * 0.75 * BEAT * SR))
    g = 0.42**k
    side = k % 2
    echo[d:, side] += plucks[: N - d].mean(axis=1) * g * 1.2
    echo[d:, 1 - side] += plucks[: N - d].mean(axis=1) * g * 0.3
plucks += filt(echo, "low", 3800)

# one room for everything that needs air
ir_t = tt(2.4)
ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t / 0.75)[:, None]
ir = filt(filt(ir, "low", 6000), "high", 300)
ir /= np.sqrt((ir**2).sum(axis=0)).mean()
send = pads * 0.35 + plucks * 0.5 + claps * 0.35 + fx * 0.5 + hats * 0.08
room = np.stack([signal.fftconvolve(send[:, c], ir[:, c])[:N] for c in (0, 1)], axis=1)

mix = kicks * 0.8 + basses * 0.42 + hats * 0.2 + claps * 0.36 + pads * 0.4 + plucks * 0.5 + fx * 0.42 + room * 0.17
mix = filt(mix, "high", 28)
# in softly, out over the last beats
ramp = np.ones(N)
ramp[: int(0.05 * SR)] = np.linspace(0, 1, int(0.05 * SR))
out = int(1.5 * BEAT * SR)
ramp[-out:] = np.linspace(1, 0, out) ** 1.6
mix *= ramp[:, None]
# glue: a soft ceiling, then the level
mix = np.tanh(mix * 1.15) / 1.15
mix *= 10 ** (-1.5 / 20) / np.abs(mix).max()

dest = ROOT / "public/audio/score.wav"
dest.parent.mkdir(parents=True, exist_ok=True)


def loudness():
    """Integrated loudness of the written file, in LUFS (ffmpeg's EBU R128 meter)."""
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(dest), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


# the web plays at about -14 LUFS: write, measure, set the level, write again
TARGET = -14.0
wavfile.write(dest, SR, (mix * 32767).astype(np.int16))
mix *= 10 ** ((TARGET - loudness()) / 20)
mix = np.clip(mix, -(10 ** (-1 / 20)), 10 ** (-1 / 20))
wavfile.write(dest, SR, (mix * 32767).astype(np.int16))
print(f"{dest.relative_to(ROOT)}: {N / SR:.2f} s, {BARS} bars, {loudness():.1f} LUFS, peak {20 * np.log10(np.abs(mix).max()):.1f} dBFS")
