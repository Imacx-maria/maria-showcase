"""Blender mesh helpers: fast mesh creation from numpy arrays, lofts, revolves, primitives."""
import bmesh
import bpy
import numpy as np


def collection(name):
    col = bpy.data.collections.get(name)
    if col is None:
        col = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(col)
    return col


def mat(name):
    return bpy.data.materials[name]


def new_object(name, verts, faces, materials=("body",), face_mats=None, smooth=True,
               col="jet", flip=False, weld=0.0, recalc=True):
    """Mesh object from (n, 3) verts and a list or (m, 4) array of polygon vertex indices."""
    verts = np.asarray(verts, dtype=np.float32)
    mesh = bpy.data.meshes.new(name)
    if isinstance(faces, np.ndarray):
        faces = faces[:, ::-1] if flip else faces
        counts = np.full(len(faces), faces.shape[1], dtype=np.int32)
        loops = faces.astype(np.int32).ravel()
    else:
        faces = [f[::-1] for f in faces] if flip else faces
        counts = np.array([len(f) for f in faces], dtype=np.int32)
        loops = np.fromiter((i for f in faces for i in f), dtype=np.int32)
    starts = np.concatenate([[0], np.cumsum(counts)[:-1]]).astype(np.int32)
    mesh.vertices.add(len(verts))
    mesh.vertices.foreach_set("co", verts.ravel())
    mesh.loops.add(len(loops))
    mesh.loops.foreach_set("vertex_index", loops)
    mesh.polygons.add(len(counts))
    mesh.polygons.foreach_set("loop_start", starts)
    mesh.polygons.foreach_set("loop_total", counts)
    if face_mats is not None:
        mesh.polygons.foreach_set("material_index", np.asarray(face_mats, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.full(len(counts), smooth, dtype=bool))
    mesh.update(calc_edges=True)
    for m in materials:
        mesh.materials.append(mat(m))
    if weld > 0 or recalc:
        bm = bmesh.new()
        bm.from_mesh(mesh)
        if weld > 0:
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld)
        if recalc:
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
    mesh.validate()
    obj = bpy.data.objects.new(name, mesh)
    collection(col).objects.link(obj)
    return obj


def coords(obj):
    out = np.empty(len(obj.data.vertices) * 3, dtype=np.float32)
    obj.data.vertices.foreach_get("co", out)
    return out.reshape(-1, 3)


def set_attr(obj, name, values):
    attr = obj.data.attributes.new(name, "FLOAT", "POINT")
    attr.data.foreach_set("value", np.asarray(values, dtype=np.float32))


def grid_faces(nu, nv, close_v=True):
    """Quads for nu rings of nv vertices each."""
    cols = nv if close_v else nv - 1
    i = np.arange(nu - 1)[:, None] * nv
    j = np.arange(cols)[None, :]
    j1 = (j + 1) % nv
    return np.stack([i + j, i + j1, i + nv + j1, i + nv + j], axis=-1).reshape(-1, 4)


def loft(name, rings, close_v=True, cap=(False, False), **kw):
    """Loft through rings of shape (nu, nv, 3). Optional flat n-gon caps at either end."""
    rings = np.asarray(rings)
    nu, nv = rings.shape[:2]
    faces = grid_faces(nu, nv, close_v)
    face_mats = kw.pop("face_mats", None)
    if any(cap):
        flist = [tuple(f) for f in faces]
        fm = list(face_mats) if face_mats is not None else None
        if cap[0]:
            flist.append(tuple(range(nv - 1, -1, -1)))
        if cap[1]:
            flist.append(tuple(range((nu - 1) * nv, nu * nv)))
        if fm is not None:
            fm += [fm[0]] * (len(flist) - len(fm))
        return new_object(name, rings.reshape(-1, 3), flist, face_mats=fm, **kw)
    return new_object(name, rings.reshape(-1, 3), faces, face_mats=face_mats, **kw)


def basis(axis):
    """Two unit vectors perpendicular to axis."""
    axis = np.asarray(axis, dtype=float)
    axis = axis / np.linalg.norm(axis)
    ref = np.array([0.0, 0.0, 1.0]) if abs(axis[2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    u = np.cross(ref, axis)
    u /= np.linalg.norm(u)
    v = np.cross(axis, u)
    return axis, u, v


def revolve_rings(profile, origin, axis, seg=64):
    """Rings for a profile of (axial distance, radius) pairs spun about an axis."""
    a, u, v = basis(axis)
    phi = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    circ = np.cos(phi)[:, None] * u + np.sin(phi)[:, None] * v
    prof = np.asarray(profile, dtype=float)
    centres = np.asarray(origin, dtype=float) + prof[:, :1] * a
    return centres[:, None, :] + prof[:, 1][:, None, None] * circ[None, :, :]


def revolve(name, profile, origin, axis, seg=64, **kw):
    return loft(name, revolve_rings(profile, origin, axis, seg), weld=1e-6, **kw)


def tube(name, p0, p1, r0, r1=None, seg=24, **kw):
    """Capped cylinder or cone between two points."""
    p0, p1 = np.asarray(p0, dtype=float), np.asarray(p1, dtype=float)
    length = np.linalg.norm(p1 - p0)
    r1 = r0 if r1 is None else r1
    prof = [(0, 0), (0, r0), (length, r1), (length, 0)]
    obj = revolve(name, prof, p0, p1 - p0, seg, **kw)
    sharpen(obj, 35)
    return obj


def ellipsoid(name, centre, radii, seg=32, rings=20, **kw):
    th = np.linspace(-np.pi / 2, np.pi / 2, rings)
    prof = np.stack([np.sin(th), np.cos(th)], axis=1)
    obj = revolve(name, prof, (0, 0, 0), (1, 0, 0), seg, **kw)
    obj.scale = radii
    obj.location = centre
    return obj


def box(name, centre, size, **kw):
    c, s = np.asarray(centre, dtype=float), np.asarray(size, dtype=float) / 2
    corners = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * s + c
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return new_object(name, corners, faces, smooth=False, **kw)


def sharpen(obj, angle_deg=40):
    """Mark edges sharper than the angle so smooth shading keeps hard corners."""
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    lim = np.radians(angle_deg)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > lim:
            e.smooth = False
    bm.to_mesh(mesh)
    bm.free()


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    return scene
