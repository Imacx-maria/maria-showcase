"""Contact sheet of rendered frames.

Usage: python tools/contact.py <out.jpg> <columns> <tile width> <frame.png> [...]
Each tile is labelled with its frame number (from the file name).
"""
import re
import sys

from PIL import Image, ImageDraw


def main():
    out, cols, tile_w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    paths = sys.argv[4:]
    first = Image.open(paths[0])
    tile_h = round(tile_w * first.height / first.width)
    rows = -(-len(paths) // cols)
    gap = 6
    sheet = Image.new("RGB", (cols * tile_w + (cols + 1) * gap, rows * tile_h + (rows + 1) * gap), (10, 10, 10))
    draw = ImageDraw.Draw(sheet)
    for i, p in enumerate(paths):
        im = Image.open(p).convert("RGB").resize((tile_w, tile_h), Image.LANCZOS)
        x = gap + (i % cols) * (tile_w + gap)
        y = gap + (i // cols) * (tile_h + gap)
        sheet.paste(im, (x, y))
        m = re.search(r"(\d+)\.png$", p)
        if m:
            draw.text((x + 8, y + 6), f"f{int(m.group(1))}", fill=(244, 242, 238))
    sheet.save(out, quality=92)
    print(out, sheet.size)


if __name__ == "__main__":
    main()
