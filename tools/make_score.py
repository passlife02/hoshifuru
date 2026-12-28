#!/usr/bin/env python3
"""HOSHIFURU — original procedural score and sound design, 150 BPM / 10 seconds.

Everything here is synthesized from sine waves and seeded noise with NumPy;
there are no samples, melodies or recordings from any third party.
The score follows the six-act edit: four beats (1.6 s) per act, with a
major-key dawn cadence resolving underneath the final title.
"""
from __future__ import annotations
import math
import wave
from pathlib import Path
import numpy as np

SR = 48000
DUR = 10.0
N = int(SR * DUR)
TAU = 2.0 * math.pi
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "audio" / "hoshifuru_score_raw.wav"
rng = np.random.default_rng(20261228)


def hz(n: float) -> float:
    return 440.0 * 2.0 ** ((n - 69) / 12.0)


def newbus() -> np.ndarray:
    return np.zeros((N, 2), dtype=np.float64)


music = newbus()      # pads, piano, bells, choir
arp = newbus()        # bright rhythmic synth
drums = newbus()      # kick / taiko / snare / hats
bassbus = newbus()
fx = newbus()         # risers, whooshes, sub-drops


def pan(pan_value: float) -> tuple[float, float]:
    p = max(-1.0, min(1.0, pan_value))
    a = (p + 1.0) * math.pi / 4.0
    return math.cos(a), math.sin(a)


def add(bus: np.ndarray, sig: np.ndarray, start: float, gain: float = 1.0, pan_value: float = 0.0):
    i0 = max(0, int(round(start * SR)))
    if i0 >= N:
        return
    n = min(len(sig), N - i0)
    gl, gr = pan(pan_value)
    bus[i0:i0 + n, 0] += sig[:n] * gain * gl
    bus[i0:i0 + n, 1] += sig[:n] * gain * gr


def add_sweep(bus: np.ndarray, sig: np.ndarray, start: float, gain: float, pan_from: float, pan_to: float):
    i0 = max(0, int(round(start * SR)))
    if i0 >= N:
        return
    n = min(len(sig), N - i0)
    p = np.linspace(pan_from, pan_to, len(sig))[:n]
    ang = (p + 1.0) * math.pi / 4.0
    bus[i0:i0 + n, 0] += sig[:n] * gain * np.cos(ang)
    bus[i0:i0 + n, 1] += sig[:n] * gain * np.sin(ang)


def env_ar(t: np.ndarray, dur: float, attack: float, release: float):
    a = np.clip(t / attack, 0.0, 1.0)
    r = np.clip((dur - t) / release, 0.0, 1.0)
    return (np.sin(a * math.pi / 2.0) ** 1.2) * (np.sin(r * math.pi / 2.0) ** 1.5)


def string_note(note: float, start: float, dur: float, gain: float, pan_value: float,
                attack=0.22, release=0.55, bright=1.0, detune=6.5, vibrato=0.0022):
    t = np.arange(int(dur * SR)) / SR
    env = env_ar(t, dur, attack, release)
    f0 = hz(note)
    out = np.zeros_like(t)
    for j, cents in enumerate((-detune, -detune * 0.21, detune * 0.33, detune)):
        f = f0 * 2.0 ** (cents / 1200.0)
        vib = 1.0 + vibrato * np.sin(TAU * (4.7 + 0.13 * j) * t + 0.7 * j)
        phase = TAU * f * np.cumsum(vib) / SR
        partial = np.zeros_like(t)
        # Soft bowed-string spectrum: gentle upper partials keep it pad-like.
        for h in range(1, 11):
            if f * h > 8500:
                break
            a = (bright ** (h - 1)) / (h ** 1.85)
            partial += a * np.sin(h * phase + 0.31 * h + 0.2 * j)
        out += partial
    out *= env / 4.0
    add(music, out, start, gain, pan_value)


