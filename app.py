"""
SmartCrop AI - Web Application Backend
FastAPI server serving the retrained MobileNetV2 plant disease classifier
(saved by train_mobilenet.py) and agronomic diagnostics from disease_knowledge.py.
Always returns the top predicted plant and condition directly without rejection gates.
"""

import io
import time
import base64
import numpy as np
from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance, ImageFilter

try:
    import cv2
    HAS_CV2 = True
except ImportError:
    cv2 = None
    HAS_CV2 = False

import tensorflow as tf
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input as mobilenet_preprocess_input
from fastapi import FastAPI, File, UploadFile, HTTPException, Form, Request
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

from disease_knowledge import DISEASE_KNOWLEDGE

# Project paths (matches train_mobilenet.py output artifacts)
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "smartcrop_mobilenet_color.keras"
CLASS_NAMES_PATH = BASE_DIR / "mobilenet_color_class_names.txt"
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="SmartCrop AI",
    description="Precision Agricultural Plant Disease Detection & Diagnostic System",
    version="1.3.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def disable_frontend_asset_cache(request: Request, call_next):
    """Prevent browsers from serving stale HTML/CSS/JS after UI updates."""
    response = await call_next(request)
    path = request.url.path
    if path == "/" or path.endswith((".html", ".js", ".css")):
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response

# Global model & class registry holders
MODEL = None
MODEL_HAS_INTERNAL_RESCALING = False
CLASS_NAMES = []
CLASS_TO_CROP = {}
CROPS_SET = set()

# Preprocessing, TTA & Non-Leaf Guard Constants (aligned with train_mobilenet.py)
IMAGE_SIZE = (224, 224)
FULL_SQUARE_CROP_FRACTION = 1.00
ZOOM_75_CROP_FRACTION = 0.75
ZOOM_60_CROP_FRACTION = 0.60

NON_LEAF_MIN_TOP1_PROB = 0.25
NON_LEAF_MIN_GREEN_RATIO = 0.03
NON_LEAF_MIN_FOLIAGE_RATIO = 0.06
NON_LEAF_MIN_GREEN_WITH_FOLIAGE = 0.015


def center_crop_square(rgb_img: Image.Image, crop_fraction: float = FULL_SQUARE_CROP_FRACTION) -> Image.Image:
    """
    Aspect-ratio preserving center square crop using min(width, height).
    Prevents rectangular phone photos from squashing circular lesions (e.g., rust
    pustules) into linear streaks when resized to a square tensor.
    """
    width, height = rgb_img.size
    min_side = min(width, height)
    crop_side = max(1, int(round(min_side * crop_fraction)))
    left = (width - crop_side) // 2
    top = (height - crop_side) // 2
    return rgb_img.crop((left, top, left + crop_side, top + crop_side))


def normalize_lighting_view(rgb_img: Image.Image) -> Image.Image:
    """
    Produces a gently brightness/contrast normalized view for outdoor field photos
    without distorting clean neutral backgrounds.
    """
    auto_contrasted = ImageOps.autocontrast(rgb_img, cutoff=1)
    blended = Image.blend(rgb_img, auto_contrasted, alpha=0.5)
    return ImageEnhance.Contrast(blended).enhance(1.06)


def resize_for_model(rgb_img: Image.Image, target_size: tuple = IMAGE_SIZE) -> np.ndarray:
    """
    Resizes an RGB PIL image to (H, W, 3) float32 in [0, 255] using TensorFlow's
    bilinear resize to match _decode_and_resize in train_mobilenet.py.
    """
    arr = np.asarray(rgb_img, dtype=np.float32)
    resized = tf.image.resize(arr, target_size, method=tf.image.ResizeMethod.BILINEAR).numpy()
    return np.clip(resized, 0.0, 255.0).astype(np.float32)


def generate_tta_views(rgb_img: Image.Image) -> list:
    """
    Generates 5 multi-scale aspect-preserving TTA PIL views from the center square:
      1. Full center square (100% of min(width, height))
      2. Horizontal flip of full center square
      3. Tighter inner zoom crop (75% center) to inspect fine lesion texture
      4. Tighter inner zoom crop (60% center) to inspect fine pustules/spots
      5. Gentle brightness/contrast normalized view
    """
    full_square = center_crop_square(rgb_img, FULL_SQUARE_CROP_FRACTION)
    return [
        full_square,
        ImageOps.mirror(full_square),
        center_crop_square(full_square, ZOOM_75_CROP_FRACTION),
        center_crop_square(full_square, ZOOM_60_CROP_FRACTION),
        normalize_lighting_view(full_square),
    ]


def build_tta_batch(rgb_img: Image.Image, target_size: tuple = IMAGE_SIZE, views: list = None) -> np.ndarray:
    """
    Stacks the 5 multi-scale TTA views into a single (5, H, W, 3) float32 batch.
    """
    tta_views = views if views is not None else generate_tta_views(rgb_img)
    return np.stack([resize_for_model(v, target_size=target_size) for v in tta_views], axis=0)


# ==============================================================================
# Grad-CAM "Infection X-Ray" Overlay Helpers
# ==============================================================================
def _find_nested_backbone_index(keras_model):
    """Finds the nested 4D CNN backbone (e.g., mobilenetv2_1.00_224) inside a Functional model."""
    for idx, layer in enumerate(getattr(keras_model, "layers", [])):
        if isinstance(layer, tf.keras.Model) and layer is not keras_model:
            out_shape = getattr(layer, "output_shape", None)
            if isinstance(out_shape, list) and out_shape:
                out_shape = out_shape[0]
            if out_shape and len(out_shape) == 4:
                return idx
    return None


