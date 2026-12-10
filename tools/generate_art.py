"""Generate the custom PNG sprite set used by Train Math.

Run:  python3 tools/generate_art.py

Everything is drawn with Pillow at 4x resolution and scaled down with
anti-aliasing. The result is a clean semi-realistic railway look with
transparent backgrounds, saved into assets/art/. No external images are
required.

The flagship train is a Southeastern Class 375/6 Electrostar in the
refurbished "SE" livery, colour-sampled from the real unit: dark navy body
(#000d5b), a light-grey window band (#c0c0c0) with dark windows, light-blue
(#0094ff) door edges, a dark grey roof and a yellow cab front with
"southeastern" branding. The other two units are a Thameslink Class 700
and a BR Southern Region 4CEP in green. Each train has a matching
carriage sprite so the unit looks right on the move.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "art"
OUT.mkdir(parents=True, exist_ok=True)

S = 4  # supersampling factor

# ---------- palette ----------

INK = (20, 30, 42, 255)
INK_SOFT = (52, 64, 76, 255)
STEEL = (116, 124, 132, 255)
STEEL_D = (62, 70, 78, 255)
GLASS_D = (14, 24, 34, 255)
GLASS_L = (86, 138, 164, 255)

SE_NAVY = (10, 39, 76, 255)
SE_NAVY_D = (6, 25, 51, 255)
SE_BLUE = (0, 94, 160, 255)
SE_CYAN = (0, 168, 212, 255)
SE_WHITE = (246, 248, 250, 255)
SE_WHITE_D = (216, 224, 231, 255)
SE_YELLOW = (255, 204, 40, 255)

TL_WHITE = (247, 248, 249, 255)
TL_WHITE_D = (216, 222, 227, 255)
TL_NAVY = (9, 48, 96, 255)
TL_BLUE = (0, 82, 150, 255)
TL_YELLOW = (255, 205, 38, 255)

BR_GREEN = (24, 92, 60, 255)
BR_GREEN_D = (15, 66, 43, 255)
BR_CREAM = (236, 226, 196, 255)

STONE = (198, 193, 173, 255)
BRICK = (150, 84, 64, 255)
BRICK_D = (120, 64, 49, 255)
SLATE = (74, 82, 92, 255)
WOOD = (122, 82, 52, 255)
GRASS = (104, 160, 98, 255)
PINE = (52, 112, 82, 255)

FONT_BOLD = "DejaVuSans-Bold.ttf"
FONT_COND = "DejaVuSansCondensed-Bold.ttf"


# ---------- scaling helpers ----------

def px(v):
    return int(round(v * S))


def B(box):
    return tuple(px(v) for v in box)


def P(points):
    return [(px(x), px(y)) for x, y in points]


def surface(w, h):
    img = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


# ---------- drawing primitives (base-pixel coordinates) ----------

def _maybe_composite(d, fn, colours):
    """Draw onto a scratch layer when a colour has partial alpha so it blends
    with what is already on the sprite instead of punching a hole in it."""
    if any(c is not None and len(c) == 4 and c[3] < 255 for c in colours):
        layer = Image.new("RGBA", d._image.size, (0, 0, 0, 0))
        fn(ImageDraw.Draw(layer))
        d._image.alpha_composite(layer)
    else:
        fn(d)


def rect(d, box, fill=None, outline=None, width=1):
    kw = {}
    if fill is not None:
        kw["fill"] = fill
    if outline is not None:
        kw.update(outline=outline, width=max(1, px(width)))
    _maybe_composite(d, lambda t: t.rectangle(B(box), **kw), (fill, outline))


def rr(d, box, r=2, fill=None, outline=None, width=1):
    kw = {}
    if fill is not None:
        kw["fill"] = fill
    if outline is not None:
        kw.update(outline=outline, width=max(1, px(width)))
    _maybe_composite(d, lambda t: t.rounded_rectangle(B(box), radius=px(r), **kw),
                     (fill, outline))


def ell(d, box, fill=None, outline=None, width=1):
    kw = {}
    if fill is not None:
        kw["fill"] = fill
    if outline is not None:
        kw.update(outline=outline, width=max(1, px(width)))
    _maybe_composite(d, lambda t: t.ellipse(B(box), **kw), (fill, outline))


def poly(d, points, fill=None, outline=None, width=1):
    kw = {}
    if fill is not None:
        kw["fill"] = fill
    if outline is not None:
        kw.update(outline=outline, width=max(1, px(width)))
    _maybe_composite(d, lambda t: t.polygon(P(points), **kw), (fill, outline))


def line(d, points, fill, width=1):
    _maybe_composite(d, lambda t: t.line(P(points), fill=fill, width=max(1, px(width))),
                     (fill,))


def arc(d, box, start, end, fill, width=1):
    _maybe_composite(d, lambda t: t.arc(B(box), start, end, fill=fill,
                                         width=max(1, px(width))), (fill,))


def text(d, xy, s, size, fill, font=FONT_BOLD, anchor="mm"):
    try:
        f = ImageFont.truetype(font, max(1, int(size * S)))
    except OSError:
        f = ImageFont.truetype(FONT_BOLD, max(1, int(size * S)))
    d.text((px(xy[0]), px(xy[1])), s, font=f, fill=fill, anchor=anchor)


# ---------- gradients and effects ----------

def _sample(stops, t):
    if t <= stops[0][0]:
        return stops[0][1]
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]
        p1, c1 = stops[i + 1]
        if t <= p1:
            k = (t - p0) / (p1 - p0) if p1 > p0 else 0
            return tuple(round(c0[j] + (c1[j] - c0[j]) * k) for j in range(4))
    return stops[-1][1]


def vgrad(size, stops):
    w, h = size
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        d.line([(0, y), (w, y)], fill=_sample(stops, y / max(1, h - 1)))
    return img


def _paint_mask(img, mask, stops):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    layer.paste(vgrad(img.size, stops), (0, 0), mask)
    img.alpha_composite(layer)


def grad_rounded(img, box, r, stops, outline=None, width=1.5):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(B(box), radius=px(r), fill=255)
    _paint_mask(img, mask, stops)
    if outline is not None:
        ImageDraw.Draw(img).rounded_rectangle(
            B(box), radius=px(r), outline=outline, width=max(1, px(width)))


def grad_poly(img, points, stops, outline=None, width=1.5):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).polygon(P(points), fill=255)
    _paint_mask(img, mask, stops)
    if outline is not None:
        ImageDraw.Draw(img).polygon(
            P(points), outline=outline, width=max(1, px(width)))


def glow(img, box, color, blur=2):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse(B(box), fill=color)
    layer = layer.filter(ImageFilter.GaussianBlur(px(blur)))
    img.alpha_composite(layer)


def soft_shadow(img, box, color=(10, 20, 26, 110), blur=2):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse(B(box), fill=color)
    layer = layer.filter(ImageFilter.GaussianBlur(px(blur)))
    img.alpha_composite(layer)


# ---------- reusable train parts ----------

def glass_pane(d, box, r=1.6, tint=GLASS_L):
    """"Reflective train window: dark glass with a lighter sky reflection."""
    x0, y0, x1, y1 = box
    grad_rounded(d._image, box, r, [(0.0, (26, 44, 60, 255)),
                                    (0.55, GLASS_D), (1.0, (10, 18, 26, 255))],
                 outline=INK, width=0.9)
    # sky reflected across the top
    poly(d, [(x0 + 1.5, y0 + 1.5), (x1 - 1.5, y0 + 1.5),
             (x1 - 1.5, y0 + (y1 - y0) * 0.38),
             (x0 + 1.5, y0 + (y1 - y0) * 0.56)], (tint[0], tint[1], tint[2], 90))
    # diagonal streak
    line(d, [(x0 + 3, y1 - 3), (x1 - 4, y0 + 3)], (235, 247, 253, 70), 1.1)


