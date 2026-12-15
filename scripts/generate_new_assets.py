#!/usr/bin/env python3
"""
Generate & process Milestone M2 assets for Ark Nova v3.3.0:
  - 23 Standard cards (328x181 RGB JPEG): ani_471..481, spo_217..227, prj_119
  - 18 Wizarding cards (480x320 RGB JPEG): wiz_649..654, wsp_317..327, wprj_719
  - 17 Animal foreground cutouts (RGBA PNG, longest side 320px): ani_471..481, wiz_649..654
  - Update assets/animals_cutout/manifest.json (count -> 126)

Supports:
  1. Reading pre-generated raw images via `--raw-dir <path>` (e.g. brain artifact dir)
  2. Calling Gemini API (`gemini-2.5-flash-image:generateContent`) via `GEMINI_API_KEY`
     with rate-limit / transient-error exponential backoff and resume/skip support.
"""

from __future__ import annotations

import argparse
import base64
import glob
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import numpy as np
from PIL import Image, ImageStat
from scipy import ndimage

ROOT_DIR = Path(__file__).resolve().parent.parent
CARDS_DIR = ROOT_DIR / "assets" / "cards"
WIZ_DIR = ROOT_DIR / "assets" / "cards_wizarding"
CUTOUT_DIR = ROOT_DIR / "assets" / "animals_cutout"
MANIFEST_PATH = CUTOUT_DIR / "manifest.json"

GEMINI_MODEL = "gemini-2.5-flash-image"
GEMINI_ENDPOINT = (
    f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
)

STD_SIZE = (328, 181)
WIZ_SIZE = (480, 320)
CUTOUT_MAX_SIDE = 320

