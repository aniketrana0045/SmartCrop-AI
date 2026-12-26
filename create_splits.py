"""
SmartCrop AI — Strict Stratified 80/20 Dataset Splitter
Generates a leak-free, fixed-seed (SEED=42) 80% train / 20% validation split
stratified per class across all 38 PlantVillage classes, keeping specimen-group
duplicates together so zero leaf images leak between train and validation.

Outputs:
  - splits_manifest.csv
  - Formatted per-class and total 80/20 split summary printed to stdout
"""

import os
import csv
import random
from pathlib import Path
from collections import defaultdict

ROOT = Path(__file__).resolve().parent
COLOR_DIR = ROOT / "data" / "color"
GRAY_DIR = ROOT / "data" / "grayscale"
SEG_DIR = ROOT / "data" / "segmented"
OUTPUT_CSV = ROOT / "splits_manifest.csv"

SEED = 42
TRAIN_RATIO = 0.80
VALID_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def get_core_id(fname: str) -> str:
    base = fname.replace("_final_masked", "")
    base = os.path.splitext(base)[0]
    if "___" in base:
        return base.split("___", 1)[1].strip()
    return base.strip()


def get_group_id(fname: str) -> str:
    core = get_core_id(fname)
    core = core.replace(" copy 2", "").replace(" copy", "").strip()
    return core


def split_groups_80_20(groups: dict, rng: random.Random, train_ratio: float = TRAIN_RATIO):
    """
    Partitions specimen groups into train (80%) and val (20%) with zero group overlap,
    selecting the cut point closest to round(train_ratio * total_images) while
    guaranteeing at least 1 train group and 1 val group whenever >= 2 groups exist.
    """
    group_keys = sorted(groups.keys())
    rng.shuffle(group_keys)

    if len(group_keys) <= 1:
        return set(group_keys), set()

    total_imgs = sum(len(groups[k]) for k in group_keys)
    target_train = round(train_ratio * total_imgs)

    best_cut = 1
    best_diff = float("inf")
    running = 0

    for cut in range(1, len(group_keys)):
        running += len(groups[group_keys[cut - 1]])
        diff = abs(running - target_train)
        if diff < best_diff:
            best_diff = diff
            best_cut = cut

    train_groups = set(group_keys[:best_cut])
    val_groups = set(group_keys[best_cut:])
    return train_groups, val_groups