def wheel(d, cx, cy, r):
    ell(d, (cx - r, cy - r, cx + r, cy + r), (22, 24, 28, 255))
    ell(d, (cx - r + 0.8, cy - r + 0.8, cx + r - 0.8, cy + r - 0.8),
        (66, 70, 76, 255), outline=(16, 18, 22, 255), width=0.8)
    ell(d, (cx - r * 0.52, cy - r * 0.52, cx + r * 0.52, cy + r * 0.52),
        (128, 134, 140, 255))
    ell(d, (cx - r * 0.2, cy - r * 0.2, cx + r * 0.2, cy + r * 0.2),
        (34, 38, 44, 255))
    arc(d, (cx - r * 0.85, cy - r * 0.85, cx + r * 0.85, cy + r * 0.85),
        200, 330, (200, 206, 212, 90), 1)


def bogie(d, cx, cy, r=8, shoe=False):
    """Modern EMU bogie: frame, two axles, springs and optional 3rd-rail shoe."""
    rr(d, (cx - 17, cy - r - 3, cx + 17, cy - r + 4), 2, (48, 54, 60, 255), INK, 0.8)
    rr(d, (cx - 13, cy - r - 1, cx + 13, cy - 2), 1.5, (78, 84, 90, 255))
    for wx in (cx - 9, cx + 9):
        wheel(d, wx, cy, r)
        # axlebox
        rr(d, (wx - 3.2, cy - r * 0.4, wx + 3.2, cy + r * 0.4), 0.8, (96, 102, 108, 255), INK, 0.5)
    # suspension coils
    for wx in (cx - 13, cx + 13):
        for k in range(4):
            y = cy - r + 1 + k * 2.2
            line(d, [(wx - 2.2, y), (wx + 2.2, y + 1)], (146, 150, 154, 255), 0.8)
    if shoe:
        rect(d, (cx - 11, cy + r - 1, cx + 7, cy + r + 1.6), (32, 36, 40, 255))
        rect(d, (cx - 7, cy + r + 1, cx + 5, cy + r + 2.6), (150, 156, 162, 255))


def roof_kit(d, x0, x1, y, colour=(198, 204, 210, 255)):
    """Roof-mounted air-conditioning / ventilation boxes."""
    for x in (x0, x1):
        rr(d, (x, y - 8, x + 26, y), 2, colour, INK, 0.8)
        for k in range(3):
            line(d, [(x + 3, y - 6 + k * 2), (x + 23, y - 6 + k * 2)],
                 (150, 158, 166, 255), 0.7)


def roof_band(top, thickness=8):
    """Closed band following a body-top polyline, so curved roofs never gap."""
    return [(x, y - thickness) for x, y in top] + [(x, y) for x, y in reversed(top)]


def gangway(d, x, y0, y1, colour=(58, 62, 68, 255)):
    """Rubber gangway bellows at the end of a car."""
    rr(d, (x - 3, y0, x + 4, y1), 1.5, colour, INK, 0.9)
    for k in range(int((y1 - y0) / 4)):
        yy = y0 + 2 + k * 4
        line(d, [(x - 2.5, yy), (x + 3.5, yy)], (36, 40, 46, 255), 0.8)


