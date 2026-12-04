"""The closing shot: a wet apron at night, linear light, and the push-in that lands on the mark.

Art direction: the frame is near-black (#0a0a0a) and monochrome. The aircraft is drawn by long
strips of warm-white light (the film's paper colour) and their streaks in standing water. The
gold stroke of the mark is the only colour, and a light sweeps onto it as the camera settles.
"""
import math

import bpy
import numpy as np

from . import decals
from . import geom as g
from . import scene as sc
from .materials import Graph, srgb_to_linear

FPS = 30
N_FRAMES = 270                       # 9 seconds
PAPER = srgb_to_linear((0xF4 / 255, 0xF2 / 255, 0xEE / 255))
VOID = srgb_to_linear((0x0A / 255, 0x0A / 255, 0x0A / 255))

CAM_START = np.array([-25.0, -36.0, 1.35])
LOOK_START = np.array([10.7, -5.5, 3.1])
END_DISTANCE = 1.34                  # metres from the skin when the move lands
CREEP = 0.09                         # further push during the hold
MOVE_SECONDS = 7.4
WASH_STRENGTH = 1.9
STRIP_FADE = (170, 214)
LENS_MM = 50.0


def mark_anchor():
    """Centre of the mark on the skin and the outward normal there."""
    k = decals.MARK_CAP_H / decals.SVG_CAP
    # a little aft of the mark's own centre: the frame keeps the door outline beside it
    x = decals.MARK_RIGHT_X + (182.3 - decals.SVG_RIGHT) * k + 0.075
    v = (decals.SVG_BASE - 218.0) * k
    p, n = g.FUSELAGE.port_xs(np.array([x]), np.array([v]), z_ref=decals.MARK_BASE_Z)
    return p[0], n[0]


