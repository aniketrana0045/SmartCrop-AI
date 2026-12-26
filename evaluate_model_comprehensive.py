import json
import time
import numpy as np
import pandas as pd
import tensorflow as tf
from pathlib import Path
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
from disease_knowledge import DISEASE_KNOWLEDGE

# Configure GPU
gpus = tf.config.list_physical_devices("GPU")
if gpus:
    for gpu in gpus:
        tf.config.experimental.set_memory_growth(gpu, True)

ROOT = Path("/home/aniketrana0045/smartcrop")
MANIFEST_FILE = ROOT / "splits_manifest.csv"
MODEL_PATH = ROOT / "smartcrop_mobilenet_color.keras"
BATCH_SIZE = 64
IMAGE_SIZE = (224, 224)

# Load classes
with open(ROOT / "mobilenet_color_class_names.txt") as f:
    classes = [l.strip() for l in f if l.strip()]

class_to_idx = {c: i for i, c in enumerate(classes)}

# Map class to crop
class_to_crop = {}
for c in classes:
    if c in DISEASE_KNOWLEDGE:
        class_to_crop[c] = DISEASE_KNOWLEDGE[c]["crop"]
    else:
        class_to_crop[c] = c.split("___")[0].replace("_", " ")

crops = sorted(list(set(class_to_crop.values())))
crop_to_idx = {c: i for i, c in enumerate(crops)}

# Load Manifest
df = pd.read_csv(MANIFEST_FILE)