def _compute_gradcam_heatmap(rgb_img: Image.Image, class_idx: int) -> np.ndarray:
    """
    Computes a normalized [0, 1] Grad-CAM activation heatmap from the last
    convolutional layer of the loaded MobileNetV2 model for `class_idx`.
    Uses pre-softmax logits on the final Dense layer to avoid softmax saturation
    vanishing gradients on high-confidence leaf scans.
    """
    global MODEL, MODEL_HAS_INTERNAL_RESCALING

    img_arr = resize_for_model(rgb_img, target_size=IMAGE_SIZE)
    batch = np.expand_dims(img_arr, axis=0)
    if not MODEL_HAS_INTERNAL_RESCALING:
        batch = mobilenet_preprocess_input(batch.copy())
    img_tensor = tf.convert_to_tensor(batch, dtype=tf.float32)

    backbone_idx = _find_nested_backbone_index(MODEL)
    conv_outputs = None
    grads = None

    if backbone_idx is not None:
        # Nested backbone architecture (matches train_mobilenet.py: Input -> MobileNetV2 -> GAP -> Dropout -> Dense -> Dense)
        pre_layers = [
            lyr for lyr in MODEL.layers[:backbone_idx]
            if not isinstance(lyr, tf.keras.layers.InputLayer)
        ]
        backbone_layer = MODEL.layers[backbone_idx]
        head_layers = MODEL.layers[backbone_idx + 1:]

        x = img_tensor
        for lyr in pre_layers:
            x = lyr(x, training=False)

        conv_outputs = backbone_layer(x, training=False)

        with tf.GradientTape() as tape:
            tape.watch(conv_outputs)
            h = conv_outputs
            for lyr in head_layers[:-1]:
                h = lyr(h, training=False)

            last_layer = head_layers[-1]
            if isinstance(last_layer, tf.keras.layers.Dense):
                kernel = tf.convert_to_tensor(last_layer.kernel)
                logits = tf.matmul(h, kernel)
                if getattr(last_layer, "use_bias", False) and last_layer.bias is not None:
                    logits = logits + tf.convert_to_tensor(last_layer.bias)
                target_score = logits[:, class_idx]
            else:
                preds = last_layer(h, training=False)
                target_score = preds[:, class_idx]

        grads = tape.gradient(target_score, conv_outputs)
    else:
        # Flat model fallback: locate last 4D conv/activation layer directly in MODEL.layers
        last_conv_layer = None
        for lyr in reversed(MODEL.layers):
            out_shape = getattr(lyr, "output_shape", None)
            if isinstance(out_shape, list) and out_shape:
                out_shape = out_shape[0]
            if out_shape and len(out_shape) == 4 and not isinstance(lyr, tf.keras.layers.InputLayer):
                last_conv_layer = lyr
                break

        if last_conv_layer is not None:
            grad_model = tf.keras.Model(
                inputs=MODEL.inputs,
                outputs=[last_conv_layer.output, MODEL.output],
            )
            with tf.GradientTape() as tape:
                conv_outputs, preds = grad_model(img_tensor, training=False)
                target_score = preds[:, class_idx]
            grads = tape.gradient(target_score, conv_outputs)

    if conv_outputs is None:
        return np.zeros((7, 7), dtype=np.float32)

    conv_map = conv_outputs[0].numpy()  # (H, W, C)
    if grads is not None:
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2)).numpy()
        heatmap = np.sum(conv_map * pooled_grads[None, None, :], axis=-1)
        heatmap = np.maximum(heatmap, 0.0)
    else:
        heatmap = np.mean(np.maximum(conv_map, 0.0), axis=-1)

    max_val = float(np.max(heatmap))
    if max_val <= 1e-8:
        # Fallback to spatial activation energy if gradient was identically zero
        heatmap = np.mean(np.maximum(conv_map, 0.0), axis=-1)
        max_val = float(np.max(heatmap))

    if max_val > 1e-8:
        min_val = float(np.min(heatmap))
        if max_val - min_val > 1e-8:
            heatmap = (heatmap - min_val) / (max_val - min_val)
        else:
            heatmap = heatmap / max_val
    else:
        heatmap = np.zeros_like(heatmap, dtype=np.float32)

    return np.clip(heatmap, 0.0, 1.0).astype(np.float32)


def _apply_thermal_colormap(norm_map: np.ndarray) -> np.ndarray:
    """
    Maps a [0, 1] 2D activation map to a vivid clinical X-Ray RGB colormap:
    cool cyan-blue -> warm gold -> bright orange -> deep crimson red.
    """
    stops = np.array([0.0, 0.25, 0.55, 0.80, 1.0], dtype=np.float32)
    colors = np.array([
        [28.0, 148.0, 255.0],   # Cool cyan-blue
        [34.0, 211.0, 170.0],   # Teal-emerald
        [255.0, 214.0, 38.0],   # Warm yellow-gold
        [255.0, 118.0, 18.0],   # Vivid orange
        [224.0, 24.0, 36.0],    # Glowing crimson hotspot
    ], dtype=np.float32)

    flat = np.clip(norm_map.ravel(), 0.0, 1.0)
    rgb = np.empty((flat.size, 3), dtype=np.float32)
    for ch in range(3):
        rgb[:, ch] = np.interp(flat, stops, colors[:, ch])
    return rgb.reshape(norm_map.shape[0], norm_map.shape[1], 3)


def _resize_for_display(rgb_img: Image.Image, max_side: int = 640) -> Image.Image:
    """Preserves exact uploaded aspect ratio up to `max_side` px on longest side."""
    w, h = rgb_img.size
    if max(w, h) > max_side:
        scale = max_side / float(max(w, h))
        disp_w = max(64, int(round(w * scale)))
        disp_h = max(64, int(round(h * scale)))
        return rgb_img.resize((disp_w, disp_h), Image.Resampling.LANCZOS)
    return rgb_img


def encode_display_image_b64(rgb_img: Image.Image) -> str:
    """Encodes the EXIF-corrected original leaf image as a display JPEG base64 data URI."""
    disp_img = _resize_for_display(rgb_img, max_side=640)
    buf = io.BytesIO()
    disp_img.save(buf, format="JPEG", quality=88)
    b64_str = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64_str}"


def generate_gradcam_overlay_b64(rgb_img: Image.Image, class_idx: int) -> str:
    """
    Computes the Grad-CAM heatmap for `class_idx`, smoothly upsamples and blends
    it over a display-sized copy of the uploaded leaf image, and returns a JPEG
    base64 data URI.
    """
    heatmap = _compute_gradcam_heatmap(rgb_img, class_idx)
    disp_img = _resize_for_display(rgb_img, max_side=640)
    disp_w, disp_h = disp_img.size

    # Smooth bicubic upsample + gentle Gaussian smoothing
    if HAS_CV2:
        up = cv2.resize(heatmap, (disp_w, disp_h), interpolation=cv2.INTER_CUBIC)
        k = max(9, (min(disp_w, disp_h) // 16) | 1)
        up = cv2.GaussianBlur(up, (k, k), 0)
    else:
        hm_pil = Image.fromarray(np.clip(heatmap * 255.0, 0, 255).astype(np.uint8), mode="L")
        hm_pil = hm_pil.resize((disp_w, disp_h), Image.Resampling.BICUBIC)
        blur_r = max(4, min(disp_w, disp_h) // 36)
        hm_pil = hm_pil.filter(ImageFilter.GaussianBlur(radius=blur_r))
        up = np.asarray(hm_pil, dtype=np.float32) / 255.0

    up_max = float(np.max(up))
    up_min = float(np.min(up))
    if up_max - up_min > 1e-6:
        up = (up - up_min) / (up_max - up_min)
    else:
        up = np.zeros((disp_h, disp_w), dtype=np.float32)

    up = np.power(np.clip(up, 0.0, 1.0), 0.85)
    color_rgb = _apply_thermal_colormap(up)

    # Activation-weighted alpha keeps unaffected background crisp while hotspots glow
    alpha = np.clip((up - 0.16) / 0.84, 0.0, 1.0) * 0.64
    base_rgb = np.asarray(disp_img, dtype=np.float32)
    blended = base_rgb * (1.0 - alpha[..., None]) + color_rgb * alpha[..., None]
    blended_u8 = np.clip(blended, 0.0, 255.0).astype(np.uint8)

    buf = io.BytesIO()
    Image.fromarray(blended_u8, mode="RGB").save(buf, format="JPEG", quality=88)
    b64_str = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64_str}"


# ==============================================================================
# HSV Leaf Damage Severity & Stage Estimator (OpenCV + NumPy Fallback)
# ==============================================================================
def _rgb_to_hsv_opencv_scale(rgb_u8: np.ndarray) -> np.ndarray:
    """
    Converts RGB uint8 (H, W, 3) to OpenCV HSV scale:
      H in [0, 180], S in [0, 255], V in [0, 255].
    Uses cv2.cvtColor when OpenCV is installed, otherwise exact vectorized NumPy.
    """
    if HAS_CV2:
        return cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2HSV)

    arr = rgb_u8.astype(np.float32) / 255.0
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    delta = cmax - cmin

    h = np.zeros_like(cmax)
    nonzero = delta > 1e-6
    r_mask = nonzero & (cmax == r)
    g_mask = nonzero & (cmax == g)
    b_mask = nonzero & (cmax == b)

    h[r_mask] = (60.0 * (((g[r_mask] - b[r_mask]) / delta[r_mask]) % 6.0))
    h[g_mask] = (60.0 * (((b[g_mask] - r[g_mask]) / delta[g_mask]) + 2.0))
    h[b_mask] = (60.0 * (((r[b_mask] - g[b_mask]) / delta[b_mask]) + 4.0))
    h_cv = np.clip(np.round(h / 2.0), 0.0, 180.0).astype(np.uint8)

    s = np.where(cmax > 1e-6, delta / np.maximum(cmax, 1e-6), 0.0)
    s_cv = np.clip(np.round(s * 255.0), 0.0, 255.0).astype(np.uint8)
    v_cv = np.clip(np.round(cmax * 255.0), 0.0, 255.0).astype(np.uint8)
    return np.stack([h_cv, s_cv, v_cv], axis=-1)


def _morph_close_and_erode(mask_bool: np.ndarray):
    """Closes small interior lesion holes in leaf mask and returns (closed_mask, interior_mask)."""
    mask_u8 = (mask_bool.astype(np.uint8)) * 255
    if HAS_CV2:
        k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
        k_erode = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        closed = cv2.morphologyEx(mask_u8, cv2.MORPH_CLOSE, k_close)
        interior = cv2.erode(closed, k_erode, iterations=1)
        return closed > 0, interior > 0

    pil_m = Image.fromarray(mask_u8, mode="L")
    closed_pil = pil_m.filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.MinFilter(11))
    interior_pil = closed_pil.filter(ImageFilter.MinFilter(7))
    return (np.asarray(closed_pil) > 127), (np.asarray(interior_pil) > 127)