def door_set(d, box, body_colour, edge, seal, leaf_split=True, windows=True):
    """Full-height sliding double door with rubber seals and door buttons."""
    x0, y0, x1, y1 = box
    grad_rounded(d._image, box, 1.2,
                 [(0.0, (body_colour[0] + 18, body_colour[1] + 18, body_colour[2] + 18, 255)),
                  (1.0, body_colour)],
                 outline=INK, width=0.8)
    # leading edges (high-visibility strips)
    rect(d, (x0, y0, x0 + 1.4, y1), edge)
    rect(d, (x1 - 1.4, y0, x1, y1), edge)
    if leaf_split:
        line(d, [((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1)], seal, 1.1)
    if windows:
        if leaf_split:
            w = (x1 - x0) / 2
            glass_pane(d, (x0 + 2.2, y0 + 5, x0 + w - 1.5, y0 + 24), 1.2)
            glass_pane(d, (x0 + w + 1.5, y0 + 5, x1 - 2.2, y0 + 24), 1.2)
            # buttons either side of the join
            ell(d, (x0 + w - 3.4, y0 + 34, x0 + w - 1.2, y0 + 36.2), (222, 226, 230, 255), INK, 0.4)
            ell(d, (x0 + w + 1.2, y0 + 34, x0 + w + 3.4, y0 + 36.2), (222, 226, 230, 255), INK, 0.4)
        else:
            glass_pane(d, (x0 + 2.2, y0 + 5, x1 - 2.2, y0 + 24), 1.2)


def unit_number(d, xy, s, colour):
    text(d, xy, s, 5.2, colour, FONT_COND, "mm")


# ---------- trains ----------

def train_electrostar():
    """Southeastern Class 375/6 Electrostar driving car, facing right.

    Refurbished "SE" livery: dark navy body with a light-grey window band,
    dark windows, light-blue door edges and a yellow cab front.
    """
    img, d = surface(256, 128)
    d._image = img

    # roof equipment
    roof_kit(d, 34, 112, 21)

    # body shell
    body = [(9, 32), (11, 25), (24, 21), (196, 21), (214, 23), (228, 28),
            (240, 36), (247, 48), (250, 60), (249, 74), (244, 88),
            (235, 97), (220, 103), (198, 106), (13, 106), (9, 98), (7, 60)]
    grad_poly(img, body, [(0.0, (0, 20, 104, 255)), (0.55, (0, 13, 91, 255)),
                          (1.0, (0, 8, 58, 255))], INK, 1.2)

    # roof
    roof = [(16, 28), (22, 21), (40, 18), (196, 18), (214, 20), (228, 25),
            (236, 31), (236, 35), (18, 35)]
    grad_poly(img, roof, [(0.0, (78, 84, 92, 255)), (1.0, (42, 46, 54, 255))],
              (26, 30, 36, 255), 0.9)
    for x in range(36, 210, 24):
        line(d, [(x, 20), (x, 32)], (30, 34, 40, 150), 0.7)

    # light-grey window band on the navy body
    band = [(11, 37), (226, 37), (234, 40), (239, 47), (239, 64),
            (235, 72), (226, 73), (11, 73), (9, 68), (9, 42)]
    grad_poly(img, band, [(0.0, (224, 229, 234, 255)), (0.5, (200, 205, 211, 255)),
                          (1.0, (176, 182, 189, 255))], INK, 1.0)

    # windows
    for a, b in ((17, 37), (40, 60), (99, 119), (122, 142), (182, 200), (203, 220)):
        glass_pane(d, (a, 40, b, 67), 1.6)
    # cab side window
    poly(d, [(223, 42), (234, 44), (236, 56), (234, 64), (223, 64)],
         GLASS_D, INK, 1.0)
    line(d, [(225, 62), (233, 47)], (210, 232, 244, 80), 1.0)

    # doors (navy with light-blue leading edges)
    door_set(d, (66, 31, 92, 105), (0, 16, 84, 255), (0, 148, 255, 255), (0, 4, 30, 255))
    door_set(d, (148, 31, 174, 105), (0, 16, 84, 255), (0, 148, 255, 255), (0, 4, 30, 255))

    # branding on the navy lower body
    text(d, (120, 86), "southeastern", 8.2, (232, 238, 244, 255), FONT_COND, "mm")
    unit_number(d, (39, 89), "375 620", (222, 230, 240, 255))

    # yellow cab front
    nose = [(226, 29), (238, 32), (247, 41), (251, 53), (252, 66),
            (250, 78), (245, 90), (236, 99), (226, 103), (224, 103), (224, 29)]
    grad_poly(img, nose, [(0.0, (255, 220, 88, 255)), (0.45, SE_YELLOW),
                          (1.0, (226, 166, 18, 255))], INK, 1.1)

    # windscreen
    screen = [(228, 37), (239, 40), (246, 49), (247, 62), (243, 71), (232, 68), (228, 64)]
    grad_poly(img, screen, [(0.0, (44, 68, 84, 255)), (1.0, (12, 20, 28, 255))], INK, 1.0)
    poly(d, [(230, 39), (238, 41.5), (242, 48), (233, 47)], (150, 190, 210, 90))
    line(d, [(230, 65), (237, 47)], (210, 236, 248, 70), 1.1)

    # destination display
    rr(d, (229, 30.5, 246, 36), 1, (12, 14, 18, 255), INK, 0.6)
    for k in range(7):
        rect(d, (230.5 + k * 2, 32.2, 231.6 + k * 2, 34.2), (255, 176, 36, 255))

    # headlight + tail light
    glow(img, (238, 73, 246, 81), (255, 246, 200, 170), 1.6)
    ell(d, (240, 75, 245, 80), (255, 250, 224, 255), INK, 0.6)
    ell(d, (247, 83, 251, 87), (212, 42, 38, 255), INK, 0.5)

    # coupler
    rr(d, (239, 99, 255, 105), 1.2, (46, 50, 56, 255), INK, 0.8)
    rr(d, (246, 101, 255, 104), 0.8, (168, 152, 54, 255), INK, 0.5)

    # gangway and buffers at the left end
    gangway(d, 6, 40, 96)
    rr(d, (0, 94, 12, 101), 1.2, (42, 46, 52, 255), INK, 0.8)

    # underframe equipment
    rect(d, (12, 100, 224, 106), (50, 54, 60, 255), INK, 0.8)
    rr(d, (56, 99, 104, 106), 1.2, (76, 82, 88, 255), INK, 0.6)
    rr(d, (118, 99, 166, 106), 1.2, (76, 82, 88, 255), INK, 0.6)
    for x in range(60, 102, 5):
        line(d, [(x, 100.5), (x, 104.5)], (110, 116, 122, 255), 0.6)
    for x in range(122, 164, 5):
        line(d, [(x, 100.5), (x, 104.5)], (110, 116, 122, 255), 0.6)

    # bogies
    bogie(d, 50, 112, 8, shoe=True)
    bogie(d, 196, 112, 8, shoe=True)

    return img


def train_desiro():
    """Thameslink Class 700 Desiro City driving car, facing right."""
    img, d = surface(256, 112)
    d._image = img

    roof_kit(d, 30, 104, 19)

    body = [(9, 30), (13, 22), (30, 19), (180, 19), (206, 21), (224, 27),
            (238, 36), (247, 48), (250, 60), (247, 72), (240, 84),
            (228, 92), (212, 97), (14, 97), (9, 90), (7, 54)]
    grad_poly(img, body, [(0.0, TL_WHITE), (0.55, (238, 241, 243, 255)),
                          (1.0, TL_WHITE_D)], INK, 1.2)

    roof = [(16, 27), (24, 20), (42, 17), (196, 17), (218, 19), (230, 24),
            (236, 29), (236, 33), (18, 33)]
    grad_poly(img, roof, [(0.0, (228, 233, 237, 255)), (1.0, (172, 180, 188, 255))],
              (92, 100, 108, 255), 0.9)
    for x in range(34, 208, 26):
        line(d, [(x, 19), (x, 30)], (148, 156, 164, 140), 0.7)

    band = [(11, 34), (226, 34), (235, 38), (240, 48), (240, 63),
            (236, 70), (226, 74), (11, 74), (9, 68), (9, 40)]
    grad_poly(img, band, [(0.0, (14, 44, 84, 255)), (1.0, (6, 24, 48, 255))], INK, 1.0)
    line(d, [(11, 75.5), (227, 75.5)], (0, 148, 196, 200), 1.1)

    for a, b in ((17, 36), (39, 59), (98, 118), (121, 141), (180, 198), (201, 219)):
        glass_pane(d, (a, 38, b, 66), 1.6)

    door_set(d, (65, 30, 91, 96), TL_BLUE, (225, 232, 238, 255), (4, 16, 30, 255))
    door_set(d, (147, 30, 173, 96), TL_BLUE, (225, 232, 238, 255), (4, 16, 30, 255))

    text(d, (120, 83), "Thameslink", 8.4, TL_NAVY, FONT_COND, "mm")
    unit_number(d, (38, 86), "700 112", TL_NAVY)

    nose = [(226, 29), (238, 33), (247, 42), (251, 54), (252, 66),
            (249, 77), (243, 87), (234, 94), (226, 96), (224, 96), (224, 29)]
    grad_poly(img, nose, [(0.0, (255, 222, 96, 255)), (0.5, TL_YELLOW),
                          (1.0, (224, 162, 16, 255))], INK, 1.1)

    screen = [(228, 36), (239, 40), (246, 50), (247, 63), (242, 72), (231, 68), (228, 62)]
    grad_poly(img, screen, [(0.0, (46, 66, 84, 255)), (1.0, (10, 18, 26, 255))], INK, 1.0)
    poly(d, [(230, 38), (238, 41), (242, 48), (233, 47)], (150, 190, 210, 90))
    line(d, [(230, 64), (236, 48)], (208, 234, 246, 70), 1.0)

    rr(d, (229, 30, 246, 35), 1, (10, 12, 16, 255), INK, 0.6)
    for k in range(7):
        rect(d, (230.5 + k * 2, 31.4, 231.6 + k * 2, 33.4), (255, 178, 40, 255))

    glow(img, (238, 73, 246, 81), (255, 246, 200, 170), 1.5)
    ell(d, (240, 75, 245, 80), (255, 250, 224, 255), INK, 0.6)
    ell(d, (247, 82, 251, 86), (212, 42, 38, 255), INK, 0.5)
    rr(d, (239, 92, 255, 99), 1.2, (46, 50, 56, 255), INK, 0.8)

    gangway(d, 6, 38, 88)
    rr(d, (0, 86, 12, 93), 1.2, (42, 46, 52, 255), INK, 0.8)

    rect(d, (12, 92, 222, 97), (50, 54, 60, 255), INK, 0.8)
    rr(d, (54, 91, 102, 97), 1.2, (76, 82, 88, 255), INK, 0.6)
    rr(d, (116, 91, 164, 97), 1.2, (76, 82, 88, 255), INK, 0.6)
    for x in range(58, 100, 5):
        line(d, [(x, 92.5), (x, 95.5)], (110, 116, 122, 255), 0.6)

    bogie(d, 50, 102, 7.5, shoe=True)
    bogie(d, 192, 102, 7.5, shoe=True)

    return img


def train_cep():
    """BR Southern Region 4CEP slam-door EMU driving car, facing right."""
    img, d = surface(256, 132)
    d._image = img

    # curved roof band hugging the body top
    roof = roof_band([(10, 40), (14, 30), (28, 25), (70, 23), (170, 23),
                      (196, 26), (214, 32), (228, 42)], 8)
    grad_poly(img, roof, [(0.0, (120, 128, 136, 255)), (1.0, (58, 64, 72, 255))],
              (38, 44, 52, 255), 1.0)

    body = [(10, 40), (14, 30), (28, 25), (70, 23), (170, 23), (196, 26),
            (214, 32), (228, 42), (236, 54), (238, 68), (236, 84),
            (228, 96), (214, 104), (196, 108), (14, 108), (10, 100), (8, 60)]
    grad_poly(img, body, [(0.0, (40, 116, 78, 255)), (0.5, BR_GREEN),
                          (1.0, BR_GREEN_D)], INK, 1.2)

    # cream waist stripe
    rect(d, (14, 84, 232, 86.5), (222, 212, 182, 180))

    # windows with cream frames
    for a, b in ((22, 58), (88, 126), (162, 198)):
        rr(d, (a, 43, b, 74), 3, BR_CREAM, INK, 0.9)
        glass_pane(d, (a + 2, 45, b - 2, 68), 2.4)
        # sliding vent
        line(d, [((a + b) / 2, 45), ((a + b) / 2, 68)], (54, 62, 70, 255), 0.8)

    # slam doors
    for x0 in (64, 140):
        rr(d, (x0, 31, x0 + 20, 107), 1.5, (32, 104, 70, 255), INK, 0.9)
        glass_pane(d, (x0 + 3, 41, x0 + 17, 68), 1.6)
        rect(d, (x0, 80, x0 + 20, 82), (206, 196, 168, 150))
        # brass handle and grab rail
        rr(d, (x0 + 15, 74, x0 + 16.6, 82), 0.6, (212, 176, 92, 255), INK, 0.4)
        line(d, [(x0 + 2, 36), (x0 + 2, 100)], (196, 204, 200, 160), 0.8)
        # step
        rr(d, (x0 + 1, 106, x0 + 19, 109), 0.8, (52, 56, 60, 255), INK, 0.5)

    text(d, (116, 92), "BRITISH RAILWAYS", 5.6, (224, 216, 190, 255), FONT_COND, "mm")
    unit_number(d, (196, 92), "4CEP", BR_CREAM)

    # yellow cab front
    nose = [(226, 34), (238, 42), (243, 54), (245, 70), (243, 84),
            (236, 96), (226, 103), (222, 103), (222, 34)]
    grad_poly(img, nose, [(0.0, (255, 222, 96, 255)), (0.55, SE_YELLOW),
                          (1.0, (222, 160, 16, 255))], INK, 1.0)

    # two-pane windscreen
    for a, b in ((226, 237), (239, 246)):
        rr(d, (a, 40, b, 66), 2, GLASS_D, INK, 0.9)
        line(d, [(a + 2, 63), (b - 2, 44)], (205, 230, 244, 70), 0.9)

    # headcode box
    rr(d, (228, 31, 246, 37), 1, (16, 18, 22, 255), INK, 0.6)
    for k in range(5):
        ell(d, (230.5 + k * 3, 33, 232.6 + k * 3, 35.1), (238, 240, 238, 220))

    # headlight
    glow(img, (241, 74, 248, 81), (255, 246, 200, 160), 1.4)
    ell(d, (243, 76, 247, 80), (255, 250, 224, 255), INK, 0.5)
    ell(d, (247, 86, 251, 90), (206, 40, 36, 255), INK, 0.4)

    # buffers and screw coupling
    ell(d, (244, 91, 254, 101), (52, 56, 62, 255), INK, 0.8)
    ell(d, (246, 93, 252, 99), (176, 182, 188, 255))
    rr(d, (244, 103, 255, 108), 1, (44, 48, 54, 255), INK, 0.7)

    gangway(d, 7, 44, 98)
    rr(d, (0, 98, 14, 106), 1.2, (42, 46, 52, 255), INK, 0.8)

    rect(d, (14, 108, 214, 112), (48, 52, 58, 255), INK, 0.8)
    rr(d, (48, 106, 100, 112), 1.2, (74, 80, 86, 255), INK, 0.6)
    rr(d, (118, 106, 170, 112), 1.2, (74, 80, 86, 255), INK, 0.6)

    bogie(d, 54, 115, 9, shoe=False)
    bogie(d, 196, 115, 9, shoe=False)

    return img

# ---------- carriages ----------

def carriage_modern(opts):
    """224x112 EMU trailer with a modern sliding-door livery."""
    img, d = surface(224, 112)
    d._image = img

    kit_x0, kit_x1 = opts.get("kit_x", (24, 150))
    roof_kit(d, kit_x0, kit_x1, 21)

    body = [(8, 30), (10, 24), (22, 21), (196, 21), (206, 23), (212, 28),
            (216, 34), (218, 60), (217, 86), (213, 94), (204, 99),
            (196, 101), (18, 101), (10, 97), (7, 88), (6, 36)]
    grad_poly(img, body, opts["body_stops"], INK, 1.2)

    roof = [(12, 27), (20, 21), (36, 18), (190, 18), (204, 20), (212, 25),
            (214, 30), (214, 33), (14, 33)]
    grad_poly(img, roof,
              opts.get("roof_stops", [(0.0, (230, 235, 239, 255)), (1.0, (174, 182, 190, 255))]),
              opts.get("roof_outline", (94, 102, 110, 255)), 0.9)
    for x in range(34, 202, 24):
        line(d, [(x, 20), (x, 31)], opts.get("roof_line", (150, 158, 166, 140)), 0.7)

    band = [(9, 35), (210, 35), (214, 38), (215, 48), (215, 64),
            (212, 72), (205, 75), (9, 75), (7, 69), (7, 42)]
    grad_poly(img, band, opts["band_stops"], INK, 1.0)
    line(d, [(9, 76.5), (208, 76.5)], opts["accent"], 1.1)

    if opts.get("pantograph"):
        pantograph(d, 110, 6, 19)

    for a, b in ((13, 30), (33, 49), (84, 103), (106, 124), (158, 181), (183, 206)):
        glass_pane(d, (a, 39, b, 66), 1.6, opts["glass"])

    door_set(d, (55, 30, 81, 96), opts["door"], opts["edge"], opts["seal"])
    door_set(d, (130, 30, 156, 96), opts["door"], opts["edge"], opts["seal"])

    text(d, (105, 82), opts["wordmark"], 7.4, opts["word_colour"], FONT_COND, "mm")
    unit_number(d, (40, 86), opts["number"], opts["word_colour"])

    gangway(d, 6, 42, 92, opts.get("gangway", (58, 62, 68, 255)))
    gangway(d, 218, 42, 92, opts.get("gangway", (58, 62, 68, 255)))
    rr(d, (0, 94, 12, 100), 1.2, (42, 46, 52, 255), INK, 0.8)
    rr(d, (212, 94, 224, 100), 1.2, (42, 46, 52, 255), INK, 0.8)

    rect(d, (10, 96, 214, 101), (50, 54, 60, 255), INK, 0.8)
    rr(d, (44, 94, 92, 101), 1.2, (76, 82, 88, 255), INK, 0.6)
    rr(d, (120, 94, 168, 101), 1.2, (76, 82, 88, 255), INK, 0.6)
    for x in range(48, 90, 5):
        line(d, [(x, 95.5), (x, 99.5)], (110, 116, 122, 255), 0.6)
    for x in range(124, 166, 5):
        line(d, [(x, 95.5), (x, 99.5)], (110, 116, 122, 255), 0.6)

    bogie(d, 44, 104, 7.5, shoe=True)
    bogie(d, 180, 104, 7.5, shoe=True)

    return img


def pantograph(d, cx, top, base):
    """Raised single-arm pantograph drawn on the roof of a carriage."""
    for x in (cx - 24, cx + 20):
        rect(d, (x, base - 2, x + 4, base + 1.5), (86, 92, 98, 255), INK, 0.5)
    line(d, [(cx - 22, base - 1), (cx - 4, top + 7)], (56, 60, 66, 255), 1.4)
    line(d, [(cx + 22, base - 1), (cx - 4, top + 7)], (56, 60, 66, 255), 1.4)
    line(d, [(cx - 4, top + 7), (cx + 8, top + 6)], (72, 78, 84, 255), 1.2)
    line(d, [(cx - 10, top + 6), (cx + 14, top + 6)], (44, 48, 54, 255), 1.6)
    line(d, [(cx - 10, top + 5), (cx + 14, top + 5)], (176, 182, 188, 255), 0.7)


def carriage_cep():
    """224x112 BR Southern Region 4CEP slam-door trailer."""
    img, d = surface(224, 112)
    d._image = img

    roof = roof_band([(9, 38), (13, 29), (26, 24), (66, 22), (158, 22),
                      (186, 25), (204, 31), (213, 40)], 8)
    grad_poly(img, roof, [(0.0, (118, 126, 134, 255)), (1.0, (58, 64, 72, 255))],
              (38, 44, 52, 255), 1.0)

    body = [(9, 38), (13, 29), (26, 24), (66, 22), (158, 22), (186, 25),
            (204, 31), (213, 40), (217, 52), (217, 76), (212, 88),
            (202, 96), (188, 100), (18, 100), (11, 94), (7, 84), (6, 46)]
    grad_poly(img, body, [(0.0, (40, 116, 78, 255)), (0.5, BR_GREEN),
                          (1.0, BR_GREEN_D)], INK, 1.2)

    rect(d, (12, 82, 210, 84.5), (222, 212, 182, 170))

    for a, b in ((14, 45), (74, 112), (172, 210)):
        rr(d, (a, 40, b, 71), 3, BR_CREAM, INK, 0.9)
        glass_pane(d, (a + 2, 42, b - 2, 65), 2.2)
        line(d, [((a + b) / 2, 42), ((a + b) / 2, 65)], (54, 62, 70, 255), 0.8)

    for x0 in (50, 150):
        rr(d, (x0, 29, x0 + 17, 99), 1.4, (32, 104, 70, 255), INK, 0.9)
        glass_pane(d, (x0 + 2.5, 39, x0 + 14.5, 65), 1.4)
        rect(d, (x0, 78, x0 + 17, 80), (206, 196, 168, 140))
        rr(d, (x0 + 12.5, 72, x0 + 14, 80), 0.6, (212, 176, 92, 255), INK, 0.4)
        line(d, [(x0 + 1.5, 34), (x0 + 1.5, 94)], (196, 204, 200, 160), 0.7)
        rr(d, (x0 + 1, 98, x0 + 16, 101), 0.8, (52, 56, 60, 255), INK, 0.5)

    text(d, (127, 90), "BRITISH RAILWAYS", 5.6, (224, 216, 190, 255), FONT_COND, "mm")
    unit_number(d, (192, 90), "4CEP", BR_CREAM)

    gangway(d, 6, 40, 96, (46, 50, 56, 255))
    gangway(d, 218, 40, 96, (46, 50, 56, 255))
    rr(d, (0, 93, 12, 100), 1.2, (40, 44, 50, 255), INK, 0.8)
    rr(d, (212, 93, 224, 100), 1.2, (40, 44, 50, 255), INK, 0.8)

    rect(d, (11, 96, 210, 101), (48, 52, 58, 255), INK, 0.8)
    rr(d, (46, 94, 92, 101), 1.2, (74, 80, 86, 255), INK, 0.6)
    rr(d, (120, 94, 166, 101), 1.2, (74, 80, 86, 255), INK, 0.6)

    bogie(d, 46, 104, 8, shoe=False)
    bogie(d, 176, 104, 8, shoe=False)

    return img


# ---------- station and signals ----------

def station_sprite():
    """Southeastern platform building with canopy, signage and furniture."""
    img, d = surface(256, 160)
    d._image = img

    soft_shadow(img, (8, 140, 252, 158), (26, 30, 34, 90), 3)

    # brick building
    grad_rounded(img, (24, 54, 232, 136), 3,
                 [(0.0, (170, 100, 76, 255)), (1.0, (126, 70, 52, 255))],
                 (74, 42, 32, 255), 1.2)
    for y in range(58, 134, 5):
        line(d, [(26, y), (230, y)], (118, 64, 48, 120), 0.55)
    for y in range(60, 134, 10):
        offset = 5 if (y // 10) % 2 else 0
        for x in range(30 + offset, 228, 12):
            line(d, [(x, y), (x, y + 5)], (118, 64, 48, 80), 0.5)
    rect(d, (24, 74, 232, 77.5), (204, 190, 164, 255))

    # slate roof
    poly(d, [(14, 62), (128, 22), (242, 62)], SLATE, INK, 1.2)
    poly(d, [(18, 60), (128, 26), (238, 60), (238, 54), (128, 20), (18, 54)],
         (98, 108, 118, 255))
    for k in range(1, 5):
        line(d, [(24 + k * 22, 60 - k * 3), (232 - k * 22, 60 - k * 3)],
             (58, 66, 74, 130), 0.6)
    rr(d, (196, 18, 212, 48), 1.5, BRICK_D, INK, 1.0)
    rect(d, (196, 16, 212, 21), (84, 50, 40, 255), INK, 0.8)
    for x in (199, 206):
        rr(d, (x, 10, x + 4, 17), 0.8, (70, 44, 36, 255), INK, 0.6)

    # canopy fascia
    grad_rounded(img, (6, 60, 250, 74), 2,
                 [(0.0, (20, 56, 102, 255)), (1.0, (8, 30, 58, 255))], INK, 1.0)
    rect(d, (6, 73, 250, 75), (182, 194, 202, 255))
    line(d, [(8, 61), (248, 61)], (0, 152, 202, 210), 1.0)
    for x in (28, 90, 166, 228):
        rect(d, (x, 75, x + 3, 132), (172, 178, 182, 255), INK, 0.6)
        rect(d, (x - 1, 75, x + 4, 77.5), (120, 128, 134, 255))

    # branding board
    rr(d, (84, 63, 172, 72), 1.5, (248, 250, 252, 255), INK, 0.8)
    text(d, (128, 68), "southeastern", 6.6, SE_NAVY, FONT_COND, "mm")

    # clock
    ell(d, (206, 62, 220, 76), (248, 250, 252, 255), INK, 0.7)
    ell(d, (209, 65, 217, 73), (226, 232, 236, 255))
    line(d, [(213, 69), (213, 65.5)], INK, 0.7)
    line(d, [(213, 69), (216, 71)], INK, 0.7)

    # sash windows
    for a, b in ((36, 62), (74, 100), (156, 182), (194, 220)):
        rr(d, (a, 84, b, 110), 2, (232, 226, 206, 255), INK, 0.8)
        glass_pane(d, (a + 2, 86, b - 2, 107), 1.4)
        line(d, [((a + b) / 2, 86), ((a + b) / 2, 107)], (70, 78, 86, 200), 0.6)

    # entrance
    rr(d, (108, 92, 148, 132), 2, (54, 36, 28, 255), INK, 1.0)
    rect(d, (110, 96, 146, 128), (86, 58, 42, 255))
    line(d, [(128, 96), (128, 128)], (54, 36, 28, 255), 0.8)
    for y in (104, 116):
        line(d, [(112, y), (126, y)], (70, 48, 36, 255), 0.6)
        line(d, [(130, y), (144, y)], (70, 48, 36, 255), 0.6)
    rr(d, (108, 85, 148, 93), 1.5, (18, 52, 96, 255), INK, 0.8)
    text(d, (128, 89), "WAY OUT", 3.6, (240, 244, 248, 255), FONT_BOLD, "mm")

    # bench
    rect(d, (14, 120, 58, 124), (152, 106, 68, 255), INK, 0.6)
    rect(d, (14, 126, 58, 129), (152, 106, 68, 255), INK, 0.6)
    rect(d, (16, 124, 19, 134), (60, 64, 68, 255))
    rect(d, (53, 124, 56, 134), (60, 64, 68, 255))

    # departure board
    rr(d, (160, 112, 214, 126), 1.5, (14, 18, 22, 255), INK, 0.7)
    for k in range(3):
        line(d, [(164, 115 + k * 3.4), (196, 115 + k * 3.4)], (255, 176, 36, 220), 1.0)

    # poster
    rr(d, (222, 82, 246, 108), 1.5, (240, 242, 244, 255), INK, 0.7)
    rect(d, (225, 85, 243, 99), (0, 120, 180, 255))
    rect(d, (225, 100, 243, 105), (255, 204, 40, 255))

    # platform in front of the building
    grad_rounded(img, (0, 132, 256, 158), 2,
                 [(0.0, (212, 207, 190, 255)), (1.0, (174, 169, 151, 255))],
                 (84, 90, 94, 255), 1.0)
    rect(d, (0, 132, 256, 136.5), (255, 205, 45, 255))
    rect(d, (0, 136.5, 256, 138), (226, 184, 34, 255))
    for x in range(6, 252, 8):
        ell(d, (x, 139.6, x + 2.4, 142), (178, 160, 98, 255))
    line(d, [(0, 156.5), (256, 156.5)], (122, 118, 103, 170), 0.8)

    return img


def signal_lamp(lit):
    """UK colour-light signal head. Red and green sprites are separate."""
    img, d = surface(64, 64)
    d._image = img

    rect(d, (29, 52, 35, 63), (56, 60, 64, 255), INK, 0.7)
    grad_rounded(img, (12, 4, 52, 56), 4,
                 [(0.0, (40, 44, 48, 255)), (1.0, (18, 20, 24, 255))],
                 (206, 210, 214, 255), 1.2)

    lamps = [(16, "red"), (30, "amber"), (44, "green")]
    for cy, colour in lamps:
        # hood
        arc(d, (23, cy - 11, 41, cy + 3), 180, 360, (10, 12, 14, 255), 2.4)
        if colour == lit:
            tint = {"red": (255, 64, 58), "amber": (255, 186, 40),
                    "green": (54, 232, 120)}[colour]
            glow(img, (24, cy - 8, 40, cy + 8), tint + (150,), 2.2)
            ell(d, (25, cy - 7, 39, cy + 7), tint + (255,), (12, 14, 16, 255), 0.7)
            ell(d, (28, cy - 5, 34, cy - 1), (255, 255, 255, 190))
        else:
            ell(d, (25, cy - 7, 39, cy + 7), (22, 25, 28, 255),
                (10, 12, 14, 255), 0.7)
            ell(d, (28, cy - 4, 33, cy), (60, 66, 70, 255))

    rr(d, (22, 48, 42, 53), 1, (226, 230, 234, 255), INK, 0.5)
    text(d, (32, 50.5), "SE", 2.8, (30, 34, 38, 255), FONT_BOLD, "mm")

    return img


def steam_puff():
    img, d = surface(96, 96)
    puffs = [(46, 50, 26, 110), (28, 56, 20, 90), (66, 52, 20, 90),
             (42, 32, 18, 80), (56, 68, 18, 70), (20, 40, 14, 60),
             (74, 36, 13, 55)]
    for cx, cy, r, a in puffs:
        ell(d, (cx - r, cy - r, cx + r, cy + r), (246, 250, 253, a))
    img = img.filter(ImageFilter.GaussianBlur(2.4 * S))
    d2 = ImageDraw.Draw(img)
    for cx, cy, r, a in ((44, 46, 13, 120), (58, 58, 10, 90), (32, 58, 10, 80)):
        ell(d2, (cx - r, cy - r, cx + r, cy + r), (252, 254, 255, a))
    img = img.filter(ImageFilter.GaussianBlur(1.3 * S))
    return img


# ---------- scenery ----------

def tree_sprite():
    img, d = surface(128, 160)
    d._image = img
    soft_shadow(img, (18, 144, 112, 158), (18, 28, 22, 120), 3)

    grad_poly(img, [(58, 154), (56, 122), (60, 98), (66, 88), (72, 96),
                    (74, 120), (72, 154)],
              [(0.0, (126, 90, 58, 255)), (1.0, (72, 48, 32, 255))],
              (46, 30, 20, 255), 0.9)
    line(d, [(66, 116), (44, 94)], (96, 66, 44, 255), 2)
    line(d, [(68, 106), (90, 84)], (96, 66, 44, 255), 2)
    line(d, [(60, 112), (60, 148)], (64, 42, 28, 255), 0.7)

    ell(d, (8, 44, 120, 128), (42, 96, 62, 255))
    ell(d, (16, 28, 112, 112), (58, 122, 74, 255))
    ell(d, (26, 14, 102, 88), (78, 146, 88, 255))

    clumps = [(34, 46, 18, 14, (96, 164, 98)), (60, 28, 20, 14, (110, 176, 104)),
              (88, 44, 18, 14, (84, 150, 90)), (24, 74, 16, 12, (72, 136, 82)),
              (96, 72, 16, 12, (92, 158, 94)), (62, 58, 22, 16, (104, 170, 100))]
    for cx, cy, rx, ry, c in clumps:
        ell(d, (cx - rx, cy - ry, cx + rx, cy + ry), c)

    for x, y in [(30, 38), (48, 26), (70, 34), (92, 54), (20, 64),
                 (50, 68), (76, 72), (104, 88), (38, 92), (60, 100)]:
        ell(d, (x, y, x + 4, y + 3), (142, 198, 122, 180))

    return img


def pine_sprite():
    img, d = surface(128, 176)
    d._image = img
    soft_shadow(img, (22, 160, 106, 174), (18, 28, 22, 120), 3)

    grad_poly(img, [(59, 172), (58, 142), (61, 118), (67, 118), (70, 142), (69, 172)],
              [(0.0, (116, 84, 56, 255)), (1.0, (66, 44, 30, 255))],
              (44, 28, 20, 255), 0.8)

    tiers = [(114, 58), (96, 50), (78, 42), (62, 34), (48, 27), (36, 20)]
    for i, (base, w) in enumerate(tiers):
        shade = 44 + i * 6
        poly(d, [(64, base - 30), (64 - w, base), (64 + w, base)],
             (shade - 8, shade + 50, shade + 22, 255), (28, 66, 46, 255), 0.8)
        line(d, [(64, base - 28), (64 - w + 4, base - 2)],
             (120, 172, 120, 90), 0.8)

    for x, y in [(52, 80), (76, 64), (46, 100), (84, 92), (58, 120), (74, 112)]:
        line(d, [(x, y), (x - 3, y + 5)], (34, 78, 56, 255), 0.6)
        line(d, [(x, y), (x + 3, y + 5)], (34, 78, 56, 255), 0.6)

    return img


def cow_sprite():
    img, d = surface(128, 96)
    d._image = img
    soft_shadow(img, (18, 82, 116, 94), (20, 26, 20, 110), 2)

    for x in (30, 44, 80, 94):
        rr(d, (x, 62, x + 8, 88), 1, (234, 234, 230, 255), INK, 0.6)
        rect(d, (x, 84, x + 8, 89), (40, 38, 36, 255))

    line(d, [(24, 42), (14, 52), (16, 66)], (60, 58, 54, 255), 2)
    ell(d, (13, 64, 19, 70), (60, 58, 54, 255))

    grad_rounded(img, (20, 28, 100, 74), 14,
                 [(0.0, (250, 250, 246, 255)), (1.0, (214, 214, 208, 255))],
                 INK, 1.0)
    poly(d, [(28, 34), (44, 30), (50, 44), (40, 56), (26, 50)], (38, 38, 40, 255))
    poly(d, [(66, 32), (84, 30), (94, 42), (84, 56), (68, 50)], (38, 38, 40, 255))
    ell(d, (34, 50, 48, 62), (38, 38, 40, 255))
    ell(d, (52, 68, 72, 78), (236, 178, 180, 255), INK, 0.6)

    rr(d, (94, 28, 124, 60), 8, (248, 248, 244, 255), INK, 1.0)
    poly(d, [(104, 30), (112, 26), (120, 34), (112, 40)], (38, 38, 40, 255))
    ell(d, (102, 38, 108, 44), (30, 30, 32, 255))
    ell(d, (110, 44, 122, 56), (238, 170, 172, 255), INK, 0.6)
    ell(d, (114, 48, 118, 52), (40, 30, 30, 255))
    ell(d, (92, 28, 102, 36), (238, 232, 226, 255), INK, 0.6)
    line(d, [(100, 28), (96, 22)], (200, 190, 170, 255), 1.6)
    line(d, [(108, 26), (106, 20)], (200, 190, 170, 255), 1.6)

    return img


def house_sprite():
    img, d = surface(128, 144)
    d._image = img
    soft_shadow(img, (12, 136, 116, 144), (20, 24, 28, 100), 2)

    grad_rounded(img, (20, 52, 112, 134), 2,
                 [(0.0, (216, 192, 160, 255)), (1.0, (190, 160, 128, 255))],
                 (90, 66, 50, 255), 1.0)
    for y in range(56, 132, 6):
        line(d, [(22, y), (110, y)], (150, 116, 88, 90), 0.5)

    poly(d, [(10, 54), (66, 16), (122, 54)], (84, 92, 102, 255), INK, 1.0)
    poly(d, [(16, 52), (66, 22), (116, 52), (116, 48), (66, 18), (16, 48)],
         (108, 116, 126, 255))
    for k in range(1, 4):
        line(d, [(24 + k * 18, 52 - k * 4), (108 - k * 18, 52 - k * 4)],
             (62, 70, 78, 120), 0.6)

    rr(d, (92, 20, 106, 46), 1.5, BRICK, INK, 0.9)
    rect(d, (91, 18, 107, 23), (70, 50, 40, 255), INK, 0.7)
    for x in (94, 100):
        rr(d, (x, 12, x + 3.5, 18), 0.7, (74, 48, 38, 255), INK, 0.5)

    for a, b in ((30, 52), (80, 102)):
        for y in (62, 96):
            rr(d, (a, y, b, y + 22), 1.5, (242, 236, 220, 255), INK, 0.8)
            glass_pane(d, (a + 2, y + 2, b - 2, y + 20), 1.2)
            line(d, [(a + 2, y + 11), (b - 2, y + 11)], (242, 236, 220, 255), 1.0)

    rr(d, (58, 100, 78, 134), 1.5, (48, 74, 100, 255), INK, 0.9)
    rect(d, (61, 104, 75, 118), GLASS_D, INK, 0.5)
    ell(d, (72, 120, 74, 122), (220, 190, 80, 255))
    rect(d, (56, 132, 80, 135), (172, 166, 150, 255), INK, 0.5)

    for a, b in ((4, 34), (94, 124)):
        ell(d, (a, 120, b, 142), (52, 108, 64, 255))
        for x in range(a + 4, b - 3, 7):
            ell(d, (x, 118, x + 6, 126), (66, 124, 76, 255))

    return img


def office_sprite():
    img, d = surface(128, 176)
    d._image = img
    soft_shadow(img, (14, 166, 118, 176), (20, 26, 32, 100), 3)

    grad_rounded(img, (14, 14, 114, 172), 2,
                 [(0.0, (226, 228, 228, 255)), (1.0, (186, 190, 192, 255))],
                 (92, 98, 102, 255), 1.0)

    grad_rounded(img, (20, 22, 108, 164), 0,
                 [(0.0, (182, 212, 228, 255)), (0.5, (124, 172, 198, 255)),
                  (1.0, (76, 122, 152, 255))])

    for y in range(28, 164, 12):
        line(d, [(20, y), (108, y)], (66, 92, 108, 200), 0.8)
    for x in range(28, 108, 12):
        line(d, [(x, 22), (x, 164)], (66, 92, 108, 170), 0.7)

    for x, y in [(30, 40), (54, 76), (78, 52), (42, 112), (90, 100), (66, 136)]:
        rect(d, (x, y, x + 8, y + 7), (255, 224, 150, 150))

    rr(d, (30, 8, 58, 20), 1.5, (162, 168, 172, 255), INK, 0.8)
    rr(d, (70, 10, 94, 20), 1.5, (162, 168, 172, 255), INK, 0.8)
    line(d, [(80, 10), (80, 4)], (110, 116, 120, 255), 1.0)

    rr(d, (50, 146, 78, 172), 1.5, (40, 52, 64, 255), INK, 0.9)
    rect(d, (54, 150, 74, 168), GLASS_D)

    rr(d, (42, 130, 86, 140), 1, (248, 250, 252, 255), INK, 0.6)
    text(d, (64, 135), "OFFICES", 4.2, SE_NAVY, FONT_COND, "mm")

    return img


def building_sprite():
    img, d = surface(128, 152)
    d._image = img
    soft_shadow(img, (12, 144, 116, 152), (20, 24, 28, 100), 2)

    grad_rounded(img, (12, 32, 116, 148), 2,
                 [(0.0, (178, 110, 84, 255)), (1.0, (138, 80, 60, 255))],
                 (80, 46, 34, 255), 1.0)
    for y in range(40, 142, 6):
        line(d, [(14, y), (114, y)], (110, 60, 45, 80), 0.5)

    rect(d, (10, 28, 118, 36), (206, 192, 166, 255), INK, 0.7)

    for row_y in (44, 76):
        for x in (22, 54, 86):
            rr(d, (x, row_y, x + 22, row_y + 24), 1.5, (236, 230, 214, 255), INK, 0.7)
            glass_pane(d, (x + 2, row_y + 2, x + 20, row_y + 22), 1.2)
            line(d, [(x + 2, row_y + 12), (x + 20, row_y + 12)],
                 (236, 230, 214, 255), 1.0)

    rect(d, (16, 108, 112, 142), (40, 52, 60, 255), INK, 0.8)
    rect(d, (20, 112, 70, 138), (150, 190, 206, 255), INK, 0.5)
    rect(d, (74, 112, 108, 138), (60, 74, 82, 255), INK, 0.5)
    for x in range(22, 70, 6):
        line(d, [(x, 112), (x, 138)], (226, 240, 246, 90), 0.5)

    poly(d, [(14, 104), (114, 104), (110, 112), (18, 112)], (210, 66, 60, 255), INK, 0.8)
    for x in range(18, 110, 12):
        poly(d, [(x, 104), (x + 6, 104), (x + 4, 112), (x - 2, 112)],
             (244, 240, 232, 220))

    rr(d, (30, 96, 98, 105), 1, (248, 250, 252, 255), INK, 0.6)
    text(d, (64, 100.5), "CAFE", 4.6, (150, 30, 30, 255), FONT_COND, "mm")

    return img


def wave_sprite():
    img, d = surface(160, 64)
    d._image = img

    grad_poly(img, [(0, 30), (18, 24), (38, 30), (58, 22), (80, 28),
                    (102, 20), (124, 28), (144, 22), (160, 26),
                    (160, 64), (0, 64)],
              [(0.0, (40, 132, 176, 255)), (1.0, (20, 96, 142, 255))])
    poly(d, [(0, 38), (20, 32), (44, 38), (66, 30), (88, 36), (110, 28),
             (134, 36), (160, 30), (160, 64), (0, 64)], (52, 150, 190, 255))
    poly(d, [(0, 30), (18, 24), (38, 30), (58, 22), (80, 28), (102, 20),
             (124, 28), (144, 22), (160, 26), (160, 32), (144, 28),
             (124, 34), (102, 27), (80, 34), (58, 29), (38, 36),
             (18, 31), (0, 37)], (240, 250, 252, 235))
    for x, y in [(10, 34), (30, 36), (52, 30), (74, 34), (96, 28),
                 (118, 34), (140, 30), (154, 34)]:
        ell(d, (x, y, x + 5, y + 3), (250, 253, 255, 180))

    return img


def beach_sprite():
    img, d = surface(144, 64)
    d._image = img

    grad_poly(img, [(0, 20), (18, 14), (38, 20), (60, 12), (82, 18),
                    (104, 12), (126, 18), (144, 14), (144, 64), (0, 64)],
              [(0.0, (238, 220, 174, 255)), (1.0, (214, 192, 144, 255))])
    poly(d, [(0, 50), (30, 46), (62, 52), (96, 46), (126, 52), (144, 48),
             (144, 64), (0, 64)], (202, 180, 134, 255))

    rect(d, (0, 56, 144, 64), (70, 164, 204, 255))
    line(d, [(0, 56), (18, 54), (40, 57), (64, 54), (88, 57), (112, 54),
             (136, 57), (144, 55)], (240, 250, 252, 230), 1.6)

    for x, y in [(12, 40), (26, 44), (48, 38), (70, 42), (92, 36),
                 (112, 42), (130, 38)]:
        ell(d, (x, y, x + 4, y + 2.4), (170, 150, 112, 255))

    for x in (8, 58, 100, 136):
        line(d, [(x, 24), (x - 2, 16)], (96, 150, 90, 255), 1.0)
        line(d, [(x, 24), (x + 2, 15)], (96, 150, 90, 255), 1.0)
        line(d, [(x, 24), (x, 14)], (110, 164, 100, 255), 1.0)

    return img


def person_sprite():
    img, d = surface(64, 96)
    d._image = img
    soft_shadow(img, (12, 88, 54, 95), (20, 26, 32, 110), 2)

    rr(d, (24, 66, 31, 89), 1.5, (52, 58, 68, 255), INK, 0.6)
    rr(d, (34, 66, 41, 89), 1.5, (52, 58, 68, 255), INK, 0.6)
    rect(d, (22, 87, 32, 92), (28, 30, 34, 255), INK, 0.4)
    rect(d, (33, 87, 43, 92), (28, 30, 34, 255), INK, 0.4)

    grad_rounded(img, (20, 30, 44, 72), 6,
                 [(0.0, (40, 84, 128, 255)), (1.0, (24, 54, 88, 255))],
                 INK, 0.8)
    line(d, [(22, 36), (16, 58)], (30, 66, 104, 255), 5)
    line(d, [(42, 36), (48, 58)], (30, 66, 104, 255), 5)
    ell(d, (14, 56, 19, 61), (238, 198, 158, 255))
    ell(d, (45, 56, 50, 61), (238, 198, 158, 255))

    rect(d, (22, 28, 42, 34), (206, 72, 66, 255), INK, 0.5)

    ell(d, (24, 10, 40, 28), (238, 198, 158, 255), INK, 0.7)
    poly(d, [(24, 14), (28, 8), (38, 8), (41, 14), (38, 12), (30, 12)],
         (62, 46, 38, 255))
    ell(d, (28, 17, 30, 19), (40, 34, 30, 255))
    ell(d, (35, 17, 37, 19), (40, 34, 30, 255))
    line(d, [(30, 23), (34, 23)], (150, 90, 70, 255), 0.6)

    rr(d, (44, 48, 56, 66), 2, (120, 86, 52, 255), INK, 0.6)
    line(d, [(50, 48), (46, 38)], (90, 64, 40, 255), 1.0)

    return img


def child_sprite():
    img, d = surface(56, 80)
    d._image = img
    soft_shadow(img, (10, 72, 48, 79), (20, 26, 32, 110), 2)

    rr(d, (20, 54, 26, 73), 1.2, (70, 76, 84, 255), INK, 0.5)
    rr(d, (30, 54, 36, 73), 1.2, (70, 76, 84, 255), INK, 0.5)
    rect(d, (18, 71, 27, 76), (28, 30, 34, 255), INK, 0.3)
    rect(d, (29, 71, 38, 76), (28, 30, 34, 255), INK, 0.3)

    grad_rounded(img, (17, 24, 39, 60), 5,
                 [(0.0, (38, 60, 102, 255)), (1.0, (20, 36, 66, 255))],
                 INK, 0.7)
    poly(d, [(24, 24), (32, 24), (28, 40)], (240, 242, 244, 255))
    poly(d, [(27, 28), (30, 28), (29, 36), (28, 36)], (190, 50, 50, 255))
    line(d, [(18, 30), (13, 48)], (28, 44, 78, 255), 4)
    line(d, [(38, 30), (43, 48)], (28, 44, 78, 255), 4)

    rr(d, (36, 28, 50, 52), 3, (230, 180, 50, 255), INK, 0.7)
    rr(d, (38, 32, 48, 42), 2, (200, 150, 36, 255))

    ell(d, (20, 6, 36, 24), (238, 198, 158, 255), INK, 0.6)
    poly(d, [(20, 12), (22, 5), (34, 5), (36, 12), (32, 9), (24, 9)],
         (70, 50, 38, 255))
    ell(d, (24, 13, 26, 15), (40, 34, 30, 255))
    ell(d, (31, 13, 33, 15), (40, 34, 30, 255))
    line(d, [(26, 19), (30, 19)], (150, 90, 70, 255), 0.5)

    return img


# ---------- output ----------

def save(img, name):
    img.resize((img.width // S, img.height // S), Image.Resampling.LANCZOS).save(OUT / name)
    print(name)


# ---------- reference-derived Southeastern Class 375 ----------
# These sprites are cropped straight out of the supplied side-elevation
# reference so the in-game train is literally the pictured train rather than a
# redrawn approximation.  Source: Wikimedia Commons,
# "Southeastern Class 375-6 SE Refurb.png" by WestRail642fan, CC BY-SA 4.0.
# Because the work is share-alike, these derived sprites are credited in
# ASSETS.csv and README.md.

REFERENCE = ROOT / "tools" / "reference" / "class375_se_refurb.png"

# The reference is one continuous 4-car unit in pure side elevation.  The car
# gangways sit at these x pixels (found from the alpha-coverage minima).
REF_CAR_BOUNDS = [0, 618, 1217, 1816, 2438]
REF_TOP, REF_BOTTOM = 3, 122  # trim the empty rows above the roof line


def reference_trains():
    """Crop the driving car and a trailer car from the reference image.

    Car 3 (right-hand driving car, cab facing right) becomes the locomotive and
    car 2 becomes the trailer carriage.  Cutting at the shared gangway columns
    means the crops abut exactly like the real unit when placed nose-to-tail.
    """
    ref = Image.open(REFERENCE).convert("RGBA")

    def crop_car(index):
        x0, x1 = REF_CAR_BOUNDS[index], REF_CAR_BOUNDS[index + 1]
        return ref.crop((x0, REF_TOP, x1, REF_BOTTOM))

    return crop_car(3), crop_car(2)


def save_reference(img, name):
    """Save a reference crop at its native size (no supersampling)."""
    img.save(OUT / name)
    print(f"{name}  {img.width}x{img.height}")


def main():
    ref_loco, ref_trailer = reference_trains()
    save_reference(ref_loco, "train_commuter.png")
    save_reference(ref_trailer, "rail_car.png")
    save_reference(ref_trailer, "rail_car_se.png")

    save(train_desiro(), "train_highspeed.png")
    save(train_cep(), "train_heritage.png")

    save(carriage_modern({
        "body_stops": [(0.0, TL_WHITE), (0.55, (238, 241, 243, 255)), (1.0, TL_WHITE_D)],
        "band_stops": [(0.0, (14, 44, 84, 255)), (1.0, (6, 24, 48, 255))],
        "accent": (0, 148, 196, 200),
        "glass": GLASS_L,
        "door": TL_BLUE,
        "edge": (225, 232, 238, 255),
        "seal": (4, 16, 30, 255),
        "wordmark": "Thameslink",
        "word_colour": TL_NAVY,
        "number": "700 113",
        "pantograph": True,
    }), "rail_car_700.png")

    save(carriage_cep(), "rail_car_cep.png")

    save(station_sprite(), "station.png")
    save(signal_lamp("red"), "signal_lamp_red.png")
    save(signal_lamp("green"), "signal_lamp_green.png")
    save(steam_puff(), "steam.png")

    save(tree_sprite(), "tree.png")
    save(pine_sprite(), "pine.png")
    save(cow_sprite(), "cow.png")
    save(house_sprite(), "house.png")
    save(office_sprite(), "office.png")
    save(building_sprite(), "building.png")
    save(wave_sprite(), "wave.png")
    save(beach_sprite(), "beach.png")
    save(person_sprite(), "person.png")
    save(child_sprite(), "child.png")

    # Apply the current reference-based rolling-stock artwork last.
    from import_train_diagrams import main as import_diagrams
    import_diagrams()

    print(f"\nWrote {len(list(OUT.glob('*.png')))} sprites to {OUT}")


if __name__ == "__main__":
    main()