STANDARD_CARDS: List[Dict] = [
    {
        "id": "ani_471",
        "name": "欧亚猞猁",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a Eurasian lynx (Lynx lynx) "
            "standing in a sunlit misty European pine and birch forest, sharp fur detail, "
            "tufted ears, realistic photography, no text, no borders."
        ),
    },
    {
        "id": "ani_472",
        "name": "白鹳",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a white stork (Ciconia ciconia) "
            "with long red beak and red legs standing gracefully in a sunlit shallow European "
            "wetland meadow with reeds and calm water reflections, crisp feather detail, no text, no borders."
        ),
    },
    {
        "id": "ani_473",
        "name": "欧洲火蝾螈",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a European fire salamander "
            "(Salamandra salamandra), glossy black skin with vivid bright yellow spots, "
            "resting on damp mossy green woodland stones beside a clear forest stream, no text, no borders."
        ),
    },
    {
        "id": "ani_474",
        "name": "欧洲盘羊",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a European mouflon (Ovis gmelini), "
            "wild mountain sheep with large curved ribbed horns and reddish-brown coat with pale "
            "saddle patch, standing proudly on sunlit rocky alpine mountain crags, no text, no borders."
        ),
    },
    {
        "id": "ani_475",
        "name": "鹤鸵 (食火鸡)",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a southern cassowary (Casuarius casuarius), "
            "vivid cobalt blue neck, red wattles, tall brown casque crest, glossy black plumage, "
            "walking in a lush dappled Australian tropical rainforest, no text, no borders."
        ),
    },
    {
        "id": "ani_476",
        "name": "澳洲蓝舌蜥",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of an Australian eastern blue-tongued skink "
            "(Tiliqua scincoides) with vivid cobalt-blue tongue sticking out, basking on warm sunlit "
            "Australian sandstone rock, crisp macro detail, no text, no borders."
        ),
    },
    {
        "id": "ani_477",
        "name": "袋熊",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a common wombat (Vombatus ursinus), "
            "stocky furry marsupial with coarse brown fur and stout claws, walking across mossy rocks "
            "and eucalyptus scrub in sunlit Tasmanian highlands, no text, no borders."
        ),
    },
    {
        "id": "ani_478",
        "name": "眼镜熊",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a spectacled bear (Tremarctos ornatus) "
            "with dark black shaggy fur and cream-golden eye rings, sitting among bromeliads and "
            "mossy cloud forest rocks in the Andes mountains, no text, no borders."
        ),
    },
    {
        "id": "ani_479",
        "name": "黑吼猴",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a black howler monkey (Alouatta caraya) "
            "with glossy jet-black fur and bearded jaw, sitting high on a sunlit mossy rainforest "
            "tree branch in South America, no text, no borders."
        ),
    },
    {
        "id": "ani_480",
        "name": "懒熊",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a sloth bear (Melursus ursinus), "
            "shaggy dusty-black bear with long curved claws and pale snout, foraging in golden "
            "dappled Indian dry deciduous woodland, no text, no borders."
        ),
    },
    {
        "id": "ani_481",
        "name": "长鼻猴",
        "kind": "animal",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style wildlife photograph of a proboscis monkey (Nasalis larvatus) "
            "with large pendulous nose and reddish-brown coat, perched on a mangrove branch overhanging "
            "calm Bornean river water in warm golden sunlight, no text, no borders."
        ),
    },
    {
        "id": "spo_217",
        "name": "科普导览中心",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Realistic architectural photography of a modern timber and glass wildlife sanctuary "
            "visitor center pavilion beside botanical gardens and a calm reflective pond under "
            "warm morning sunlight, no text, no signs, no borders."
        ),
    },
    {
        "id": "spo_218",
        "name": "萌宠互动牧场",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Warm sunlit documentary photograph of a charming rural wooden petting ranch courtyard "
            "with split-rail fences, red-cedar barn, friendly pygmy goats and fluffy rabbits grazing "
            "on green meadow grass in golden hour light, no text, no signs, no borders."
        ),
    },
    {
        "id": "spo_219",
        "name": "荒野幼崽繁育所",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Realistic documentary photograph inside a bright modern wildlife conservation nursery "
            "with warm wooden viewing enclosures, straw bedding, heat lamps, lush plants, and "
            "veterinary care equipment, no text, no signs, no borders."
        ),
    },
    {
        "id": "spo_220",
        "name": "澳洲荒原保育署",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Realistic architectural and landscape photograph of an Australian outback wildlife "
            "conservation field station made of weathered steel, sandstone, and solar panels amidst "
            "red desert earth and eucalyptus trees at sunset, no text, no signs, no borders."
        ),
    },
    {
        "id": "spo_221",
        "name": "欧洲野境保护网",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style landscape photograph of a restored European rewilding valley "
            "with winding clear river, ancient oak and pine forests, wooden wildlife observation hide "
            "overlooking sunlit wildflower meadows, no text, no signs, no borders."
        ),
    },
    {
        "id": "spo_222",
        "name": "美洲热带护林会",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style photograph of a wooden suspension canopy walkway high among "
            "giant mossy rainforest trees in the South American tropics, morning mist and golden "
            "sunbeams, conservation tower in background, no text, no borders."
        ),
    },
    {
        "id": "spo_223",
        "name": "高山熊类保护基金",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Realistic documentary photograph of a rustic alpine timber wildlife ranger cabin in a "
            "high-mountain rocky pine valley with snow-capped peaks, trail camera and binoculars on "
            "wooden railing, golden hour mountain light, no text, no borders."
        ),
    },
    {
        "id": "spo_224",
        "name": "生态志愿先锋队",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Realistic National Geographic documentary photograph of wildlife conservation volunteers "
            "in khaki field gear planting native saplings along a sunlit forest wetland edge, "
            "no text, no logos, no borders."
        ),
    },
    {
        "id": "spo_225",
        "name": "跨洲物种基因交流",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Realistic architectural photography of a sleek modern glass-and-steel international "
            "wildlife biobank and cryogenic conservation center surrounded by landscaped savanna "
            "courtyard gardens in golden sunlight, no text, no borders."
        ),
    },
    {
        "id": "spo_226",
        "name": "国际生态影展基金",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Realistic National Geographic documentary photograph of a wildlife filmmaker with a long "
            "telephoto cinema camera lens on a tripod camouflaged on a golden savanna overlook at "
            "sunrise, no text, no logos, no borders."
        ),
    },
    {
        "id": "spo_227",
        "name": "全球生物圈峰会",
        "kind": "sponsor",
        "aspect": "16:9",
        "prompt": (
            "Realistic architectural photography of a grand circular contemporary ecological summit "
            "hall in Europe with sweeping curved timber roof and glass atrium overlooking a lush "
            "botanical park and reflecting pool, no text, no borders."
        ),
    },
    {
        "id": "prj_119",
        "name": "熊科高山栖息地保护",
        "kind": "project",
        "aspect": "16:9",
        "prompt": (
            "National Geographic style landscape photograph of an untouched misty alpine mountain "
            "forest and rocky glacial valley with ancient pine trees, mossy boulders, clear mountain "
            "stream, and golden sunbeams, pristine wilderness bear habitat, no text, no borders."
        ),
    },
]

