#!/usr/bin/env python3
"""
Launcher script for SmartCrop AI Web Application.
Cross-environment capable: seamlessly detects Windows or WSL host and runs
using the WSL Linux virtual environment (.venv).
"""
import os
import sys
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent

# 1. If running under Windows (e.g., Windows PowerShell / Command Prompt)
if sys.platform in ("win32", "cygwin"):
    print("=" * 65)
    print("  [SmartCrop AI] Windows host execution detected.")
    print("  [SmartCrop AI] Forwarding launch to Linux virtual environment inside WSL Ubuntu...")
    print("  Target: /home/aniketrana0045/smartcrop/.venv/bin/python")
    print("=" * 65 + "\n")
    wsl_cmd = [
        "wsl",
        "bash",
        "-c",
        "cd /home/aniketrana0045/smartcrop && .venv/bin/python run_app.py",
    ]
    try:
        proc = subprocess.run(wsl_cmd)
        sys.exit(proc.returncode)
    except KeyboardInterrupt:
        print("\nSmartCrop AI server stopped.")
        sys.exit(0)

# 2. If running under Linux, ensure we use the project's .venv interpreter
venv_python = ROOT / ".venv" / "bin" / "python"
if venv_python.exists() and Path(sys.executable).resolve() != venv_python.resolve():
    os.execv(str(venv_python), [str(venv_python)] + sys.argv)

# 3. Inside the correct .venv: import dependencies
try:
    import uvicorn
except ImportError:
    print("Installing required web dependencies into .venv...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "uvicorn", "fastapi", "python-multipart"])
    import uvicorn

if __name__ == "__main__":
    print("\n" + "=" * 65)
    print("  SmartCrop AI - Plant Disease Detection & Diagnostic System")
    print("=" * 65)
    print("  * Model: MobileNetV2 Color (ImageNet Pretrained, 38 Classes)")
    print("  * Environment: WSL Ubuntu Linux (.venv)")
    print("  * Status: Online and Ready")
    print("  * Local Web Interface: http://localhost:8000")
    print("=" * 65 + "\n")

    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=False)
