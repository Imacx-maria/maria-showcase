"""Materials for the Carboneum livery. Everything is procedural: no image textures."""
import bpy

from . import geom

GOLD_SRGB = (0x86 / 255, 0x77 / 255, 0x47 / 255)      # #867747, the mark's gold
STRIPE_PITCH = 0.1297
STRIPE_WIDTH = 0.026
STRIPE_ANCHOR = 4.212         # a ring sits on the door outline's forward edge


def srgb_to_linear(c):
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


class Graph:
    """Small wrapper to build node trees without the boilerplate."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.nt = self.mat.node_tree
        self.nt.nodes.clear()
        self.out = self.nt.nodes.new("ShaderNodeOutputMaterial")

    def node(self, kind, **props):
        n = self.nt.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def link(self, a, b):
        self.nt.links.new(a, b)

    def val(self, v):
        n = self.node("ShaderNodeValue")
        n.outputs[0].default_value = v
        return n.outputs[0]

    def math(self, op, a, b=None, c=None, clamp=False):
        n = self.node("ShaderNodeMath", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                self.link(v, n.inputs[i])
        return n.outputs[0]

    def smooth(self, x, lo, hi):
        n = self.node("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        self.link(x, n.inputs["Value"])
        n.inputs["From Min"].default_value = lo
        n.inputs["From Max"].default_value = hi
        return n.outputs["Result"]

    def mix_rgb(self, fac, a, b):
        n = self.node("ShaderNodeMix", data_type="RGBA")
        for sock, v in ((n.inputs[0], fac), (n.inputs[6], a), (n.inputs[7], b)):
            if hasattr(v, "is_linked"):
                self.link(v, sock)
            elif isinstance(v, (int, float)):
                sock.default_value = v
            else:
                sock.default_value = (*v, 1.0)
        return n.outputs[2]

    def attr(self, name):
        return self.node("ShaderNodeAttribute", attribute_name=name).outputs["Fac"]

    def position(self):
        geo = self.node("ShaderNodeNewGeometry")
        sep = self.node("ShaderNodeSeparateXYZ")
        self.link(geo.outputs["Position"], sep.inputs[0])
        return sep.outputs

    def near_fade(self, near=1.5, far=7.0):
        """1 close to the camera, 0 far away: keeps micro detail from crawling in wide shots."""
        cam = self.node("ShaderNodeCameraData")
        return self.math("SUBTRACT", 1.0, self.smooth(cam.outputs["View Z Depth"], near, far))

    def bump(self, scale, strength, fade=None, detail=2.0, normal=None):
        tex = self.node("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = scale
        tex.inputs["Detail"].default_value = detail
        coord = self.node("ShaderNodeTexCoord")
        self.link(coord.outputs["Object"], tex.inputs["Vector"])
        b = self.node("ShaderNodeBump")
        b.inputs["Distance"].default_value = 0.001
        self.link(tex.outputs["Fac"], b.inputs["Height"])
        if fade is None:
            b.inputs["Strength"].default_value = strength
        else:
            self.link(self.math("MULTIPLY", fade, strength), b.inputs["Strength"])
        if normal is not None:
            self.link(normal, b.inputs["Normal"])
        return b.outputs["Normal"]

    def flakes(self, amount, fade, scale=950.0):
        """Metallic flake: every millimetre-sized cell tilts the normal a little its own way."""
        coord = self.node("ShaderNodeTexCoord")
        vor = self.node("ShaderNodeTexVoronoi")
        vor.inputs["Scale"].default_value = scale
        self.link(coord.outputs["Object"], vor.inputs["Vector"])
        geo = self.node("ShaderNodeNewGeometry")
        sub = self.node("ShaderNodeVectorMath", operation="SUBTRACT")
        self.link(vor.outputs["Color"], sub.inputs[0])
        sub.inputs[1].default_value = (0.5, 0.5, 0.5)
        scl = self.node("ShaderNodeVectorMath", operation="SCALE")
        self.link(sub.outputs[0], scl.inputs[0])
        self.link(self.math("MULTIPLY", fade, amount), scl.inputs["Scale"])
        add = self.node("ShaderNodeVectorMath", operation="ADD")
        self.link(geo.outputs["Normal"], add.inputs[0])
        self.link(scl.outputs[0], add.inputs[1])
        nrm = self.node("ShaderNodeVectorMath", operation="NORMALIZE")
        self.link(add.outputs[0], nrm.inputs[0])
        return nrm.outputs[0]

    def principled(self, **kw):
        n = self.node("ShaderNodeBsdfPrincipled")
        for k, v in kw.items():
            sock = n.inputs.get(k)
            if sock is None:
                print("WARN principled input missing:", k)
                continue
            if hasattr(v, "is_linked"):
                self.link(v, sock)
            elif isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == "RGBA":
                sock.default_value = (*v, 1.0)
            else:
                sock.default_value = v
        return n

    def finish(self, shader):
        self.link(shader, self.out.inputs["Surface"])
        return self.mat


COAT = {"Coat Weight": 0.7, "Coat Roughness": 0.085}


def paint(name, colour, metallic=0.7, rough=0.40, flake=0.10, peel=0.010):
    """Metallic paint under a clear coat, with flake and orange peel only at close range."""
    gph = Graph(name)
    fade = gph.near_fade()
    p = gph.principled(**{
        "Base Color": colour, "Metallic": metallic, "Roughness": rough, **COAT,
        "Normal": gph.flakes(flake, fade),
        "Coat Normal": gph.bump(55.0, peel, fade, detail=1.0),
    })
    return gph, p


def simple(name, colour, metallic=0.0, rough=0.5, **extra):
    gph = Graph(name)
    p = gph.principled(**{"Base Color": colour, "Metallic": metallic, "Roughness": rough, **extra})
    return gph.finish(p.outputs[0])


def make_body():
    """Fuselage: charcoal over black, with the pinstripe rings cut in below the sill line."""
    gph = Graph("body")
    pos = gph.position()
    zrel = gph.attr("zrel")
    dark = gph.smooth(gph.math("MULTIPLY", zrel, -1.0), -0.03, 0.78)
    base = gph.mix_rgb(dark, (0.100, 0.105, 0.113), (0.008, 0.008, 0.009))
    fade = gph.near_fade()
    peel = gph.bump(55.0, 0.010, fade, detail=1.0)
    body = gph.principled(**{
        "Base Color": base, "Metallic": 0.75, "Roughness": 0.32, **COAT,
        "Normal": gph.flakes(0.10, fade), "Coat Normal": peel,
    })
    silver = gph.principled(**{
        "Base Color": (0.40, 0.41, 0.43), "Metallic": 1.0, "Roughness": 0.33, **COAT,
        "Normal": gph.flakes(0.07, fade), "Coat Normal": peel,
    })
    # rings: periodic in station X
    phase = gph.math("ADD", gph.math("DIVIDE", gph.math("SUBTRACT", pos[0], STRIPE_ANCHOR), STRIPE_PITCH), 0.5)
    dist = gph.math("MULTIPLY", gph.math("ABSOLUTE", gph.math("SUBTRACT", gph.math("FRACT", phase), 0.5)),
                    STRIPE_PITCH)
    # the rings are broader on the nose and narrow to their running width by the door
    half = gph.math("ADD", gph.math("MULTIPLY", gph.math("EXPONENT", gph.math("DIVIDE", pos[0], -2.0)), 0.010),
                    STRIPE_WIDTH / 2)
    in_x = gph.math("LESS_THAN", dist, half)
    # a ring that would run into a cabin window starts a little lower (photos 02 and the door)
    ring_x = gph.math("ADD", gph.math("MULTIPLY", gph.math("FLOOR", phase), STRIPE_PITCH), STRIPE_ANCHOR)
    cell = gph.math("ADD", gph.math("DIVIDE", gph.math("SUBTRACT", ring_x, geom.WINDOW_X0), geom.WINDOW_PITCH), 0.5)
    off = gph.math("MULTIPLY", gph.math("ABSOLUTE", gph.math("SUBTRACT", gph.math("FRACT", cell), 0.5)),
                   geom.WINDOW_PITCH)
    last = geom.WINDOW_X0 + (geom.N_WINDOWS_PORT - 1) * geom.WINDOW_PITCH
    under = gph.math("MULTIPLY", gph.math("LESS_THAN", off, 0.13),
                     gph.math("MULTIPLY", gph.math("GREATER_THAN", ring_x, geom.WINDOW_X0 - 0.3),
                              gph.math("LESS_THAN", ring_x, last + 0.3)))
    top = gph.math("MULTIPLY", under, -0.043)
    in_z = gph.math("LESS_THAN", zrel, top)
    after_tip = gph.math("GREATER_THAN", pos[0], 0.10)
    aft = gph.math("SUBTRACT", 1.0, gph.math("MULTIPLY", gph.smooth(pos[0], 16.5, 19.5), 0.55))
    mask = gph.math("MULTIPLY", gph.math("MULTIPLY", in_x, in_z), gph.math("MULTIPLY", after_tip, aft))
    mix = gph.node("ShaderNodeMixShader")
    gph.link(mask, mix.inputs[0])
    gph.link(body.outputs[0], mix.inputs[1])
    gph.link(silver.outputs[0], mix.inputs[2])
    return gph.finish(mix.outputs[0])


def make_wing(name, upper_col, lower_col, polish_inboard):
    gph = Graph(name)
    chord, upper, span = gph.attr("chord"), gph.attr("upper"), gph.attr("span")
    fade = gph.near_fade()
    col = gph.mix_rgb(gph.smooth(upper, 0.35, 0.65), lower_col, upper_col)
    p = gph.principled(**{"Base Color": col, "Metallic": 0.7, "Roughness": 0.38, **COAT,
                          "Normal": gph.flakes(0.10, fade)})
    pol = gph.principled(**{"Base Color": (0.90, 0.90, 0.91), "Metallic": 1.0, "Roughness": 0.07})
    mask = gph.math("LESS_THAN", chord, 0.135)
    if polish_inboard:
        inboard = gph.math("MULTIPLY", gph.math("GREATER_THAN", upper, 0.5),
                           gph.math("MULTIPLY", gph.math("LESS_THAN", span, 0.36),
                                    gph.math("LESS_THAN", chord, 0.66)))
        mask = gph.math("MAXIMUM", mask, inboard)
    mix = gph.node("ShaderNodeMixShader")
    gph.link(mask, mix.inputs[0])
    gph.link(p.outputs[0], mix.inputs[1])
    gph.link(pol.outputs[0], mix.inputs[2])
    return gph.finish(mix.outputs[0])


def make_weave(tow=0.118):
    """Carbon-weave fin: a 2/2 twill of pale weft floats over black, stepping up diagonally."""
    gph = Graph("weave")
    pos = gph.position()
    u = gph.math("DIVIDE", pos[0], tow)
    v = gph.math("DIVIDE", pos[2], tow * 0.82)
    iu, iv = gph.math("FLOOR", u), gph.math("FLOOR", v)
    k = gph.math("FLOORED_MODULO", gph.math("SUBTRACT", iu, iv), 4.0)
    weft_up = gph.math("LESS_THAN", k, 2.0)
    # position along the two-cell float (0..1) and across the tow (0..1)
    along = gph.math("DIVIDE", gph.math("ADD", k, gph.math("FRACT", u)), 2.0)
    across = gph.math("FRACT", v)
    round_across = gph.math("SUBTRACT", 1.0, gph.math("POWER", gph.math(
        "ABSOLUTE", gph.math("SUBTRACT", gph.math("MULTIPLY", across, 2.0), 1.0)), 2.5))
    round_along = gph.math("SUBTRACT", 1.0, gph.math("POWER", gph.math(
        "ABSOLUTE", gph.math("SUBTRACT", gph.math("MULTIPLY", along, 2.0), 1.0)), 6.0))
    lit = gph.math("MULTIPLY", weft_up, gph.math("MULTIPLY", round_across, round_along), clamp=True)
    col = gph.mix_rgb(lit, (0.012, 0.012, 0.013), (0.50, 0.51, 0.53))
    met = gph.math("MULTIPLY", lit, 0.9)
    p = gph.principled(**{"Base Color": col, "Metallic": met, "Roughness": 0.34, "Coat Weight": 0.6,
                          "Coat Roughness": 0.12})
    return gph.finish(p.outputs[0])


def make_decal(name, colour, metallic, rough, fade_attr=False, flake=0.0, coat=None, **extra):
    gph = Graph(name)
    kw = {"Base Color": colour, "Metallic": metallic, "Roughness": rough, **(COAT if coat is None else coat),
          **extra}
    if flake:
        fade = gph.near_fade()
        kw["Normal"] = gph.flakes(flake, fade)
        kw["Coat Normal"] = gph.bump(55.0, 0.010, fade, detail=1.0)
    p = gph.principled(**kw)
    if not fade_attr:
        return gph.finish(p.outputs[0])
    tr = gph.node("ShaderNodeBsdfTransparent")
    mix = gph.node("ShaderNodeMixShader")
    gph.link(gph.attr("fade"), mix.inputs[0])
    gph.link(tr.outputs[0], mix.inputs[1])
    gph.link(p.outputs[0], mix.inputs[2])
    return gph.finish(mix.outputs[0])


def make_cabin_glass():
    """Cabin windows: dark glass with the cabin lights on behind it, brighter toward the sill."""
    gph = Graph("cabin_glass")
    pos = gph.position()
    grad = gph.smooth(pos[2], 3.26, 2.84)
    strength = gph.math("ADD", gph.math("MULTIPLY", grad, 0.34), 0.07)
    p = gph.principled(**{"Base Color": (0.004, 0.004, 0.005), "Roughness": 0.04, "Coat Weight": 1.0,
                          "Coat Roughness": 0.02, "Emission Color": (1.0, 0.975, 0.94),
                          "Emission Strength": strength})
    return gph.finish(p.outputs[0])


def build_all():
    make_body()
    g_belly, p = paint("belly", (0.008, 0.008, 0.009), metallic=0.5, rough=0.40)
    g_belly.finish(p.outputs[0])
    g_nac, p = paint("nacelle", (0.016, 0.016, 0.018), metallic=0.7, rough=0.34)
    g_nac.finish(p.outputs[0])
    make_wing("wing", (0.15, 0.155, 0.16), (0.010, 0.010, 0.011), True)
    make_wing("tailplane", (0.18, 0.185, 0.19), (0.010, 0.010, 0.011), False)
    make_weave()
    simple("polished", (0.90, 0.90, 0.91), 1.0, 0.06)
    simple("bezel", (0.55, 0.555, 0.57), 1.0, 0.27)
    simple("chrome", (0.85, 0.85, 0.87), 1.0, 0.14)
    simple("duct", (0.05, 0.05, 0.055), 0.2, 0.55)
    simple("black", (0.004, 0.004, 0.004), 0.0, 0.7)
    simple("spinner", (0.03, 0.03, 0.032), 0.8, 0.28)
    simple("fan", (0.30, 0.30, 0.32), 1.0, 0.36)
    simple("tyre", (0.012, 0.012, 0.012), 0.0, 0.78)
    simple("gear_white", (0.55, 0.55, 0.55), 0.0, 0.42)
    simple("antenna", (0.60, 0.60, 0.60), 0.0, 0.4)
    simple("glass", (0.010, 0.011, 0.013), 0.0, 0.05, **{"Coat Weight": 1.0, "Coat Roughness": 0.03})
    make_cabin_glass()
    hue = srgb_to_linear(GOLD_SRGB)
    gold = tuple(v * 3.1 for v in hue)                 # same hue as #867747, at metallic value
    make_decal("goldline", gold, 1.0, 0.30)
    make_decal("silver_paint", (0.40, 0.41, 0.43), 1.0, 0.33, flake=0.07)
    make_decal("silver_fade", (0.36, 0.37, 0.39), 1.0, 0.34, fade_attr=True)
    matte = {"Coat Weight": 0.0, "Coat Roughness": 0.30}
    make_decal("mark_black", (0.0022, 0.0022, 0.0025), 0.0, 0.58, coat=matte, **{"Specular IOR Level": 0.2})
    make_decal("mark_gold", gold, 1.0, 0.27, flake=0.09, coat={"Coat Weight": 0.3, "Coat Roughness": 0.085})
    make_decal("figure", (0.004, 0.004, 0.005), 0.0, 0.50, coat=matte)
    make_decal("cockpit_frame", (0.22, 0.225, 0.235), 1.0, 0.40)
    make_decal("reg", (0.085, 0.087, 0.09), 0.6, 0.38)
