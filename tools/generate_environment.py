"""Build deterministic, original railway environment textures with Pillow.

Run from any directory: python3 tools/generate_environment.py
"""
from pathlib import Path
import math
import random
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'art'
rng = random.Random(375)


def sky():
    im = Image.new('RGB', (1280, 720))
    d = ImageDraw.Draw(im)
    for y in range(720):
        t = min(1, y / 570)
        d.line((0, y, 1280, y), fill=tuple(int(a + (b-a)*t) for a, b in zip((64, 91, 119), (203, 210, 206))))
    clouds = Image.new('RGBA', im.size)
    c = ImageDraw.Draw(clouds)
    for _ in range(130):
        x, y = rng.randrange(-160, 1400), rng.randrange(45, 320)
        w = rng.randrange(60, 260)
        c.ellipse((x, y, x+w, y+rng.randrange(12, 48)), fill=(235, 231, 219, rng.randrange(12, 38)))
    im = Image.alpha_composite(im.convert('RGBA'), clouds.filter(ImageFilter.GaussianBlur(20)))
    im.save(OUT / 'sky_atmosphere.png')


def ballast():
    im = Image.new('RGB', (512, 104), (80, 77, 70))
    d = ImageDraw.Draw(im)
    for _ in range(11000):
        x, y = rng.randrange(512), rng.randrange(104)
        v = rng.randrange(48, 125)
        d.polygon([(x,y), (x+3,y-1), (x+5,y+2), (x+1,y+3)], fill=(v, v-2, v-7))
    for x in range(-20, 540, 46):
        d.rectangle((x, 25, x+23, 37), fill=(39, 38, 34))
        d.rectangle((x+1, 26, x+21, 34), fill=(111, 106, 92))
        for ry in (27,):
            d.rectangle((x+5, ry-3, x+17, ry+4), fill=(48, 46, 41))
            d.ellipse((x+7, ry-1, x+10, ry+2), fill=(160, 154, 136))
    # Pure side elevation: both running rails overlap in projection.
    # One rail head prevents the train appearing between two displaced tracks.
    for y in (23,):
        d.rectangle((0,y-1,512,y+4), fill=(52,49,44))
        d.line((0,y-2,512,y-2), fill=(192,193,183), width=2)
        d.line((0,y,512,y), fill=(121,126,126))
    im.save(OUT / 'track_ballast.png')


def landscape():
    im = Image.new('RGBA', (2048, 320))
    d = ImageDraw.Draw(im)
    for layer, base, col in [(0,180,(108,130,133,255)), (1,230,(80,106,108,255)), (2,290,(53,78,73,255))]:
        points = [(0,320)]
        for x in range(0, 2049, 8):
            y = base + 19*math.sin(x*.006+layer) + 10*math.sin(x*.017+layer*2)
            points.append((x,y))
        d.polygon(points+[(2048,320)], fill=col)
    for _ in range(650):
        x = rng.randrange(2048)
        y = int(263 + 16*math.sin(x*.006+2) + 10*math.sin(x*.017+4))
        h = rng.randrange(9,34)
        col = (rng.randrange(40,66), rng.randrange(64,85), rng.randrange(55,70),255)
        d.rectangle((x,y-h,x+2,y+18), fill=col)
        d.ellipse((x-8,y-h-5,x+10,y+3), fill=col)
    im.save(OUT / 'landscape.png')


if __name__ == '__main__':
    sky()
    ballast()
    landscape()
    print('Generated sky_atmosphere.png, track_ballast.png, landscape.png')