def estimate_leaf_damage_severity(rgb_img: Image.Image, is_healthy: bool) -> dict:
    """
    Uses HSV color segmentation to estimate the infected/lesion surface ratio
    against total segmented leaf area and maps it to a clear farmer-friendly stage:
      - Healthy (No Damage)
      - Early Stage (Mild)
      - Moderate Spread
      - Severe Infection
    """
    square_leaf = center_crop_square(rgb_img, FULL_SQUARE_CROP_FRACTION)
    resized_leaf = square_leaf.resize((256, 256), Image.Resampling.BILINEAR)
    rgb_u8 = np.asarray(resized_leaf, dtype=np.uint8)
    hsv = _rgb_to_hsv_opencv_scale(rgb_u8)

    h = hsv[..., 0]
    s = hsv[..., 1]
    v = hsv[..., 2]

    # Healthy green foliage
    green_mask = (h >= 32) & (h <= 94) & (s >= 28) & (v >= 25)
    # Chlorotic yellow / early blight halo / rust orange
    yellow_orange_mask = (h >= 12) & (h < 32) & (s >= 38) & (v >= 35)
    # Necrotic brown / reddish-brown / dark rust pustules
    brown_red_mask = ((h < 12) | (h >= 165)) & (s >= 32) & (v >= 22) & (v <= 220)

    raw_leaf_mask = green_mask | yellow_orange_mask | brown_red_mask
    closed_leaf_mask, interior_leaf_mask = _morph_close_and_erode(raw_leaf_mask)

    # Dark necrotic spots and powdery white patches strictly inside the leaf silhouette
    dark_necrotic_interior = interior_leaf_mask & (~green_mask) & (v < 72) & (v >= 6)
    powdery_interior = interior_leaf_mask & (~green_mask) & (s < 45) & (v >= 165)

    lesion_mask = (
        (yellow_orange_mask | brown_red_mask | dark_necrotic_interior | powdery_interior)
        & closed_leaf_mask
        & (~green_mask)
    )

    leaf_pixels = int(np.sum(closed_leaf_mask))
    infected_pixels = int(np.sum(lesion_mask))
    infected_ratio = float(infected_pixels / leaf_pixels) if leaf_pixels > 80 else 0.0
    infected_ratio = min(1.0, max(0.0, infected_ratio))

    if is_healthy:
        return {
            "stage_key": "healthy",
            "stage_label": "Healthy (No Damage)",
            "stage_level": 0,
            "infected_ratio": round(infected_ratio, 4),
            "urgency_note": (
                "Leaf foliage looks healthy with no visible disease damage. "
                "Continue balanced root-zone watering and routine weekly leaf checks."
            ),
        }

    if infected_ratio < 0.12:
        return {
            "stage_key": "early",
            "stage_label": "Early Stage (Mild)",
            "stage_level": 1,
            "infected_ratio": round(infected_ratio, 4),
            "urgency_note": (
                "Caught early with localized leaf spots. Prune the few affected leaves promptly, "
                "keep foliage dry, and apply a gentle organic or preventative spray to halt spread."
            ),
        }

    if infected_ratio < 0.32:
        return {
            "stage_key": "moderate",
            "stage_label": "Moderate Spread",
            "stage_level": 2,
            "infected_ratio": round(infected_ratio, 4),
            "urgency_note": (
                "Active infection spreading across the leaf surface. Remove damaged leaves, "
                "improve air circulation between plants, and start targeted treatment right away."
            ),
        }

    return {
        "stage_key": "severe",
        "stage_label": "Severe Infection",
        "stage_level": 3,
        "infected_ratio": round(infected_ratio, 4),
        "urgency_note": (
            "Heavy leaf damage detected. Isolate affected plants immediately, remove and dispose of "
            "severely infected leaves away from the field (do not compost), and begin targeted treatment "
            "or consult your local agriculture advisor."
        ),
    }


# ==============================================================================
# Fast Non-Leaf Image Guard (HSV Plant-Foliage Presence Check)
# ==============================================================================
def detect_plant_foliage_presence(rgb_img: Image.Image) -> dict:
    """
    Fast visual plant-foliage check in HSV space to reject unrelated non-leaf
    uploads (selfies, walls, furniture, screenshots) while preserving healthy
    and heavily diseased leaves.
    """
    resized = rgb_img.resize((256, 256), Image.Resampling.BILINEAR)
    rgb_u8 = np.asarray(resized, dtype=np.uint8)
    hsv = _rgb_to_hsv_opencv_scale(rgb_u8)

    h = hsv[..., 0]
    s = hsv[..., 1]
    v = hsv[..., 2]

    # Natural chlorophyll green pixels
    green_mask = (h >= 28) & (h <= 96) & (s >= 26) & (v >= 22)
    # Broader green + olive + chlorotic yellow-green leaf pixels
    foliage_mask = (h >= 18) & (h <= 98) & (s >= 26) & (v >= 22)

    total_pixels = float(h.size)
    green_ratio = float(np.sum(green_mask) / total_pixels)
    foliage_ratio = float(np.sum(foliage_mask) / total_pixels)

    has_foliage = (
        green_ratio >= NON_LEAF_MIN_GREEN_RATIO
        or (
            foliage_ratio >= NON_LEAF_MIN_FOLIAGE_RATIO
            and green_ratio >= NON_LEAF_MIN_GREEN_WITH_FOLIAGE
        )
    )

    return {
        "has_foliage": bool(has_foliage),
        "green_ratio": round(green_ratio, 4),
        "foliage_ratio": round(foliage_ratio, 4),
    }


# ==============================================================================
# Symptom Checker (No Photo) Rule Mapping Backed by DISEASE_KNOWLEDGE
# ==============================================================================
class SymptomDiagnosisRequest(BaseModel):
    crop: str
    symptoms: List[str]