def evaluate_split(split_name="val"):
    split_df = df[df["split"] == split_name].copy()
    print(f"\n=======================================================")
    print(f"Evaluating MobileNetV2 Color on '{split_name}' split ({len(split_df)} images)...")
    print("=======================================================")

    def load_img(path, label):
        raw = tf.io.read_file(path)
        img = tf.io.decode_jpeg(raw, channels=3)
        img = tf.image.resize(img, IMAGE_SIZE)
        img = tf.cast(img, tf.float32)  # [0, 255] float32 as model has Rescaling inside
        return img, label

    full_paths = [str(ROOT / p) for p in split_df["color_path"].values]
    true_labels = np.array([class_to_idx[c] for c in split_df["class_name"].values])

    ds = tf.data.Dataset.from_tensor_slices((full_paths, true_labels))
    ds = ds.map(load_img, num_parallel_calls=tf.data.AUTOTUNE)
    ds = ds.batch(BATCH_SIZE).prefetch(tf.data.AUTOTUNE)

    model = tf.keras.models.load_model(MODEL_PATH)

    t0 = time.time()
    probs = model.predict(ds, verbose=1)
    eval_time = time.time() - t0

    preds = np.argmax(probs, axis=1)
    max_probs = np.max(probs, axis=1)

    # 1. Overall Metrics
    overall_acc = float(accuracy_score(true_labels, preds))
    top3_acc = float(tf.keras.metrics.sparse_top_k_categorical_accuracy(
        true_labels.reshape(-1, 1), probs, k=3
    ).numpy().mean())

    clf_rep = classification_report(
        true_labels, preds, target_names=classes, output_dict=True, zero_division=0
    )

    macro_f1 = float(clf_rep["macro avg"]["f1-score"])
    macro_prec = float(clf_rep["macro avg"]["precision"])
    macro_rec = float(clf_rep["macro avg"]["recall"])
    weighted_f1 = float(clf_rep["weighted avg"]["f1-score"])

    # 2. Crop-level Accuracy
    true_crops = np.array([crop_to_idx[class_to_crop[classes[idx]]] for idx in true_labels])
    
    # Calculate crop predictions via sum of class probabilities per crop
    crop_probs = np.zeros((len(probs), len(crops)), dtype=np.float32)
    for c_idx, c_name in enumerate(classes):
        cr_idx = crop_to_idx[class_to_crop[c_name]]
        crop_probs[:, cr_idx] += probs[:, c_idx]
    pred_crops_aggregated = np.argmax(crop_probs, axis=1)
    pred_crops_argmax_class = np.array([crop_to_idx[class_to_crop[classes[idx]]] for idx in preds])

    crop_acc_aggregated = float(accuracy_score(true_crops, pred_crops_aggregated))
    crop_acc_argmax_class = float(accuracy_score(true_crops, pred_crops_argmax_class))

    # Per-crop report
    crop_clf_rep = classification_report(
        true_crops, pred_crops_aggregated, target_names=crops, output_dict=True, zero_division=0
    )

    # 3. Confusion Matrix
    cm = confusion_matrix(true_labels, preds)

    # Top confused pairs (excluding diagonal)
    confusions = []
    for i in range(len(classes)):
        for j in range(len(classes)):
            if i != j and cm[i, j] > 0:
                confusions.append({
                    "true_class": classes[i],
                    "pred_class": classes[j],
                    "true_crop": class_to_crop[classes[i]],
                    "pred_crop": class_to_crop[classes[j]],
                    "is_cross_crop": class_to_crop[classes[i]] != class_to_crop[classes[j]],
                    "count": int(cm[i, j])
                })
    confusions.sort(key=lambda x: x["count"], reverse=True)

    # 4. Calibration Analysis (ECE - Expected Calibration Error)
    n_bins = 10
    bin_boundaries = np.linspace(0, 1, n_bins + 1)
    bin_lowers = bin_boundaries[:-1]
    bin_uppers = bin_boundaries[1:]

    correctness = (preds == true_labels)
    ece = 0.0
    calib_bins = []

    for bin_lower, bin_upper in zip(bin_lowers, bin_uppers):
        in_bin = (max_probs > bin_lower) & (max_probs <= bin_upper)
        prop_in_bin = np.mean(in_bin)
        if prop_in_bin > 0:
            accuracy_in_bin = np.mean(correctness[in_bin])
            avg_confidence_in_bin = np.mean(max_probs[in_bin])
            abs_diff = np.abs(avg_confidence_in_bin - accuracy_in_bin)
            ece += abs_diff * prop_in_bin
            calib_bins.append({
                "range": f"({bin_lower:.1f}, {bin_upper:.1f}]",
                "samples": int(np.sum(in_bin)),
                "prop": float(prop_in_bin),
                "accuracy": float(accuracy_in_bin),
                "avg_confidence": float(avg_confidence_in_bin),
                "diff": float(abs_diff)
            })

    results = {
        "split": split_name,
        "sample_count": len(split_df),
        "eval_time_seconds": round(eval_time, 2),
        "overall_accuracy": round(overall_acc, 4),
        "top3_accuracy": round(top3_acc, 4),
        "macro_precision": round(macro_prec, 4),
        "macro_recall": round(macro_rec, 4),
        "macro_f1": round(macro_f1, 4),
        "weighted_f1": round(weighted_f1, 4),
        "crop_accuracy_aggregated": round(crop_acc_aggregated, 4),
        "crop_accuracy_argmax_class": round(crop_acc_argmax_class, 4),
        "expected_calibration_error": round(float(ece), 4),
        "calibration_bins": calib_bins,
        "crop_report": crop_clf_rep,
        "top_20_confusions": confusions[:20],
        "top_10_cross_crop_confusions": [c for c in confusions if c["is_cross_crop"]][:10],
        "classification_report": clf_rep
    }

    out_file = ROOT / f"comprehensive_eval_{split_name}.json"
    with open(out_file, "w") as f:
        json.dump(results, f, indent=2)

    print(f"\n--- Results Summary for {split_name} ---")
    print(f"Top-1 Accuracy:       {overall_acc:.2%}")
    print(f"Top-3 Accuracy:       {top3_acc:.2%}")
    print(f"Crop-Level Accuracy:  {crop_acc_aggregated:.2%}")
    print(f"Macro F1-Score:       {macro_f1:.4f}")
    print(f"Macro Precision:      {macro_prec:.4f}")
    print(f"Macro Recall:         {macro_rec:.4f}")
    print(f"Calibration Error:    {ece:.4f}")
    print(f"Results written to: {out_file}")

    return results

if __name__ == "__main__":
    val_res = evaluate_split("val")