WIZARDING_CARDS: List[Dict] = [
    {
        "id": "wiz_649",
        "name": "火蜥蜴",
        "kind": "animal",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia wizarding world illustrated field-guide painterly realism of a canonical "
            "Harry Potter fire Salamander: small scarlet-and-flame-orange lizard with glowing ember "
            "markings, perched on glowing charred logs amid hearth flames in a stone fireplace, "
            "zero text, zero borders."
        ),
    },
    {
        "id": "wiz_650",
        "name": "火灰蛇",
        "kind": "animal",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia wizarding world illustrated field-guide painterly realism of a canonical "
            "Harry Potter Ashwinder: thin sinuous pale-ash-grey magical serpent with intensely glowing "
            "bright-ruby-red eyes, coiling over glowing embers and grey ash inside a stone hearth, "
            "zero text, zero borders."
        ),
    },
    {
        "id": "wiz_651",
        "name": "拉莫拉鱼",
        "kind": "animal",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia wizarding world illustrated field-guide painterly realism of a canonical "
            "Harry Potter Ramora: shimmering iridescent silver magical fish of the Indian Ocean with "
            "sleek silver scales and flowing translucent fins in deep sunlit turquoise ocean waters, "
            "zero text, zero borders."
        ),
    },
    {
        "id": "wiz_652",
        "name": "五足怪",
        "kind": "animal",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia wizarding world illustrated field-guide painterly realism of a canonical "
            "Harry Potter Quintaped: fierce squat magical beast covered in shaggy reddish-brown fur "
            "with five muscular legs ending in club-shaped paws, stalking across misty Scottish "
            "coastal rocks, zero text, zero borders."
        ),
    },
    {
        "id": "wiz_653",
        "name": "玛塔戈",
        "kind": "animal",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia wizarding world illustrated field-guide painterly realism of a canonical "
            "Fantastic Beasts Matagot: sleek muscular hairless dark-charcoal-black feline guardian "
            "with large ears and luminous glowing pale-blue eyes, prowling across polished marble in "
            "a candlelit vaulted French magical hall, zero text, zero borders."
        ),
    },
    {
        "id": "wiz_654",
        "name": "莫特拉鼠",
        "kind": "animal",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia wizarding world illustrated field-guide painterly realism of a canonical "
            "Harry Potter Murtlap: stocky rat-like coastal creature with mottled grey-brown skin and "
            "a fleshy mauve-pink sea-anemone-like tentacle crest along its back, on wet seashore "
            "rocks beside tidepools at dusk, zero text, zero borders."
        ),
    },
    {
        "id": "wsp_317",
        "name": "破釜酒吧",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of the Leaky Cauldron wizarding "
            "pub interior: cozy dimly-lit London tavern with dark oak beams, crackling stone hearth, "
            "flickering candles on weathered tables, ale barrels, warm amber glow, zero text, zero borders."
        ),
    },
    {
        "id": "wsp_318",
        "name": "韦斯莱魔法把戏坊",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of Weasleys Wizard Wheezes joke "
            "shop interior: whimsical multi-level enchanted emporium overflowing with glowing floating "
            "fireworks, clockwork contraptions, colorful magical spheres, zero readable text, zero borders."
        ),
    },
    {
        "id": "wsp_319",
        "name": "神奇动物护理小屋",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of the Care of Magical Creatures "
            "stone-and-timber gamekeeper cottage and animal shed at the misty edge of the Forbidden "
            "Forest at dusk, glowing warm lantern, wooden paddock fence, zero text, zero borders."
        ),
    },
    {
        "id": "wsp_320",
        "name": "预言家日报社",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of a grand Victorian wizarding "
            "newsroom and owlery press hall with gleaming enchanted brass printing presses, floating "
            "parchment scrolls, perched barn owls under gothic windows, zero readable text, zero borders."
        ),
    },
    {
        "id": "wsp_321",
        "name": "猪头酒吧",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of the Hogs Head Inn tavern "
            "interior in Hogsmeade: weathered rough-hewn stone walls, smoky low fireplace, dusty "
            "rafters, scarred oak bar with flickering candles, zero readable text, zero borders."
        ),
    },
    {
        "id": "wsp_322",
        "name": "魔法所樱林观测台",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of the Mahoutokoro Cherry "
            "Observatory in Japan: ornate white-jade castle pagoda and golden astrolabe dome perched "
            "on misty coastal cliffs surrounded by blooming cherry blossoms, zero text, zero borders."
        ),
    },
    {
        "id": "wsp_323",
        "name": "德姆斯特朗雪山船坞",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of the Durmstrang Mountain Dock: "
            "snow-covered dark stone fortress boathouse and timber pier beside a black alpine lake, "
            "amber braziers, ornate dark-oak magical sailing ship moored under snowy peaks, zero text."
        ),
    },
    {
        "id": "wsp_324",
        "name": "霍格莫德生物药剂铺",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of Pippins Potions apothecary "
            "shop interior in Hogsmeade: dark oak shelves packed with glowing jewel-toned potion "
            "phials, steaming copper cauldrons, dried herbs, warm candlelight, zero readable text."
        ),
    },
    {
        "id": "wsp_325",
        "name": "魔法部神秘生物司",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of the British Ministry of Magic "
            "Beast Division Secretariat chamber: grand vaulted hall of emerald-green glazed tiles, "
            "brass pneumatic tubes, floating paper memos under golden chandeliers, zero readable text."
        ),
    },
    {
        "id": "wsp_326",
        "name": "国际巫师联合会",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of the International Confederation "
            "of Wizards Conservation Council grand chamber: circular mahogany amphitheater, gothic "
            "stone arches, hovering glowing golden armillary globe at center, zero readable text."
        ),
    },
    {
        "id": "wsp_327",
        "name": "霍格沃茨图书馆禁书区",
        "kind": "sponsor",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of the Hogwarts Library Restricted "
            "Section archive behind ornate wrought-iron grille gates, towering dark-oak shelves with "
            "chained ancient grimoires and floating candles, zero readable text, zero borders."
        ),
    },
    {
        "id": "wprj_719",
        "name": "高地重甲巨兽保护令",
        "kind": "project",
        "aspect": "3:2",
        "prompt": (
            "Dark-academia Harry Potter cinematic painterly realism of a mystical Scottish Highlands "
            "mountain sanctuary decree scene: misty craggy peaks and pine valley at dusk, ancient "
            "standing rune stones glowing with golden arcane ward sigils, zero readable text, zero borders."
        ),
    },
]