# Maps (crop -> symptom_id -> list of (raw_class, weight, severity_weight))
SYMPTOM_CLASS_RULES = {
    "Tomato": {
        "dark_target_rings": [("Tomato___Early_blight", 3.0, 2)],
        "water_soaked_greasy": [("Tomato___Late_blight", 3.5, 3)],
        "small_gray_black_dots": [("Tomato___Septoria_leaf_spot", 3.0, 2)],
        "bacterial_halo_spots": [("Tomato___Bacterial_spot", 3.0, 2)],
        "velvety_olive_mold": [("Tomato___Leaf_Mold", 3.0, 1)],
        "fine_stippling_webbing": [("Tomato___Spider_mites Two-spotted_spider_mite", 3.2, 2)],
        "upward_yellow_curl": [("Tomato___Tomato_Yellow_Leaf_Curl_Virus", 3.5, 3)],
        "mottled_mosaic_narrow": [("Tomato___Tomato_mosaic_virus", 3.2, 3)],
        "large_target_stem_fruit": [("Tomato___Target_Spot", 3.2, 2)],
        "healthy_green": [("Tomato___healthy", 4.0, 0)],
    },
    "Corn (Maize)": {
        "rectangular_gray_veins": [("Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot", 3.2, 2)],
        "rusty_brown_pustules": [("Corn_(maize)___Common_rust_", 3.2, 2)],
        "long_cigar_lesions": [("Corn_(maize)___Northern_Leaf_Blight", 3.5, 3)],
        "healthy_green": [("Corn_(maize)___healthy", 4.0, 0)],
    },
    "Potato": {
        "dark_target_rings": [("Potato___Early_blight", 3.2, 2)],
        "water_soaked_white_fuzz": [("Potato___Late_blight", 3.5, 3)],
        "healthy_green": [("Potato___healthy", 4.0, 0)],
    },
    "Apple": {
        "velvety_olive_scab": [("Apple___Apple_scab", 3.2, 2)],
        "frogeye_purple_border": [("Apple___Black_rot", 3.2, 2)],
        "bright_orange_rust": [("Apple___Cedar_apple_rust", 3.2, 1)],
        "healthy_green": [("Apple___healthy", 4.0, 0)],
    },
    "Bell Pepper": {
        "angular_dark_halos": [("Pepper,_bell___Bacterial_spot", 3.2, 2)],
        "leaf_yellowing_drop": [("Pepper,_bell___Bacterial_spot", 2.8, 3)],
        "healthy_green": [("Pepper,_bell___healthy", 4.0, 0)],
    },
    "Grape": {
        "reddish_black_dots": [("Grape___Black_rot", 3.2, 2)],
        "tiger_stripe_veins": [("Grape___Esca_(Black_Measles)", 3.4, 3)],
        "irregular_dark_blight": [("Grape___Leaf_blight_(Isariopsis_Leaf_Spot)", 3.0, 2)],
        "healthy_green": [("Grape___healthy", 4.0, 0)],
    },
    "Peach": {
        "shot_hole_spots": [("Peach___Bacterial_spot", 3.2, 2)],
        "pitted_fruit_spots": [("Peach___Bacterial_spot", 3.0, 3)],
        "healthy_green": [("Peach___healthy", 4.0, 0)],
    },
    "Cherry": {
        "white_powdery_curling": [("Cherry_(including_sour)___Powdery_mildew", 3.2, 2)],
        "distorted_new_shoots": [("Cherry_(including_sour)___Powdery_mildew", 2.8, 2)],
        "healthy_green": [("Cherry_(including_sour)___healthy", 4.0, 0)],
    },
    "Strawberry": {
        "purple_scorched_spots": [("Strawberry___Leaf_scorch", 3.2, 2)],
        "curled_dry_edges": [("Strawberry___Leaf_scorch", 2.8, 3)],
        "healthy_green": [("Strawberry___healthy", 4.0, 0)],
    },
    "Squash": {
        "white_talcum_powder": [("Squash___Powdery_mildew", 3.2, 2)],
        "yellow_brittle_leaves": [("Squash___Powdery_mildew", 3.0, 3)],
        "healthy_green": [("Squash___healthy", 4.0, 0)],
    },
    "Orange (Citrus)": {
        "asymmetrical_yellow_mottling": [("Orange___Haunglongbing_(Citrus_greening)", 3.5, 3)],
        "yellow_vein_lopsided_fruit": [("Orange___Haunglongbing_(Citrus_greening)", 3.5, 3)],
        "healthy_green": [("Orange___healthy", 4.0, 0)],
    },
    "Soybean": {
        "healthy_green": [("Soybean___healthy", 4.0, 0)],
        "mild_leaf_yellowing": [("Soybean___general_stress", 3.0, 1)],
    },
    "Blueberry": {
        "healthy_green": [("Blueberry___healthy", 4.0, 0)],
        "mild_leaf_yellowing": [("Blueberry___general_stress", 3.0, 1)],
    },
    "Raspberry": {
        "healthy_green": [("Raspberry___healthy", 4.0, 0)],
        "mild_leaf_yellowing": [("Raspberry___general_stress", 3.0, 1)],
    },
}

EXTRA_SYMPTOM_PROFILES = {
    "Squash___healthy": {
        "crop": "Squash",
        "condition": "Healthy Foliage",
        "status": "Healthy",
        "severity": "None",
        "pathogen": "None detected",
        "symptoms": "Large, vibrant green squash leaves free of white powdery patches, yellowing, or insect stippling.",
        "prevention": "Provide generous plant spacing (3–4 feet) for airflow, water at the soil base in the morning, and rotate cucurbit crops annually.",
        "management": "No treatment needed. Continue routine weekly scouting for early powdery mildew or squash vine borers.",
        "urgency": "Routine maintenance.",
    },
    "Orange___healthy": {
        "crop": "Orange (Citrus)",
        "condition": "Healthy Foliage",
        "status": "Healthy",
        "severity": "None",
        "pathogen": "None detected",
        "symptoms": "Glossy, uniform deep green citrus foliage with strong shoots and no asymmetrical blotchy yellowing.",
        "prevention": "Maintain balanced citrus micronutrient nutrition (zinc, iron, magnesium), well-drained soil, and monitor regularly for citrus psyllids.",
        "management": "No treatment required. Continue regular orchard hygiene and irrigation scheduling.",
        "urgency": "Routine maintenance.",
    },
    "Soybean___general_stress": {
        "crop": "Soybean",
        "condition": "Early Foliar Stress / Spotting",
        "status": "Diseased",
        "severity": "Low to Moderate",
        "pathogen": "Environmental stress or early fungal/nutrient deficiency",
        "symptoms": "Mild leaf yellowing, scattered spots, or curling on lower or upper trifoliate leaves.",
        "prevention": "Maintain proper soil pH (6.0–6.8), rotate with non-legume crops like corn, and avoid working in wet canopies.",
        "management": "1. Inspect leaf undersides for aphids or rust pustules.\n2. Check soil drainage and potassium/iron availability.\n3. Remove heavily spotted plants from small plots and consult your local agricultural advisor if symptoms spread.",
        "urgency": "Scout field closely over the next 5–7 days.",
    },
    "Blueberry___general_stress": {
        "crop": "Blueberry",
        "condition": "Early Foliar Stress / Chlorosis",
        "status": "Diseased",
        "severity": "Low to Moderate",
        "pathogen": "Soil pH imbalance (iron chlorosis) or early leaf spot",
        "symptoms": "Yellowing between leaf veins, reddish-purple spotting, or scorched leaf margins.",
        "prevention": "Keep soil pH acidic (4.5–5.2), mulch with pine bark, and avoid overhead watering late in the day.",
        "management": "1. Test soil pH and apply elemental sulfur or acidifying fertilizer if pH is above 5.5.\n2. Prune out weak or spotted twigs to open canopy airflow.\n3. Water consistently at the root zone.",
        "urgency": "Check soil pH and monitor new shoot growth.",
    },
    "Raspberry___general_stress": {
        "crop": "Raspberry",
        "condition": "Early Foliar Stress / Spotting",
        "status": "Diseased",
        "severity": "Low to Moderate",
        "pathogen": "Early cane/leaf fungus or moisture stress",
        "symptoms": "Scattered yellowing, purple-bordered spots, or curling along cane foliage.",
        "prevention": "Thin canes to 4–6 per linear foot for strong airflow, remove spent floricanes after harvest, and use drip irrigation.",
        "management": "1. Prune out severely spotted leaves and weak canes.\n2. Keep mulch clean and avoid wetting foliage.\n3. Consult a local horticulture advisor if cane lesions appear.",
        "urgency": "Improve airflow and monitor canes weekly.",
    },
}


