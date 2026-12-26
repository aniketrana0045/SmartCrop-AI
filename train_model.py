
import os
import csv
import gc
import tensorflow as tf

DATASETS = {
    "color": "data/color",
    "grayscale": "data/grayscale",
    "segmented": "data/segmented",
}

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = 5
SEED = 42

RESULTS_FILE = "training_results.csv"


def build_model(num_classes):
    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(224, 224, 3)),
        tf.keras.layers.Conv2D(32, 3, activation="relu"),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Conv2D(64, 3, activation="relu"),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Conv2D(128, 3, activation="relu"),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.GlobalAveragePooling2D(),
        tf.keras.layers.Dense(128, activation="relu"),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(num_classes, activation="softmax"),
    ])

    model.compile(
        optimizer="adam",
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    return model


# Start a fresh results report for this run.
with open(RESULTS_FILE, "w", newline="") as file:
    writer = csv.writer(file)
    writer.writerow([
        "dataset",
        "epochs_completed",
        "training_accuracy",
        "validation_accuracy",
        "training_loss",
        "validation_loss",
        "model_file",
    ])

for dataset_name, data_dir in DATASETS.items():
    print("\n" + "=" * 60)
    print(f"STARTING {dataset_name.upper()} DATASET TRAINING")
    print("=" * 60, flush=True)

    if not os.path.isdir(data_dir):
        raise FileNotFoundError(f"Dataset folder not found: {data_dir}")

    tf.keras.backend.clear_session()
    gc.collect()

    train_ds = tf.keras.utils.image_dataset_from_directory(
        data_dir,
        validation_split=0.2,
        subset="training",
        seed=SEED,
        image_size=IMAGE_SIZE,
        batch_size=BATCH_SIZE,
        color_mode="rgb",
    )

    val_ds = tf.keras.utils.image_dataset_from_directory(
        data_dir,
        validation_split=0.2,
        subset="validation",
        seed=SEED,
        image_size=IMAGE_SIZE,
        batch_size=BATCH_SIZE,
        color_mode="rgb",
    )

    class_names = train_ds.class_names

    if class_names != val_ds.class_names:
        raise ValueError(f"Class mismatch in {dataset_name}")

    train_ds = train_ds.map(
        lambda images, labels: (
            tf.cast(images, tf.float32) / 255.0,
            labels,
        )
    ).prefetch(tf.data.AUTOTUNE)

    val_ds = val_ds.map(
        lambda images, labels: (
            tf.cast(images, tf.float32) / 255.0,
            labels,
        )
    ).prefetch(tf.data.AUTOTUNE)

    model = build_model(len(class_names))
    model.summary()

    with tf.device("/GPU:0"):
        history = model.fit(
            train_ds,
            validation_data=val_ds,
            epochs=EPOCHS,
        )

    model_file = f"smartcrop_{dataset_name}_model.keras"
    labels_file = f"{dataset_name}_class_names.txt"

    model.save(model_file)

    with open(labels_file, "w") as file:
        file.write("\n".join(class_names))

    final = history.history

    with open(RESULTS_FILE, "a", newline="") as file:
        writer = csv.writer(file)
        writer.writerow([
            dataset_name,
            len(final["accuracy"]),
            final["accuracy"][-1],
            final["val_accuracy"][-1],
            final["loss"][-1],
            final["val_loss"][-1],
            model_file,
        ])

    print(f"\n{dataset_name.upper()} TRAINING COMPLETE")
    print(f"Final training accuracy: {final['accuracy'][-1]:.4f}")
    print(f"Final validation accuracy: {final['val_accuracy'][-1]:.4f}")
    print(f"Model saved: {model_file}")
    print(f"Class names saved: {labels_file}")
    print(f"Results updated: {RESULTS_FILE}", flush=True)

    del model, train_ds, val_ds, history
    gc.collect()

print("\n" + "=" * 60)
print("ALL THREE DATASET EXPERIMENTS COMPLETED")
print(f"Comparison report: {RESULTS_FILE}")
print("=" * 60)