def choir_note(note: float, start: float, dur: float, gain: float, pan_value: float,
               attack=0.28, release=0.9):
    """Breathy vowel pad with a small 'ah' formant tilt, original synthesis."""
    t = np.arange(int(dur * SR)) / SR
    env = env_ar(t, dur, attack, release)
    f0 = hz(note)
    out = np.zeros_like(t)
    for j, cents in enumerate((-8, 0, 7)):
        f = f0 * 2.0 ** (cents / 1200.0)
        vib = 1.0 + 0.0045 * np.sin(TAU * (4.9 + 0.18 * j) * t + 1.1 * j)
        phase = TAU * f * np.cumsum(vib) / SR
        for h in range(1, 13):
            freq = f * h
            if freq > 7000:
                break
            # broad spectral hills around 650 Hz, 1.25 kHz and 2.8 kHz
            form = 1.0 + 1.9 * math.exp(-((freq - 650) / 240) ** 2) \
                       + 1.45 * math.exp(-((freq - 1250) / 330) ** 2) \
                       + 0.85 * math.exp(-((freq - 2750) / 560) ** 2)
            a = form / (h ** 1.55)
            out += a * np.sin(h * phase + 0.17 * h + 0.5 * j)
    breath = rng.normal(0.0, 1.0, len(t)) * 0.03
    # Quick one-pole colour on the breath keeps it airy rather than hissy.
    breath[1:] = 0.82 * breath[:-1] + 0.18 * breath[1:]
    out = (out / 4.0 + breath) * env
    add(music, out, start, gain, pan_value)


def piano_note(note: float, start: float, dur: float, gain: float, pan_value: float,
               bright=1.0, tau=0.52):
    t = np.arange(int(dur * SR)) / SR
    f = hz(note)
    out = np.zeros_like(t)
    partials = [(1.0, 1.0, 1.0), (2.001, 0.42, 0.62), (3.005, 0.22, 0.45),
                (4.012, 0.11 * bright, 0.34), (6.03, 0.055 * bright, 0.25)]
    for ratio, amp, damper in partials:
        out += amp * np.sin(TAU * f * ratio * t + 0.25 * ratio) * np.exp(-t / (tau * damper))
    # tiny felt-like hammer attack
    atk = 1.0 - np.exp(-t / 0.005)
    click = rng.normal(0.0, 1.0, len(t)) * np.exp(-t / 0.0035) * 0.025
    fade = np.clip((dur - t) / 0.08, 0.0, 1.0)
    add(music, (out * atk + click) * fade, start, gain, pan_value)


def bell_note(note: float, start: float, dur: float, gain: float, pan_value: float,
              tau=1.05, bright=1.0):
    t = np.arange(int(dur * SR)) / SR
    f = hz(note)
    out = np.zeros_like(t)
    for ratio, amp, damper in [(1.0, 1.0, 1.0), (2.01, 0.33, 0.72), (2.74, 0.32, 0.54),
                               (4.04, 0.18, 0.39), (5.41, 0.13, 0.3), (6.84, 0.075, 0.23)]:
        a = amp * (bright ** (ratio - 1.0 if ratio > 1 else 0.0))
        out += a * np.sin(TAU * f * ratio * t + 0.41 * ratio) * np.exp(-t / (tau * damper))
    out += 0.025 * np.sin(TAU * f * 0.5 * t) * np.exp(-t / (tau * 0.8))
    out *= 1.0 - np.exp(-t / 0.004)
    out *= np.clip((dur - t) / 0.12, 0.0, 1.0)
    add(music, out, start, gain, pan_value)


def glass_pluck(note: float, start: float, dur: float, gain: float, pan_value: float,
                tau=0.13, bright=0.82):
    t = np.arange(int(dur * SR)) / SR
    f = hz(note)
    out = np.zeros_like(t)
    for h in range(1, 12):
        if f * h > 9000:
            break
        a = (bright ** (h - 1)) / (h ** 1.55)
        out += a * np.sin(TAU * f * h * t + 0.11 * h) * np.exp(-t / (tau / (1.0 + 0.12 * (h - 1))))
    out *= 1.0 - np.exp(-t / 0.004)
    out *= np.clip((dur - t) / 0.025, 0.0, 1.0)
    add(arp, out, start, gain, pan_value)