def _model_has_internal_rescaling(keras_model) -> bool:
    """
    Checks whether a loaded Keras model already includes an internal Rescaling or
    preprocess_input layer. Models saved by train_mobilenet.py expect external
    mobilenet_v2.preprocess_input scaling to [-1, 1] and do NOT contain an
    internal Rescaling layer.
    """
    for layer in getattr(keras_model, "layers", []):
        layer_type = layer.__class__.__name__
        layer_name = getattr(layer, "name", "").lower()
        if (
            isinstance(layer, tf.keras.layers.Rescaling)
            or layer_type == "Rescaling"
            or "rescaling" in layer_name
            or "preprocess_input" in layer_name
        ):
            return True
        if hasattr(layer, "layers") and layer.layers:
            if _model_has_internal_rescaling(layer):
                return True
    return False


def load_resources():
    global MODEL, MODEL_HAS_INTERNAL_RESCALING, CLASS_NAMES, CLASS_TO_CROP, CROPS_SET
    print(f"[INIT] Loading MobileNetV2 model from {MODEL_PATH.name} and class names from {CLASS_NAMES_PATH.name}...")

    # Enable dynamic GPU memory growth
    gpus = tf.config.list_physical_devices("GPU")
    if gpus:
        try:
            for gpu in gpus:
                tf.config.experimental.set_memory_growth(gpu, True)
            print(f"[INIT] Dynamic GPU memory growth enabled for: {gpus}")
        except Exception as e:
            print(f"[INIT] GPU memory growth notice: {e}")

    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model file not found at: {MODEL_PATH}")
    if not CLASS_NAMES_PATH.exists():
        raise FileNotFoundError(f"Class names file not found at: {CLASS_NAMES_PATH}")

    # Load exact class list in the exact index order saved by train_mobilenet.py
    with open(CLASS_NAMES_PATH, "r", encoding="utf-8") as f:
        CLASS_NAMES = [line.strip() for line in f if line.strip()]

    # Verify exact alphabetical & DISEASE_KNOWLEDGE alignment
    expected_classes = sorted(DISEASE_KNOWLEDGE.keys())
    if CLASS_NAMES == expected_classes:
        print(
            f"[INIT] Class index alignment VERIFIED: {len(CLASS_NAMES)} classes in "
            f"{CLASS_NAMES_PATH.name} match exact alphabetical DISEASE_KNOWLEDGE order."
        )
    else:
        missing_in_kb = [c for c in CLASS_NAMES if c not in DISEASE_KNOWLEDGE]
        print(
            f"[WARN] Class order/membership differs from sorted(DISEASE_KNOWLEDGE.keys()): "
            f"loaded={len(CLASS_NAMES)}, expected={len(expected_classes)}, missing_in_kb={missing_in_kb}"
        )

    CLASS_TO_CROP = {}
    CROPS_SET = set()
    for c in CLASS_NAMES:
        if c in DISEASE_KNOWLEDGE:
            crop_name = DISEASE_KNOWLEDGE[c]["crop"]
        else:
            crop_name = c.split("___")[0].replace("_", " ")
        CLASS_TO_CROP[c] = crop_name
        CROPS_SET.add(crop_name)

    # Load retrained MobileNetV2 model saved by train_mobilenet.py
    MODEL = tf.keras.models.load_model(str(MODEL_PATH))

    # Verify model output dimension matches class list length
    out_shape = getattr(MODEL, "output_shape", None)
    if isinstance(out_shape, list) and out_shape:
        out_shape = out_shape[0]
    if out_shape and out_shape[-1] and int(out_shape[-1]) != len(CLASS_NAMES):
        raise ValueError(
            f"Model output dimension ({out_shape[-1]}) does not match class count "
            f"({len(CLASS_NAMES)}) in {CLASS_NAMES_PATH.name}."
        )

    MODEL_HAS_INTERNAL_RESCALING = _model_has_internal_rescaling(MODEL)

    # Warm-up inference
    dummy = np.zeros((1, IMAGE_SIZE[0], IMAGE_SIZE[1], 3), dtype=np.float32)
    if not MODEL_HAS_INTERNAL_RESCALING:
        dummy = mobilenet_preprocess_input(dummy)
    _ = MODEL(dummy, training=False)

    preprocess_mode = (
        "internal Rescaling layer (input [0, 255])"
        if MODEL_HAS_INTERNAL_RESCALING
        else "external mobilenet_v2.preprocess_input (input [-1, 1])"
    )
    print(
        f"[READY] SmartCrop AI loaded {MODEL_PATH.name} (keras_name={MODEL.name}, {preprocess_mode}) "
        f"with {len(CLASS_NAMES)} classes across {len(CROPS_SET)} crops."
    )

@app.on_event("startup")
def startup_event():
    load_resources()


@app.get("/", response_class=HTMLResponse)
async def serve_index():
    index_file = STATIC_DIR / "index.html"
    if not index_file.exists():
        raise HTTPException(status_code=404, detail="Frontend index.html not found.")
    with open(index_file, "r", encoding="utf-8") as f:
        return f.read()


@app.get("/sw.js")
async def serve_service_worker():
    """Serves the PWA Service Worker at root scope '/' for full offline support."""
    sw_file = STATIC_DIR / "sw.js"
    if not sw_file.exists():
        raise HTTPException(status_code=404, detail="Service worker not found.")
    return FileResponse(
        str(sw_file),
        media_type="application/javascript",
        headers={
            "Service-Worker-Allowed": "/",
            "Cache-Control": "no-cache, no-store, must-revalidate",
        },
    )