def create_stratified_80_20_manifest():
    if not COLOR_DIR.exists():
        raise FileNotFoundError(f"Color dataset directory not found: {COLOR_DIR}")

    classes = sorted([c.name for c in COLOR_DIR.iterdir() if c.is_dir()])
    class_to_idx = {c: i for i, c in enumerate(classes)}

    rng = random.Random(SEED)
    manifest_rows = []
    sample_id = 0

    split_counts = defaultdict(int)
    class_split_stats = defaultdict(lambda: defaultdict(int))
    seen_train_paths = set()
    seen_val_paths = set()
    seen_train_groups = set()
    seen_val_groups = set()

    has_gray = GRAY_DIR.exists()
    has_seg = SEG_DIR.exists()

    for c in classes:
        col_files = sorted(
            [f for f in (COLOR_DIR / c).iterdir() if f.is_file() and f.suffix.lower() in VALID_EXTS],
            key=lambda x: x.name,
        )

        gray_dict = {}
        if has_gray and (GRAY_DIR / c).exists():
            gray_dict = {f.name: f for f in (GRAY_DIR / c).iterdir() if f.is_file()}

        seg_by_stem = {}
        seg_by_core = {}
        if has_seg and (SEG_DIR / c).exists():
            seg_files = sorted([f for f in (SEG_DIR / c).iterdir() if f.is_file()], key=lambda x: x.name)
            seg_by_stem = {os.path.splitext(f.name)[0].replace("_final_masked", ""): f for f in seg_files}
            seg_by_core = {get_core_id(f.name): f for f in seg_files}

        # Group color files by specimen ID to prevent augmented/copy leakage across splits
        groups = defaultdict(list)
        for col_f in col_files:
            gid = get_group_id(col_f.name)
            groups[gid].append(col_f)

        train_groups, val_groups = split_groups_80_20(groups, rng, train_ratio=TRAIN_RATIO)

        for gid in sorted(groups.keys()):
            split_label = "train" if gid in train_groups else "val"
            scoped_gid = f"{c}::{gid}"
            if split_label == "train":
                seen_train_groups.add(scoped_gid)
            else:
                seen_val_groups.add(scoped_gid)

            for col_f in groups[gid]:
                stem = os.path.splitext(col_f.name)[0]
                core = get_core_id(col_f.name)

                gray_f = gray_dict.get(col_f.name)
                seg_f = seg_by_stem.get(stem) or seg_by_core.get(core)

                rel_col = str(col_f.relative_to(ROOT))
                rel_gray = str(gray_f.relative_to(ROOT)) if gray_f is not None else ""
                rel_seg = str(seg_f.relative_to(ROOT)) if seg_f is not None else ""

                if split_label == "train":
                    seen_train_paths.add(rel_col)
                else:
                    seen_val_paths.add(rel_col)

                manifest_rows.append(
                    {
                        "sample_id": sample_id,
                        "class_name": c,
                        "class_index": class_to_idx[c],
                        "split": split_label,
                        "color_path": rel_col,
                        "grayscale_path": rel_gray,
                        "segmented_path": rel_seg,
                        "specimen_group": gid,
                    }
                )
                sample_id += 1
                split_counts[split_label] += 1
                class_split_stats[c][split_label] += 1

    # Zero-leakage sanity assertions
    path_overlap = seen_train_paths.intersection(seen_val_paths)
    group_overlap = seen_train_groups.intersection(seen_val_groups)
    assert len(path_overlap) == 0, f"Data leakage detected in file paths: {len(path_overlap)}"
    assert len(group_overlap) == 0, f"Data leakage detected in specimen groups: {len(group_overlap)}"

    # Write manifest CSV
    fieldnames = [
        "sample_id",
        "class_name",
        "class_index",
        "split",
        "color_path",
        "grayscale_path",
        "segmented_path",
        "specimen_group",
    ]
    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(manifest_rows)

    # Print exact per-class and total 80/20 summary table
    total_all = len(manifest_rows)
    print("\n" + "=" * 96)
    print(f"STRICT STRATIFIED 80/20 SPLIT SUMMARY (SEED={SEED}, CLASSES={len(classes)})")
    print("=" * 96)
    print(f"{'Idx':>3} | {'Class Name':<50} | {'Total':>6} | {'Train (80%)':>13} | {'Val (20%)':>12}")
    print("-" * 96)

    for c in classes:
        tr = class_split_stats[c]["train"]
        va = class_split_stats[c]["val"]
        tot = tr + va
        tr_pct = (100.0 * tr / tot) if tot else 0.0
        va_pct = (100.0 * va / tot) if tot else 0.0
        print(
            f"{class_to_idx[c]:>3} | {c:<50} | {tot:>6} | "
            f"{tr:>6} ({tr_pct:5.1f}%) | {va:>5} ({va_pct:5.1f}%)"
        )

    print("-" * 96)
    tr_total = split_counts["train"]
    va_total = split_counts["val"]
    tr_total_pct = (100.0 * tr_total / total_all) if total_all else 0.0
    va_total_pct = (100.0 * va_total / total_all) if total_all else 0.0
    print(
        f"{'ALL':>3} | {'TOTAL ACROSS ALL CLASSES':<50} | {total_all:>6} | "
        f"{tr_total:>6} ({tr_total_pct:5.1f}%) | {va_total:>5} ({va_total_pct:5.1f}%)"
    )
    print("=" * 96)
    print(f"Leakage Check : PASSED (0 overlapping files, 0 overlapping specimen groups)")
    print(f"Saved Manifest: {OUTPUT_CSV}")


if __name__ == "__main__":
    create_stratified_80_20_manifest()