def bass_note(note: float, start: float, dur: float, gain: float, tau=0.14, sustain=0.86, attack=0.004):
    t = np.arange(int(dur * SR)) / SR
    f = hz(note)
    env = (1.0 - np.exp(-t / attack)) * (sustain + (1.0 - sustain) * np.exp(-t / tau))
    env *= np.clip((dur - t) / 0.04, 0.0, 1.0)
    wave_ = np.sin(TAU * f * t) + 0.22 * np.sin(TAU * 2.0 * f * t + 0.3) + 0.07 * np.sin(TAU * 3.0 * f * t)
    wave_ = np.tanh(wave_ * 1.15) / math.tanh(1.15)
    add(bassbus, wave_ * env, start, gain, 0.0)


def noise_bandpass(dur: float, low: float, high: float, seed: int = 1, order: int = 3):
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    x = r.normal(0.0, 1.0, n)
    X = np.fft.rfft(x)
    fr = np.fft.rfftfreq(n, 1.0 / SR)
    w = 1.0 / np.sqrt(1.0 + (fr / max(1.0, high)) ** (2 * order))
    if low > 0:
        w *= 1.0 / np.sqrt(1.0 + (low / np.maximum(fr, 1e-3)) ** (2 * order))
    y = np.fft.irfft(X * w, n)
    return y / (np.sqrt(np.mean(y * y)) + 1e-9)