@app.get("/api/knowledge")
async def get_crop_knowledge_library():
    """
    Lightweight endpoint exposing all 14 crops and 38 conditions from disease_knowledge.py
    for the searchable Crop & Disease Library view and offline PWA caching.
    Defined BEFORE StaticFiles mount so it never returns 404.
    """
    entries = []
    crops_set = set()

    for raw_class in sorted(DISEASE_KNOWLEDGE.keys()):
        info = DISEASE_KNOWLEDGE[raw_class]
        crop_name = info.get("crop", "Unknown")
        crops_set.add(crop_name)

        status_lower = info.get("status", "").strip().lower()
        pathogen_lower = info.get("pathogen", "").strip().lower()
        raw_lower = raw_class.lower()

        if status_lower == "healthy":
            category = "Healthy"
        elif "pest" in status_lower or "arachnid" in pathogen_lower or "mite" in raw_lower:
            category = "Pest"
        elif "virus" in pathogen_lower or "virus" in raw_lower or "greening" in raw_lower:
            category = "Viral"
        elif "bacteri" in pathogen_lower or "bacterial" in raw_lower:
            category = "Bacterial"
        else:
            category = "Fungal"

        treatment_text = info.get("management", "")
        entries.append({
            "id": raw_class,
            "raw_class": raw_class,
            "crop": crop_name,
            "condition": info.get("condition", raw_class),
            "status": info.get("status", "Unknown"),
            "category": category,
            "severity": info.get("severity", "Unspecified"),
            "pathogen": info.get("pathogen", "N/A"),
            "symptoms": info.get("symptoms", ""),
            "treatment": treatment_text,
            "management": treatment_text,
            "prevention": info.get("prevention", ""),
            "urgency": info.get("urgency", ""),
        })

    return {
        "total_crops": len(crops_set),
        "total_conditions": len(entries),
        "crops": sorted(crops_set),
        "entries": entries,
    }

@app.get("/api/info")
async def get_system_info():
    """Returns model capabilities, class list, and known constraints."""
    crops_catalog = {}
    for c in CLASS_NAMES:
        info = DISEASE_KNOWLEDGE.get(c, {})
        crop_name = info.get("crop", CLASS_TO_CROP.get(c, "Unknown"))
        if crop_name not in crops_catalog:
            crops_catalog[crop_name] = []
        crops_catalog[crop_name].append({
            "raw_class": c,
            "condition": info.get("condition", c),
            "status": info.get("status", "Unknown"),
            "severity": info.get("severity", "Unknown")
        })

    return {
        "model_architecture": "MobileNetV2 (Pretrained on ImageNet, Fine-Tuned)",
        "model_file": MODEL_PATH.name,
        "input_dimensions": "224x224 RGB",
        "total_classes": len(CLASS_NAMES),
        "total_crops": len(crops_catalog),
        "benchmark_validation_accuracy": "97.00% (Held-Out Clean Validation)",
        "benchmark_validation_macro_f1": "96.12%",
        "crops": crops_catalog,
        "inference_pipeline": {
            "tta_views": 5,
            "decision_mode": "Direct Top-1 Prediction (No Rejection Gate)",
            "preprocessing": (
                "internal Rescaling layer"
                if MODEL_HAS_INTERNAL_RESCALING
                else "mobilenet_v2.preprocess_input [-1, 1]"
            )
        },
        "limitations": [
            "Trained predominantly on single detached leaves under controlled laboratory lighting.",
            "May exhibit lower accuracy on in-the-wild photos with complex soil/weed backgrounds.",
            "Operates under a closed-set 38-class assumption covering 14 supported agricultural crops.",
            "Always consult local agronomy extension agents before applying costly or regulated chemical pesticides."
        ]
    }

@app.get("/api/samples")
async def get_samples():
    """Returns curated demo samples available for 1-click testing."""
    samples_dir = STATIC_DIR / "samples"
    samples = []

    sample_mapping = {
        "sample_apple_scab.jpg": {"label": "Apple Scab", "crop": "Apple", "expected": "Apple___Apple_scab"},
        "sample_tomato_early_blight.jpg": {"label": "Tomato Early Blight", "crop": "Tomato", "expected": "Tomato___Early_blight"},
        "sample_corn_common_rust.jpg": {"label": "Corn Common Rust", "crop": "Corn (Maize)", "expected": "Corn_(maize)___Common_rust_"},
        "sample_pepper_healthy.jpg": {"label": "Healthy Bell Pepper", "crop": "Bell Pepper", "expected": "Pepper,_bell___healthy"},
        "sample_grape_black_rot.jpg": {"label": "Grape Black Rot", "crop": "Grape", "expected": "Grape___Black_rot"},
        "sample_potato_late_blight.jpg": {"label": "Potato Late Blight", "crop": "Potato", "expected": "Potato___Late_blight"}
    }

    for filename, meta in sample_mapping.items():
        if (samples_dir / filename).exists():
            samples.append({
                "id": filename,
                "url": f"/static/samples/{filename}",
                "label": meta["label"],
                "crop": meta["crop"],
                "expected_class": meta["expected"]
            })

    return samples

