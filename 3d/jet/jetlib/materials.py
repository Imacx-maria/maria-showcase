"""Materials for the Carboneum livery. Everything is procedural: no image textures."""
import bpy

GOLD_SRGB = (0x86 / 255, 0x77 / 255, 0x47 / 255)      # #867747, the mark's gold
STRIPE_PITCH = 0.1235
STRIPE_WIDTH = 0.022
STRIPE_ANCHOR = 4.19          # a ring sits on the door outline's forward edge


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


def paint(name, colour, metallic=0.6, rough=0.38, coat=0.5, coat_rough=0.16, flake=0.10, peel=0.012):
    """Metallic paint under a satin clear coat, with flake and orange peel only at close range."""
    gph = Graph(name)
    fade = gph.near_fade()
    p = gph.principled(**{
        "Base Color": colour, "Metallic": metallic, "Roughness": rough,
        "Coat Weight": coat, "Coat Roughness": coat_rough,
        "Normal": gph.bump(2600.0, flake, fade),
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
    base = gph.mix_rgb(dark, (0.088, 0.092, 0.098), (0.010, 0.010, 0.011))
    fade = gph.near_fade()
    body = gph.principled(**{
        "Base Color": base, "Metallic": 0.65, "Roughness": 0.36,
        "Coat Weight": 0.5, "Coat Roughness": 0.15,
        "Normal": gph.bump(2600.0, 0.10, fade),
        "Coat Normal": gph.bump(55.0, 0.012, fade, detail=1.0),
    })
    silver = gph.principled(**{
        "Base Color": (0.66, 0.67, 0.69), "Metallic": 1.0, "Roughness": 0.30,
        "Coat Weight": 0.5, "Coat Roughness": 0.15,
        "Normal": gph.bump(2600.0, 0.16, fade),
    })
    # rings: periodic in station X
    phase = gph.math("ADD", gph.math("DIVIDE", gph.math("SUBTRACT", pos[0], STRIPE_ANCHOR), STRIPE_PITCH), 0.5)
    dist = gph.math("MULTIPLY", gph.math("ABSOLUTE", gph.math("SUBTRACT", gph.math("FRACT", phase), 0.5)),
                    STRIPE_PITCH)
    in_x = gph.math("LESS_THAN", dist, STRIPE_WIDTH / 2)
    parity = gph.math("FLOORED_MODULO", gph.math("FLOOR", phase), 2.0)
    top = gph.math("MULTIPLY", parity, -0.042)                     # every other ring starts lower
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
    p = gph.principled(**{"Base Color": col, "Metallic": 0.6, "Roughness": 0.34, "Coat Weight": 0.5,
                          "Coat Roughness": 0.14, "Normal": gph.bump(2600.0, 0.08, fade)})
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


def make_decal(name, colour, metallic, rough, fade_attr=False, flake=0.0, coat=0.5):
    gph = Graph(name)
    kw = {"Base Color": colour, "Metallic": metallic, "Roughness": rough, "Coat Weight": coat,
          "Coat Roughness": 0.15}
    if flake:
        kw["Normal"] = gph.bump(2600.0, flake, gph.near_fade())
    p = gph.principled(**kw)
    if not fade_attr:
        return gph.finish(p.outputs[0])
    tr = gph.node("ShaderNodeBsdfTransparent")
    mix = gph.node("ShaderNodeMixShader")
    gph.link(gph.attr("fade"), mix.inputs[0])
    gph.link(tr.outputs[0], mix.inputs[1])
    gph.link(p.outputs[0], mix.inputs[2])
    return gph.finish(mix.outputs[0])


def build_all():
    make_body()
    g_belly, p = paint("belly", (0.010, 0.010, 0.011), metallic=0.5, rough=0.36)
    g_belly.finish(p.outputs[0])
    g_nac, p = paint("nacelle", (0.014, 0.014, 0.015), metallic=0.6, rough=0.30, coat=0.7, coat_rough=0.10)
    g_nac.finish(p.outputs[0])
    make_wing("wing", (0.16, 0.165, 0.17), (0.012, 0.012, 0.013), True)
    make_wing("tailplane", (0.20, 0.205, 0.21), (0.012, 0.012, 0.013), False)
    make_weave()
    simple("polished", (0.92, 0.92, 0.93), 1.0, 0.055)
    simple("bezel", (0.80, 0.80, 0.82), 1.0, 0.24)
    simple("chrome", (0.88, 0.88, 0.90), 1.0, 0.12)
    simple("duct", (0.05, 0.05, 0.055), 0.2, 0.55)
    simple("black", (0.004, 0.004, 0.004), 0.0, 0.7)
    simple("spinner", (0.03, 0.03, 0.032), 0.8, 0.28)
    simple("fan", (0.30, 0.30, 0.32), 1.0, 0.36)
    simple("tyre", (0.012, 0.012, 0.012), 0.0, 0.78)
    simple("gear_white", (0.62, 0.62, 0.62), 0.0, 0.42)
    simple("antenna", (0.70, 0.70, 0.70), 0.0, 0.4)
    simple("glass", (0.006, 0.006, 0.007), 0.0, 0.03, **{"Coat Weight": 1.0, "Coat Roughness": 0.02})
    gold = srgb_to_linear(GOLD_SRGB)
    make_decal("goldline", gold, 1.0, 0.30)
    make_decal("silver_paint", (0.66, 0.67, 0.69), 1.0, 0.30, flake=0.16)
    make_decal("silver_fade", (0.60, 0.61, 0.63), 1.0, 0.32, fade_attr=True)
    make_decal("mark_black", (0.0035, 0.0035, 0.004), 0.0, 0.34)
    make_decal("mark_gold", gold, 1.0, 0.27, flake=0.22)
    make_decal("figure", (0.006, 0.006, 0.007), 0.0, 0.40)
    make_decal("reg", (0.085, 0.087, 0.09), 0.5, 0.36)
