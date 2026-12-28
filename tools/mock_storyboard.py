"""Pillow layout proof only — the final film is rendered from After Effects."""
from __future__ import annotations
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
G = ROOT / "assets" / "graphics"
O = ROOT / "assets" / "overlays"
GEN = ROOT / "assets" / "gen"
OUT = ROOT / "docs" / "mock"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1920, 1080


def frame(bg_name: str, crop_top: int = 0):
    src = Image.open(GEN / bg_name).convert("RGBA")
    # cover at 1920 wide, shift the vertical crop window by `crop_top` source pixels
    src = src.resize((1920, int(round(src.height * 1.25))), Image.Resampling.LANCZOS)
    top = int(crop_top * 1.25)
    return src.crop((0, top, 1920, top + 1080)).convert("RGBA")


def overlay(im: Image.Image, name: str, opacity: float = 1.0):
    g = Image.open(O / name).convert("RGBA")
    if opacity < 1:
        a = g.getchannel("A").point(lambda v: int(v * opacity))
        g.putalpha(a)
    return Image.alpha_composite(im, g)


def put(im: Image.Image, name: str, x: int, y: int, scale: float = 1.0, rotate: float = 0.0, opacity: float = 1.0, anchor: str = "lt"):
    src = Image.open(G / f"{name}.png").convert("RGBA")
    if scale != 1.0:
        src = src.resize((max(1, round(src.width * scale)), max(1, round(src.height * scale))), Image.Resampling.LANCZOS)
    if rotate:
        src = src.rotate(-rotate, resample=Image.Resampling.BICUBIC, expand=True)
    if opacity < 1:
        src.putalpha(src.getchannel("A").point(lambda v: int(v * opacity)))
    if anchor == "c":
        x, y = int(x - src.width / 2), int(y - src.height / 2)
    # allow slightly off-canvas soft glows
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    layer.alpha_composite(src, (x, y)) if x >= 0 and y >= 0 and x + src.width <= W and y + src.height <= H else None
    if x < 0 or y < 0 or x + src.width > W or y + src.height > H:
        # alpha_composite does not accept negative dest; use crop manually
        box = (max(0, x), max(0, y), min(W, x + src.width), min(H, y + src.height))
        if box[2] > box[0] and box[3] > box[1]:
            crop = src.crop((box[0] - x, box[1] - y, box[2] - x, box[3] - y))
            layer.paste(crop, (box[0], box[1]), crop)
    return Image.alpha_composite(im, layer)


def save(im, name):
    im.convert("RGB").save(OUT / f"{name}.jpg", quality=92, subsampling=0)


# 01 / MIDNIGHT
im = frame("01_keyvisual.png", 56)
im = overlay(im, "grad_left.png", 0.55)
im = overlay(im, "grad_cinema.png", 0.72)
im = put(im, "s1_label", 132, 268)
im = put(im, "s1_main", 120, 300)
im = put(im, "s1_en", 132, 742)
im = overlay(im, "vignette.png", 0.8)
save(im, "01_midnight")

# 02 / THE CALL
im = frame("02_awakening.png", 80)
im = overlay(im, "grad_left.png", 0.52)
im = overlay(im, "grad_bottom.png", 0.3)
im = put(im, "s2_cyan", 91, 328, opacity=0.55)
im = put(im, "s2_magenta", 124, 340, opacity=0.55)
im = put(im, "s2_label", 112, 282)
im = put(im, "s2_main", 104, 322)
im = put(im, "s2_zh", 114, 811)
im = put(im, "s2_en", 114, 891)
im = overlay(im, "vignette.png", 0.8)
save(im, "02_call")

# 03 / THE PROMISE
im = frame("01_keyvisual.png", 112)
im = overlay(im, "grad_left.png", 0.68)
im = overlay(im, "grad_cinema.png", 0.55)
im = put(im, "s3_cyan", 111, 315, opacity=0.38)
im = put(im, "s3_rose", 128, 327, opacity=0.38)
im = put(im, "s3_label", 126, 270)
im = put(im, "s3_main", 116, 304)
im = put(im, "s3_zh", 124, 704)
im = put(im, "s3_en", 124, 796)
im = overlay(im, "vignette.png", 0.8)
save(im, "03_promise")

# 04 / RUN
im = frame("03_leap.png", 80)
im = overlay(im, "grad_bottom.png", 0.60)
im = put(im, "s4_cyan", 1238, 803, scale=1.0, rotate=-6, opacity=0.55, anchor="c")
im = put(im, "s4_magenta", 1314, 804, rotate=-6, opacity=0.62, anchor="c")
im = put(im, "s4_main", 1276, 790, rotate=-6, anchor="c")
im = put(im, "s4_en", 100, 864)
im = put(im, "s4_zh", 102, 944)
im = overlay(im, "vignette.png", 0.8)
save(im, "04_run")

# 05 / STARFALL
im = frame("04_starfall.png", 56)
im = overlay(im, "grad_bottom.png", 0.86)
im = overlay(im, "grad_left.png", 0.50)
im = put(im, "s5_label", 122, 616)
im = put(im, "s5_main", 110, 648)
im = put(im, "s5_zh", 736, 860)
im = put(im, "s5_en", 736, 944)
im = overlay(im, "vignette.png", 0.8)
save(im, "05_starfall")

# 06 / TITLE — option A: bottom cinematic band
base = frame("01_keyvisual.png", 56)
imA = overlay(base, "grad_cinema.png", 1.0)
imA = overlay(imA, "grad_bottom.png", 0.55)
imA = overlay(imA, "grad_left.png", 0.20)
imA = put(imA, "title_kicker", 132, 650)
imA = put(imA, "title_main", 111, 692, scale=0.88)
imA = put(imA, "title_en", 1270, 780)
imA = put(imA, "title_zh", 1270, 872)
imA = put(imA, "title_credit", 1270, 977)
imA = put(imA, "end_mark", 1270, 1020, opacity=0.18)
imA = overlay(imA, "vignette.png", 0.76)
save(imA, "06_title_A")

# 06 / TITLE — option B: left / above horizon
base = frame("01_keyvisual.png", 56)
imB = overlay(base, "grad_left.png", 0.64)
imB = overlay(imB, "grad_cinema.png", 0.45)
imB = put(imB, "title_kicker", 124, 118)
imB = put(imB, "title_main", 97, 158, scale=0.82)
imB = put(imB, "title_en", 132, 497)
imB = put(imB, "title_zh", 130, 592)
imB = put(imB, "title_credit", 130, 1018)
imB = overlay(imB, "vignette.png", 0.76)
save(imB, "06_title_B")

print("storyboard ->", OUT)