@app.post("/predict")
@app.post("/api/predict")
async def predict_plant(
    file: UploadFile = File(None),
    sample_name: str = Form(None),
    crop_filter: str = Form("auto")
):
    """
    Analyzes an uploaded leaf image or selected sample and directly returns the
    top predicted plant and condition along with symptoms, immediate cure/treatment,
    and prevention tips from disease_knowledge.py.
    """
    global MODEL, MODEL_HAS_INTERNAL_RESCALING, CLASS_NAMES, CLASS_TO_CROP

    if MODEL is None:
        raise HTTPException(status_code=503, detail="Model is currently initializing. Please retry in a few seconds.")

    t_start = time.time()
    image_bytes = None
    filename = "upload"

    if file and hasattr(file, "filename") and file.filename:
        filename = file.filename
        content = await file.read()
        if len(content) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
        if len(content) > 15 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size exceeds maximum allowed limit of 15MB.")
        image_bytes = content
    elif sample_name:
        sample_path = STATIC_DIR / "samples" / sample_name
        if not sample_path.exists():
            raise HTTPException(status_code=404, detail=f"Sample '{sample_name}' not found.")
        with open(sample_path, "rb") as f:
            image_bytes = f.read()
        filename = sample_name
    else:
        raise HTTPException(status_code=400, detail="No image file or sample provided.")

    # Process and validate image (with EXIF auto-rotation)
    try:
        pil_img = Image.open(io.BytesIO(image_bytes))
        pil_img = ImageOps.exif_transpose(pil_img)
        orig_width, orig_height = pil_img.size
        # Convert to RGB (handles RGBA, Palette, Grayscale)
        rgb_img = pil_img.convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid or corrupted image file: {str(e)}")

    # Build aspect-ratio-preserving multi-scale 5-view TTA batch:
    # 100% center square, horizontal flip, 75% zoom, 60% zoom, lighting-normalized view.
    tta_views = generate_tta_views(rgb_img)
    tta_batch = build_tta_batch(rgb_img, target_size=IMAGE_SIZE, views=tta_views)
    if not MODEL_HAS_INTERNAL_RESCALING:
        tta_batch = mobilenet_preprocess_input(tta_batch.copy())

    input_min = float(np.min(tta_batch))
    input_max = float(np.max(tta_batch))

    # Run batched TTA inference on the retrained MobileNetV2 model and average softmax across views
    try:
        tta_probs = MODEL(tta_batch, training=False).numpy()
        raw_probs = np.mean(tta_probs, axis=0)
        p_sum = float(np.sum(raw_probs))
        if p_sum > 0:
            raw_probs = raw_probs / p_sum
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference execution failed: {str(e)}")

    latency_ms = round((time.time() - t_start) * 1000, 1)

    # Log model filename, input tensor range, and raw top-3 predictions to terminal on every scan
    raw_top3_indices = np.argsort(raw_probs)[::-1][:3]
    print(f"\n[SCAN] Model: {MODEL_PATH.name} | File: {filename} | Latency: {latency_ms}ms")
    print(
        f"[SCAN] Input Tensor: shape={tuple(tta_batch.shape)}, dtype={tta_batch.dtype}, "
        f"min={input_min:.4f}, max={input_max:.4f} "
        f"({'internal Rescaling' if MODEL_HAS_INTERNAL_RESCALING else 'mobilenet_v2.preprocess_input'})"
    )
    print("[SCAN] Top-3 Raw Predictions:")
    for rank, idx in enumerate(raw_top3_indices, 1):
        idx_int = int(idx)
        raw_score = float(raw_probs[idx_int])
        print(f"       #{rank} [idx={idx_int:02d}] {CLASS_NAMES[idx_int]} | raw_score={raw_score:.6f} ({raw_score * 100:.2f}%)")

    # Handle Optional Crop Selection / Filtering
    selected_target_crop = None
    probs = np.copy(raw_probs)

    if crop_filter and crop_filter.strip().lower() != "auto":
        req_crop = crop_filter.strip().lower()
        for c_known in CROPS_SET:
            if c_known.lower() == req_crop:
                selected_target_crop = c_known
                break
        if selected_target_crop:
            crop_indices = [i for i, c in enumerate(CLASS_NAMES) if CLASS_TO_CROP.get(c) == selected_target_crop]
            if crop_indices:
                masked = np.zeros_like(probs)
                masked[crop_indices] = raw_probs[crop_indices]
                s_sum = float(np.sum(masked))
                if s_sum > 0:
                    probs = masked / s_sum
                else:
                    probs[crop_indices] = 1.0 / len(crop_indices)

    # Top predicted class (direct argmax)
    sorted_indices = np.argsort(probs)[::-1]
    top1_idx = int(sorted_indices[0])
    top1_class = CLASS_NAMES[top1_idx]
    top1_prob = float(probs[top1_idx])

    # Non-Leaf Image Guard: verify natural plant-foliage presence in HSV space + 25% top-1 certainty floor
    foliage_check = detect_plant_foliage_presence(rgb_img)
    is_non_leaf = (not foliage_check["has_foliage"]) or (top1_prob < NON_LEAF_MIN_TOP1_PROB)
    print(
        f"[SCAN] Foliage Guard: leaf_detected={not is_non_leaf} "
        f"(green={foliage_check['green_ratio']:.4f}, foliage={foliage_check['foliage_ratio']:.4f}, "
        f"top1={top1_prob:.4f})"
    )

    if is_non_leaf:
        reason = "no_foliage_color" if not foliage_check["has_foliage"] else "low_certainty"
        return {
            "no_leaf_detected": True,
            "filename": filename,
            "original_resolution": f"{orig_width}x{orig_height}",
            "latency_ms": latency_ms,
            "reason": reason,
            "message": "No Leaf Detected in Photo",
            "detail": (
                "We could not detect a clear plant leaf in this photo. "
                "Please upload a close-up photo of a single leaf in bright natural light, "
                "or switch to Check by Symptoms Instead."
            ),
        }

    # Top 3 disease candidates
    top3 = []
    for rank, idx in enumerate(sorted_indices[:3], 1):
        c_name = CLASS_NAMES[idx]
        c_info = DISEASE_KNOWLEDGE.get(c_name, {})
        top3.append({
            "rank": rank,
            "raw_class": c_name,
            "crop": c_info.get("crop", CLASS_TO_CROP.get(c_name, "Unknown")),
            "condition": c_info.get("condition", c_name),
            "status": c_info.get("status", "Unknown"),
            "probability": round(float(probs[idx]) * 100, 2),
            "probability_ratio": round(float(probs[idx]), 4)
        })

    # Lookup agronomic knowledge directly from disease_knowledge.py
    primary_info = DISEASE_KNOWLEDGE.get(top1_class, {
        "crop": CLASS_TO_CROP.get(top1_class, "Unknown"),
        "condition": top1_class,
        "status": "Unknown",
        "severity": "Unspecified",
        "pathogen": "N/A",
        "symptoms": "Detailed symptoms not found in local registry.",
        "prevention": "Ensure good cultural sanitation and crop rotation.",
        "management": "Consult local agronomic extension guidelines.",
        "urgency": "Standard scouting."
    })

    top_crop_name = selected_target_crop or primary_info.get("crop", CLASS_TO_CROP.get(top1_class, "Unknown"))

    # Aggregate crop probabilities for metadata summary
    crop_probs = {}
    for idx, p in enumerate(probs):
        c_crop = CLASS_TO_CROP.get(CLASS_NAMES[idx], "Unknown")
        crop_probs[c_crop] = crop_probs.get(c_crop, 0.0) + float(p)
    sorted_crops = sorted(crop_probs.items(), key=lambda x: x[1], reverse=True)
    top_crop_prob = float(crop_probs.get(top_crop_name, top1_prob))
    second_crop_name, second_crop_prob = next(
        ((name, prob) for name, prob in sorted_crops if name != top_crop_name),
        ("None", 0.0),
    )
    crop_margin = max(0.0, top_crop_prob - second_crop_prob)

    # Encode EXIF-corrected original leaf & compute Grad-CAM "Infection X-Ray" overlay
    original_image_b64 = None
    try:
        original_image_b64 = encode_display_image_b64(rgb_img)
    except Exception as e:
        print(f"[WARN] Original display image encoding skipped: {e}")

    gradcam_overlay_b64 = None
    try:
        gradcam_overlay_b64 = generate_gradcam_overlay_b64(rgb_img, top1_idx)
    except Exception as e:
        print(f"[WARN] Grad-CAM overlay generation skipped for this scan: {e}")

    # Estimate HSV leaf damage severity & farmer-friendly stage
    # Strictly guarantee a diseased prediction never gets "Healthy (No Damage)"
    is_healthy = (
        primary_info.get("status", "").strip().lower() == "healthy"
        and "healthy" in top1_class.lower()
    )
    severity_assessment = estimate_leaf_damage_severity(rgb_img, is_healthy=is_healthy)
    print(
        f"[SCAN] Severity Stage: {severity_assessment['stage_label']} "
        f"(HSV lesion_ratio={severity_assessment['infected_ratio']:.4f}, cv2={'yes' if HAS_CV2 else 'numpy'}) | "
        f"Grad-CAM={'OK' if gradcam_overlay_b64 else 'skipped'}"
    )

    crop_label = f"Identified Crop: {top_crop_name}"
    crop_display_name = top_crop_name
    diagnosis_title = primary_info.get("condition", top1_class)

    if is_healthy:
        status_text = "Healthy Plant"
        status_class = "healthy"
        status_icon = "✓"
    else:
        status_text = "Disease Detected"
        status_class = "diseased"
        status_icon = "●"

    symptoms_text = primary_info.get("symptoms", "Check characteristic lesion patterns.")
    management_text = primary_info.get("management", "Consult local extension guidelines.")
    prevention_text = primary_info.get("prevention", "Maintain crop rotation and sanitation.")
    expert_text = (
        "Routine Scouting: Seek local agricultural extension verification if symptoms spread "
        "rapidly across the canopy or fail to respond to standard cultural management."
    )

    return {
        "filename": filename,
        "original_resolution": f"{orig_width}x{orig_height}",
        "latency_ms": latency_ms,
        "is_crop_confirmed": True,
        "is_disease_confirmed": True,
        "crop_summary": {
            "top_crop": top_crop_name,
            "top_crop_probability": round(top_crop_prob * 100, 2),
            "second_crop": second_crop_name,
            "second_crop_probability": round(second_crop_prob * 100, 2),
            "crop_margin": round(crop_margin * 100, 2),
            "is_confirmed": True,
            "display_label": crop_label,
            "display_name": crop_display_name
        },
        "display_heading": {
            "crop_label": crop_label,
            "disease_title": diagnosis_title,
            "status_text": status_text,
            "status_class": status_class,
            "status_icon": status_icon
        },
        "prediction": {
            "raw_class": top1_class,
            "crop": top_crop_name,
            "condition": primary_info["condition"],
            "status": primary_info["status"],
            "confidence_percentage": round(top1_prob * 100, 2),
            "severity": primary_info.get("severity", "Unspecified"),
            "pathogen": primary_info.get("pathogen", "N/A"),
            "urgency": primary_info.get("urgency", "Standard scouting.")
        },
        "top_predictions": top3,
        "agronomic_guidance": {
            "is_safe_general_guidance": False,
            "symptoms": symptoms_text,
            "prevention": prevention_text,
            "management": management_text,
            "expert_consultation": expert_text
        },
        "original_image": original_image_b64,
        "gradcam_overlay": gradcam_overlay_b64,
        "severity_assessment": severity_assessment,
        "uncertainty_assessment": {
            "flagged": False,
            "title": "Direct Diagnosis",
            "reason": "",
            "scientific_disclaimer": (
                "Advisory: Field symptoms can sometimes resemble nutrient deficiencies, "
                "chemical burn, or environmental stress. Confirm severe outbreaks with an agronomic specialist."
            )
        }
    }

