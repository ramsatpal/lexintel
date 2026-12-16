"""Build the LexIntel app icon and splash from the designer's 2000x2000 logo.

Input:  assets/brand/logo-green.png  (dark green background, scales mark, "LexIntel" below)
Output:
  assets/splash.png, splash-dark.png (2732x2732), icon-only.png, icon-foreground.png,
  icon-background.png (1024x1024)  -> run `npx capacitor-assets generate --android` for the splash sizes
  android/app/src/main/res/mipmap-*/ic_launcher*.png -> written here directly at full resolution
  assets/brand/play-icon-512.png (Google Play listing icon)

Order: python scripts/make-brand-assets.py --splash-sources; npx capacitor-assets generate --android ...;
       python scripts/make-brand-assets.py --icons   (overwrites the tool's low-resolution launcher icons)
"""
import math
import os
import sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "brand", "logo-green.png")
OUT = os.path.join(ROOT, "assets")
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")

src = Image.open(SRC).convert("RGB")
BG = src.getpixel((5, 5))  # (12, 41, 33) = #0C2921


def keyed(box):
    """Crop `box` and make the background transparent (soft edge from colour distance)."""
    im = src.crop(box).convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = px[x, y]
            d = max(abs(r - BG[0]), abs(g - BG[1]), abs(b - BG[2]))
            px[x, y] = (r, g, b, min(255, d * 4))
    return im.crop(im.getbbox())


def max_radius(im):
    a = im.getchannel("A").load()
    cx, cy = im.width / 2, im.height / 2
    return max(math.hypot(x - cx, y - cy)
               for y in range(0, im.height, 2) for x in range(0, im.width, 2) if a[x, y] > 30)


def place(size, art, radius, fill):
    """Centre `art` on a size x size canvas so its farthest visible pixel sits at `radius`."""
    canvas = Image.new("RGBA", (size, size), fill)
    s = radius / R
    a = art.resize((max(1, round(art.width * s)), max(1, round(art.height * s))), Image.LANCZOS)
    canvas.alpha_composite(a, ((size - a.width) // 2, (size - a.height) // 2))
    return canvas


mark = keyed((420, 290, 1580, 1320))   # scales only
R = max_radius(mark)
solid = BG + (255,)
clear = (0, 0, 0, 0)

if "--splash-sources" in sys.argv or len(sys.argv) == 1:
    full = keyed((420, 290, 1580, 1640))  # scales + "LexIntel" (and its drop shadow)
    sp = Image.new("RGBA", (2732, 2732), solid)
    f = full.resize((1100, round(full.height * 1100 / full.width)), Image.LANCZOS)
    sp.alpha_composite(f, ((2732 - f.width) // 2, (2732 - f.height) // 2))
    sp.save(os.path.join(OUT, "splash.png")); sp.save(os.path.join(OUT, "splash-dark.png"))
    place(1024, mark, 300, clear).save(os.path.join(OUT, "icon-foreground.png"))
    Image.new("RGBA", (1024, 1024), solid).save(os.path.join(OUT, "icon-background.png"))
    place(1024, mark, 400, solid).save(os.path.join(OUT, "icon-only.png"))
    place(512, mark, 200, solid).convert("RGB").save(os.path.join(OUT, "brand", "play-icon-512.png"))

if "--icons" in sys.argv or len(sys.argv) == 1:
    # Adaptive icon: 108dp layer, launcher shows the central 72dp, safe circle is 66dp (r = 33dp).
    # Mark radius 30dp keeps it clear of every mask shape with a little breathing room.
    for name, d in {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}.items():
        folder = os.path.join(RES, "mipmap-" + name)
        side = round(108 * d)
        place(side, mark, 30 * d, clear).save(os.path.join(folder, "ic_launcher_foreground.png"))
        Image.new("RGBA", (side, side), solid).save(os.path.join(folder, "ic_launcher_background.png"))
        n = round(48 * d)  # legacy icons (Android 7 and older launchers)
        place(n, mark, n * 0.40, solid).save(os.path.join(folder, "ic_launcher.png"))
        rnd = place(n, mark, n * 0.38, solid)
        m = Image.new("L", (n * 4, n * 4), 0)
        ImageDraw.Draw(m).ellipse((0, 0, n * 4 - 1, n * 4 - 1), fill=255)
        out = Image.new("RGBA", (n, n), clear)
        out.paste(rnd, (0, 0), m.resize((n, n), Image.LANCZOS))
        out.save(os.path.join(folder, "ic_launcher_round.png"))
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
           '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '    <background android:drawable="@color/ic_launcher_background" />\n'
           '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
           '</adaptive-icon>\n')
    for f in ("ic_launcher.xml", "ic_launcher_round.xml"):
        open(os.path.join(RES, "mipmap-anydpi-v26", f), "w", newline="\n").write(xml)
    open(os.path.join(RES, "values", "ic_launcher_background.xml"), "w", newline="\n").write(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        '    <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % BG)

print("background #%02X%02X%02X" % BG, "mark radius", round(R))
