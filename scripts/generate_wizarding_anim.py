#!/usr/bin/env python3
"""
Generate 4-frame horizontal WebP living-portrait sprites (1280x214 RGB WebP)
for all Wizarding World beasts (wiz_601..wiz_654) and sponsors (wsp_301..wsp_327).

Features:
- Preserves existing hand-crafted sprites (wiz_601, wiz_607, wiz_608, wiz_615).
- Aspect-preserving center-crop (never stretched) for both 480x320 and 328x181 JPGs.
- Cutout-informed foreground saliency masking + border/corner stillness envelope.
- Periodic 4-frame diffeomorphic motion via scipy.ndimage.map_coordinates.
- Style-matched shimmer motes & atmospheric aura (gold/fire/magma/moon/emerald/arcane).
- Supports --skip-existing, --only-missing, and --ids for incremental runs.
"""

from __future__ import annotations

import argparse
import hashlib
import math
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, sobel

FRAME_W = 320
FRAME_H = 214
NUM_FRAMES = 4
SPRITE_W = FRAME_W * NUM_FRAMES  # 1280
SPRITE_H = FRAME_H               # 214
DEFAULT_QUALITY = 84

ROOT_DIR = Path(__file__).resolve().parent.parent
CARDS_DIR = ROOT_DIR / "assets" / "cards_wizarding"
CUTOUT_DIR = ROOT_DIR / "assets" / "animals_cutout"
OUT_DIR = ROOT_DIR / "assets" / "cards_wizarding_anim"
PACKS_JS = ROOT_DIR / "js" / "packs.js"

PROTECTED_IDS = {"wiz_601", "wiz_607", "wiz_608", "wiz_615"}

ALL_BEAST_IDS = [f"wiz_{i}" for i in range(601, 655)]
ALL_SPONSOR_IDS = [f"wsp_{i}" for i in range(301, 328)]
ALL_TARGET_IDS = ALL_BEAST_IDS + ALL_SPONSOR_IDS

# Thematic fallback styles (overridden dynamically by js/packs.js when present)
DEFAULT_STYLE_MAP: Dict[str, str] = {
    # Beasts (54)
    "wiz_601": "gold",
    "wiz_602": "emerald",
    "wiz_603": "gold",
    "wiz_604": "moon",
    "wiz_605": "gold",
    "wiz_606": "moon",
    "wiz_607": "moon",
    "wiz_608": "fire",
    "wiz_609": "gold",
    "wiz_610": "moon",
    "wiz_611": "arcane",
    "wiz_612": "magma",
    "wiz_613": "arcane",
    "wiz_614": "fire",
    "wiz_615": "magma",
    "wiz_616": "fire",
    "wiz_617": "magma",
    "wiz_618": "emerald",
    "wiz_619": "moon",
    "wiz_620": "emerald",
    "wiz_621": "gold",
    "wiz_622": "arcane",
    "wiz_623": "arcane",
    "wiz_624": "emerald",
    "wiz_625": "gold",
    "wiz_626": "emerald",
    "wiz_627": "gold",
    "wiz_628": "arcane",
    "wiz_629": "gold",
    "wiz_630": "gold",
    "wiz_631": "gold",
    "wiz_632": "emerald",
    "wiz_633": "fire",
    "wiz_634": "arcane",
    "wiz_635": "gold",
    "wiz_636": "moon",
    "wiz_637": "gold",
    "wiz_638": "gold",
    "wiz_639": "emerald",
    "wiz_640": "moon",
    "wiz_641": "fire",
    "wiz_642": "magma",
    "wiz_643": "emerald",
    "wiz_644": "arcane",
    "wiz_645": "gold",
    "wiz_646": "gold",
    "wiz_647": "emerald",
    "wiz_648": "gold",
    "wiz_649": "fire",
    "wiz_650": "fire",
    "wiz_651": "moon",
    "wiz_652": "gold",
    "wiz_653": "arcane",
    "wiz_654": "emerald",
    # Sponsors (27)
    "wsp_301": "gold",
    "wsp_302": "emerald",
    "wsp_303": "gold",
    "wsp_304": "gold",
    "wsp_305": "gold",
    "wsp_306": "arcane",
    "wsp_307": "moon",
    "wsp_308": "gold",
    "wsp_309": "arcane",
    "wsp_310": "gold",
    "wsp_311": "moon",
    "wsp_312": "arcane",
    "wsp_313": "magma",
    "wsp_314": "gold",
    "wsp_315": "emerald",
    "wsp_316": "moon",
    "wsp_317": "fire",
    "wsp_318": "fire",
    "wsp_319": "emerald",
    "wsp_320": "arcane",
    "wsp_321": "arcane",
    "wsp_322": "emerald",
    "wsp_323": "moon",
    "wsp_324": "gold",
    "wsp_325": "gold",
    "wsp_326": "gold",
    "wsp_327": "arcane",
}

