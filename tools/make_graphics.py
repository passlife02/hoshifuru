"""HOSHIFURU — offline typography, overlays and light sprites.

Only Pillow + numpy are used.  Everything is deterministic so the After Effects
build can be reproduced from a clean checkout.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "graphics"
OVER = ROOT / "assets" / "overlays"
OUT.mkdir(parents=True, exist_ok=True)
OVER.mkdir(parents=True, exist_ok=True)

FONT_SERIF = r"C:\Windows\Fonts\NotoSerifSC-VF.ttf"
FONT_SANS = r"C:\Windows\Fonts\NotoSansSC-VF.ttf"
FONT_TECH = r"C:\Windows\Fonts\bahnschrift.ttf"
FONT_MONO = r"C:\Windows\Fonts\consola.ttf"

IVORY = (255, 244, 226)
CYAN = (111, 245, 255)
MAGENTA = (255, 82, 168)
GOLD = (255, 211, 127)
MIST = (220, 236, 255)

MANIFEST: dict[str, dict] = {}


def rgb(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def get_font(path: str, size: int, variation: str | None = None) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(path, size)
    if variation:
        f.set_variation_by_name(variation)
    return f


def text_mask(
    lines: str | list[str],
    font_path: str,
    size: int,
    variable: str | None = None,
    tracking: float = 0,
    line_gap: float = 0.16,
    pad: int = 60,
) -> Image.Image:
    """Per-glyph tracking + manual leading; returns an L mask tightly padded."""
    if isinstance(lines, str):
        lines = [lines]
    font = get_font(font_path, size, variable)
    asc, desc = font.getmetrics()
    widths = []
    for line in lines:
        w = sum(font.getlength(ch) for ch in line) + tracking * max(0, len(line) - 1)
        widths.append(w)
    line_h = asc + desc
    gap = int(size * line_gap)
    W = int(math.ceil(max(widths))) + pad * 2
    H = int(math.ceil(line_h + (len(lines) - 1) * (line_h + gap))) + pad * 2
    im = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(im)
    for i, line in enumerate(lines):
        x = pad
        y = pad + i * (line_h + gap)
        for ch in line:
            d.text((x, y), ch, font=font, fill=255)
            x += font.getlength(ch) + tracking
    return im


def gradient_rgba(mask: Image.Image, colors: list[tuple[int, int, int]]) -> Image.Image:
    arr = np.asarray(mask)
    bbox = mask.getbbox()
    if not bbox:
        return Image.new("RGBA", mask.size, (0, 0, 0, 0))
    y0, y1 = bbox[1], bbox[3] - 1
    h = mask.size[1]
    stops = np.array(colors, dtype=np.float32)
    pos = np.linspace(0.0, 1.0, len(colors)) if len(colors) > 1 else np.array([0.0])
    ys = np.clip((np.arange(h) - y0) / max(1, y1 - y0), 0, 1)
    out = np.zeros((h, mask.size[0], 4), dtype=np.uint8)
    for c in range(3):
        col = np.interp(ys, pos, stops[:, c]) if len(colors) > 1 else np.full(h, stops[0, c])
        out[:, :, c] = np.round(col).astype(np.uint8)[:, None]
    out[:, :, 3] = arr
    return Image.fromarray(out, "RGBA")


def tinted_alpha(mask: Image.Image, color: tuple[int, int, int], opacity: float) -> Image.Image:
    arr = np.asarray(mask).astype(np.float32) * opacity
    rgba = np.zeros((mask.size[1], mask.size[0], 4), dtype=np.uint8)
    rgba[:, :, 0], rgba[:, :, 1], rgba[:, :, 2] = color
    rgba[:, :, 3] = np.clip(arr, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def finish(mask: Image.Image, colors: list[tuple[int, int, int]], *, name: str,
           shadow: tuple[tuple[int, int], float, float] | None = None,
           glows: list[tuple[tuple[int, int, int], float, float, float]] | None = None,
           outline: tuple[tuple[int, int, int], int, float] | None = None,
           trim: int = 10) -> Image.Image:
    """Composite glow/shadow/outline/fill then trim to visible alpha."""
    mask = mask.copy()
    if outline:
        c, rad, op = outline
        grown = mask.filter(ImageFilter.MaxFilter(rad * 2 + 1))
        base = Image.alpha_composite(Image.new("RGBA", mask.size, (0, 0, 0, 0)), tinted_alpha(grown, c, op))
    else:
        base = Image.new("RGBA", mask.size, (0, 0, 0, 0))
    if shadow:
        off, blur, op = shadow
        shifted = Image.new("L", mask.size, 0)
        shifted.paste(mask, off)
        blurred = shifted.filter(ImageFilter.GaussianBlur(blur))
        base = Image.alpha_composite(base, tinted_alpha(blurred, (3, 3, 15), op))
    if glows:
        for c, blur, op, expand in glows:
            g = mask
            if expand > 0:
                g = g.filter(ImageFilter.MaxFilter(int(expand) * 2 + 1))
            g = g.filter(ImageFilter.GaussianBlur(blur))
            base = Image.alpha_composite(base, tinted_alpha(g, c, op))
    fill = gradient_rgba(mask, colors)
    base = Image.alpha_composite(base, fill)
    arr = np.asarray(base)
    ys, xs = np.where(arr[:, :, 3] > 1)
    x0, x1 = max(0, xs.min() - trim), min(base.width, xs.max() + 1 + trim)
    y0, y1 = max(0, ys.min() - trim), min(base.height, ys.max() + 1 + trim)
    out = base.crop((x0, y0, x1, y1))
    out.save(OUT / f"{name}.png")
    MANIFEST[name] = {"w": out.width, "h": out.height, "file": f"{name}.png"}
    return out


def recolor(src_name: str, dst_name: str, color: tuple[int, int, int]) -> None:
    """Flat-colour silhouette with the source alpha (used for chroma ghosts)."""
    src = Image.open(OUT / f"{src_name}.png").convert("RGBA")
    a = np.asarray(src)[:, :, 3]
    rgba = np.zeros((src.height, src.width, 4), dtype=np.uint8)
    rgba[:, :, 0], rgba[:, :, 1], rgba[:, :, 2] = color
    rgba[:, :, 3] = a
    Image.fromarray(rgba, "RGBA").save(OUT / f"{dst_name}.png")
    MANIFEST[dst_name] = {"w": src.width, "h": src.height, "file": f"{dst_name}.png"}


def label_art(name: str, number: str, text: str, color: tuple[int, int, int], size: int = 26):
    """Short dash + micro index, e.g.  ───  01 / MIDNIGHT."""
    font = get_font(FONT_MONO, size)
    label = f"{number}  /  {text}"
    tm = text_mask(label, FONT_MONO, size, tracking=4.5, pad=24)
    # trim text mask then place after a drawn dash
    tb = tm.getbbox()
    tm = tm.crop(tb)
    W = 66 + tm.width
    H = max(6, tm.height) + 8
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    # The dash sits on the cap-height centre.
    yc = H // 2
    d.rounded_rectangle((0, yc - 1, 46, yc + 1), radius=1, fill=255)
    m.paste(tm, (66, 0))
    return finish(m, [color, color], name=name, shadow=((0, 2), 4, 0.75), trim=3)


def main():
    # ── recurring overlays ──────────────────────────────────────────────
    W, H = 1920, 1080
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Dense radial vignette with a wider toe than a simple corner falloff.
    r = np.sqrt(((xx - W / 2) / (W * 0.64)) ** 2 + ((yy - H / 2) / (H * 0.72)) ** 2)
    va = np.clip((r - 0.46) / 0.74, 0, 1) ** 1.8 * 205
    vg = np.zeros((H, W, 4), dtype=np.uint8)
    vg[:, :, 3] = va.astype(np.uint8)
    Image.fromarray(vg, "RGBA").save(OVER / "vignette.png")

    def save_grad(name, alpha):
        arr = np.zeros((H, W, 4), dtype=np.uint8)
        arr[:, :, 3] = np.clip(alpha, 0, 255).astype(np.uint8)
        Image.fromarray(arr, "RGBA").save(OVER / name)

    t = np.clip((820 - xx) / 820, 0, 1) ** 1.35
    save_grad("grad_left.png", t * 218)
    t = np.clip((yy - 560) / 520, 0, 1) ** 1.4
    save_grad("grad_bottom.png", t * 235)
    top = np.clip((250 - yy) / 250, 0, 1) ** 1.5
    save_grad("grad_top.png", top * 165)
    # dual-ended cinematic matte for shot 1 / title cards
    both = np.clip((yy - 650) / 430, 0, 1) ** 1.5 * 195 + np.clip((170 - yy) / 170, 0, 1) ** 1.5 * 95
    save_grad("grad_cinema.png", both)
    save_grad("black.png", np.full((H, W), 255.0))

    # film grain — a static fine-grain plate in Overlay mode adds tooth on render
    rng = np.random.default_rng(417)
    noise = rng.normal(127.5, 22, (H, W)).clip(0, 255).astype(np.uint8)
    grain = np.dstack([noise, noise, noise, np.full_like(noise, 32)])
    Image.fromarray(grain, "RGBA").save(OVER / "grain.png")

    # anamorphic streak
    sw, sh = 1200, 96
    sx = np.linspace(-1, 1, sw)[None, :]
    sy = np.linspace(-1, 1, sh)[:, None]
    core = np.exp(-(np.abs(sy) * 26) ** 1.5) * np.exp(-(np.abs(sx) * 2.6) ** 2.0)
    halo = np.exp(-(np.abs(sy) * 6.0) ** 1.2) * np.exp(-(np.abs(sx) * 1.55) ** 2.0) * 0.42
    a = np.clip(core * 0.95 + halo, 0, 1)
    arr = np.zeros((sh, sw, 4), dtype=np.uint8)
    arr[:, :, 0] = 235
    arr[:, :, 1] = 248
    arr[:, :, 2] = 255
    arr[:, :, 3] = (a * 255).astype(np.uint8)
    Image.fromarray(arr, "RGBA").save(OVER / "streak.png")

    # ── four-point glints ──────────────────────────────────────────────
    sw = sh = 512
    gy, gx = np.mgrid[-1:1:complex(sh), -1:1:complex(sw)]
    rad = np.sqrt(gx * gx + gy * gy)
    core = np.exp(-(rad / 0.055) ** 2)
    halo = np.exp(-(rad / 0.23) ** 2) * 0.33
    ax = np.exp(-np.abs(gx) * 36) * np.exp(-np.abs(gy) * 240)
    ay = np.exp(-np.abs(gy) * 36) * np.exp(-np.abs(gx) * 240)
    diag1 = np.exp(-np.abs(gx - gy) * 65) * np.exp(-rad * 16) * 0.27
    diag2 = np.exp(-np.abs(gx + gy) * 65) * np.exp(-rad * 16) * 0.27
    light = np.clip(core + halo + (ax + ay) * 0.92 + diag1 + diag2, 0, 1)
    for name, tint in [("spark", (255, 249, 232)), ("spark_cyan", (154, 246, 255)), ("spark_pink", (255, 160, 219))]:
        arr = np.zeros((sh, sw, 4), dtype=np.uint8)
        arr[:, :, 0], arr[:, :, 1], arr[:, :, 2] = tint
        arr[:, :, 3] = (np.clip(light * 1.3, 0, 1) * 255).astype(np.uint8)
        Image.fromarray(arr, "RGBA").save(OVER / f"{name}.png")

    # ── floating prism shards (two colours) ────────────────────────────
    for variant, (main_c, hot_c) in enumerate([((101, 226, 255), (255, 245, 255)), ((255, 112, 198), (255, 245, 230))]):
        w, h = 180, 360
        arr = np.zeros((h, w, 4), dtype=np.uint8)
        img = Image.fromarray(arr, "RGBA")
        glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        dg = ImageDraw.Draw(glow)
        pts = [(90, 28), (150, 126), (102, 322), (35, 148)]
        dg.polygon(pts, fill=(*main_c, 100))
        glow_b = glow.filter(ImageFilter.GaussianBlur(15))
        img = Image.alpha_composite(img, glow_b)
        shard = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(shard)
        d.polygon(pts, fill=(*main_c, 92), outline=(*hot_c, 215))
        d.line((90, 28, 96, 174, 102, 322), fill=(*hot_c, 225), width=3)
        d.line((96, 174, 150, 126), fill=(*hot_c, 190), width=2)
        d.line((96, 174, 35, 148), fill=(*main_c, 220), width=2)
        d.polygon([(90, 28), (150, 126), (96, 174)], fill=(*hot_c, 66))
        d.polygon([(35, 148), (96, 174), (102, 322)], fill=(*main_c, 36))
        d.line(pts + [pts[0]], fill=(*hot_c, 235), width=4)
        img = Image.alpha_composite(img, shard)
        img.save(OVER / f"shard_{variant}.png")

    # ── title lock-up ──────────────────────────────────────────────────
    label_art("title_kicker", "HOSHI", "ORIGINAL SHORT FILM", CYAN, 26)
    tm = text_mask("星降る前に", FONT_SERIF, 240, "Black", tracking=6, pad=100)
    title = finish(tm, [rgb("#FFF8E6"), rgb("#FFE6BE"), rgb("#FFD0B8")], name="title_main",
                   shadow=((0, 12), 18, 0.82),
                   glows=[(MAGENTA, 30, 0.22, 0), (CYAN, 38, 0.15, 0)], trim=30)
    recolor("title_main", "title_cyan", (123, 239, 255))
    recolor("title_main", "title_magenta", (255, 75, 158))
    recolor("title_main", "title_black", (5, 5, 18))
    tm = text_mask("BEFORE THE STAR FALLS", FONT_TECH, 54, tracking=16, pad=24)
    finish(tm, [rgb("#FFF3DC"), rgb("#FFE7BE")], name="title_en", shadow=((0, 5), 8, 0.9), trim=8)
    tm = text_mask("在星光坠落之前，去见你。", FONT_SERIF, 46, "SemiBold", tracking=4, pad=24)
    finish(tm, [rgb("#FFE6BD"), rgb("#FFD09A")], name="title_zh", shadow=((0, 5), 9, 0.92), trim=8)
    tm = text_mask("ORIGINAL ANIMATION   /   AE MOTION STUDY   /   10 SEC · 30 FPS", FONT_MONO, 21, tracking=2.3, pad=20)
    finish(tm, [rgb("#D8E7FF"), rgb("#B9CCF2")], name="title_credit", shadow=((0, 3), 5, 0.8), trim=5)

    # small end mark
    tm = text_mask("H O S H I F U R U", FONT_TECH, 27, tracking=6, pad=18)
    finish(tm, [rgb("#F6F4FF"), rgb("#9ADFFF")], name="end_mark", shadow=((0, 3), 6, 0.8), trim=6)

    # ── SHOT 01 / MIDNIGHT ─────────────────────────────────────────────
    label_art("s1_label", "01", "MIDNIGHT", CYAN)
    tm = text_mask(["真夜中、", "星が落ちる。"], FONT_SERIF, 112, "Black", tracking=4, line_gap=0.14, pad=50)
    finish(tm, [rgb("#FFF7E9"), rgb("#FFE9BD"), rgb("#FFD69B")], name="s1_main",
           shadow=((0, 8), 14, 0.95), glows=[((48, 92, 188), 32, 0.32, 0)], trim=20)
    tm = text_mask("AT MIDNIGHT, A STAR FALLS.", FONT_TECH, 29, tracking=8.5, pad=20)
    finish(tm, [rgb("#ECF6FF"), rgb("#C7E8FF")], name="s1_en", shadow=((0, 4), 6, 0.9), trim=5)

    # ── SHOT 02 / THE CALL ─────────────────────────────────────────────
    label_art("s2_label", "02", "THE CALL", CYAN)
    tm = text_mask(["星が、", "呼んでる。"], FONT_SERIF, 138, "Black", tracking=3, line_gap=0.12, pad=60)
    finish(tm, [rgb("#FFF8E8"), rgb("#FFE6C4"), rgb("#FFC4D8")], name="s2_main",
           shadow=((0, 9), 17, 0.95), glows=[((255, 62, 162), 28, 0.2, 0), ((74, 223, 255), 36, 0.15, 0)], trim=20)
    recolor("s2_main", "s2_cyan", (102, 240, 255))
    recolor("s2_main", "s2_magenta", (255, 74, 166))
    tm = text_mask("IT IS CALLING ME.", FONT_TECH, 28, tracking=9, pad=20)
    finish(tm, [rgb("#E5F4FF"), rgb("#9FDFFF")], name="s2_en", shadow=((0, 4), 6, 0.95), trim=5)
    tm = text_mask("星空在呼唤。", FONT_SERIF, 43, "SemiBold", tracking=7, pad=20)
    finish(tm, [rgb("#FFEBCC"), rgb("#FFD39E")], name="s2_zh", shadow=((0, 4), 7, 0.95), trim=6)

    # ── SHOT 03 / THE PROMISE ──────────────────────────────────────────
    label_art("s3_label", "03", "THE PROMISE", GOLD)
    tm = text_mask(["夜を越えて、", "君に会いに行く。"], FONT_SERIF, 108, "Bold", tracking=2, line_gap=0.2, pad=50)
    finish(tm, [rgb("#FFF5E6"), rgb("#FFE7C8"), rgb("#FFC8D5")], name="s3_main",
           shadow=((0, 8), 15, 0.96), glows=[((255, 185, 124), 30, 0.16, 0)], trim=18)
    recolor("s3_main", "s3_cyan", (134, 239, 255))
    recolor("s3_main", "s3_rose", (255, 136, 186))
    tm = text_mask("ACROSS THE NIGHT, I WILL FIND YOU.", FONT_TECH, 26, tracking=7.6, pad=20)
    finish(tm, [rgb("#F0F7FF"), rgb("#BBD9FF")], name="s3_en", shadow=((0, 4), 6, 0.95), trim=5)
    tm = text_mask("越过黑夜，去见你。", FONT_SERIF, 41, "SemiBold", tracking=6, pad=20)
    finish(tm, [rgb("#FFF1D7"), rgb("#FFD2AC")], name="s3_zh", shadow=((0, 4), 7, 0.95), trim=6)

    # ── SHOT 04 / RUN ──────────────────────────────────────────────────
    tm = text_mask("駆けろ。", FONT_SANS, 264, "Black", tracking=-2, pad=90)
    finish(tm, [rgb("#FFF9E5"), rgb("#FFE7A1"), rgb("#FFC45A")], name="s4_main",
           shadow=((0, 10), 12, 0.98),
           glows=[((255, 62, 156), 20, 0.74, 5), ((255, 160, 55), 22, 0.55, 5)], trim=28)
    recolor("s4_main", "s4_cyan", (94, 240, 255))
    recolor("s4_main", "s4_magenta", (255, 74, 164))
    tm = text_mask("RUN INTO THE LIGHT.", FONT_TECH, 33, tracking=11, pad=24)
    finish(tm, [rgb("#F5FBFF"), rgb("#91EBFF")], name="s4_en", shadow=((0, 5), 8, 0.95), trim=6)
    tm = text_mask("别回头，向着光。", FONT_SANS, 41, "Bold", tracking=8, pad=24)
    finish(tm, [rgb("#FFF0DC"), rgb("#FFD38D")], name="s4_zh", shadow=((0, 5), 8, 0.95), trim=6)

    # ── SHOT 05 / STARFALL ─────────────────────────────────────────────
    label_art("s5_label", "05", "STARFALL", GOLD)
    tm = text_mask(["その光が、", "夜を焼く。"], FONT_SERIF, 106, "Black", tracking=4, line_gap=0.16, pad=60)
    finish(tm, [rgb("#FFF9E8"), rgb("#FFE4B2"), rgb("#FFBA83")], name="s5_main",
           shadow=((0, 8), 14, 0.97), glows=[((255, 72, 160), 19, 0.32, 0), ((255, 170, 76), 18, 0.28, 0)], trim=20)
    tm = text_mask("AND THE LIGHT SETS THE NIGHT ABLAZE.", FONT_TECH, 26, tracking=7, pad=20)
    finish(tm, [rgb("#FFF2E6"), rgb("#FFC7B7")], name="s5_en", shadow=((0, 4), 7, 0.95), trim=5)
    tm = text_mask("那道光，点燃长夜。", FONT_SERIF, 41, "SemiBold", tracking=6, pad=20)
    finish(tm, [rgb("#FFF0D5"), rgb("#FFD2A0")], name="s5_zh", shadow=((0, 4), 7, 0.95), trim=6)

    (OUT / "manifest.json").write_text(json.dumps(MANIFEST, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"graphics: {len(MANIFEST)} layers -> {OUT}")
    for n, v in MANIFEST.items():
        print(f"  {n:16s} {v['w']:4d} x {v['h']:3d}")


if __name__ == "__main__":
    main()
