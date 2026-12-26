"""
SmartCrop AI — Strict 80/20 Two-Stage MobileNetV2 Retraining Pipeline
Trains a field-robust MobileNetV2 model on the exact stratified 80/20 split
from splits_manifest.csv:

  1. Exact 80% Train / 20% Val loaded from splits_manifest.csv (zero leakage).
  2. Real-world field augmentations applied ONLY to the 80% training dataset
     (20% validation dataset remains completely clean and unaugmented):
       - RandomFlip("horizontal_and_vertical")
       - RandomRotation(0.2)
       - RandomZoom(0.25)
       - RandomBrightness(0.35)
       - RandomContrast(0.35)
  3. Consistent `tf.keras.applications.mobilenet_v2.preprocess_input` on BOTH splits.
  4. Stage 1 (Feature Extraction): Frozen MobileNetV2 backbone +
     GlobalAveragePooling2D -> Dropout(0.4) -> Dense(256, relu) -> Dense(num_classes, softmax)
     for 8 epochs @ lr=1e-3.
  5. Stage 2 (Fine-Tuning): Unfreeze top 45 MobileNetV2 layers while keeping ALL
     BatchNormalization layers frozen in inference mode, for 15 epochs @ lr=1e-5 with
     EarlyStopping(patience=4, restore_best_weights=True) and
     ReduceLROnPlateau(factor=0.5, patience=2).
  6. Balanced class_weight + optional EXTRA_FIELD_DATA_DIR oversampling.
  7. Saves best model to smartcrop_mobilenet_color.keras and logs overall 80/20
     validation accuracy + per-class metrics to mobilenet_results.csv.
"""

import os
import sys
import csv
import random
from collections import Counter
from pathlib import Path

import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input as mobilenet_preprocess_input

# ==============================================================================
# Project Configuration
# ==============================================================================
ROOT = Path(__file__).resolve().parent
MANIFEST_CSV = ROOT / "splits_manifest.csv"
RESULTS_CSV = ROOT / "mobilenet_results.csv"

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 32
SEED = 42

# Two-stage fine-tuning hyperparameters
STAGE1_EPOCHS = 8
STAGE1_LR = 1e-3
STAGE2_EPOCHS = 15
STAGE2_LR = 1e-5
UNFREEZE_TOP_LAYERS = 45

# Optional real-world field dataset folder (e.g., PlantDoc organized by matching class names)
EXTRA_FIELD_DATA_DIR = None
EXTRA_FIELD_OVERSAMPLE_FACTOR = 4

VALID_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def configure_runtime():
    """Sets fixed seeds and enables dynamic GPU memory growth."""
    random.seed(SEED)
    np.random.seed(SEED)
    tf.keras.utils.set_random_seed(SEED)

    gpus = tf.config.list_physical_devices("GPU")
    print("Available GPUs:", gpus)
    for gpu in gpus:
        try:
            tf.config.experimental.set_memory_growth(gpu, True)
        except Exception as e:
            print(f"[INFO] GPU memory growth notice: {e}")


