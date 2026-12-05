"""Walk the Hermes messenger through one flow on an emulator and photograph every step.

The app runs on an Android emulator on the machine that holds its checkout; this script drives it
over ssh with adb. Each step is found by the text the app itself puts on screen (uiautomator),
tapped at its centre, and photographed with screencap, which is lossless. The app has no
transitions to film: a tap replaces the screen, so one photograph is one state.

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
# A phone 393 dp wide and 16:9: the app's type is large enough to read at half size in the film.
SIZE = (1080, 1920)
DENSITY = 440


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
    image.save(out / f"{name}.jpg", quality=96, subsampling=0)  # no chroma subsampling: thin coloured type stays sharp
    print(out / f"{name}.jpg")


steps = []


def step(name, tap=None, wait=2.5, at_once=False):
    """Tap the text `tap` (if any), wait for the app, photograph. `at_once` photographs in the same breath as the tap, for a state that lasts about a second."""
    entry = {"shot": name}
    if tap:
        x, y = centre_of(tap)
        entry["tap"] = {"text": tap, "x": x, "y": y}
        if at_once:
            save(name, remote(f"adb shell input tap {x} {y}; adb exec-out screencap -p", binary=True))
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
    # a fresh install, then the app's own sample data: nothing on the network
    adb(f"shell am force-stop {PACKAGE}")
    adb(f"shell pm clear {PACKAGE}")
    adb(f"shell am start -n {ACTIVITY} --es screen sample")

    step("01-roster", wait=4)
    step("02-chat", tap="rune")
    step("03-running", tap="→ run", at_once=True)
    step("04-done", wait=3)
    step("05-roster", tap="←")
    step("06-groups", tap="groups")
    step("07-room", tap="planning group", wait=3.5)
    step("08-groups", tap="←")
    step("09-menu", tap="≡", wait=1.5)
    step("10-cron", tap="cron jobs", wait=3.5)
finally:
    left = give_back()

manifest = {
    "read": datetime.date.today().isoformat(),
    "apk": remote(f"sha256sum '{apk}'").split()[0][:12],
    "size": list(SIZE),
    "density": DENSITY,
    "steps": steps,
}
manifest_path.parent.mkdir(parents=True, exist_ok=True)
manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"manifest: {manifest_path}")
if left:
    raise SystemExit("the capture is whole, but the device was not left as it was found: adb " + "; adb ".join(left))