# Cutout metadata for the 17 new animals
CUTOUT_ITEMS: List[Dict] = [
    {"id": "ani_471", "name": "欧亚猞猁", "punch_holes": False, "anchor_y": 0.93},
    {"id": "ani_472", "name": "白鹳", "punch_holes": False, "anchor_y": 0.94},
    {"id": "ani_473", "name": "欧洲火蝾螈", "punch_holes": False, "anchor_y": 0.90},
    {"id": "ani_474", "name": "欧洲盘羊", "punch_holes": False, "anchor_y": 0.94},
    {"id": "ani_475", "name": "鹤鸵 (食火鸡)", "punch_holes": False, "anchor_y": 0.94},
    {"id": "ani_476", "name": "澳洲蓝舌蜥", "punch_holes": False, "anchor_y": 0.88},
    {"id": "ani_477", "name": "袋熊", "punch_holes": False, "anchor_y": 0.92},
    {"id": "ani_478", "name": "眼镜熊", "punch_holes": False, "anchor_y": 0.93},
    {"id": "ani_479", "name": "黑吼猴", "punch_holes": False, "anchor_y": 0.90},
    {"id": "ani_480", "name": "懒熊", "punch_holes": False, "anchor_y": 0.93},
    {"id": "ani_481", "name": "长鼻猴", "punch_holes": False, "anchor_y": 0.91},
    {"id": "wiz_649", "name": "火蜥蜴", "punch_holes": False, "anchor_y": 0.88},
    {"id": "wiz_650", "name": "火灰蛇", "punch_holes": True, "anchor_y": 0.86},
    {"id": "wiz_651", "name": "拉莫拉鱼", "punch_holes": False, "anchor_y": 0.86},
    {"id": "wiz_652", "name": "五足怪", "punch_holes": False, "anchor_y": 0.91},
    {"id": "wiz_653", "name": "玛塔戈", "punch_holes": False, "anchor_y": 0.92},
    {"id": "wiz_654", "name": "莫特拉鼠", "punch_holes": False, "anchor_y": 0.90},
]