# ==============================================================================
# Strict 80/20 Manifest Loader, Optional Field Oversampling & Class Weights
# ==============================================================================
def load_manifest_80_20(dataset_name: str = "color"):
    """
    Loads the exact stratified 80% train / 20% val split from splits_manifest.csv.
    Raises a clear error if splits_manifest.csv is missing so create_splits.py is run first.
    """
    if not MANIFEST_CSV.exists():
        raise FileNotFoundError(
            f"Split manifest not found at {MANIFEST_CSV}. "
            "Run `python create_splits.py` first to generate the strict 80/20 split."
        )

    path_col = f"{dataset_name}_path"
    train_paths, train_labels = [], []
    val_paths, val_labels = [], []
    class_idx_to_name = {}

    with open(MANIFEST_CSV, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        if not reader.fieldnames or path_col not in reader.fieldnames:
            raise ValueError(f"Column '{path_col}' not found in {MANIFEST_CSV}.")

        for row in reader:
            rel_path = (row.get(path_col) or "").strip()
            if not rel_path:
                continue
            abs_path = str(ROOT / rel_path)
            cls_idx = int(row["class_index"])
            cls_name = row["class_name"]
            split = row["split"].strip().lower()

            class_idx_to_name[cls_idx] = cls_name
            if split == "train":
                train_paths.append(abs_path)
                train_labels.append(cls_idx)
            elif split == "val":
                val_paths.append(abs_path)
                val_labels.append(cls_idx)

    if not train_paths or not val_paths:
        raise ValueError(
            f"Manifest {MANIFEST_CSV} must contain non-empty 'train' and 'val' rows for '{dataset_name}'."
        )

    # Zero-leakage verification
    overlap = set(train_paths).intersection(set(val_paths))
    assert len(overlap) == 0, f"Leakage detected between train and val splits ({len(overlap)} shared files)."

    class_names = [class_idx_to_name[i] for i in sorted(class_idx_to_name.keys())]
    total = len(train_paths) + len(val_paths)
    print(
        f"[DATA] Loaded strict 80/20 manifest for '{dataset_name}': "
        f"{len(train_paths)} train ({len(train_paths)/total:.2%}), "
        f"{len(val_paths)} val ({len(val_paths)/total:.2%}) across {len(class_names)} classes."
    )
    return train_paths, train_labels, val_paths, val_labels, class_names


def collect_extra_field_samples(extra_dir, class_names: list, oversample_factor: int = EXTRA_FIELD_OVERSAMPLE_FACTOR):
    """
    Optionally includes and oversamples real-world field photos (e.g., PlantDoc)
    into the TRAINING split only (never into the 20% validation split).
    """
    if extra_dir is None:
        env_dir = os.environ.get("SMARTCROP_EXTRA_FIELD_DIR", "").strip()
        extra_dir = Path(env_dir) if env_dir else None
    else:
        extra_dir = Path(extra_dir)

    if extra_dir is None or not extra_dir.exists():
        return [], []

    exact_map = {name: idx for idx, name in enumerate(class_names)}
    lower_map = {name.strip().lower(): idx for idx, name in enumerate(class_names)}

    raw_paths, raw_labels = [], []
    matched_classes = set()

    for sub in sorted([d for d in extra_dir.iterdir() if d.is_dir()], key=lambda d: d.name):
        cls_idx = exact_map.get(sub.name)
        if cls_idx is None:
            cls_idx = lower_map.get(sub.name.strip().lower())
        if cls_idx is None:
            continue

        imgs = sorted(
            [str(p) for p in sub.rglob("*") if p.is_file() and p.suffix.lower() in VALID_IMAGE_EXTS]
        )
        if imgs:
            matched_classes.add(class_names[cls_idx])
            raw_paths.extend(imgs)
            raw_labels.extend([cls_idx] * len(imgs))

    if not raw_paths:
        return [], []

    factor = max(1, int(oversample_factor))
    print(
        f"[EXTRA] Included {len(raw_paths)} real-world field images across "
        f"{len(matched_classes)} matched classes from {extra_dir} (oversampled x{factor})."
    )
    return raw_paths * factor, raw_labels * factor


def compute_balanced_class_weights(train_labels: list, num_classes: int) -> dict:
    """Computes balanced class weights: total_samples / (num_classes * count_c)."""
    counts = Counter(train_labels)
    total = len(train_labels)
    return {
        cls_idx: (float(total) / (num_classes * counts[cls_idx])) if counts.get(cls_idx, 0) > 0 else 1.0
        for cls_idx in range(num_classes)
    }


# ==============================================================================
# Data Pipeline: Train-Only Augmentation + Consistent mobilenet_v2.preprocess_input
# ==============================================================================
def build_field_augmentation() -> models.Sequential:
    """
    Real-world field augmentation pipeline applied ONLY to the 80% training dataset
    (operates on RGB [0, 255] float32 images prior to mobilenet_v2.preprocess_input).
    """
    return models.Sequential(
        [
            layers.RandomFlip("horizontal_and_vertical"),
            layers.RandomRotation(0.2),
            layers.RandomZoom(0.25),
            layers.RandomBrightness(0.35, value_range=(0.0, 255.0)),
            layers.RandomContrast(0.35),
        ],
        name="train_field_augmentation",
    )


def _decode_and_resize(path, label):
    """Decodes an image to RGB float32 in [0, 255] and resizes via bilinear to 224x224."""
    img_bytes = tf.io.read_file(path)
    img = tf.io.decode_image(img_bytes, channels=3, expand_animations=False)
    img.set_shape([None, None, 3])
    img = tf.image.resize(img, IMAGE_SIZE, method=tf.image.ResizeMethod.BILINEAR)
    img = tf.cast(tf.clip_by_value(img, 0.0, 255.0), tf.float32)
    return img, label


def build_tf_datasets(train_paths: list, train_labels: list, val_paths: list, val_labels: list):
    """
    Builds tf.data pipelines:
      - train_ds (80%): shuffle -> decode/resize -> batch -> field augmentation -> mobilenet_v2.preprocess_input
      - val_ds   (20%): decode/resize -> batch -> mobilenet_v2.preprocess_input (clean & unaugmented)
    """
    augmentation = build_field_augmentation()

    def augment_and_preprocess_train(batch_x, batch_y):
        batch_x = augmentation(batch_x, training=True)
        batch_x = tf.clip_by_value(batch_x, 0.0, 255.0)
        batch_x = mobilenet_preprocess_input(batch_x)
        return batch_x, batch_y

    def preprocess_val(batch_x, batch_y):
        batch_x = mobilenet_preprocess_input(batch_x)
        return batch_x, batch_y

    train_ds = tf.data.Dataset.from_tensor_slices((train_paths, train_labels))
    train_ds = train_ds.shuffle(
        buffer_size=min(len(train_paths), 8192),
        seed=SEED,
        reshuffle_each_iteration=True,
    )
    train_ds = train_ds.map(_decode_and_resize, num_parallel_calls=tf.data.AUTOTUNE)
    if hasattr(train_ds, "ignore_errors"):
        train_ds = train_ds.ignore_errors()
    train_ds = train_ds.batch(BATCH_SIZE)
    train_ds = train_ds.map(augment_and_preprocess_train, num_parallel_calls=tf.data.AUTOTUNE)
    train_ds = train_ds.prefetch(tf.data.AUTOTUNE)

    val_ds = tf.data.Dataset.from_tensor_slices((val_paths, val_labels))
    val_ds = val_ds.map(_decode_and_resize, num_parallel_calls=tf.data.AUTOTUNE)
    if hasattr(val_ds, "ignore_errors"):
        val_ds = val_ds.ignore_errors()
    val_ds = val_ds.batch(BATCH_SIZE)
    val_ds = val_ds.map(preprocess_val, num_parallel_calls=tf.data.AUTOTUNE)
    val_ds = val_ds.prefetch(tf.data.AUTOTUNE)

    return train_ds, val_ds


# ==============================================================================
# MobileNetV2 Architecture & Stage-2 Unfreezing (BatchNorm Frozen)
# ==============================================================================
def build_mobilenet_model(num_classes: int):
    """
    Builds MobileNetV2 expecting inputs preprocessed by
    `tf.keras.applications.mobilenet_v2.preprocess_input` (range [-1, 1]):
      MobileNetV2(include_top=False, training=False)
      -> GlobalAveragePooling2D
      -> Dropout(0.4)
      -> Dense(256, activation="relu")
      -> Dense(num_classes, activation="softmax")
    """
    base_model = MobileNetV2(
        weights="imagenet",
        include_top=False,
        input_shape=(IMAGE_SIZE[0], IMAGE_SIZE[1], 3),
    )
    base_model.trainable = False

    inputs = layers.Input(shape=(IMAGE_SIZE[0], IMAGE_SIZE[1], 3))
    # Keep training=False on base_model so BatchNorm layers stay in inference mode
    x = base_model(inputs, training=False)
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.Dropout(0.4)(x)
    x = layers.Dense(256, activation="relu")(x)
    outputs = layers.Dense(num_classes, activation="softmax")(x)

    model = models.Model(inputs, outputs, name="smartcrop_mobilenetv2_80_20")
    return model, base_model


def unfreeze_top_backbone_layers(base_model, top_n: int = UNFREEZE_TOP_LAYERS):
    """
    Unfreezes the top `top_n` layers of MobileNetV2 while keeping ALL
    BatchNormalization layers frozen so running statistics are never corrupted.
    """
    base_model.trainable = True
    freeze_until = max(0, len(base_model.layers) - top_n)

    trainable_count = 0
    frozen_bn_count = 0
    for idx, layer in enumerate(base_model.layers):
        if isinstance(layer, layers.BatchNormalization):
            layer.trainable = False
            if idx >= freeze_until:
                frozen_bn_count += 1
        elif idx < freeze_until:
            layer.trainable = False
        else:
            layer.trainable = True
            trainable_count += 1

    print(
        f"[STAGE 2] Unfroze {trainable_count} non-BN layers in top {top_n} MobileNetV2 layers "
        f"(kept {frozen_bn_count} BatchNormalization layers frozen in inference mode)."
    )


# ==============================================================================
# Per-Class Validation Metrics & CSV Logging
# ==============================================================================
def compute_per_class_metrics(y_true: np.ndarray, y_pred: np.ndarray, class_names: list, train_counts: Counter):
    """
    Computes exact overall accuracy, macro precision/recall/F1, and per-class
    precision, recall, F1-score, accuracy, and support from validation predictions.
    """
    num_classes = len(class_names)
    cm = np.zeros((num_classes, num_classes), dtype=np.int64)
    for t, p in zip(y_true, y_pred):
        cm[int(t), int(p)] += 1

    total_val = int(cm.sum())
    overall_acc = float(np.trace(cm) / total_val) if total_val > 0 else 0.0

    per_class_rows = []
    precisions, recalls, f1s, supports = [], [], [], []

    for idx, cls_name in enumerate(class_names):
        tp = int(cm[idx, idx])
        fp = int(cm[:, idx].sum() - tp)
        fn = int(cm[idx, :].sum() - tp)
        support = tp + fn

        precision = (tp / (tp + fp)) if (tp + fp) > 0 else 0.0
        recall = (tp / support) if support > 0 else 0.0
        f1 = (2.0 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0

        precisions.append(precision)
        recalls.append(recall)
        f1s.append(f1)
        supports.append(support)

        per_class_rows.append(
            {
                "row_type": "per_class",
                "class_index": idx,
                "class_name": cls_name,
                "train_samples": int(train_counts.get(idx, 0)),
                "val_samples": support,
                "precision": round(precision, 4),
                "recall": round(recall, 4),
                "f1_score": round(f1, 4),
                "accuracy": round(recall, 4),
            }
        )

    summary = {
        "overall_val_accuracy": round(overall_acc, 4),
        "macro_precision": round(float(np.mean(precisions)), 4) if precisions else 0.0,
        "macro_recall": round(float(np.mean(recalls)), 4) if recalls else 0.0,
        "macro_f1": round(float(np.mean(f1s)), 4) if f1s else 0.0,
        "weighted_f1": round(
            float(np.average(f1s, weights=supports)) if sum(supports) > 0 else 0.0,
            4,
        ),
        "total_val_samples": total_val,
    }
    return summary, per_class_rows


def save_results_csv(
    dataset_name: str,
    model_file: str,
    stage1_acc: float,
    stage2_acc: float,
    best_acc: float,
    total_train: int,
    summary: dict,
    per_class_rows: list,
    output_csv: Path = RESULTS_CSV,
):
    """Logs overall 80/20 validation metrics + all 38 per-class metrics to mobilenet_results.csv."""
    fieldnames = [
        "dataset",
        "row_type",
        "class_index",
        "class_name",
        "train_samples",
        "val_samples",
        "precision",
        "recall",
        "f1_score",
        "accuracy",
        "stage1_accuracy",
        "fine_tuned_accuracy",
        "best_accuracy",
        "model_file",
    ]

    summary_row = {
        "dataset": dataset_name,
        "row_type": "OVERALL_80_20_SUMMARY",
        "class_index": "ALL",
        "class_name": "ALL_CLASSES_MACRO",
        "train_samples": total_train,
        "val_samples": summary["total_val_samples"],
        "precision": summary["macro_precision"],
        "recall": summary["macro_recall"],
        "f1_score": summary["macro_f1"],
        "accuracy": summary["overall_val_accuracy"],
        "stage1_accuracy": round(float(stage1_acc), 4),
        "fine_tuned_accuracy": round(float(stage2_acc), 4),
        "best_accuracy": round(float(best_acc), 4),
        "model_file": model_file,
    }

    rows_to_write = [summary_row]
    for r in per_class_rows:
        row_copy = dict(r)
        row_copy.update(
            {
                "dataset": dataset_name,
                "stage1_accuracy": round(float(stage1_acc), 4),
                "fine_tuned_accuracy": round(float(stage2_acc), 4),
                "best_accuracy": round(float(best_acc), 4),
                "model_file": model_file,
            }
        )
        rows_to_write.append(row_copy)

    with open(output_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows_to_write)

    print(f"[REPORT] Saved 80/20 overall & per-class metrics to: {output_csv}")


# ==============================================================================
# Full Two-Stage Retraining Driver
# ==============================================================================
def train_dataset(dataset_name: str = "color", extra_field_dir=EXTRA_FIELD_DATA_DIR):
    print(f"\n{'=' * 70}")
    print(f"Two-Stage MobileNetV2 Retraining (Strict 80/20 Split): {dataset_name}")
    print("=" * 70)

    train_paths, train_labels, val_paths, val_labels, class_names = load_manifest_80_20(dataset_name)
    num_classes = len(class_names)

    # Optionally include & oversample real-world field photos in train split only
    extra_paths, extra_labels = collect_extra_field_samples(
        extra_field_dir,
        class_names=class_names,
        oversample_factor=EXTRA_FIELD_OVERSAMPLE_FACTOR,
    )
    if extra_paths:
        train_paths = train_paths + extra_paths
        train_labels = train_labels + extra_labels

    # Deterministic shuffle of training list
    combined = list(zip(train_paths, train_labels))
    random.Random(SEED).shuffle(combined)
    train_paths, train_labels = map(list, zip(*combined))

    train_counts = Counter(train_labels)
    class_weight = compute_balanced_class_weights(train_labels, num_classes)
    print(
        f"[WEIGHTS] Balanced class weights ready "
        f"(min={min(class_weight.values()):.3f}, max={max(class_weight.values()):.3f})."
    )

    train_ds, val_ds = build_tf_datasets(train_paths, train_labels, val_paths, val_labels)

    model, base_model = build_mobilenet_model(num_classes)

    # ------------------------------------------------------------------
    # Stage 1: Feature Extraction (Base Frozen, 8 Epochs @ lr=1e-3)
    # ------------------------------------------------------------------
    print(f"\n[STAGE 1] Feature extraction: {STAGE1_EPOCHS} epochs @ lr={STAGE1_LR} (base frozen)...")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=STAGE1_LR),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    stage1_callbacks = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=3,
            restore_best_weights=True,
            verbose=1,
        )
    ]

    model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=STAGE1_EPOCHS,
        class_weight=class_weight,
        callbacks=stage1_callbacks,
    )

    stage1_loss, stage1_acc = model.evaluate(val_ds, verbose=0)
    print(f"[STAGE 1 RESULT] 80/20 val_loss={stage1_loss:.4f}, val_acc={stage1_acc:.4f}")

    final_path = ROOT / f"smartcrop_mobilenet_{dataset_name}.keras"
    temp_path = ROOT / f"temp_{dataset_name}.keras"
    model.save(temp_path)

    # ------------------------------------------------------------------
    # Stage 2: Fine-Tuning Top 45 Layers (BatchNorm Frozen, 15 Epochs @ lr=1e-5)
    # ------------------------------------------------------------------
    print(
        f"\n[STAGE 2] Fine-tuning top {UNFREEZE_TOP_LAYERS} layers: "
        f"{STAGE2_EPOCHS} epochs @ lr={STAGE2_LR} (BatchNorm frozen)..."
    )
    unfreeze_top_backbone_layers(base_model, top_n=UNFREEZE_TOP_LAYERS)

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=STAGE2_LR),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    stage2_callbacks = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=4,
            restore_best_weights=True,
            verbose=1,
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.5,
            patience=2,
            min_lr=1e-7,
            verbose=1,
        ),
    ]

    model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=STAGE2_EPOCHS,
        class_weight=class_weight,
        callbacks=stage2_callbacks,
    )

    stage2_loss, stage2_acc = model.evaluate(val_ds, verbose=0)
    print(f"[STAGE 2 RESULT] 80/20 val_loss={stage2_loss:.4f}, val_acc={stage2_acc:.4f}")

    if stage2_acc >= stage1_acc:
        best_model = model
        best_acc = stage2_acc
    else:
        print("[INFO] Stage 1 outperformed Stage 2 on validation accuracy; restoring Stage 1 weights.")
        best_model = tf.keras.models.load_model(temp_path)
        best_acc = stage1_acc

    best_model.save(final_path)
    if temp_path.exists():
        os.remove(temp_path)

    # Save exact class names order
    class_file = ROOT / f"mobilenet_{dataset_name}_class_names.txt"
    with open(class_file, "w", encoding="utf-8") as f:
        f.write("\n".join(class_names))

    # Full 20% Validation Per-Class Evaluation
    print("\n[EVAL] Computing 80/20 validation predictions and per-class metrics...")
    y_true_batches, y_pred_batches = [], []
    for batch_x, batch_y in val_ds:
        preds = best_model(batch_x, training=False).numpy()
        y_true_batches.append(batch_y.numpy())
        y_pred_batches.append(np.argmax(preds, axis=1))

    y_true = np.concatenate(y_true_batches, axis=0)
    y_pred = np.concatenate(y_pred_batches, axis=0)

    summary, per_class_rows = compute_per_class_metrics(y_true, y_pred, class_names, train_counts)
    save_results_csv(
        dataset_name=dataset_name,
        model_file=final_path.name,
        stage1_acc=stage1_acc,
        stage2_acc=stage2_acc,
        best_acc=best_acc,
        total_train=len(train_labels),
        summary=summary,
        per_class_rows=per_class_rows,
        output_csv=RESULTS_CSV,
    )

    print(
        f"\n[DONE] Saved best model: {final_path.name} | "
        f"80/20 Val Accuracy: {summary['overall_val_accuracy']:.2%} | "
        f"Macro F1: {summary['macro_f1']:.2%}"
    )

    return {
        "dataset": dataset_name,
        "stage1_accuracy": stage1_acc,
        "fine_tuned_accuracy": stage2_acc,
        "best_accuracy": best_acc,
        "macro_f1": summary["macro_f1"],
        "model_file": final_path.name,
    }


if __name__ == "__main__":
    configure_runtime()
    target_dataset = sys.argv[1] if len(sys.argv) > 1 else "color"
    train_dataset(target_dataset)