# --- environment ------------------------------------------------------------------------
def _ground():
    gph = Graph("apron")
    coord = gph.node("ShaderNodeTexCoord")
    sep = gph.node("ShaderNodeSeparateXYZ")
    gph.link(coord.outputs["Object"], sep.inputs[0])

    def noise(scale, detail, rough=0.55):
        n = gph.node("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        gph.link(coord.outputs["Object"], n.inputs["Vector"])
        return n.outputs["Fac"]

    # damp concrete with shallow pools of standing water
    pools = gph.smooth(noise(0.13, 3.0), 0.50, 0.60)
    film = gph.smooth(noise(1.9, 4.0), 0.30, 0.80)

    def joint(axis):                                   # slab joints every 7.5 m
        f = gph.math("FRACT", gph.math("DIVIDE", gph.math("ADD", axis, 3.75), 7.5))
        d = gph.math("MULTIPLY", gph.math("ABSOLUTE", gph.math("SUBTRACT", f, 0.5)), 7.5)
        return gph.math("LESS_THAN", d, 0.012)

    joints = gph.math("MAXIMUM", joint(sep.outputs[0]), joint(sep.outputs[1]))
    grain = noise(240.0, 3.0, 0.7)
    rough_damp = gph.math("ADD", gph.math("MULTIPLY", film, 0.16), 0.13)
    rough = gph.math("ADD", gph.math("MULTIPLY", gph.math("SUBTRACT", 1.0, pools), rough_damp), 0.02)
    rough = gph.math("MAXIMUM", rough, gph.math("MULTIPLY", joints, 0.6))
    base = gph.mix_rgb(gph.math("MULTIPLY", grain, 0.8), (0.010, 0.010, 0.011), (0.026, 0.026, 0.028))
    base = gph.mix_rgb(joints, base, (0.003, 0.003, 0.003))
    bump = gph.node("ShaderNodeBump")
    bump.inputs["Distance"].default_value = 0.003
    gph.link(grain, bump.inputs["Height"])
    gph.link(gph.math("MULTIPLY", gph.math("SUBTRACT", 1.0, pools), 0.5), bump.inputs["Strength"])
    p = gph.principled(**{"Base Color": base, "Roughness": rough, "Normal": bump.outputs["Normal"]})
    mat = gph.finish(p.outputs[0])
    mesh = bpy.data.meshes.new("apron")
    s = 900.0
    mesh.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("apron", mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _strip(name, centre, size, aim, watts, spread=180.0):
    """A rectangular area light: invisible to the camera, visible in every reflection."""
    light = bpy.data.lights.new(name, "AREA")
    light.shape = "RECTANGLE"
    light.size, light.size_y = size
    light.energy = watts
    light.color = PAPER
    light.spread = math.radians(spread)
    obj = bpy.data.objects.new(name, light)
    bpy.context.scene.collection.objects.link(obj)
    centre = np.asarray(centre, dtype=float)
    sc._orient(obj, centre, np.asarray(aim, dtype=float) - centre)
    return obj


def _aircraft_only(lights):
    """Light linking: the strips light the aircraft, never the ground, so the apron stays dark
    and only mirrors the aircraft and the far lamps."""
    col = bpy.data.collections.new("aircraft_receivers")
    # the broad panels skip the cockpit glass: glass shows the strips as lines, not a grey sheet
    paint = bpy.data.collections.new("paint_receivers")
    for name in ("jet", "livery"):
        for obj in bpy.data.collections[name].objects:
            col.objects.link(obj)
            if not any(m is not None and m.name == "glass" for m in obj.data.materials):
                paint.objects.link(obj)
    for light in lights:
        soft = light.name in ("key", "fill")
        light.light_linking.receiver_collection = paint if soft else col


def _lamps(scene):
    """Distant apron lamps behind the aircraft: points of light and their streaks in the water."""
    gph = Graph("lamp")
    em = gph.node("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*PAPER, 1.0)
    em.inputs["Strength"].default_value = 900.0
    mat = gph.finish(em.outputs[0])
    # two show left of the nose in the opening frame; the others sit behind the aircraft and
    # only appear as streaks under it. None is ahead of the nose, where the move would find it.
    spots = [(143, 213, 15), (148, 245, 17), (196, 225, 16), (260, 230, 15)]
    for i, (x, y, z) in enumerate(spots):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.42, location=(x, y, z))
        lamp = bpy.context.active_object
        lamp.name = f"lamp_{i}"
        lamp.data.materials.append(mat)


def build_environment(scene):
    world = bpy.data.worlds.new("void")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*VOID, 1.0)
    bg.inputs[1].default_value = 1.0
    scene.world = world
    _ground()
    _lamps(scene)
    mid = (13.0, 0.0, 3.0)
    lights = [
        # the long port-side strips that draw the fuselage: one high, one near the ground
        _strip("strip_high", (11, -17, 14.0), (58, 0.9), mid, 2600),
        # a broad, low-radiance panel above the port side: the soft band that shows the paint
        _strip("key", (11, -15, 17.0), (64, 10.0), mid, 3000),
        _strip("strip_low", (9, -15, 0.9), (52, 0.3), (9, 0, 1.9), 420),
        # overhead bars: the crown and the wing tops
        _strip("bar_a", (13, -5.5, 15), (60, 0.5), (13, -5.5, 0), 1500),
        _strip("bar_b", (13, 5.5, 15), (60, 0.5), (13, 5.5, 0), 1500),
        # rim from behind and above on the far side: crown, fin and tailplane edges
        _strip("rim", (16, 19, 9.5), (64, 1.0), (14, 0, 4.2), 7000),
        # nose kicker so the radome rings read at the start of the move
        _strip("kicker", (-13, -7, 3.2), (0.7, 6.0), (1.5, 0, 2.4), 420),
        # broad soft fill behind the final camera position: the satin sheen under the mark
        _strip("fill", (3.5, -12, 5.6), (14.0, 7.0), (3.9, -1.3, 3.0), 25),
    ]
    _aircraft_only(lights)
    # the strips hand over to the wash as the camera lands: no lamp outlines left on the paint
    for obj in lights:
        if obj.name in ("rim", "fill"):
            continue
        for frame, k in ((STRIP_FADE[0], 1.0), (STRIP_FADE[1], 0.0)):
            obj.data.energy = obj.data.energy if k else 0.0
            obj.data.keyframe_insert("energy", frame=frame)
    # a faint haze on the horizon, strongest at the ground, so apron and void part
    mesh = bpy.data.meshes.new("horizon")
    mesh.from_pydata([(-4000, 600, 0.0), (4000, 600, 0.0), (4000, 600, 16.0), (-4000, 600, 16.0)], [],
                     [(0, 1, 2, 3)])
    gph = Graph("horizon")
    coord = gph.node("ShaderNodeTexCoord")
    sep = gph.node("ShaderNodeSeparateXYZ")
    gph.link(coord.outputs["Generated"], sep.inputs[0])
    fall = gph.math("POWER", gph.math("SUBTRACT", 1.0, sep.outputs[2]), 3.0)
    em = gph.node("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*PAPER, 1.0)
    gph.link(gph.math("MULTIPLY", fall, 0.05), em.inputs["Strength"])
    mesh.materials.append(gph.finish(em.outputs[0]))
    hor = bpy.data.objects.new("horizon", mesh)
    scene.collection.objects.link(hor)
    return lights


# --- camera move ------------------------------------------------------------------------
def _smoother(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * t * (t * (t * 6 - 15) + 10)


def camera_pose(frame):
    """Position, look-at target and focus distance for a frame (1-based)."""
    p_mark, n = mark_anchor()
    t = (frame - 1) / FPS
    u = _smoother(t / MOVE_SECONDS)
    end = p_mark + n * END_DISTANCE
    flat = np.array([n[0], n[1], 0.0]) / np.hypot(n[0], n[1])
    c1 = CAM_START + np.array([9.0, 11.0, 0.15])
    c2 = end + flat * 9.0 + np.array([0.0, 0.0, 0.3])
    b = ((1 - u) ** 3)[..., None] * CAM_START + (3 * (1 - u) ** 2 * u)[..., None] * c1 \
        + (3 * (1 - u) * u ** 2)[..., None] * c2 + (u ** 3)[..., None] * end
    creep = CREEP * _smoother((t - 6.2) / 2.8)
    pos = b - n * creep
    look_u = _smoother(t / (MOVE_SECONDS * 0.86))
    target = LOOK_START * (1 - look_u) + p_mark * look_u
    return pos, target, float(np.linalg.norm(target - pos))


def build_camera(scene):
    cam = bpy.data.cameras.new("hero_cam")
    cam.sensor_width = 36.0
    cam.lens = LENS_MM
    cam.clip_start, cam.clip_end = 0.05, 2000
    cam.dof.use_dof = True
    cam.dof.aperture_fstop = 5.6
    obj = bpy.data.objects.new("hero_cam", cam)
    scene.collection.objects.link(obj)
    obj.rotation_mode = "QUATERNION"
    prev = None
    for frame in range(0, N_FRAMES + 2):
        pos, target, focus = camera_pose(np.float64(frame))
        sc._orient(obj, pos, target - pos)
        q = obj.matrix_world.to_quaternion()
        if prev is not None and prev.dot(q) < 0:
            q.negate()
        prev = q.copy()
        obj.location = pos
        obj.rotation_quaternion = q
        obj.keyframe_insert("location", frame=frame)
        obj.keyframe_insert("rotation_quaternion", frame=frame)
        cam.dof.focus_distance = focus
        cam.dof.keyframe_insert("focus_distance", frame=frame)
    scene.camera = obj
    return obj


WASH_SIZE = (11.0, 10.0)             # metres: wide enough to fill the reflection when it settles
WASH_FRAMES = (174, 238)


def build_sweep(scene):
    """The light that arrives as the camera lands: a large soft panel behind the camera glides
    aft until its reflection sits behind the mark. Its edges fall off smoothly, so what crosses
    the paint is a gradient, not the outline of a lamp."""
    p_mark, n = mark_anchor()
    w, h = WASH_SIZE
    mesh = bpy.data.meshes.new("wash")
    mesh.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [],
                     [(0, 1, 2, 3)])
    gph = Graph("wash")
    coord = gph.node("ShaderNodeTexCoord")
    sep = gph.node("ShaderNodeSeparateXYZ")
    gph.link(coord.outputs["Generated"], sep.inputs[0])

    def soft(u, edge):
        return gph.math("MULTIPLY", gph.smooth(u, 0.0, edge), gph.smooth(u, 1.0, 1.0 - edge))

    profile = gph.math("MULTIPLY", soft(sep.outputs[0], 0.42), soft(sep.outputs[1], 0.45))
    em = gph.node("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*PAPER, 1.0)
    level = gph.node("ShaderNodeValue")
    gph.link(gph.math("MULTIPLY", profile, level.outputs[0]), em.inputs["Strength"])
    # see-through where it is dark, so the strip reflections fade out under it instead of being cut
    clear = gph.node("ShaderNodeBsdfTransparent")
    mix = gph.node("ShaderNodeMixShader")
    gph.link(gph.smooth(profile, 0.0, 0.45), mix.inputs[0])
    gph.link(clear.outputs[0], mix.inputs[1])
    gph.link(em.outputs[0], mix.inputs[2])
    mesh.materials.append(gph.finish(mix.outputs[0]))
    obj = bpy.data.objects.new("wash", mesh)
    scene.collection.objects.link(obj)
    obj.visible_camera = False
    obj.visible_shadow = False
    obj.light_linking.receiver_collection = bpy.data.collections["paint_receivers"]
    f0, f1 = WASH_FRAMES
    for frame, value in ((f0 - 6, 0.0), (f0 + 40, WASH_STRENGTH)):      # dark until it starts to move
        level.outputs[0].default_value = value
        level.outputs[0].keyframe_insert("default_value", frame=frame)
    back = p_mark + n * 7.5 + np.array([-0.6, 0.0, 1.7])
    sc._orient(obj, back, -n)
    for frame in range(f0 - 1, f1 + 2):
        s = _smoother((frame - f0) / (f1 - f0))
        obj.location = back + np.array([-9.6 * (1.0 - s), 0.0, 0.0])
        obj.keyframe_insert("location", frame=frame)
    return obj


def build_bloom(scene):
    """A little bloom on what is brighter than paper white: the lamps, the strip highlights.
    The mark never reaches the threshold, so it stays as sharp as it was rendered."""
    tree = bpy.data.node_groups.new("hero_comp", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    layers = tree.nodes.new("CompositorNodeRLayers")
    layers.scene = scene
    glare = tree.nodes.new("CompositorNodeGlare")
    glare.inputs["Type"].default_value = "Bloom"
    glare.inputs["Quality"].default_value = "High"
    glare.inputs["Threshold"].default_value = 1.6
    glare.inputs["Smoothness"].default_value = 0.4
    glare.inputs["Strength"].default_value = 0.22
    glare.inputs["Size"].default_value = 0.42
    out = tree.nodes.new("NodeGroupOutput")
    tree.links.new(layers.outputs["Image"], glare.inputs["Image"])
    tree.links.new(glare.outputs["Image"], out.inputs["Image"])
    scene.compositing_node_group = tree
    scene.render.use_compositing = True


def setup(scene, samples=256, scale=1.0):
    scene.frame_start, scene.frame_end = 1, N_FRAMES
    scene.render.fps = FPS
    sc.setup_cycles(scene, int(1920 * scale), int(1080 * scale), samples, view="AgX",
                    look="AgX - Medium High Contrast")
    scene.cycles.adaptive_threshold = 0.012
    scene.cycles.max_bounces = 8
    scene.cycles.glossy_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.transparent_max_bounces = 8
    scene.cycles.sample_clamp_indirect = 8.0
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.3
    scene.render.use_persistent_data = True
    build_environment(scene)
    build_camera(scene)
    build_sweep(scene)
    build_bloom(scene)
