"""StudyScout simgesi: icinde kahve fincani olan harita ignesi. Pillow ister: python make-icon.py"""
import math, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
RES = os.path.join(HERE, "res")
S = 3                                   # yumusak kenar icin buyuk ciz, kucult
BROWN, DEEP, CREAM = (122, 74, 43), (91, 53, 28), (255, 253, 249)
SIZES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}

def foreground():                       # 1080 birim = 108 dp, guvenli alan ortadaki 660
    im = Image.new("RGBA", (1080 * S, 1080 * S), CREAM + (0,)); d = ImageDraw.Draw(im)
    p = lambda pts: [(x * S, y * S) for x, y in pts]
    def dot(x, y, r, c): d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=c)
    def stroke(pts, w, c):
        for x, y in pts: dot(x, y, w / 2, c)
    cx, cy, r, tip = 540, 472, 222, 836
    t = 14; ty = tip - t; a = math.acos((r - t) / (ty - cy))      # iki daireye ortak teget
    dot(cx, cy, r, CREAM); dot(cx, ty, t, CREAM)
    d.polygon(p([(cx + k * q * math.sin(a), y + q * math.cos(a)) for k, q, y in ((-1, r, cy), (1, r, cy), (1, t, ty), (-1, t, ty))]), fill=CREAM)
    # kulp, govde, tabak
    hx, hy = 632, 487
    d.ellipse([(hx - 45) * S, (hy - 42) * S, (hx + 45) * S, (hy + 42) * S], outline=BROWN, width=21 * S)
    x0, x1, y0, y1 = 424, 632, 432, 566
    d.rounded_rectangle([x0 * S, y0 * S, x1 * S, (y0 + 40) * S], 14 * S, fill=BROWN)
    d.rounded_rectangle([x0 * S, (y0 + 12) * S, x1 * S, y1 * S], 66 * S, fill=BROWN)
    d.rectangle([x0 * S, (y0 + 14) * S, x1 * S, (y0 + 68) * S], fill=BROWN)
    d.rounded_rectangle([408 * S, 588 * S, 648 * S, 611 * S], 11 * S, fill=BROWN)
    # buhar
    for sx in (490, 566):
        stroke([(sx + 13 * math.sin(t / 400 * 2 * math.pi), 326 + 78 * t / 400) for t in range(401)], 21, BROWN)
    return im.resize((1080, 1080), Image.LANCZOS)

def background():
    im = Image.new("RGB", (1, 1080))
    for y in range(1080): im.putpixel((0, y), tuple(round(a + (b - a) * y / 1079) for a, b in zip((138, 86, 52), DEEP)))
    return im.resize((1080, 1080)).convert("RGBA")

def main():
    fg, bg = foreground(), background()
    full = Image.alpha_composite(bg, fg)
    crop = full.crop((180, 180, 900, 900))          # maskenin gosterdigi 72 dp
    def masked(radius):
        m = Image.new("L", (720 * 4,) * 2, 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, 2879, 2879], radius * 4, fill=255)
        out = crop.copy(); out.putalpha(m.resize((720, 720), Image.LANCZOS)); return out
    square, rnd = masked(150), masked(360)
    def save(im, path, size):
        path = os.path.join(RES, path); os.makedirs(os.path.dirname(path), exist_ok=True)
        im.resize(size, Image.LANCZOS).save(path, optimize=True)
    for q, k in SIZES.items():
        n, f = round(48 * k), round(108 * k)
        save(square, f"mipmap-{q}/ic_launcher.png", (n, n)); save(rnd, f"mipmap-{q}/ic_launcher_round.png", (n, n))
        save(fg, f"mipmap-{q}/ic_launcher_foreground.png", (f, f)); save(bg.convert("RGB"), f"mipmap-{q}/ic_launcher_back.png", (f, f))
    crop.convert("RGB").resize((512, 512), Image.LANCZOS).save(os.path.join(HERE, "studyscout-icon-512.png"), optimize=True)
    return square, rnd
if __name__ == "__main__": main()
