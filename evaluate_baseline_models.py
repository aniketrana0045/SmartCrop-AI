import os
import csv
import json
import time
import numpy as np
import pandas as pd
import tensorflow as tf
from pathlib import Path
from sklearn.metrics import classification_report, accuracy_score, top_k_accuracy_score

# Configure GPU dynamic memory growth so TensorFlow allocates VRAM on-demand
# and co-exists safely with active server processes.
gpus = tf.config.list_physical_devices("GPU")
if gpus:
    try:
        for gpu in gpus:
            tf.config.experimental.set_memory_growth(gpu, True)
        print(f"[GPU] Enabled dynamic memory growth for {len(gpus)} device(s): {gpus}")
    except RuntimeError as e:
        print(f"[GPU] Memory growth notice: {e}")

ROOT = Path("/home/aniketrana0045/smartcrop")
MANIFEST_FILE = ROOT / "splits_manifest.csv"
RESULTS_FILE = ROOT / "baseline_test_metrics.csv"
REPORT_FILE = ROOT / "baseline_test_classification_report.json"
BATCH_SIZE = 64
IMAGE_SIZE = (224, 224)

# Load Manifest
df = pd.read_csv(MANIFEST_FILE)
test_df = df[df["split"] == "test"].copy()
print(f"Loaded test split with {len(test_df)} samples.")

classes = sorted(df["class_name"].unique())
class_to_idx = {c: i for i, c in enumerate(classes)}

def build_dataset(filepaths, labels, is_custom_cnn=False):
    def load_img(path, label):
        raw = tf.io.read_file(path)
        img = tf.io.decode_jpeg(raw, channels=3)
        img = tf.image.resize(img, IMAGE_SIZE)
        if is_custom_cnn:
            img = tf.cast(img, tf.float32) / 255.0
        else:
            img = tf.cast(img, tf.float32)
        return img, label

    full_paths = [str(ROOT / p) for p in filepaths]
    ds = tf.data.Dataset.from_tensor_slices((full_paths, labels))
    ds = ds.map(load_img, num_parallel_calls=tf.data.AUTOTUNE)
    ds = ds.batch(BATCH_SIZE).prefetch(tf.data.AUTOTUNE)
    return ds

MODELS_CONFIG = [
    {
        "name": "MobileNetV2 Color",
        "file": "smartcrop_mobilenet_color.keras",
        "path_col": "color_path",
        "is_custom_cnn": False,
    },
    {
        "name": "MobileNetV2 Grayscale",
        "file": "smartcrop_mobilenet_grayscale.keras",
        "path_col": "grayscale_path",
        "is_custom_cnn": False,
    },
    {
        "name": "MobileNetV2 Segmented",
        "file": "smartcrop_mobilenet_segmented.keras",
        "path_col": "segmented_path",
        "is_custom_cnn": False,
    },
    {
        "name": "Custom CNN Color",
        "file": "smartcrop_color_model.keras",
        "path_col": "color_path",
        "is_custom_cnn": True,
    },
    {
        "name": "Custom CNN Grayscale",
        "file": "smartcrop_grayscale_model.keras",
        "path_col": "grayscale_path",
        "is_custom_cnn": True,
    },
    {
        "name": "Custom CNN Segmented",
        "file": "smartcrop_segmented_model.keras",
        "path_col": "segmented_path",
        "is_custom_cnn": True,
    },
]

summary_results = []
detailed_reports = {}

true_labels = test_df["class_index"].values

for cfg in MODELS_CONFIG:
    model_path = ROOT / cfg["file"]
    if not model_path.exists():
        print(f"Skipping {cfg['name']}: {model_path} not found.")
        continue

    print(f"\n{'=' * 60}")
    print(f"Evaluating: {cfg['name']} ({cfg['file']})")
    print(f"{'=' * 60}")

    tf.keras.backend.clear_session()
    model = tf.keras.models.load_model(model_path)

    ds = build_dataset(test_df[cfg["path_col"]].values, true_labels, is_custom_cnn=cfg["is_custom_cnn"])

    t0 = time.time()
    probs = model.predict(ds, verbose=1)
    eval_time = time.time() - t0

    preds = np.argmax(probs, axis=1)

    top1 = accuracy_score(true_labels, preds)
    top3 = top_k_accuracy_score(true_labels, probs, k=3, labels=list(range(len(classes))))

    rep = classification_report(true_labels, preds, target_names=classes, output_dict=True, zero_division=0)

    macro_f1 = rep["macro avg"]["f1-score"]
    macro_prec = rep["macro avg"]["precision"]
    macro_rec = rep["macro avg"]["recall"]
    weighted_f1 = rep["weighted avg"]["f1-score"]

    print(f"Results for {cfg['name']}:")
    print(f"  Top-1 Accuracy:  {top1:.4f} ({top1:.2%})")
    print(f"  Top-3 Accuracy:  {top3:.4f} ({top3:.2%})")
    print(f"  Macro Precision: {macro_prec:.4f}")
    print(f"  Macro Recall:    {macro_rec:.4f}")
    print(f"  Macro F1-score:  {macro_f1:.4f}")
    print(f"  Evaluation Time: {eval_time:.1f}s")

    summary_results.append({
        "model_name": cfg["name"],
        "model_file": cfg["file"],
        "representation": cfg["path_col"].replace("_path", ""),
        "top1_accuracy": round(top1, 4),
        "top3_accuracy": round(top3, 4),
        "macro_precision": round(macro_prec, 4),
        "macro_recall": round(macro_rec, 4),
        "macro_f1": round(macro_f1, 4),
        "weighted_f1": round(weighted_f1, 4),
        "eval_time_seconds": round(eval_time, 1),
    })

    detailed_reports[cfg["name"]] = rep

# Save summary CSV
with open(RESULTS_FILE, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=list(summary_results[0].keys()))
    writer.writeheader()
    writer.writerows(summary_results)

# Save JSON report
with open(REPORT_FILE, "w", encoding="utf-8") as f:
    json.dump(detailed_reports, f, indent=2)

print(f"\nBaseline benchmark complete! Results saved to:")
print(f"  Summary: {RESULTS_FILE}")
print(f"  Per-class JSON: {REPORT_FILE}")
