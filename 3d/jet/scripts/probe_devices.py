"""Print Blender's version and the Cycles render devices on this box."""
import bpy

prefs = bpy.context.preferences.addons["cycles"].preferences
print("BLENDER", bpy.app.version_string)
for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        names = [f"{d.name} [{d.type}]" for d in prefs.devices if d.type == kind]
        print("DEVICES", kind, names or "none")
    except Exception as exc:  # backend not built in or not available
        print("DEVICES", kind, "unavailable:", type(exc).__name__)
