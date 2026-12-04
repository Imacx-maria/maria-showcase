"""Render setup, reference-matched cameras and the plain light used for comparison renders."""
import json
import math
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

JET_DIR = Path(__file__).resolve().parents[1]


def setup_cycles(scene, width, height, samples=64, transparent=False, view="Standard", look="None"):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "HIP"
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type == "HIP"
    scene.cycles.device = "GPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.01
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.view_settings.view_transform = view
    try:
        scene.view_settings.look = look
    except TypeError:
        print("WARN look not available:", look)
    print("CYCLES_DEVICES", [(d.name, d.type, d.use) for d in prefs.devices])


def _camera(name):
    cam = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, cam)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _orient(obj, pos, look, roll_deg=0.0):
    look = np.asarray(look, dtype=float)
    look /= np.linalg.norm(look)
    right = np.cross(look, (0, 0, 1))
    right /= np.linalg.norm(right)
    up = np.cross(right, look)
    r = math.radians(roll_deg)
    right, up = right * math.cos(r) + up * math.sin(r), up * math.cos(r) - right * math.sin(r)
    rot = Matrix((right, up, -look)).transposed()
    obj.matrix_world = Matrix.Translation(Vector(pos)) @ rot.to_4x4()
    return right, up, look


def matched_camera(key):
    """Create the camera for a reference photo from cameras.json; returns (object, image size)."""
    cfg = json.loads((JET_DIR / "cameras.json").read_text(encoding="utf-8"))[key]
    w, h = cfg["image"]
    obj = _camera("cam_" + key)
    cam = obj.data
    cam.clip_start, cam.clip_end = 0.5, 5000
    if cfg["type"] == "ortho":
        a, e = math.radians(cfg["az_deg"]), math.radians(cfg["el_deg"])
        look = np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), -math.sin(e)])
        right, up, look = _orient(obj, (0, 0, 0), look, cfg.get("roll_deg", 0.0))
        s = cfg["px_per_m"]
        ax, ay = cfg["anchor_px"]
        pos = (np.array(cfg["anchor"]) + right * (w / 2 - ax) / s + up * (ay - h / 2) / s - look * 400.0)
        _orient(obj, pos, look, cfg.get("roll_deg", 0.0))
        cam.type = "ORTHO"
        cam.ortho_scale = max(w, h) / s
    else:
        pos, target = np.array(cfg["pos"]), np.array(cfg["target"])
        _orient(obj, pos, target - pos, cfg.get("roll_deg", 0.0))
        cam.sensor_width = 36.0
        cam.lens = cfg["focal_mm"]
        cam.shift_x, cam.shift_y = cfg.get("shift_x", 0.0), cfg.get("shift_y", 0.0)
    return obj, (w, h)


def check_light(scene):
    """Flat daylight for comparison renders: an even sky and a soft sun from the port side."""
    world = bpy.data.worlds.new("check_world")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.75, 0.80, 0.90, 1.0)
    bg.inputs[1].default_value = 1.0
    scene.world = world
    sun = bpy.data.lights.new("check_sun", "SUN")
    sun.energy, sun.angle = 3.0, math.radians(8)
    obj = bpy.data.objects.new("check_sun", sun)
    scene.collection.objects.link(obj)
    _orient(obj, (0, -50, 50), (0.25, 0.8, -0.6))
    return [obj]