def kick(start: float, gain=0.75, f0=165.0, f1=43.0, tau_pitch=0.035, tau_amp=0.2, length=0.6, click=1.0):
    t = np.arange(int(length * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t / tau_pitch)
    phase = TAU * np.cumsum(f) / SR
    body = np.sin(phase) * np.exp(-t / tau_amp)
    body = np.tanh(body * 1.7) / math.tanh(1.7)
    clk = rng.normal(0.0, 1.0, len(t)) * np.exp(-t / 0.0035) * 0.12 * click
    sig = body + clk
    sig *= np.clip(t / 0.0015, 0.0, 1.0) * np.clip((length - t) / 0.06, 0.0, 1.0)
    add(drums, sig, start, gain, 0.0)


def taiko(start: float, gain=0.9, length=1.6, f0=128.0, f1=39.0, tau_amp=0.42, room=0.0):
    t = np.arange(int(length * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.058)
    phase = TAU * np.cumsum(f) / SR
    body = np.sin(phase) + 0.34 * np.sin(2.02 * phase + 0.3) + 0.13 * np.sin(3.06 * phase + 0.8)
    body *= np.exp(-t / tau_amp)
    body = np.tanh(body * 1.55) / math.tanh(1.55)
    skin = noise_bandpass(length, 70.0, 1300.0, seed=int(100 + start * 1000), order=2) * np.exp(-t / 0.055) * 0.22
    clk = rng.normal(0.0, 1.0, len(t)) * np.exp(-t / 0.004) * 0.1
    sig = (body + skin + clk) * np.clip(t / 0.003, 0.0, 1.0) * np.clip((length - t) / 0.13, 0.0, 1.0)
    add(drums, sig, start, gain, 0.0)
    if room > 0:
        add(fx, sig, start, room, 0.0)


def snare(start: float, gain=0.35, length=0.27, bright=1.0):
    t = np.arange(int(length * SR)) / SR
    n = noise_bandpass(length, 1000.0, 6200.0, seed=int(200 + start * 977), order=2) * np.exp(-t / 0.085)
    tone = np.sin(TAU * (185.0 + 28.0 * np.exp(-t / 0.018)) * t) * np.exp(-t / 0.048)
    sig = (n * 0.6 + tone * 0.7) * bright
    sig *= np.clip(t / 0.002, 0.0, 1.0) * np.clip((length - t) / 0.04, 0.0, 1.0)
    add(drums, sig, start, gain, 0.06 * math.sin(start * 9.0))


def hat(start: float, gain=0.075, open_=False, pan_value=0.12):
    length = 0.16 if open_ else 0.052
    t = np.arange(int(length * SR)) / SR
    sig = noise_bandpass(length, 6500.0, 15500.0, seed=int(500 + start * 1337), order=3)
    sig *= np.exp(-t / (0.052 if open_ else 0.012))
    sig *= np.clip(t / 0.001, 0.0, 1.0) * np.clip((length - t) / 0.006, 0.0, 1.0)
    add(drums, sig, start, gain, pan_value)


def riser(start: float, length: float, gain=0.15, f_lo=220.0, f_hi=1320.0, bright=1.0):
    t = np.arange(int(length * SR)) / SR
    u = t / length
    env = (u ** 3.2) * np.clip((length - t) / 0.022, 0.0, 1.0)
    f = f_lo * (f_hi / f_lo) ** (u ** 1.45)
    ph = TAU * np.cumsum(f) / SR
    tone = np.zeros_like(t)
    for h, a in [(1, 0.5), (2, 0.2), (3, 0.12), (4, 0.06)]:
        tone += a * np.sin(h * ph + 0.1 * h)
    noise = noise_bandpass(length, 1900.0, 11000.0, seed=int(900 + start * 311), order=2)
    # rhythmic flutter accelerates toward the cut
    flut = 0.62 + 0.38 * np.sin(TAU * (11.0 + 12.0 * u) * t) ** 2
    sig = (tone * 0.52 + noise * 0.36 * flut) * env * bright
    add_sweep(fx, sig, start, gain, -0.55, 0.55)


def whoosh(start: float, length: float, gain=0.18, peak_at=0.68, highpass=900.0, seed=1,
           pan_from=-0.75, pan_to=0.75):
    t = np.arange(int(length * SR)) / SR
    peak = length * peak_at
    sigma = np.where(t < peak, peak / 2.5, (length - peak) / 2.6)
    env = np.exp(-0.5 * ((t - peak) / np.maximum(sigma, 1e-3)) ** 2)
    env *= np.clip(t / 0.02, 0.0, 1.0) * np.clip((length - t) / 0.05, 0.0, 1.0)
    noise = noise_bandpass(length, highpass, 10500.0, seed=seed, order=2)
    # gentle airy whistle embedded in the gust
    f = 760.0 * (1.0 + 0.5 * np.sin(math.pi * t / length))
    whistle = np.sin(TAU * np.cumsum(f) / SR + 0.3 * np.sin(TAU * 13.0 * t)) * 0.14
    add_sweep(fx, (noise * 0.5 + whistle) * env, start, gain, pan_from, pan_to)


def glitch_tick(start: float, gain=0.1, pan_value=-0.25, seed=7, dur=0.045):
    t = np.arange(int(dur * SR)) / SR
    r = np.random.default_rng(seed)
    steps = max(1, int(dur * 560))
    hold = np.repeat(r.uniform(-1, 1, steps), int(math.ceil(len(t) / steps)))[:len(t)]
    sig = np.round(hold * 3.0) / 3.0
    sig = sig * np.exp(-t / 0.018) * np.clip(t / 0.001, 0, 1)
    sig += 0.25 * np.sin(TAU * 2200 * t) * np.exp(-t / 0.012)
    add(fx, sig, start, gain, pan_value)


def sub_drop(start: float, gain=0.45, length=1.6, f0=86.0, f1=31.0):
    t = np.arange(int(length * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.22)
    sig = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.55)
    sig = np.tanh(sig * 1.4) / math.tanh(1.4)
    sig *= np.clip(t / 0.005, 0.0, 1.0) * np.clip((length - t) / 0.2, 0.0, 1.0)
    add(fx, sig, start, gain, 0.0)


def convolve_fft(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    n = len(x) + len(ir) - 1
    nfft = 1 << (n - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, nfft) * np.fft.rfft(ir, nfft), nfft)[:len(x)]
    return y


def make_ir(seed: int, length: float = 2.4, tau: float = 0.55, damp_hz: float = 5200.0):
    r = np.random.default_rng(seed)
    n = int(length * SR)
    t = np.arange(n) / SR
    x = r.normal(0.0, 1.0, n) * np.exp(-t / tau)
    # Exponentially shaped noise is a neutral, dense concert-hall tail.
    X = np.fft.rfft(x)
    fr = np.fft.rfftfreq(n, 1.0 / SR)
    X *= 1.0 / (1.0 + (fr / damp_hz) ** 1.8)
    x = np.fft.irfft(X, n)
    x[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR)) ** 2
    x /= np.sqrt(np.sum(x * x))
    return x


def reverb(bus: np.ndarray, wet: float, seed: int, tau=0.55, damp=5200.0, length=2.4):
    out = np.zeros_like(bus)
    for ch in range(2):
        ir = make_ir(seed + ch * 71, length=length, tau=tau, damp_hz=damp)
        out[:, ch] = convolve_fft(bus[:, ch], ir)
    return out * wet


# ══════════════════════ HARMONY / 150 BPM ══════════════════════
# Six acts are cut every four beats. I–III are minor and suspended;
# V lifts through Bb -> C; the title resolves into D major add9.
chords = [
    # start, dur, notes, pad level, brightness
    (0.00, 1.62, [50, 57, 62, 64, 65, 69], 0.105, 0.74),       # Dm(add9)
    (1.60, 1.62, [46, 53, 57, 62, 65, 72], 0.114, 0.84),       # Bbmaj9
    (3.20, 1.62, [43, 50, 53, 57, 58, 62], 0.112, 0.82),       # Gm9
    (4.80, 1.62, [50, 57, 62, 65, 69, 74], 0.118, 1.02),       # Dm open voicing
    (6.40, 0.82, [46, 53, 57, 62, 65, 70], 0.137, 1.05),       # Bbmaj7
    (7.20, 0.82, [48, 55, 60, 62, 64, 67, 72], 0.142, 1.06),   # Cadd9
    (8.00, 1.96, [38, 50, 57, 62, 66, 69, 76, 78], 0.158, 1.08),  # D major add9 — dawn
]
for ci, (st, du, notes, lvl, br) in enumerate(chords):
    atk = [0.48, 0.26, 0.3, 0.13, 0.10, 0.08, 0.16][ci]
    rel = [0.62, 0.5, 0.56, 0.48, 0.30, 0.24, 1.5][ci]
    total = du + rel
    for j, note in enumerate(notes):
        pp = -0.62 + 1.24 * j / max(1, len(notes) - 1)
        string_note(note, st, total, lvl, pp, attack=atk, release=rel, bright=br,
                    detune=7.5 if ci < 3 else 9.0, vibrato=0.002 + 0.0006 * (ci > 3))
    # Low octave anchor only where the arrangement wants weight.
    if ci >= 3:
        string_note(notes[0] - 12, st, total, lvl * 0.56, 0.0, attack=atk, release=rel, bright=0.8, detune=4.0)

# Choir blooms under the climax and the final title.
for st, du, notes in [(6.40, 1.56, [66, 70, 74, 77]), (8.00, 1.94, [69, 74, 78, 81])]:
    for j, note in enumerate(notes):
        choir_note(note, st, du + (1.05 if st > 7.5 else 0.55), 0.078 if st < 8 else 0.09,
                   -0.55 + 1.1 * j / 3, attack=0.22 if st < 8 else 0.18,
                   release=0.72 if st < 8 else 1.5)

# Soft high air/shimmer in the opening and the final hold.
for st, du, nts in [(0.05, 1.55, [81, 86, 88]), (8.15, 1.72, [82, 86, 90, 93])]:
    for j, nt in enumerate(nts):
        string_note(nt, st, du, 0.031, 0.45 * (-1) ** j, attack=0.55, release=0.7, bright=0.62, detune=5.0, vibrato=0.0015)
        bell_note(nt + 12, st + 0.16 + 0.22 * j, 1.5, 0.025, 0.5 * (-1) ** j, tau=0.98, bright=0.72)

# ══════════════════════ MELODY / MOTIF ══════════════════════
# "Starlight motif": D–F–E–A, answered by A–C–Bb–A–F and a rising leap.
melody = [
    # start, note, dur, gain, pan, tau
    (0.22, 74, 1.15, 0.23, -0.18, 0.56), (0.48, 77, 1.0, 0.17, 0.10, 0.52),
    (0.74, 76, 1.0, 0.17, 0.18, 0.55), (1.02, 69, 1.0, 0.18, -0.1, 0.58),
    (1.62, 69, 1.20, 0.23, -0.12, 0.62), (1.96, 72, 1.0, 0.25, 0.2, 0.55),
    (2.29, 70, 1.0, 0.22, 0.05, 0.56), (2.62, 69, 1.05, 0.21, -0.16, 0.62),
    (2.94, 65, 1.0, 0.17, 0.14, 0.66),
    (3.24, 67, 1.0, 0.20, -0.15, 0.61), (3.54, 70, 1.0, 0.21, 0.12, 0.57),
    (3.86, 69, 1.0, 0.20, -0.04, 0.59), (4.14, 74, 1.0, 0.25, 0.17, 0.54),
    (4.45, 72, 0.95, 0.21, -0.1, 0.55),
    # high heroic answer above the active section
    (4.80, 74, 0.62, 0.18, -0.15, 0.36), (5.20, 81, 0.55, 0.18, 0.19, 0.34),
    (5.60, 77, 0.58, 0.17, -0.10, 0.34), (5.98, 72, 0.60, 0.17, 0.12, 0.36),
    (6.40, 74, 0.50, 0.20, -0.16, 0.42), (6.70, 77, 0.42, 0.18, 0.10, 0.35),
    (7.00, 82, 0.46, 0.21, 0.16, 0.36), (7.24, 79, 0.44, 0.19, -0.08, 0.34),
    (7.48, 76, 0.40, 0.19, 0.12, 0.34), (7.66, 79, 0.36, 0.19, -0.1, 0.33),
    (7.84, 84, 0.26, 0.20, 0.07, 0.42),
]
for st, nt, du, gn, pn, tt in melody:
    piano_note(nt, st, du, gn, pn, tau=tt, bright=0.95)

# Glass sparkle punctuation — always on chord tones.
bells = [
    (0.08, 86, 1.45, 0.080, -0.42), (0.62, 93, 1.2, 0.050, 0.48), (1.18, 90, 1.3, 0.052, 0.31),
    (1.65, 86, 1.5, 0.085, -0.32), (2.11, 89, 1.25, 0.065, 0.43), (2.58, 84, 1.45, 0.072, -0.12),
    (3.20, 82, 1.6, 0.08, 0.2), (3.61, 86, 1.35, 0.063, -0.38), (4.02, 93, 1.25, 0.060, 0.43),
    (4.48, 89, 1.35, 0.070, 0.11),
    (6.40, 82, 1.5, 0.095, -0.22), (6.63, 86, 1.45, 0.078, 0.31), (6.89, 89, 1.35, 0.078, -0.36),
    (7.20, 84, 1.4, 0.082, 0.27), (7.42, 91, 1.3, 0.065, -0.33), (7.64, 88, 1.2, 0.064, 0.44),
    (7.86, 86, 1.15, 0.068, -0.1),
    (8.02, 86, 1.95, 0.105, -0.38), (8.16, 90, 1.9, 0.075, 0.39), (8.40, 86, 1.58, 0.155, 0.05),
    (8.40, 93, 1.58, 0.074, -0.32), (8.56, 81, 1.45, 0.112, 0.25), (8.70, 78, 1.42, 0.10, -0.22),
    (8.84, 81, 1.30, 0.092, 0.30), (9.00, 86, 1.26, 0.115, 0.02), (9.18, 93, 1.15, 0.060, 0.44),
    (9.40, 90, 1.0, 0.042, -0.43),
]
for st, nt, du, gn, pn in bells:
    bell_note(nt, st, min(du, DUR - st), gn, pn, tau=0.72 * du, bright=0.86)

# ══════════════════════ ARPEGGIOS + BASS ══════════════════════
# 150 BPM: beat = 0.4 s, sixteenth = 0.1 s.
arp_notes = [
    (4.80, [62, 65, 69, 74, 77, 81, 77, 74, 62, 65, 69, 74, 81, 77, 74, 69], 0.125),
    (6.40, [70, 74, 77, 82, 86, 82, 77, 74, 72, 76, 79, 84, 88, 84, 79, 76], 0.12),
    (8.00, [74, 78, 81, 86, 90, 86, 78, 74], 0.07),
]
for st, seq, gn in arp_notes:
    for i, nt in enumerate(seq):
        g = gn * (1.0 if i % 4 == 0 else 0.74 if i % 2 == 0 else 0.61)
        glass_pluck(nt, st + i * 0.1, 0.25 if st < 8 else 0.6, g, (-0.22 if i % 2 == 0 else 0.24), tau=0.115 if st < 8 else 0.26, bright=0.8)
        if st >= 6.4:
            glass_pluck(nt + 12, st + i * 0.1, 0.28, g * 0.38, (0.32 if i % 2 == 0 else -0.32), tau=0.12, bright=0.9)

# long sub notes in the first three acts
for st, du, nt, gn in [(0.0, 1.62, 38, 0.20), (1.6, 1.62, 34, 0.21), (3.2, 1.62, 31, 0.21)]:
    bass_note(nt, st, du + 0.08, gn, tau=1.0, sustain=0.92, attack=0.09)
# driving bass in the RUN / STARFALL sections
for i in range(16):
    st = 4.80 + i * 0.1
    if st >= 8.0:
        break
    if st < 6.4:
        nt = 38 if i % 8 not in (5, 6) else 50
        gn = 0.25 if i % 4 in (0, 2) else 0.18
    else:
        nt = 34 if st < 7.2 else 36
        if i % 8 in (5, 7):
            nt += 12
        gn = 0.26 if i % 4 in (0, 2) else 0.19
    bass_note(nt, st, 0.19 if st < 6.4 else 0.195, gn, tau=0.105, sustain=0.72, attack=0.006)
# broad final bass
bass_note(38, 8.0, 1.94, 0.27, tau=1.1, sustain=0.95, attack=0.025)
bass_note(50, 8.0, 1.85, 0.085, tau=1.0, sustain=0.9, attack=0.04)

# ══════════════════════ PERCUSSION / FX ══════════════════════
# opening breath + final cut whooshes
whoosh(1.28, 0.58, 0.13, 0.78, 900, 11, -0.5, 0.5)
whoosh(2.94, 0.48, 0.10, 0.75, 1200, 12, 0.55, -0.55)
riser(4.08, 0.72, 0.18, 240, 1580, 1.0)
whoosh(4.48, 0.57, 0.24, 0.63, 650, 13, -0.85, 0.8)
riser(5.68, 0.72, 0.19, 260, 1760, 1.0)
whoosh(6.12, 0.50, 0.23, 0.66, 700, 14, 0.82, -0.72)
riser(7.22, 0.78, 0.20, 280, 1980, 1.05)
whoosh(7.55, 0.61, 0.27, 0.72, 600, 15, -0.86, 0.86)

# soft cut accents
kick(0.02, 0.25, 105.0, 42.0, 0.045, 0.30, 0.7, 0.2)
for st in (1.60, 3.20):
    taiko(st, 0.24, 0.9, 105.0, 43.0, 0.27)
    whoosh(st - 0.03, 0.3, 0.055, 0.32, 2000, int(30 + st * 10), 0.3, -0.3)

# heartbeat under the close-up: double thump every 0.8 s
for st in (1.62, 1.78, 2.42, 2.58, 3.22, 3.38):
    kick(st, 0.19, 112.0, 48.0, 0.025, 0.105, 0.34, 0.15)

# tiny digital glitch language during the RGB-split hit
for j, (st, pn) in enumerate([(1.84, -0.32), (1.90, 0.36), (1.97, -0.2), (2.07, 0.28), (2.16, -0.12), (2.31, 0.18)]):
    glitch_tick(st, 0.07 - 0.005 * j, pn, 17 + j, 0.036 if j % 2 else 0.052)

# Act IV drive — four on the floor, backbeat, 16th hats.
kick(4.80, 0.80, 172.0, 45.0, 0.032, 0.21, 0.68, 1.2)
taiko(4.80, 0.68, 1.25, 140.0, 40.0, 0.37)
for st in (5.20, 5.60, 6.00):
    kick(st, 0.64, 156.0, 43.0, 0.034, 0.19, 0.55, 0.9)
for st in (5.20, 6.00):
    snare(st, 0.30, 0.25, 1.0)
for i in range(16):
    st = 4.80 + i * 0.1
    hat(st, 0.085 if i % 4 == 2 else 0.050, open_=(i % 8 == 6), pan_value=0.16 if i % 2 == 0 else -0.16)

# Act V — bigger toms, syncopated claps, climbing snare roll.
kick(6.40, 0.74, 165.0, 43.0, 0.034, 0.21, 0.7, 1.2)
taiko(6.40, 0.94, 1.55, 154.0, 39.0, 0.45)
for st in (6.73, 7.05, 7.30, 7.54):
    taiko(st, 0.34 + (0.03 if st > 7.2 else 0.0), 0.55, 125.0, 54.0, 0.19)
for st in (6.80, 7.60):
    snare(st, 0.36, 0.27, 1.06)
for st, gn in [(7.20, 0.12), (7.375, 0.14), (7.55, 0.17), (7.675, 0.19), (7.775, 0.22), (7.85, 0.25), (7.91, 0.28), (7.965, 0.30)]:
    snare(st, gn, 0.18, 0.86)
for i in range(16):
    st = 6.40 + i * 0.1
    hat(st, 0.074 if i % 4 == 2 else 0.041, open_=(i % 8 == 6), pan_value=0.18 if i % 2 == 0 else -0.18)

# Final title — huge hall impact, sub drop, splash, then air.
taiko(8.00, 1.17, 2.0, 158.0, 35.0, 0.62, room=0.36)
kick(8.00, 0.90, 180.0, 40.0, 0.04, 0.30, 0.9, 1.5)
sub_drop(8.00, 0.58, 1.9, 88.0, 30.5)
for st, gn, hi, pn in [(8.0, 0.24, 1900, 0.0), (8.04, 0.17, 3000, -0.4), (8.08, 0.11, 4600, 0.42)]:
    t = np.arange(int(2.2 * SR)) / SR
    cr = noise_bandpass(2.2, hi, 14000, seed=int(700 + hi), order=2) * np.exp(-t / 0.62) * np.clip(t / 0.004, 0, 1)
    add(fx, cr, st, gn, pn)
# soft reverse inhale under the final title chord
whoosh(8.30, 1.45, 0.038, 0.42, 2600, 41, -0.3, 0.35)

# ══════════════════════ MIXDOWN ══════════════════════
# Convolution reverb tails: different colour for pads/bells, drums and FX.
music_wet = reverb(music + 0.30 * arp, wet=0.32, seed=2101, tau=0.64, damp=4800.0, length=2.5)
arp_wet = reverb(arp, wet=0.17, seed=2401, tau=0.42, damp=5600.0, length=1.7)
drum_wet = reverb(drums, wet=0.12, seed=2701, tau=0.31, damp=4400.0, length=1.5)
fx_wet = reverb(fx, wet=0.21, seed=3001, tau=0.48, damp=4200.0, length=2.1)

mix = music + music_wet + arp + arp_wet + drums + drum_wet + bassbus + fx + fx_wet

# Gentle bus tone-shaping: remove subsonics, keep the low impact controlled.
# A short symmetric smoothing on the very bottom is done in the frequency domain.
for ch in range(2):
    X = np.fft.rfft(mix[:, ch])
    fr = np.fft.rfftfreq(N, 1.0 / SR)
    hp = 1.0 / (1.0 + (24.0 / np.maximum(fr, 1e-4)) ** 4)
    mix[:, ch] = np.fft.irfft(X * hp, N)

# Final 220 ms fade removes any truncation tick and lands the title in air.
t = np.arange(N) / SR
master_fade = np.ones(N)
fade_start = 9.70
mask = t >= fade_start
master_fade[mask] = (0.5 + 0.5 * np.cos(math.pi * (t[mask] - fade_start) / (DUR - fade_start))) ** 1.2
# Fade in avoids a click at frame 0 while keeping the very first hit immediate.
master_fade *= np.clip(t / 0.012, 0.0, 1.0)
mix *= master_fade[:, None]

# Soft-knee peak control + headroom. This is a bounce, not a maximizer.
peak_raw = float(np.max(np.abs(mix)))
rms_raw = float(np.sqrt(np.mean(mix ** 2)))
gain = 0.93 / peak_raw
mix *= gain
# Report measurements for the mastering pass.
rms = float(np.sqrt(np.mean(mix ** 2)))
print(f"peak_raw={peak_raw:.4f} rms_raw={rms_raw:.4f} gain={gain:.3f} peak={np.max(np.abs(mix)):.4f} rms={rms:.4f} ({20*math.log10(rms):.2f} dBFS)")
for name, buf in [("music", music), ("arp", arp), ("drums", drums), ("bass", bassbus), ("fx", fx)]:
    print(f"  {name:5s} peak={np.max(np.abs(buf)):.4f} rms={np.sqrt(np.mean(buf**2)):.4f}")

OUT.parent.mkdir(parents=True, exist_ok=True)
pcm = np.int16(np.clip(mix, -1.0, 1.0) * 32767.0)
with wave.open(str(OUT), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")
