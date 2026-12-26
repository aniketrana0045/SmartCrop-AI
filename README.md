# 🌱 SmartCrop AI

An AI-powered plant disease detection system using Deep Learning, CNNs and MobileNetV2 transfer learning.

<img width="2559" height="1599" alt="image" src="https://github.com/user-attachments/assets/857025eb-514e-4893-be34-1ca85cfb495c" />


## Overview

SmartCrop AI helps identify plant diseases from leaf images and provides disease management recommendations. The project supports United Nations Sustainable Development Goal 2 (Zero Hunger).

## Features

- Plant disease detection using uploaded images
- Supports 14 crop species and 38 classification categories
- Disease prediction with confidence scores
- Disease management recommendations
- Sample leaf images for testing
- Multiple trained machine learning models
- Responsive web interface
- Multilingual support

## Technologies Used

- Python
- TensorFlow and Keras
- MobileNetV2
- Convolutional Neural Networks (CNN)
- FastAPI
- Uvicorn
- HTML, CSS and JavaScript

## Model Performance

| Model | Validation Accuracy |
|---|---:|
| Baseline CNN - Color | 82.59% |
| Baseline CNN - Grayscale | 64.06% |
| Baseline CNN - Segmented | 72.69% |
| MobileNetV2 - Color | 97.01% |
| MobileNetV2 - Grayscale | 94.61% |
| MobileNetV2 - Segmented | 96.64% |

These are previously recorded experimental results. Real-world prediction accuracy may differ from validation accuracy.

## Installation

Clone the repository:

```bash
git clone https://github.com/aniketrana0045/SmartCrop-AI.git
cd SmartCrop-AI
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```bash
.venv\Scripts\activate
```

Or on Linux/WSL:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the application:

```bash
python -m uvicorn app:app --host 0.0.0.0 --port 8000
```

Open the following address in your browser:

http://localhost:8000

## Dataset

The project uses the PlantVillage dataset.

Download:
https://github.com/spMohanty/PlantVillage-Dataset

The training dataset is not included in this repository due to its size.

Pre-trained models are included, so retraining is not required for inference.

## How It Works

1. The user uploads a plant leaf image.
2. The image is preprocessed.
3. The trained deep learning model analyzes the image.
4. The system predicts the plant disease category.
5. The website displays predictions and management recommendations.

## Limitations

- Predictions may be less accurate for real-world images with complex backgrounds.
- Confidence scores do not guarantee correct predictions.
- This application is an educational project and not a substitute for professional agricultural diagnosis.
- Dependency compatibility may vary across operating systems.

## Academic Project

- University: Bennett University
- Program: B.Tech Computer Science and Engineering
- Domain: Artificial Intelligence and Machine Learning
- SDG: Zero Hunger (SDG 2)

## Author

Aniket Rana

GitHub: https://github.com/aniketrana0045