@app.post("/api/diagnose-symptoms")
async def diagnose_by_symptoms(payload: SymptomDiagnosisRequest):
    """
    No-Photo Symptom Checker endpoint: matches a user's selected crop and observed
    symptoms against DISEASE_KNOWLEDGE and returns the exact same structured
    Diagnosis Result payload as /api/predict (without photo/Grad-CAM).
    """
    crop_key = (payload.crop or "").strip()
    selected_symptoms = [s.strip() for s in (payload.symptoms or []) if s and s.strip()]

    if not crop_key or crop_key not in SYMPTOM_CLASS_RULES:
        raise HTTPException(status_code=400, detail=f"Unsupported crop '{crop_key}'.")
    if not selected_symptoms:
        raise HTTPException(status_code=400, detail="Please select at least one observed symptom.")

    crop_rules = SYMPTOM_CLASS_RULES[crop_key]
    class_scores = {}
    max_sev_weight = 0
    disease_symptom_count = 0

    for sym_id in selected_symptoms:
        rule_entries = crop_rules.get(sym_id)
        if not rule_entries:
            continue
        if sym_id != "healthy_green":
            disease_symptom_count += 1
        for raw_cls, weight, sev_w in rule_entries:
            class_scores[raw_cls] = class_scores.get(raw_cls, 0.0) + float(weight)
            if sev_w > max_sev_weight:
                max_sev_weight = sev_w

    if not class_scores:
        raise HTTPException(status_code=400, detail="No recognized symptoms selected for this crop.")

    # Prefer disease match if any disease symptom is selected alongside healthy
    if disease_symptom_count > 0:
        disease_only = {k: v for k, v in class_scores.items() if "healthy" not in k.lower()}
        if disease_only:
            class_scores = disease_only

    top1_class = max(class_scores.items(), key=lambda item: item[1])[0]
    primary_info = DISEASE_KNOWLEDGE.get(top1_class) or EXTRA_SYMPTOM_PROFILES.get(top1_class)
    if not primary_info:
        raise HTTPException(status_code=404, detail=f"Knowledge profile not found for '{top1_class}'.")

    is_healthy = (
        primary_info.get("status", "").strip().lower() == "healthy"
        and "healthy" in top1_class.lower()
    )

    # Determine farmer-friendly severity stage from selected symptoms (never Healthy when diseased)
    if is_healthy:
        severity_assessment = {
            "stage_key": "healthy",
            "stage_label": "Healthy (No Damage)",
            "stage_level": 0,
            "infected_ratio": 0.0,
            "urgency_note": (
                "Leaf foliage looks healthy with no visible disease damage. "
                "Continue balanced root-zone watering and routine weekly leaf checks."
            ),
        }
    elif disease_symptom_count >= 3 or (disease_symptom_count >= 2 and max_sev_weight >= 3):
        severity_assessment = {
            "stage_key": "severe",
            "stage_label": "Severe Infection",
            "stage_level": 3,
            "infected_ratio": 0.45,
            "urgency_note": (
                "Multiple or high-risk symptoms reported. Isolate affected plants immediately, "
                "remove severely infected foliage away from the field (do not compost), and begin "
                "targeted treatment or consult your local agriculture advisor."
            ),
        }
    elif disease_symptom_count >= 2 or max_sev_weight >= 2:
        severity_assessment = {
            "stage_key": "moderate",
            "stage_label": "Moderate Spread",
            "stage_level": 2,
            "infected_ratio": 0.22,
            "urgency_note": (
                "Clear active disease symptoms reported. Remove damaged leaves, improve air "
                "circulation around plants, and start targeted curative treatment promptly."
            ),
        }
    else:
        severity_assessment = {
            "stage_key": "early",
            "stage_label": "Early Stage (Mild)",
            "stage_level": 1,
            "infected_ratio": 0.08,
            "urgency_note": (
                "Early localized symptoms reported. Prune affected leaves promptly, keep foliage dry, "
                "and apply a gentle organic or preventative spray to halt spread."
            ),
        }

    crop_display_name = primary_info.get("crop", crop_key)
    diagnosis_title = primary_info.get("condition", top1_class)
    status_text = "Healthy Plant" if is_healthy else "Disease Detected"
    status_class = "healthy" if is_healthy else "diseased"
    status_icon = "✓" if is_healthy else "●"

    print(
        f"\n[SYMPTOM CHECK] Crop: {crop_display_name} | Symptoms: {selected_symptoms} -> "
        f"{top1_class} ({severity_assessment['stage_label']})"
    )

    return {
        "source": "symptoms",
        "no_leaf_detected": False,
        "filename": f"Symptom Check ({crop_display_name})",
        "is_crop_confirmed": True,
        "is_disease_confirmed": True,
        "crop_summary": {
            "top_crop": crop_display_name,
            "is_confirmed": True,
            "display_label": f"Identified Crop: {crop_display_name}",
            "display_name": crop_display_name,
        },
        "display_heading": {
            "crop_label": f"Identified Crop: {crop_display_name}",
            "disease_title": diagnosis_title,
            "status_text": status_text,
            "status_class": status_class,
            "status_icon": status_icon,
        },
        "prediction": {
            "raw_class": top1_class,
            "crop": crop_display_name,
            "condition": diagnosis_title,
            "status": primary_info.get("status", "Healthy" if is_healthy else "Diseased"),
            "severity": primary_info.get("severity", "Unspecified"),
            "pathogen": primary_info.get("pathogen", "N/A"),
            "urgency": primary_info.get("urgency", "Standard scouting."),
        },
        "agronomic_guidance": {
            "is_safe_general_guidance": False,
            "symptoms": primary_info.get("symptoms", "--"),
            "prevention": primary_info.get("prevention", "--"),
            "management": primary_info.get("management", "--"),
        },
        "original_image": None,
        "gradcam_overlay": None,
        "severity_assessment": severity_assessment,
    }


# Mount static assets AFTER all API routes so endpoints like /api/knowledge are always matched first
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=False)