def is_valid_image(path: Path, expected_size: Optional[Tuple[int, int]] = None, require_rgba: bool = False) -> bool:
    if not path.exists() or path.stat().st_size < 1024:
        return False
    try:
        with Image.open(path) as im:
            im.load()
            if expected_size and im.size != expected_size:
                return False
            if require_rgba:
                if im.mode != "RGBA":
                    return False
                alpha = np.array(im.getchannel("A"))
                if alpha.max() < 200 or alpha.min() > 20:
                    return False
            stat = ImageStat.Stat(im.convert("RGB"))
            if max(stat.stddev) < 5.0:
                return False
        return True
    except Exception:
        return False


def aspect_crop_resize(im: Image.Image, target_size: Tuple[int, int]) -> Image.Image:
    """Aspect-preserving center crop + Lanczos resize to exact target_size."""
    tw, th = target_size
    target_ratio = tw / th
    rgb = im.convert("RGB")
    sw, sh = rgb.size
    src_ratio = sw / sh
    if abs(src_ratio - target_ratio) > 1e-3:
        if src_ratio > target_ratio:
            new_w = int(round(sh * target_ratio))
            x0 = (sw - new_w) // 2
            rgb = rgb.crop((x0, 0, x0 + new_w, sh))
        else:
            new_h = int(round(sw / target_ratio))
            y0 = (sh - new_h) // 2
            rgb = rgb.crop((0, y0, sw, y0 + new_h))
    return rgb.resize((tw, th), Image.Resampling.LANCZOS)