STYLE_COLORS: Dict[str, Tuple[Tuple[float, float, float], Tuple[float, float, float]]] = {
    "gold":    ((255.0, 224.0, 122.0), (235.0, 174.0, 48.0)),
    "fire":    ((255.0, 210.0, 96.0),  (242.0, 96.0, 28.0)),
    "magma":   ((255.0, 168.0, 68.0),  (224.0, 48.0, 28.0)),
    "moon":    ((212.0, 238.0, 255.0), (138.0, 162.0, 250.0)),
    "emerald": ((148.0, 248.0, 192.0), (42.0, 188.0, 118.0)),
    "arcane":  ((228.0, 192.0, 255.0), (156.0, 92.0, 246.0)),
}


def load_pack_metadata() -> Tuple[Dict[str, str], Dict[str, str]]:
    """Parse animStyle and category from js/packs.js if available."""
    styles = dict(DEFAULT_STYLE_MAP)
    categories: Dict[str, str] = {}
    if not PACKS_JS.exists():
        return styles, categories

    text = PACKS_JS.read_text(encoding="utf-8", errors="ignore")
    # Match card object blocks containing id: 'wiz_...' or 'wsp_...'
    block_re = re.compile(r"\{[^{}]*?id:\s*'(wiz_\d+|wsp_\d+)'[^{}]*?\}", re.S)
    for m in block_re.finditer(text):
        cid = m.group(1)
        blk = m.group(0)
        st_m = re.search(r"animStyle:\s*'([^']+)'", blk)
        if st_m and st_m.group(1) in STYLE_COLORS:
            styles[cid] = st_m.group(1)
        cat_m = re.search(r"category:\s*'([^']+)'", blk)
        if cat_m:
            categories[cid] = cat_m.group(1)
    return styles, categories


