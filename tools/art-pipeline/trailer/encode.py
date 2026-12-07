"""The store's trailer, encoded (pnpm art:trailer; docs/LOOK_PLAN.md section 47).

Run by Blender in the background, never by hand:

    blender -b --factory-startup -P encode.py -- <frames dir> <out.mp4> <fps>

Blender's sequencer reads the frames store-trailer.ts drew, in order, and writes an H.264 MP4 with
no sound, at the frames' own size. The view transform is Standard, so the colours are the frames'
own and not a film look laid over them.
"""

import os
import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1 :]
src, out, fps = args[0], args[1], int(args[2])
files = sorted(f for f in os.listdir(src) if f.endswith(".jpg"))
if not files:
    raise SystemExit(f"no frames in {src}")

scene = bpy.context.scene
render = scene.render
render.resolution_x, render.resolution_y, render.resolution_percentage = 1920, 1080, 100
render.fps, render.fps_base = fps, 1.0
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"
scene.view_settings.exposure = 0.0
scene.view_settings.gamma = 1.0

editor = scene.sequence_editor_create()
strips = editor.strips if hasattr(editor, "strips") else editor.sequences
strip = strips.new_image(
    name="frames", filepath=os.path.join(src, files[0]), channel=1, frame_start=1
)
for f in files[1:]:
    strip.elements.append(f)
scene.frame_start, scene.frame_end = 1, len(files)

settings = render.image_settings
if hasattr(settings, "media_type"):
    settings.media_type = "VIDEO"
settings.file_format = "FFMPEG"
render.ffmpeg.format = "MPEG4"
render.ffmpeg.codec = "H264"
render.ffmpeg.constant_rate_factor = "HIGH"
render.ffmpeg.ffmpeg_preset = "GOOD"
render.ffmpeg.audio_codec = "NONE"
render.use_sequencer = True
render.use_compositing = False
render.use_file_extension = False
render.filepath = out

bpy.ops.render.render(animation=True)
print(f"ENCODED {len(files)} frames to {out}")