def matte_white_studio_cutout(
    im: Image.Image,
    max_side: int = CUTOUT_MAX_SIDE,
    punch_holes: bool = False,
) -> Tuple[Image.Image, float]:
    """
    Border-connected flood-fill matting + edge feathering + white defringing
    + tight alpha bbox crop + Lanczos resize.
    Returns (RGBA Image, computed anchorX).
    """
    rgb = np.array(im.convert("RGB"), dtype=np.float32)
    h, w, _ = rgb.shape

    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    chroma = mx - mn
    dist_white = np.sqrt((255.0 - r) ** 2 + (255.0 - g) ** 2 + (255.0 - b) ** 2)

    # Candidate pure/near-white background pixels
    bg_cand = (dist_white <= 22.0) & (chroma <= 14.0) & (mn >= 234.0)

    # 8-connected components on bg_cand; keep ONLY components touching image borders
    struct = np.ones((3, 3), dtype=int)
    labeled, _ = ndimage.label(bg_cand, structure=struct)
    border_labels = set()
    border_labels.update(np.unique(labeled[0, :]).tolist())
    border_labels.update(np.unique(labeled[-1, :]).tolist())
    border_labels.update(np.unique(labeled[:, 0]).tolist())
    border_labels.update(np.unique(labeled[:, -1]).tolist())
    border_labels.discard(0)

    bg_mask = np.isin(labeled, list(border_labels))

    if punch_holes:
        # Also punch enclosed pure-white paper holes (e.g., loops inside coiled serpent)
        strict_white = (dist_white <= 14.0) & (chroma <= 10.0) & (mn >= 242.0)
        hole_lbl, num_holes = ndimage.label(strict_white & (~bg_mask), structure=struct)
        if num_holes > 0:
            counts = np.bincount(hole_lbl.ravel())
            valid_holes = np.where((counts >= 100) & (np.arange(len(counts)) > 0))[0]
            if len(valid_holes) > 0:
                bg_mask |= np.isin(hole_lbl, valid_holes)

    # Foreground seed & boundary feathering
    fg_raw = ~bg_mask
    # Remove tiny isolated dust specks outside main foreground component(s)
    fg_lbl, n_fg = ndimage.label(fg_raw, structure=struct)
    if n_fg > 1:
        sizes = np.bincount(fg_lbl.ravel())
        sizes[0] = 0
        max_sz = sizes.max()
        keep = np.where(sizes >= max(120, int(max_sz * 0.008)))[0]
        fg_raw = np.isin(fg_lbl, keep)
        bg_mask = ~fg_raw

    # Distance from background into foreground (in pixels)
    dist_in = ndimage.distance_transform_edt(fg_raw)
    alpha = np.where(fg_raw, 1.0, 0.0).astype(np.float32)

    # Smooth edge band (within 1.8px of background) using white-distance soft ramp
    edge_band = fg_raw & (dist_in <= 1.8)
    ramp = np.clip((dist_white - 10.0) / 36.0 + chroma / 28.0, 0.0, 1.0)
    # Only soften pixels on the outer rim that still have bright white mix
    soft_alpha = np.where(dist_in <= 1.1, ramp * 0.88 + 0.12 * (dist_in / 1.1), 1.0)
    alpha = np.where(edge_band, np.minimum(alpha, np.clip(soft_alpha, 0.0, 1.0)), alpha)

    # Slight 0.6px Gaussian feather strictly on alpha rim for anti-aliased silhouettes
    blurred_alpha = ndimage.gaussian_filter(alpha, sigma=0.55)
    rim = (dist_in <= 2.0) & (ndimage.distance_transform_edt(bg_mask) <= 1.5)
    alpha = np.where(rim, blurred_alpha, alpha)
    alpha = np.where(bg_mask & (ndimage.distance_transform_edt(bg_mask) > 1.2), 0.0, alpha)
    alpha = np.clip(alpha, 0.0, 1.0)

    # Color defringing: un-premultiply white halo on semi-transparent edge pixels
    defringed = rgb.copy()
    semi = (alpha > 0.03) & (alpha < 0.96)
    a_safe = np.maximum(alpha, 0.18)[..., None]
    unmixed = (rgb - (1.0 - alpha[..., None]) * 255.0) / a_safe
    defringed = np.where(semi[..., None], np.clip(unmixed, 0.0, 255.0), defringed)

    rgba = np.dstack([
        np.round(defringed).astype(np.uint8),
        np.round(alpha * 255.0).astype(np.uint8),
    ])

    # Tight alpha bounding-box crop
    mask_nz = rgba[:, :, 3] > 10
    ys, xs = np.where(mask_nz)
    if len(ys) == 0:
        raise RuntimeError("Matting produced an empty foreground mask")
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    cropped = Image.fromarray(rgba[y0:y1, x0:x1], mode="RGBA")

    # Resize longest side to max_side
    cw, ch = cropped.size
    scale = max_side / max(cw, ch)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)

    # Compute anchorX from bottom 12% of opaque pixels
    res_a = np.array(resized.getchannel("A"))
    bot_start = max(0, int(nh * 0.88))
    bys, bxs = np.where(res_a[bot_start:, :] > 40)
    if len(bxs) > 0:
        anchor_x = round(float(bxs.mean()) / max(1, nw - 1), 4)
    else:
        anchor_x = 0.5

    return resized, anchor_x