def aspect_center_crop(img: Image.Image, target_w: int = FRAME_W, target_h: int = FRAME_H) -> Image.Image:
    """Resize uniformly to cover (target_w, target_h) and center-crop without stretching."""
    rgb = img.convert("RGB")
    src_w, src_h = rgb.size
    scale = max(target_w / src_w, target_h / src_h)
    new_w = max(target_w, int(round(src_w * scale)))
    new_h = max(target_h, int(round(src_h * scale)))
    if (new_w, new_h) != (src_w, src_h):
        rgb = rgb.resize((new_w, new_h), Image.Resampling.LANCZOS)
    left = max(0, (new_w - target_w) // 2)
    top = max(0, (new_h - target_h) // 2)
    return rgb.crop((left, top, left + target_w, top + target_h))


def border_stillness_envelope(h: int, w: int, margin_x: float = 20.0, margin_y: float = 16.0) -> np.ndarray:
    """Smooth [0, 1] envelope that strictly reaches 0 at image edges and corners."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx_edge = np.minimum(xx, (w - 1) - xx) / margin_x
    dy_edge = np.minimum(yy, (h - 1) - yy) / margin_y
    wx = np.clip(dx_edge, 0.0, 1.0)
    wy = np.clip(dy_edge, 0.0, 1.0)
    # Smoothstep
    wx = wx * wx * (3.0 - 2.0 * wx)
    wy = wy * wy * (3.0 - 2.0 * wy)
    # Extra corner radial taper
    nx = (xx - (w - 1) * 0.5) / (w * 0.5)
    ny = (yy - (h - 1) * 0.5) / (h * 0.5)
    r = np.sqrt(nx * nx + ny * ny)
    corner_fade = np.clip((1.18 - r) / 0.34, 0.0, 1.0)
    corner_fade = corner_fade * corner_fade * (3.0 - 2.0 * corner_fade)
    return (wx * wy * corner_fade).astype(np.float32)


def build_beast_subject_mask(
    frame_rgb: np.ndarray, cutout_path: Optional[Path]
) -> Tuple[np.ndarray, float, float]:
    """
    Build a smooth foreground motion mask M in [0, 1] and estimate subject centroid (cx, cy).
    Uses border-contrast saliency + edge density + aligned cutout aspect/silhouette prior,
    strictly clamped to 0 at borders and corners.
    """
    h, w, _ = frame_rgb.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # 1. Border palette & color contrast saliency
    top_strip = frame_rgb[:14, :, :].reshape(-1, 3)
    bot_strip = frame_rgb[-14:, :, :].reshape(-1, 3)
    left_strip = frame_rgb[:, :18, :].reshape(-1, 3)
    right_strip = frame_rgb[:, -18:, :].reshape(-1, 3)
    border_px = np.concatenate([top_strip, bot_strip, left_strip, right_strip], axis=0)
    bg_med = np.median(border_px, axis=0)
    bg_std = np.maximum(np.std(border_px, axis=0), 18.0)

    color_dist = np.sqrt(np.sum(((frame_rgb - bg_med) / bg_std) ** 2, axis=2))
    color_sal = np.clip(color_dist / (np.percentile(color_dist, 92) + 1e-5), 0.0, 1.0)

    # 2. Local luminance detail energy (subjects tend to have sharper edges than bokeh BG)
    luma = 0.299 * frame_rgb[:, :, 0] + 0.587 * frame_rgb[:, :, 1] + 0.114 * frame_rgb[:, :, 2]
    gx = sobel(luma, axis=1)
    gy = sobel(luma, axis=0)
    edge_mag = np.hypot(gx, gy)
    edge_blur = gaussian_filter(edge_mag, sigma=7.0)
    edge_sal = np.clip(edge_blur / (np.percentile(edge_blur, 94) + 1e-5), 0.0, 1.0)

    # 3. Cutout-informed spatial prior (fit cutout aspect/silhouette into central safe box)
    prior_rx = 0.31 * w
    prior_ry = 0.36 * h
    cutout_prior = None

    if cutout_path is not None and cutout_path.exists():
        try:
            cut_img = Image.open(cutout_path).convert("RGBA")
            cw, ch = cut_img.size
            if cw > 0 and ch > 0:
                # Fit cutout silhouette into ~76% of frame height / 68% of frame width
                scale = min((0.68 * w) / cw, (0.78 * h) / ch)
                rw = max(24, int(round(cw * scale)))
                rh = max(24, int(round(ch * scale)))
                alpha_rs = np.array(
                    cut_img.split()[3].resize((rw, rh), Image.Resampling.BILINEAR),
                    dtype=np.float32,
                ) / 255.0

                canvas = np.zeros((h, w), dtype=np.float32)
                ox = max(0, (w - rw) // 2)
                oy = max(0, (h - rh) // 2)
                ew = min(rw, w - ox)
                eh = min(rh, h - oy)
                canvas[oy : oy + eh, ox : ox + ew] = alpha_rs[:eh, :ew]
                cutout_prior = gaussian_filter(canvas, sigma=12.0)
                if cutout_prior.max() > 1e-4:
                    cutout_prior /= cutout_prior.max()
                prior_rx = np.clip(rw * 0.52, 0.24 * w, 0.38 * w)
                prior_ry = np.clip(rh * 0.52, 0.28 * h, 0.42 * h)
        except Exception:
            cutout_prior = None

    center_gauss = np.exp(
        -(
            ((xx - 0.5 * w) / prior_rx) ** 2
            + ((yy - 0.50 * h) / prior_ry) ** 2
        )
    ).astype(np.float32)

    sal = (0.55 * color_sal + 0.45 * edge_sal) * (0.45 + 0.55 * center_gauss)
    if cutout_prior is not None:
        # Blend aligned cutout envelope gently with image-derived saliency
        sal = 0.70 * sal + 0.30 * (cutout_prior * (0.40 + 0.60 * color_sal))

    env = border_stillness_envelope(h, w, margin_x=22.0, margin_y=16.0)
    mask = gaussian_filter(sal * env, sigma=10.0) * env
    p96 = float(np.percentile(mask, 96))
    if p96 > 1e-5:
        mask = np.clip(mask / p96, 0.0, 1.0)
    else:
        mask = center_gauss * env

    # Compute weighted centroid for breathing origin
    wsum = float(mask.sum()) + 1e-5
    cx = float((xx * mask).sum() / wsum)
    cy = float((yy * mask).sum() / wsum)
    cx = float(np.clip(cx, 0.30 * w, 0.70 * w))
    cy = float(np.clip(cy, 0.30 * h, 0.70 * h))
    return mask.astype(np.float32), cx, cy


def render_shimmer_layer(
    h: int,
    w: int,
    theta: float,
    style: str,
    seed: int,
    cx: float,
    cy: float,
    is_sponsor: bool,
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Create periodic shimmering motes (additive RGB) and soft aura modulation.
    All trajectories are strictly 2*pi periodic in theta so frame 3 -> frame 0 loops smoothly.
    """
    rng = np.random.default_rng(seed)
    c_hi, c_lo = STYLE_COLORS.get(style, STYLE_COLORS["gold"])
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # Subtle periodic radial glow centered near subject/focal zone
    pulse = 0.5 + 0.5 * math.sin(theta)
    aura_rx = 0.40 * w if is_sponsor else 0.34 * w
    aura_ry = 0.42 * h if is_sponsor else 0.38 * h
    aura_env = np.exp(-(((xx - cx) / aura_rx) ** 2 + ((yy - cy) / aura_ry) ** 2))
    aura_env *= border_stillness_envelope(h, w, margin_x=14.0, margin_y=12.0)

    aura_strength = (0.045 + 0.055 * pulse) if not is_sponsor else (0.035 + 0.050 * pulse)
    aura_rgb = np.zeros((h, w, 3), dtype=np.float32)
    for ch in range(3):
        aura_rgb[:, :, ch] = aura_env * aura_strength * (0.4 * c_hi[ch] + 0.6 * c_lo[ch])

    # Periodic floating magical dust motes / sparks
    num_motes = 18 if not is_sponsor else 22
    motes_rgb = np.zeros((h, w, 3), dtype=np.float32)

    for idx in range(num_motes):
        bx = float(rng.uniform(28.0, w - 28.0))
        by = float(rng.uniform(22.0, h - 22.0))
        rx = float(rng.uniform(3.5, 9.5))
        ry = float(rng.uniform(3.5, 8.5))
        phi = float(rng.uniform(0.0, 2.0 * math.pi))
        twinkle_phi = float(rng.uniform(0.0, 2.0 * math.pi))
        radius = float(rng.uniform(1.6, 3.3))
        tint_mix = float(rng.uniform(0.2, 0.95))
        bright = float(rng.uniform(0.32, 0.68))

        px = bx + rx * math.cos(theta + phi)
        py = by + ry * math.sin(theta + phi)
        # Periodic brightness shimmer
        alpha = bright * (0.42 + 0.58 * (0.5 + 0.5 * math.sin(theta + twinkle_phi)))

        # Bounding patch for fast rendering
        x0 = max(0, int(px - radius * 3.5))
        x1 = min(w, int(px + radius * 3.5) + 1)
        y0 = max(0, int(py - radius * 3.5))
        y1 = min(h, int(py + radius * 3.5) + 1)
        if x1 <= x0 or y1 <= y0:
            continue

        py_grid = yy[y0:y1, x0:x1]
        px_grid = xx[y0:y1, x0:x1]
        dist2 = (px_grid - px) ** 2 + (py_grid - py) ** 2
        spot = np.exp(-dist2 / (2.0 * radius * radius)) * alpha
        # Tiny bright core
        core = np.exp(-dist2 / (0.65 * radius * radius)) * alpha * 0.55

        for ch in range(3):
            col = tint_mix * c_hi[ch] + (1.0 - tint_mix) * c_lo[ch]
            motes_rgb[y0:y1, x0:x1, ch] += spot * col + core * 255.0

    env = border_stillness_envelope(h, w, margin_x=14.0, margin_y=12.0)
    motes_rgb *= env[:, :, None]
    return aura_rgb, motes_rgb


def warp_rgb(frame_rgb: np.ndarray, dy: np.ndarray, dx: np.ndarray) -> np.ndarray:
    """Warp an RGB float32 image smoothly with scipy.ndimage.map_coordinates."""
    h, w, _ = frame_rgb.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    coords = np.array([yy - dy, xx - dx], dtype=np.float32)
    out = np.empty_like(frame_rgb)
    for ch in range(3):
        out[:, :, ch] = map_coordinates(
            frame_rgb[:, :, ch], coords, order=2, mode="nearest", prefilter=True
        )
    return out


def generate_beast_frames(
    base_rgb: np.ndarray,
    cid: str,
    category: str,
    style: str,
    cutout_path: Optional[Path],
) -> List[np.ndarray]:
    h, w, _ = base_rgb.shape
    mask, cx, cy = build_beast_subject_mask(base_rgb, cutout_path)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    nx = (xx - cx) / max(32.0, 0.30 * w)
    ny = (yy - cy) / max(32.0, 0.32 * h)
    # Upper-body weight for gentle head/crest sway
    upper_w = np.clip((cy + 20.0 - yy) / (0.65 * h), 0.0, 1.0)
    # Lateral distance for wing/fin flutter
    wing_w = np.clip(np.abs(xx - cx) / (0.28 * w), 0.0, 1.4)
    sign_x = np.sign(xx - cx)

    seed = int(hashlib.sha256(cid.encode("utf-8")).hexdigest()[:8], 16)
    frames: List[np.ndarray] = []

    is_bird = category == "bird"
    is_reptile = category == "reptile"

    for k in range(NUM_FRAMES):
        theta = 2.0 * math.pi * k / NUM_FRAMES
        s1 = math.sin(theta)
        c1 = math.cos(theta)

        # Organic chest breathing (radial) + subtle vertical lift
        breath = 2.6 * c1
        dx = breath * nx * 0.90 + (2.3 * s1 * upper_w)
        dy = breath * ny * 0.95 - (1.4 * c1 * upper_w)

        if is_bird:
            # Periodic wing-flap wave along horizontal wingspan
            dy += -2.8 * s1 * wing_w * (0.4 + 0.6 * upper_w)
            dx += 1.4 * c1 * sign_x * wing_w
        elif is_reptile:
            # Serpentine lateral undulation
            wave = np.sin(ny * 3.0 + theta)
            dx += 2.2 * wave
        else:
            # Subtle ear/tail/mane micro-sway
            dx += 1.1 * s1 * nx

        dx = (dx * mask).astype(np.float32)
        dy = (dy * mask).astype(np.float32)

        warped = warp_rgb(base_rgb, dy, dx)
        aura_rgb, motes_rgb = render_shimmer_layer(
            h, w, theta, style, seed, cx, cy, is_sponsor=False
        )
        # Blend aura & particles subtly so frames remain clean and sharp
        composed = warped + aura_rgb + motes_rgb * 0.72
        frames.append(np.clip(np.rint(composed), 0, 255).astype(np.uint8))

    return frames


def generate_sponsor_frames(
    base_rgb: np.ndarray, cid: str, style: str
) -> List[np.ndarray]:
    """Generate 4-frame parallax breathing + warm candlelight/arcane shimmer for sponsors."""
    h, w, _ = base_rgb.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    # Smooth center-depth mask (foreground architecture/objects move subtly; corners locked)
    env = border_stillness_envelope(h, w, margin_x=20.0, margin_y=16.0)
    nx = (xx - 0.5 * w) / (0.40 * w)
    ny = (yy - 0.52 * h) / (0.40 * h)
    depth_mask = gaussian_filter(
        np.exp(-0.65 * (nx * nx + ny * ny)) * env, sigma=8.0
    ) * env
    if depth_mask.max() > 1e-5:
        depth_mask /= depth_mask.max()

    # Detect warm/bright highlights (candles, lanterns, glowing runes, stained glass)
    luma = (0.299 * base_rgb[:, :, 0] + 0.587 * base_rgb[:, :, 1] + 0.114 * base_rgb[:, :, 2]) / 255.0
    warmth = np.clip((base_rgb[:, :, 0] - base_rgb[:, :, 2]) / 120.0, 0.0, 1.0)
    glow_spots = gaussian_filter(np.clip((luma - 0.55) * 2.2, 0.0, 1.0) * (0.5 + 0.5 * warmth), sigma=4.5)
    glow_spots *= border_stillness_envelope(h, w, margin_x=12.0, margin_y=10.0)

    seed = int(hashlib.sha256(cid.encode("utf-8")).hexdigest()[:8], 16)
    c_hi, c_lo = STYLE_COLORS.get(style, STYLE_COLORS["gold"])
    frames: List[np.ndarray] = []

    for k in range(NUM_FRAMES):
        theta = 2.0 * math.pi * k / NUM_FRAMES
        s1 = math.sin(theta)
        c1 = math.cos(theta)

        # Gentle 2.5D parallax breathing + horizontal camera drift
        dx = depth_mask * (1.8 * s1 + 1.5 * c1 * nx)
        dy = depth_mask * (1.4 * c1 * ny - 0.9 * s1)

        warped = warp_rgb(base_rgb, dy.astype(np.float32), dx.astype(np.float32))

        # Candlelight / rune pulse on highlight regions
        flicker = 0.10 + 0.14 * (0.5 + 0.5 * math.sin(theta + 0.6))
        candle_rgb = np.zeros_like(warped)
        for ch in range(3):
            candle_rgb[:, :, ch] = glow_spots * flicker * (0.55 * c_hi[ch] + 0.45 * c_lo[ch])

        aura_rgb, motes_rgb = render_shimmer_layer(
            h, w, theta, style, seed, 0.5 * w, 0.48 * h, is_sponsor=True
        )
        composed = warped + candle_rgb + aura_rgb + motes_rgb * 0.78
        frames.append(np.clip(np.rint(composed), 0, 255).astype(np.uint8))

    return frames


def save_sprite_webp(frames: List[np.ndarray], out_path: Path, quality: int = DEFAULT_QUALITY) -> int:
    sprite = np.concatenate(frames, axis=1)
    assert sprite.shape == (SPRITE_H, SPRITE_W, 3), f"Unexpected shape {sprite.shape}"
    out_img = Image.fromarray(sprite, mode="RGB")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_img.save(out_path, format="WEBP", quality=quality, method=6)
    size_bytes = out_path.stat().st_size
    # Gently adjust quality if outside comfortable 35-75 KB range
    if size_bytes > 75_000 and quality > 74:
        for q in (quality - 4, quality - 8, 72):
            out_img.save(out_path, format="WEBP", quality=q, method=6)
            size_bytes = out_path.stat().st_size
            if size_bytes <= 75_000:
                break
    elif size_bytes < 35_000 and quality < 92:
        for q in (quality + 4, quality + 7, 92):
            out_img.save(out_path, format="WEBP", quality=q, method=6)
            size_bytes = out_path.stat().st_size
            if size_bytes >= 35_000:
                break
    return size_bytes


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate 4-frame WebP living-portrait sprites for Wizarding cards.")
    parser.add_argument("--skip-existing", action="store_true", help="Skip cards whose .webp already exists.")
    parser.add_argument("--only-missing", action="store_true", help="Process only cards missing their .webp output.")
    parser.add_argument("--force-protected", action="store_true", help="Allow overwriting wiz_601/607/608/615 (off by default).")
    parser.add_argument("--ids", type=str, default="", help="Comma-separated list of card IDs to process.")
    parser.add_argument("--quality", type=int, default=DEFAULT_QUALITY, help="Initial WebP quality (default 84).")
    args = parser.parse_args()

    styles, categories = load_pack_metadata()
    target_ids = [s.strip() for s in args.ids.split(",") if s.strip()] if args.ids else ALL_TARGET_IDS

    generated = 0
    skipped_protected = 0
    skipped_existing = 0
    missing_source: List[str] = []
    sizes_kb: List[float] = []

    for cid in target_ids:
        out_path = OUT_DIR / f"{cid}.webp"
        src_path = CARDS_DIR / f"{cid}.jpg"

        if cid in PROTECTED_IDS and not args.force_protected:
            skipped_protected += 1
            continue

        if (args.skip_existing or args.only_missing) and out_path.exists():
            skipped_existing += 1
            continue

        if not src_path.exists():
            missing_source.append(cid)
            continue

        with Image.open(src_path) as im:
            cropped = aspect_center_crop(im, FRAME_W, FRAME_H)
        base_rgb = np.array(cropped, dtype=np.float32)

        style = styles.get(cid, "gold")
        if cid.startswith("wiz_"):
            cutout_path = CUTOUT_DIR / f"{cid}.png"
            cat = categories.get(cid, "herbivore")
            frames = generate_beast_frames(base_rgb, cid, cat, style, cutout_path)
        else:
            frames = generate_sponsor_frames(base_rgb, cid, style)

        size_bytes = save_sprite_webp(frames, out_path, quality=args.quality)
        sizes_kb.append(size_bytes / 1024.0)
        generated += 1
        print(f"[OK] {cid}.webp ({style}) -> {size_bytes / 1024.0:.1f} KB")

    print("\n=== Summary ===")
    print(f"Generated: {generated}")
    print(f"Skipped protected: {skipped_protected}")
    print(f"Skipped existing: {skipped_existing}")
    if sizes_kb:
        print(f"Size range: {min(sizes_kb):.1f} KB .. {max(sizes_kb):.1f} KB (avg {sum(sizes_kb)/len(sizes_kb):.1f} KB)")
    if missing_source:
        print(f"Missing source JPGs ({len(missing_source)}): {', '.join(missing_source)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
