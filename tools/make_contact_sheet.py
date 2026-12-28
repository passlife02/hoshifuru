#!/usr/bin/env python3
"""Compose the six final stills into a labelled delivery contact sheet."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
STILLS = ROOT / "docs" / "stills"
OUT = ROOT / "docs" / "contact-sheet.jpg"
ITEMS = [
    ("01", "MIDNIGHT", "0.98 s", "01_midnight.jpg"),
    ("02", "THE CALL", "2.58 s", "02_the_call.jpg"),
    ("03", "THE PROMISE", "3.98 s", "03_the_promise.jpg"),
    ("04", "RUN", "5.52 s", "04_run.jpg"),
    ("05", "STARFALL", "7.25 s", "05_starfall.jpg"),
    ("06", "TITLE", "9.40 s", "06_title.jpg"),
]
BG = (7, 10, 21)
INK = (240, 236, 224)
CYAN = (104, 243, 255)
PINK = (255, 111, 183)
MUTED = (142, 158, 186)
FONT_SANS = r"C:\Windows\Fonts\msyh.ttc"
FONT_SERIF = r"C:\Windows\Fonts\NotoSerifSC-VF.ttf"
try:
    f_title = ImageFont.truetype(FONT_SERIF, 102)
except Exception:
    f_title = ImageFont.truetype(r"C:\Windows\Fonts\georgia.ttf", 96)
f_label = ImageFont.truetype(r"C:\Windows\Fonts\bahnschrift.ttf", 21)
f_small = ImageFont.truetype(r"C:\Windows\Fonts\bahnschrift.ttf", 18)
f_zh = ImageFont.truetype(FONT_SANS, 22)

W, H = 2880, 1510
sheet = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(sheet)

# Header
d.rectangle((80, 61, 118, 67), fill=CYAN)
d.text((132, 46), "HOSHIFURU", font=f_label, fill=CYAN)
d.text((338, 46), "/  ORIGINAL ANIME TITLE SEQUENCE", font=f_label, fill=MUTED)
d.text((80, 86), "星降る前に", font=f_title, fill=INK)
d.text((584, 126), "BEFORE THE STAR FALLS", font=f_label, fill=CYAN)
d.text((584, 161), "在星光坠落之前，去见你。", font=f_zh, fill=INK)
d.text((W - 80, 128), "10.0 SEC   /   1920×1080   /   30 FPS   /   300 FRAMES", font=f_small, fill=MUTED, anchor="ra")
d.text((W - 80, 159), "6 ACTS  ·  AFTER EFFECTS 2025  ·  ORIGINAL SCORE", font=f_small, fill=MUTED, anchor="ra")
d.line((80, 222, W - 80, 222), fill=(36, 48, 72), width=2)

# Six film stills
CW, CH, CAP = 860, 484, 62
GX, GY = 30, 24
LEFT = 80
TOP = 254
for i, (num, name, tm, fn) in enumerate(ITEMS):
    cx = LEFT + (i % 3) * (CW + GX)
    cy = TOP + (i // 3) * (CH + CAP + GY)
    im = Image.open(STILLS / fn).convert("RGB").resize((CW, CH), Image.Resampling.LANCZOS)
    sheet.paste(im, (cx, cy))
    # fine bright corner brackets
    col = CYAN if i in (0, 1, 2, 4, 5) else PINK
    d.line((cx, cy + CH, cx + 58, cy + CH), fill=col, width=3)
    d.text((cx + 2, cy + CH + 15), num, font=f_label, fill=col)
    d.text((cx + 42, cy + CH + 15), name, font=f_label, fill=INK)
    d.text((cx + CW, cy + CH + 15), tm, font=f_small, fill=MUTED, anchor="ra")

# Footer line
fy = TOP + 2 * (CH + CAP + GY) + 4
d.line((80, fy, W - 80, fy), fill=(36, 48, 72), width=2)
d.text((80, fy + 20), "滑らかに、強く、光へ。", font=f_zh, fill=MUTED)
d.text((W - 80, fy + 22), "BUILT AS NATIVE AE COMPOSITIONS  /  ORIGINAL GENERATIVE ART & SOUND", font=f_small, fill=MUTED, anchor="ra")

OUT.parent.mkdir(parents=True, exist_ok=True)
sheet.save(OUT, "JPEG", quality=94, subsampling=0, optimize=True)
print(f"wrote {OUT} ({OUT.stat().st_size} bytes, {sheet.size})")
