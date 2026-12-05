"""Re-save the Hermes screenshots as JPEG without chroma subsampling, so thin coloured type stays sharp.

Usage: python scripts/capture-hermes-convert.py <raw-dir> <out-dir>
"""
import sys
from pathlib import Path

from PIL import Image

NAMES = {"01-bots": "bots", "04-chat-rune": "chat"}

raw, out = Path(sys.argv[1]), Path(sys.argv[2])
for source, name in NAMES.items():
    image = Image.open(raw / f"{source}.png").convert("RGB")
    assert image.size == (1080, 2400), image.size
    image.save(out / f"{name}.jpg", quality=96, subsampling=0)
    print(out / f"{name}.jpg", image.size)