def call_gemini_generate_image(
    prompt: str,
    api_key: str,
    ref_image_path: Optional[Path] = None,
    max_retries: int = 5,
) -> Image.Image:
    """Call Gemini image generation REST API with exponential backoff retry."""
    parts: List[Dict] = []
    if ref_image_path and ref_image_path.exists():
        raw_bytes = ref_image_path.read_bytes()
        mime = "image/png" if ref_image_path.suffix.lower() == ".png" else "image/jpeg"
        parts.append({
            "inlineData": {
                "mimeType": mime,
                "data": base64.b64encode(raw_bytes).decode("ascii"),
            }
        })
    parts.append({"text": prompt})

    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }
    body = json.dumps(payload).encode("utf-8")
    url = f"{GEMINI_ENDPOINT}?key={api_key}"

    delay = 3.0
    last_err: Optional[Exception] = None
    for attempt in range(1, max_retries + 1):
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            for cand in data.get("candidates", []):
                for part in cand.get("content", {}).get("parts", []):
                    inline = part.get("inlineData")
                    if inline and inline.get("data"):
                        img_bytes = base64.b64decode(inline["data"])
                        return Image.open(io.BytesIO(img_bytes))
            raise RuntimeError(f"Gemini response had no inline image: {str(data)[:300]}")
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")
            last_err = RuntimeError(f"HTTP {e.code}: {err_body[:300]}")
            if e.code in (429, 500, 502, 503, 504) and attempt < max_retries:
                print(f"  [retry {attempt}/{max_retries}] HTTP {e.code}, sleeping {delay:.1f}s...")
                time.sleep(delay)
                delay *= 2
                continue
            raise last_err
        except Exception as e:
            last_err = e
            if attempt < max_retries:
                print(f"  [retry {attempt}/{max_retries}] {e}, sleeping {delay:.1f}s...")
                time.sleep(delay)
                delay *= 2
                continue
            raise
    raise last_err or RuntimeError("Unknown Gemini API failure")


def find_raw_file(raw_dir: Optional[Path], prefixes: List[str]) -> Optional[Path]:
    if not raw_dir or not raw_dir.exists():
        return None
    matches: List[Path] = []
    for pref in prefixes:
        for ext in ("*.jpg", "*.jpeg", "*.png", "*.webp"):
            matches.extend(raw_dir.glob(f"{pref}{ext}"))
    if not matches:
        return None
    # Pick newest modified file matching prefix
    matches.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    return matches[0]


