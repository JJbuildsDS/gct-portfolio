"""Blender helpers shared by the character build scripts.

Run inside Blender's Python (the `bpy` module from PyPI works headless).
Everything here is plain data in, Blender objects out, so a character script
reads as a description of the character.
"""
import bpy
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

FPS = 30


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.unit_settings.system = "METRIC"
    return scene


def srgb_hex_to_linear(hex_colour):
    hex_colour = hex_colour.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(hex_colour[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


COLOUR_LAYER = "Col"


def make_material(name, hex_colour="#FFFFFF", roughness=0.85, metallic=0.0, alpha=1.0, vertex_colours=False):
    """Flat material. With vertex_colours the mesh's own colours carry the look."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    rgba = srgb_hex_to_linear(hex_colour)
    bsdf.inputs["Base Color"].default_value = rgba
    if vertex_colours:
        node = mat.node_tree.nodes.new("ShaderNodeVertexColor")
        node.layer_name = COLOUR_LAYER
        mat.node_tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 1.0:
        mat.surface_render_method = "BLENDED"
    mat.diffuse_color = (*rgba[:3], alpha)
    return mat


def make_pattern_material(name, pixels, roughness=0.5):
    """Material with a small generated base colour texture. pixels: HxWx3 uint8, sRGB."""
    h, w = pixels.shape[:2]
    image = bpy.data.images.new(name, width=w, height=h, alpha=False)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[..., :3] = pixels[::-1].astype(np.float32) / 255.0
    image.pixels.foreach_set(rgba.ravel())
    image.file_format = "PNG"
    image.pack()
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def join(objects, name):
    """Join meshes into one object. Materials stay as separate slots."""
    objects = [o for o in objects if o is not None]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    out = bpy.context.view_layer.objects.active
    out.name = out.data.name = name
    return out


def make_mesh_object(name, verts, faces, material=None, target_tris=None, smooth_iterations=0):
    """Create a mesh object, weld it, optionally relax and decimate it."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], [tuple(int(i) for i in f) for f in faces])
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    if smooth_iterations:
        for _ in range(smooth_iterations):
            bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if target_tris and len(mesh.polygons) > target_tris:
        mod = obj.modifiers.new("decimate", "DECIMATE")
        mod.ratio = target_tris / len(mesh.polygons)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    if material is not None:
        obj.data.materials.append(material)
    return obj


def sdf_gradient(fn, points, eps):
    grad = np.empty_like(points)
    for axis in range(3):
        step = np.zeros(3)
        step[axis] = eps
        grad[:, axis] = fn(points + step) - fn(points - step)
    length = np.linalg.norm(grad, axis=1, keepdims=True)
    return grad / np.maximum(length, 1e-12)


def set_normals(obj, normals):
    obj.data.normals_split_custom_set_from_vertices([tuple(n) for n in normals])


def set_colours(obj, rgb):
    """Per-vertex colour, linear RGB in 0..1. One colour or one row per vertex."""
    mesh = obj.data
    rgb = np.asarray(rgb, dtype=np.float32)
    if rgb.ndim == 1:
        rgb = np.tile(rgb, (len(mesh.vertices), 1))
    attr = mesh.color_attributes.get(COLOUR_LAYER) or mesh.color_attributes.new(COLOUR_LAYER, "FLOAT_COLOR", "POINT")
    rgba = np.ones((len(mesh.vertices), 4), dtype=np.float32)
    rgba[:, :3] = rgb
    attr.data.foreach_set("color", rgba.ravel())
    mesh.color_attributes.active_color = attr
    mesh.color_attributes.render_color_index = list(mesh.color_attributes).index(attr)


def linear(hex_colour):
    return np.array(srgb_hex_to_linear(hex_colour)[:3], dtype=np.float32)


def mesh_from_arrays(name, verts, faces, material=None, normals=None, colours=None):
    """A mesh from explicit arrays, for parts built ring by ring."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], [tuple(int(i) for i in f) for f in faces])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for poly in mesh.polygons:
        poly.use_smooth = True
    if material is not None:
        mesh.materials.append(material)
    if normals is not None:
        set_normals(obj, normals)
    if colours is not None:
        set_colours(obj, colours)
    return obj


def vertex_positions(obj):
    out = np.empty(len(obj.data.vertices) * 3, dtype=np.float64)
    obj.data.vertices.foreach_get("co", out)
    return out.reshape(-1, 3)


def make_armature(name, bones):
    """bones: list of dicts with name, head, tail and optional parent."""
    data = bpy.data.armatures.new(name)
    arm = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for spec in bones:
        bone = data.edit_bones.new(spec["name"])
        bone.head = Vector(spec["head"])
        bone.tail = Vector(spec["tail"])
        bone.roll = spec.get("roll", 0.0)
        if spec.get("parent"):
            bone.parent = data.edit_bones[spec["parent"]]
            bone.use_connect = False
    bpy.ops.object.mode_set(mode="OBJECT")
    for pose_bone in arm.pose.bones:
        pose_bone.rotation_mode = "QUATERNION"
    return arm


def skin(obj, arm, weights, max_influences=4):
    """weights: dict of bone name to per-vertex array. Normalised here."""
    names = list(weights.keys())
    table = np.stack([np.asarray(weights[n], dtype=np.float64) for n in names], axis=1)
    table = np.clip(table, 0.0, None)
    if table.shape[1] > max_influences:
        cutoff = np.sort(table, axis=1)[:, -max_influences][:, None]
        table = np.where(table >= cutoff, table, 0.0)
    totals = table.sum(axis=1, keepdims=True)
    if np.any(totals <= 1e-9):
        raise ValueError(f"{obj.name}: {int((totals <= 1e-9).sum())} vertices have no bone weight")
    table = table / totals
    table[table < 0.01] = 0.0
    table = table / table.sum(axis=1, keepdims=True)
    for col, bone_name in enumerate(names):
        group = obj.vertex_groups.new(name=bone_name)
        column = table[:, col]
        for index in np.nonzero(column)[0]:
            group.add([int(index)], float(column[index]), "REPLACE")
    obj.parent = arm
    mod = obj.modifiers.new("armature", "ARMATURE")
    mod.object = arm


def smoothstep(edge0, edge1, x):
    t = np.clip((np.asarray(x) - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


class Animator:
    """Writes keyframes from poses given in the armature's own axes.

    A rotation of (rx, ry, rz) degrees turns the bone about its head around
    the armature x, y and z axes, as carried along by the bone's parent. That
    keeps a pose readable: rot=(30, 0, 0) on a leg always swings it the same
    way, whatever the bone's roll.
    """

    def __init__(self, arm):
        self.arm = arm
        if arm.animation_data is None:
            arm.animation_data_create()
        self.rest = {b.name: b.matrix_local.to_3x3() for b in arm.data.bones}
        self.actions = []
        self._last_quat = {}
        self._action = None

    def begin(self, name):
        self._clear_pose()
        action = bpy.data.actions.new(name)
        self.arm.animation_data.action = action
        self._action = action
        self._last_quat = {}
        self.actions.append(action)
        return action

    def _clear_pose(self):
        for pb in self.arm.pose.bones:
            pb.location = (0, 0, 0)
            pb.rotation_quaternion = (1, 0, 0, 0)
            pb.scale = (1, 1, 1)

    def key(self, frame, poses):
        for bone_name, pose in poses.items():
            pb = self.arm.pose.bones[bone_name]
            rest = self.rest[bone_name]
            rest_inv = rest.inverted()
            rot = pose.get("rot", (0, 0, 0))
            delta = Euler([np.radians(a) for a in rot], "XYZ").to_matrix()
            quat = (rest_inv @ delta @ rest).to_quaternion()
            last = self._last_quat.get(bone_name)
            if last is not None and quat.dot(last) < 0:
                quat.negate()
            self._last_quat[bone_name] = quat.copy()
            pb.rotation_quaternion = quat
            pb.keyframe_insert("rotation_quaternion", frame=frame)
            if "loc" in pose or pose.get("key_loc"):
                pb.location = rest_inv @ Vector(pose.get("loc", (0, 0, 0)))
                pb.keyframe_insert("location", frame=frame)
            if "scale" in pose:
                scale = pose["scale"]
                pb.scale = (scale, scale, scale) if np.isscalar(scale) else scale
                pb.keyframe_insert("scale", frame=frame)

    def finish(self):
        """Move every action onto its own NLA track so each exports as a clip."""
        anim = self.arm.animation_data
        anim.action = None
        self._clear_pose()
        for action in self.actions:
            track = anim.nla_tracks.new()
            track.name = action.name
            start = int(action.frame_range[0])
            strip = track.strips.new(action.name, start, action)
            strip.name = action.name
            track.mute = True


def export_glb(path):
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
        export_def_bones=False,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_anim_slide_to_zero=True,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
        export_tangents=False,
        export_materials="EXPORT",
        export_vertex_color="MATERIAL",
    )
