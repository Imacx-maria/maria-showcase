"""Walk the Hermes messenger through one flow on an emulator and photograph every step.

The app runs on an Android emulator on the machine that holds its checkout; this script drives it
over ssh with adb. Each step is found by the text the app itself puts on screen (uiautomator),
tapped at its centre, and photographed with screencap, which is lossless. The app has no
transitions to film: a tap replaces the screen, so one photograph is one state.

The flow has five parts, as the film shows them: the roster; one conversation and its approval
(preview, run, receipt); the tap on live voice; the groups and one room; the menu and the cron
jobs. A part may begin on a screen the film did not see the tap for (the way back from voice, the
way from a room to the menu): that step is marked `cut` in the manifest and carries no tap.

Usage: python scripts/capture-hermes-flow.py <ssh destination> <apk path there> <out dir> <manifest.json>
"""
import datetime
import json
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from io import BytesIO
from pathlib import Path

from PIL import Image

host, apk, out, manifest_path = sys.argv[1], sys.argv[2], Path(sys.argv[3]), Path(sys.argv[4])
PACKAGE = "pt.imacx.hermes.v3.debug"
ACTIVITY = f"{PACKAGE}/pt.imacx.hermes.MainActivity"
# A phone 393 dp wide in the shape the app was designed for (390 x 844), so that the one step the
# film takes from the design prototype (live voice, scripts/capture-hermes-voice.mjs) fits the
# same phone. Photographs are kept at twice the size the film shows them.
SIZE = (1080, 2338)
DENSITY = 440
KEPT = (888, 1922)


def remote(command, binary=False):
    done = subprocess.run(["ssh", "-o", "BatchMode=yes", host, command], capture_output=True, check=True)
    return done.stdout if binary else done.stdout.decode("utf-8", "replace")


def adb(command):
    return remote(f"adb {command}")


def demo(arguments):
    adb(f"shell am broadcast -a com.android.systemui.demo {arguments}")


def centre_of(text):
    """Where the app draws `text`: the centre of the app's first node that carries exactly it."""
    adb("shell uiautomator dump /sdcard/hermes-flow.xml")
    tree = ET.fromstring(remote("adb shell cat /sdcard/hermes-flow.xml"))
    for node in tree.iter("node"):
        if node.get("package") == PACKAGE and node.get("text") == text:
            x0, y0, x1, y1 = map(int, re.findall(r"\d+", node.get("bounds")))
            return (x0 + x1) // 2, (y0 + y1) // 2
    raise SystemExit(f'the screen does not show "{text}"')


def save(name, png):
    image = Image.open(BytesIO(png)).convert("RGB")
    assert image.size == SIZE, image.size
    image.resize(KEPT, Image.LANCZOS).save(out / f"{name}.jpg", quality=96, subsampling=0)  # no chroma subsampling: thin coloured type stays sharp
    print(out / f"{name}.jpg")


def sample():
    """A fresh install on the app's own sample data: nothing on the network."""
    adb(f"shell am force-stop {PACKAGE}")
    adb(f"shell pm clear {PACKAGE}")
    adb(f"shell pm grant {PACKAGE} android.permission.RECORD_AUDIO")  # cleared with the data; without it live voice opens on the system's question
    adb(f"shell am start -n {ACTIVITY} --es screen sample")
    time.sleep(4)


def go(tap, wait=2.5):
    """Tap the text `tap` without photographing: a screen the film passes without showing."""
    x, y = centre_of(tap)
    adb(f"shell input tap {x} {y}")
    time.sleep(wait)


steps = []


def step(name, tap=None, wait=2.5, at_once=None, cut=False):
    """Tap the text `tap` (if any), wait for the app, photograph. `at_once` photographs in the same breath as the tap, that many seconds after it, for a state that lasts about a second. `cut` says the screen before this one is not the photograph before it."""
    entry = {"shot": name}
    if cut:
        entry["cut"] = True
    if tap:
        x, y = centre_of(tap)
        if not cut:
            entry["tap"] = {"text": tap, "x": round(x * KEPT[0] / SIZE[0]), "y": round(y * KEPT[1] / SIZE[1])}
        if at_once is not None:
            save(name, remote(f"adb shell input tap {x} {y}; sleep {at_once}; adb exec-out screencap -p", binary=True))
            steps.append(entry)
            return
        adb(f"shell input tap {x} {y}")
    time.sleep(wait)
    save(name, remote("adb exec-out screencap -p", binary=True))
    steps.append(entry)


def give_back():
    """Leave the device as it was found. Each command on its own: one that fails must not keep the rest from running. Returns the ones that failed."""
    failed = []
    for command in (f"shell am force-stop {PACKAGE}", "shell am broadcast -a com.android.systemui.demo -e command exit", "shell wm density reset", "shell wm size reset"):
        try:
            adb(command)
        except subprocess.CalledProcessError as error:
            print(f"left as it is: adb {command} ({error})", file=sys.stderr)
            failed.append(command)
    return failed


out.mkdir(parents=True, exist_ok=True)
remote(f"adb install -r -g '{apk}'")
try:
    adb(f"shell wm size {SIZE[0]}x{SIZE[1]}")
    adb(f"shell wm density {DENSITY}")
    time.sleep(3)
    # a quiet status bar: the device's own time, wifi and a full battery
    adb("shell settings put global sysui_demo_allowed 1")
    demo("-e command exit")
    demo("-e command enter")
    demo(f"-e command clock -e hhmm {adb('shell date +%H%M').strip()}")
    demo("-e command notifications -e visible false")
    demo("-e command network -e wifi show -e level 4 -e mobile hide -e satellite hide")
    demo("-e command battery -e level 100 -e plugged false")

    # the roster, then one conversation and its approval
    sample()
    step("01-roster", wait=1)
    step("02-chat", tap="rune")
    step("03-running", tap="→ run", at_once=0)
    step("04-done", wait=3)
    # live voice: the tap, and the built app's sheet in the second before it finds no key. The
    # film draws this tap and then shows the session from the design prototype.
    step("05-voice", tap="▂▅▇", at_once=0.4)
    # the groups and one room, from a fresh start
    sample()
    step("06-groups", tap="groups", cut=True)
    step("07-room", tap="planning group", wait=3.5)
    # the menu and the cron jobs
    go("←")
    step("08-menu", tap="≡", wait=1.5, cut=True)
    step("09-cron", tap="cron jobs", wait=3.5)
finally:
    left = give_back()

manifest = {
    "read": datetime.date.today().isoformat(),
    "apk": remote(f"sha256sum '{apk}'").split()[0][:12],
    "size": list(KEPT),
    "device": {"size": list(SIZE), "density": DENSITY},
    "steps": steps,
}
manifest_path.parent.mkdir(parents=True, exist_ok=True)
manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"manifest: {manifest_path}")
if left:
    raise SystemExit("the capture is whole, but the device was not left as it was found: adb " + "; adb ".join(left))