def update_manifest(cutout_metas: Dict[str, Dict]) -> None:
    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    else:
        manifest = {"version": 1, "description": "", "count": 0, "animals": {}}

    animals = manifest.setdefault("animals", {})
    for cid, meta in cutout_metas.items():
        animals[cid] = meta

    manifest["count"] = len(animals)
    MANIFEST_PATH.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate Ark Nova v3.3.0 M2 card & cutout assets.")
    parser.add_argument("--raw-dir", type=Path, default=None, help="Directory with pre-generated raw images.")
    parser.add_argument("--force", action="store_true", help="Regenerate even if valid outputs already exist.")
    args = parser.parse_args()

    CARDS_DIR.mkdir(parents=True, exist_ok=True)
    WIZ_DIR.mkdir(parents=True, exist_ok=True)
    CUTOUT_DIR.mkdir(parents=True, exist_ok=True)

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()

    # 1. Process all 41 cards (23 standard + 18 wizarding)
    all_cards = [
        (item, CARDS_DIR, STD_SIZE) for item in STANDARD_CARDS
    ] + [
        (item, WIZ_DIR, WIZ_SIZE) for item in WIZARDING_CARDS
    ]

    for item, out_dir, target_size in all_cards:
        cid = item["id"]
        out_path = out_dir / f"{cid}.jpg"
        if not args.force and is_valid_image(out_path, expected_size=target_size):
            print(f"[SKIP] {out_path.relative_to(ROOT_DIR)} already valid ({target_size[0]}x{target_size[1]})")
            continue

        raw_path = find_raw_file(args.raw_dir, [f"card_raw_{cid}_", f"test_{cid}_", f"{cid}_", cid])
        if raw_path:
            print(f"[RAW ] {cid} <- {raw_path.name}")
            src_img = Image.open(raw_path)
        else:
            if not api_key:
                raise RuntimeError(f"Missing raw image for {cid} and GEMINI_API_KEY is not set.")
            print(f"[API ] Generating card {cid} ({item['name']})...")
            src_img = call_gemini_generate_image(item["prompt"], api_key)

        out_img = aspect_crop_resize(src_img, target_size)
        out_img.save(out_path, format="JPEG", quality=90, optimize=True)
        print(f"[SAVE] {out_path.relative_to(ROOT_DIR)} ({out_img.size[0]}x{out_img.size[1]})")

    # 2. Process all 17 animal transparent cutouts
    cutout_metas: Dict[str, Dict] = {}
    for citem in CUTOUT_ITEMS:
        cid = citem["id"]
        out_path = CUTOUT_DIR / f"{cid}.png"
        if not args.force and is_valid_image(out_path, require_rgba=True):
            with Image.open(out_path) as existing:
                nw, nh = existing.size
            print(f"[SKIP] {out_path.relative_to(ROOT_DIR)} already valid ({nw}x{nh})")
            res_a = np.array(Image.open(out_path).getchannel("A"))
            bot_start = max(0, int(nh * 0.88))
            _, bxs = np.where(res_a[bot_start:, :] > 40)
            anchor_x = round(float(bxs.mean()) / max(1, nw - 1), 4) if len(bxs) > 0 else 0.5
        else:
            raw_path = find_raw_file(
                args.raw_dir,
                [f"cutout_raw_{cid}_clean_", f"cutout_raw_{cid}_", f"{cid}_cutout_"],
            )
            if raw_path:
                print(f"[RAW ] cutout {cid} <- {raw_path.name}")
                src_img = Image.open(raw_path)
            else:
                if not api_key:
                    raise RuntimeError(f"Missing raw cutout for {cid} and GEMINI_API_KEY is not set.")
                ref_card = (WIZ_DIR if cid.startswith("wiz_") else CARDS_DIR) / f"{cid}.jpg"
                prompt = (
                    f"Extract ONLY the exact {citem['name']} animal from the reference image and place its "
                    "full body isolated on a completely flat pure solid white (#FFFFFF) studio background. "
                    "Remove all background scenery, rocks, grass, water, and floor shadows completely. "
                    "Clean sharp edges, no text, centered with generous white margin."
                )
                print(f"[API ] Generating cutout {cid} ({citem['name']})...")
                src_img = call_gemini_generate_image(prompt, api_key, ref_image_path=ref_card)

            cutout_img, anchor_x = matte_white_studio_cutout(
                src_img,
                max_side=CUTOUT_MAX_SIDE,
                punch_holes=citem["punch_holes"],
            )
            cutout_img.save(out_path, format="PNG", optimize=True)
            nw, nh = cutout_img.size
            print(f"[SAVE] {out_path.relative_to(ROOT_DIR)} ({nw}x{nh} RGBA)")

        cutout_metas[cid] = {
            "id": cid,
            "name": citem["name"],
            "file": f"./assets/animals_cutout/{cid}.png",
            "width": nw,
            "height": nh,
            "aspect": round(nw / max(1, nh), 4),
            "anchorX": anchor_x,
            "anchorY": citem["anchor_y"],
        }

    # 3. Update manifest.json
    update_manifest(cutout_metas)
    print(f"[DONE] Updated {MANIFEST_PATH.relative_to(ROOT_DIR)} with {len(cutout_metas)} entries.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
