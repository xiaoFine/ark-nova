#!/usr/bin/env python3
"""
Slice multi-pose living-portrait contact sheets (e.g. 3x3 / 2x3 beasts, 3x2 sponsors)
into horizontal WebP sprite strips and matching Frame-1 static card JPEGs.

Spec:
- Protected IDs (never overwritten): wiz_601, wiz_607, wiz_608, wiz_615, wprj_715
- Per-frame sprite size: 320x214 RGB WebP (quality=86, method=6)
    - 3-frame beast strip:   960x214 -> assets/cards_wizarding_anim/<id>.webp
    - 2-frame sponsor strip: 640x214 -> assets/cards_wizarding_anim/<id>.webp
- Cell inset: 3.5% trimmed from each side of every grid cell, then 320:214 center cover-crop
  (Lanczos) to eliminate neighbor bleed and white/dark grid borders.
- Static Frame-1 card JPEG: col=0 inset cell cover-cropped & resized (Lanczos) to 480x320
  RGB JPEG (quality=88, optimize=True) -> assets/cards_wizarding/<id>.jpg
- Prints per-card normalized MAE (F1<->F2, F2<->F3, F1<->F3) to verify real pose motion.

Usage examples:
  python3 scripts/slice_living_sheets.py \
      --sheet /path/to/b1_sheet.jpg --rows 3 --cols 3 --ids wiz_605,wiz_606,wiz_609

  python3 scripts/slice_living_sheets.py --manifest /path/to/batch_manifest.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

import numpy as np
from PIL import Image

FRAME_W = 320
FRAME_H = 214
THUMB_W = 480
THUMB_H = 320
DEFAULT_INSET = 0.035
DEFAULT_WEBP_QUALITY = 86
DEFAULT_JPG_QUALITY = 88
LOW_MOTION_MAE_WARN = 0.015

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_ANIM_DIR = ROOT_DIR / "assets" / "cards_wizarding_anim"
DEFAULT_CARDS_DIR = ROOT_DIR / "assets" / "cards_wizarding"

PROTECTED_IDS = frozenset({"wiz_601", "wiz_607", "wiz_608", "wiz_615", "wprj_715"})


def aspect_center_crop(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """Resize uniformly to cover (target_w, target_h) and center-crop without distortion."""
    rgb = img.convert("RGB")
    src_w, src_h = rgb.size
    if src_w <= 0 or src_h <= 0:
        raise ValueError(f"Invalid source image size: {src_w}x{src_h}")
    scale = max(target_w / float(src_w), target_h / float(src_h))
    new_w = max(target_w, int(round(src_w * scale)))
    new_h = max(target_h, int(round(src_h * scale)))
    if (new_w, new_h) != (src_w, src_h):
        rgb = rgb.resize((new_w, new_h), Image.Resampling.LANCZOS)
    left = max(0, (new_w - target_w) // 2)
    top = max(0, (new_h - target_h) // 2)
    return rgb.crop((left, top, left + target_w, top + target_h))


def crop_grid_cell(
    sheet: Image.Image,
    row: int,
    col: int,
    rows: int,
    cols: int,
    inset: float = DEFAULT_INSET,
) -> Image.Image:
    """Extract cell (row, col) from a uniform (rows x cols) sheet and trim inset% per side."""
    sw, sh = sheet.size
    cell_w = sw / float(cols)
    cell_h = sh / float(rows)

    x0 = col * cell_w
    x1 = (col + 1) * cell_w
    y0 = row * cell_h
    y1 = (row + 1) * cell_h

    pad_x = cell_w * inset
    pad_y = cell_h * inset

    ix0 = max(0, min(sw - 1, int(round(x0 + pad_x))))
    iy0 = max(0, min(sh - 1, int(round(y0 + pad_y))))
    ix1 = max(ix0 + 1, min(sw, int(round(x1 - pad_x))))
    iy1 = max(iy0 + 1, min(sh, int(round(y1 - pad_y))))

    return sheet.crop((ix0, iy0, ix1, iy1))


def compute_normalized_mae(frame_a: np.ndarray, frame_b: np.ndarray) -> float:
    """Compute normalized Mean Absolute Error in [0, 1] between two uint8 RGB frames."""
    diff = np.abs(frame_a.astype(np.float32) - frame_b.astype(np.float32))
    return float(diff.mean() / 255.0)


def compute_frame_maes(frame_arrays: Sequence[np.ndarray]) -> Dict[str, float]:
    """Compute adjacent pair MAEs plus F1<->F3 (or F1<->Fn) for multi-frame strips."""
    n = len(frame_arrays)
    maes: Dict[str, float] = {}
    for i in range(n - 1):
        maes[f"F{i + 1}<->F{i + 2}"] = round(compute_normalized_mae(frame_arrays[i], frame_arrays[i + 1]), 4)
    if n >= 3:
        maes[f"F1<->F{n}"] = round(compute_normalized_mae(frame_arrays[0], frame_arrays[-1]), 4)
    return maes


def process_sheet(
    sheet_path: Path,
    rows: int,
    cols: int,
    ids: Sequence[str],
    anim_dir: Path,
    cards_dir: Path,
    inset: float = DEFAULT_INSET,
    webp_quality: int = DEFAULT_WEBP_QUALITY,
    jpg_quality: int = DEFAULT_JPG_QUALITY,
    dry_run: bool = False,
) -> List[Dict[str, Any]]:
    if rows <= 0 or cols <= 0:
        raise ValueError(f"rows ({rows}) and cols ({cols}) must be positive integers")
    if not (0.0 <= inset < 0.25):
        raise ValueError(f"inset ({inset}) must be in [0.0, 0.25)")
    if len(ids) > rows:
        raise ValueError(f"Provided {len(ids)} IDs for sheet with only {rows} rows: {sheet_path}")
    if not sheet_path.exists():
        raise FileNotFoundError(f"Contact sheet not found: {sheet_path}")

    results: List[Dict[str, Any]] = []
    with Image.open(sheet_path) as raw_im:
        sheet = raw_im.convert("RGB")
        sw, sh = sheet.size
        print(f"\n[SHEET] {sheet_path} ({sw}x{sh}) -> grid {rows}x{cols}, inset={inset * 100:.1f}%")

        for r_idx, raw_cid in enumerate(ids):
            cid = raw_cid.strip()
            if not cid or cid in {"-", "skip", "SKIP", "none", "NONE"}:
                print(f"  [SKIP row {r_idx}] placeholder '{raw_cid}'")
                continue

            if cid in PROTECTED_IDS:
                print(f"  [PROTECTED] Refusing to overwrite '{cid}' (.webp and .jpg untouched)")
                results.append({"id": cid, "status": "protected_skipped"})
                continue

            raw_cells = [crop_grid_cell(sheet, r_idx, c_idx, rows, cols, inset=inset) for c_idx in range(cols)]
            frames_pil = [aspect_center_crop(cell, FRAME_W, FRAME_H) for cell in raw_cells]
            frame_arrays = [np.array(f, dtype=np.uint8) for f in frames_pil]
            maes = compute_frame_maes(frame_arrays)

            # Horizontal sprite concatenation: (cols * 320) x 214
            sprite_arr = np.concatenate(frame_arrays, axis=1)
            expected_w = FRAME_W * cols
            if sprite_arr.shape != (FRAME_H, expected_w, 3):
                raise RuntimeError(f"Unexpected sprite shape {sprite_arr.shape} for {cid}")
            sprite_img = Image.fromarray(sprite_arr, mode="RGB")

            # Frame-1 static card JPEG directly from high-res col=0 inset cell
            thumb_img = aspect_center_crop(raw_cells[0], THUMB_W, THUMB_H)

            webp_path = anim_dir / f"{cid}.webp"
            jpg_path = cards_dir / f"{cid}.jpg"

            webp_bytes = 0
            jpg_bytes = 0
            if not dry_run:
                # Double-guard protected IDs immediately before disk writes
                assert cid not in PROTECTED_IDS, f"Protected ID write blocked: {cid}"
                anim_dir.mkdir(parents=True, exist_ok=True)
                cards_dir.mkdir(parents=True, exist_ok=True)
                sprite_img.save(webp_path, format="WEBP", quality=webp_quality, method=6)
                thumb_img.save(jpg_path, format="JPEG", quality=jpg_quality, optimize=True)
                webp_bytes = webp_path.stat().st_size
                jpg_bytes = jpg_path.stat().st_size

            mae_str = ", ".join(f"{k}={v:.4f}" for k, v in maes.items())
            low_flag = ""
            if any(v < LOW_MOTION_MAE_WARN for v in maes.values()):
                low_flag = " [WARN: low inter-frame MAE]"

            mode_tag = "DRY-RUN" if dry_run else "OK"
            size_info = (
                f"webp={webp_bytes / 1024.0:.1f}KB ({expected_w}x{FRAME_H}), "
                f"jpg={jpg_bytes / 1024.0:.1f}KB ({THUMB_W}x{THUMB_H})"
                if not dry_run
                else f"target=({expected_w}x{FRAME_H} webp, {THUMB_W}x{THUMB_H} jpg)"
            )
            print(f"  [{mode_tag}] {cid}: {size_info} | MAE: {mae_str}{low_flag}")

            results.append(
                {
                    "id": cid,
                    "status": "dry_run" if dry_run else "ok",
                    "frames": cols,
                    "sprite_size": [expected_w, FRAME_H],
                    "thumb_size": [THUMB_W, THUMB_H],
                    "webp_path": str(webp_path),
                    "jpg_path": str(jpg_path),
                    "webp_bytes": webp_bytes,
                    "jpg_bytes": jpg_bytes,
                    "mae": maes,
                    "low_motion_warn": bool(low_flag),
                }
            )

    return results


def parse_manifest(manifest_path: Path) -> List[Dict[str, Any]]:
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = data["sheets"] if isinstance(data, dict) and "sheets" in data else data
    if not isinstance(entries, list):
        raise ValueError("Manifest JSON must be a list of sheet objects or {\"sheets\": [...]}")
    parsed: List[Dict[str, Any]] = []
    base_dir = manifest_path.parent
    for idx, item in enumerate(entries):
        if not isinstance(item, dict):
            raise ValueError(f"Manifest entry #{idx} must be an object")
        sheet_raw = Path(item["sheet"])
        sheet_p = sheet_raw if sheet_raw.is_absolute() else (base_dir / sheet_raw).resolve()
        ids = item["ids"]
        if isinstance(ids, str):
            ids = [s.strip() for s in ids.split(",") if s.strip()]
        parsed.append(
            {
                "sheet": sheet_p,
                "rows": int(item["rows"]),
                "cols": int(item["cols"]),
                "ids": list(ids),
                "inset": float(item.get("inset", DEFAULT_INSET)),
            }
        )
    return parsed


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Slice multi-pose living-portrait contact sheets into WebP sprites and Frame-1 JPGs."
    )
    parser.add_argument("--sheet", type=str, default="", help="Path to a single contact sheet image.")
    parser.add_argument("--rows", type=int, default=3, help="Number of grid rows (cards per sheet).")
    parser.add_argument("--cols", type=int, default=3, help="Number of grid cols (frames per card: 3=beast, 2=sponsor).")
    parser.add_argument("--ids", type=str, default="", help="Comma-separated card IDs matching rows top-to-bottom.")
    parser.add_argument("--manifest", type=str, default="", help="Path to JSON manifest listing multiple sheets.")
    parser.add_argument("--inset", type=float, default=DEFAULT_INSET, help="Cell edge trim fraction (default 0.035 = 3.5%%).")
    parser.add_argument("--webp-quality", type=int, default=DEFAULT_WEBP_QUALITY, help="WebP quality (default 86).")
    parser.add_argument("--jpg-quality", type=int, default=DEFAULT_JPG_QUALITY, help="Frame-1 JPEG quality (default 88).")
    parser.add_argument("--anim-dir", type=str, default=str(DEFAULT_ANIM_DIR), help="Output dir for .webp sprites.")
    parser.add_argument("--cards-dir", type=str, default=str(DEFAULT_CARDS_DIR), help="Output dir for Frame-1 .jpg thumbnails.")
    parser.add_argument("--dry-run", action="store_true", help="Verify slicing & compute MAE without writing files.")
    parser.add_argument("--json-report", type=str, default="", help="Optional path to save slicing + MAE JSON report.")

    args = parser.parse_args(argv)

    jobs: List[Dict[str, Any]] = []
    if args.manifest:
        jobs.extend(parse_manifest(Path(args.manifest)))
    if args.sheet:
        if not args.ids:
            parser.error("--ids is required when --sheet is specified.")
        id_list = [s.strip() for s in args.ids.split(",") if s.strip()]
        jobs.append(
            {
                "sheet": Path(args.sheet),
                "rows": args.rows,
                "cols": args.cols,
                "ids": id_list,
                "inset": args.inset,
            }
        )

    if not jobs:
        parser.error("Provide either --sheet (with --ids) or --manifest.")

    anim_dir = Path(args.anim_dir)
    cards_dir = Path(args.cards_dir)
    all_results: List[Dict[str, Any]] = []

    for job in jobs:
        res = process_sheet(
            sheet_path=job["sheet"],
            rows=job["rows"],
            cols=job["cols"],
            ids=job["ids"],
            anim_dir=anim_dir,
            cards_dir=cards_dir,
            inset=job["inset"],
            webp_quality=args.webp_quality,
            jpg_quality=args.jpg_quality,
            dry_run=args.dry_run,
        )
        all_results.extend(res)

    ok_cnt = sum(1 for r in all_results if r["status"] in {"ok", "dry_run"})
    prot_cnt = sum(1 for r in all_results if r["status"] == "protected_skipped")
    warn_cnt = sum(1 for r in all_results if r.get("low_motion_warn"))

    print("\n=== Slicing Summary ===")
    print(f"Processed: {ok_cnt} | Protected skipped: {prot_cnt} | Low-motion warnings: {warn_cnt}")

    if args.json_report:
        rp = Path(args.json_report)
        rp.parent.mkdir(parents=True, exist_ok=True)
        rp.write_text(json.dumps(all_results, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Report written: {rp}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
