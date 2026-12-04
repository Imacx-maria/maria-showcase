"""Photo and matched render side by side under one pixel grid, for measuring offsets.

Usage: python tools/gridpair.py <photo> <render.png> <out.jpg> <x0> <y0> <x1> <y1> <zoom>
Grid every 10 photo pixels, labelled every 50. The output contains the photo: keep it local.
"""
import sys

from PIL import Image, ImageDraw

from localonly import local_only


def main():
    out = local_only(sys.argv[3])
    photo = Image.open(sys.argv[1]).convert("RGB")
    model = Image.open(sys.argv[2]).convert("RGBA").resize(photo.size, Image.LANCZOS)
    bg = Image.new("RGBA", model.size, (120, 120, 120, 255))
    bg.alpha_composite(model)
    x0, y0, x1, y1, z = (int(v) for v in sys.argv[4:9])
    tiles = []
    for im in (photo, bg.convert("RGB")):
        c = im.crop((x0, y0, x1, y1)).resize(((x1 - x0) * z, (y1 - y0) * z), Image.LANCZOS)
        d = ImageDraw.Draw(c)
        for x in range(x0 - x0 % 10 + 10, x1, 10):
            d.line([((x - x0) * z, 0), ((x - x0) * z, c.height)], fill=(255, 0, 255) if x % 50 == 0 else (95, 95, 95))
            if x % 50 == 0:
                d.text(((x - x0) * z + 2, 2), str(x), fill=(255, 255, 0))
        for y in range(y0 - y0 % 10 + 10, y1, 10):
            d.line([(0, (y - y0) * z), (c.width, (y - y0) * z)], fill=(255, 0, 255) if y % 50 == 0 else (95, 95, 95))
            if y % 50 == 0:
                d.text((2, (y - y0) * z + 2), str(y), fill=(255, 255, 0))
        tiles.append(c)
    sheet = Image.new("RGB", (tiles[0].width, tiles[0].height * 2 + 6))
    sheet.paste(tiles[0], (0, 0))
    sheet.paste(tiles[1], (0, tiles[0].height + 6))
    sheet.save(out, quality=92)
    print(out, sheet.size)


if __name__ == "__main__":
    main()
