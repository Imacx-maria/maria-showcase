"""Crop a reference image and draw a labelled pixel grid on it, for reading coordinates.

Usage: python refgrid.py <image> <out.png> x0 y0 x1 y1 [step] [scale]
Grid labels are in the source image's own pixel coordinates. The output contains the image:
keep it local.
"""
import sys

from PIL import Image, ImageDraw

from localonly import local_only


def main() -> None:
    src, out = sys.argv[1], local_only(sys.argv[2])
    x0, y0, x1, y1 = (int(v) for v in sys.argv[3:7])
    step = int(sys.argv[7]) if len(sys.argv) > 7 else 50
    scale = float(sys.argv[8]) if len(sys.argv) > 8 else 2.0
    im = Image.open(src).convert("RGB").crop((x0, y0, x1, y1))
    im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    draw = ImageDraw.Draw(im, "RGBA")
    for gx in range((x0 // step + 1) * step, x1, step):
        px = (gx - x0) * scale
        draw.line([(px, 0), (px, im.height)], fill=(255, 255, 0, 110), width=1)
        draw.text((px + 2, 2), str(gx), fill=(255, 255, 0, 255))
    for gy in range((y0 // step + 1) * step, y1, step):
        py = (gy - y0) * scale
        draw.line([(0, py), (im.width, py)], fill=(0, 255, 255, 110), width=1)
        draw.text((2, py + 2), str(gy), fill=(0, 255, 255, 255))
    im.save(out)
    print(out, im.size)


if __name__ == "__main__":
    main()
