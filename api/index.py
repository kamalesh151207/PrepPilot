import os
import sys
from pathlib import Path

# Ensure backend/ is importable when Vercel runs api/index.py from the repo root.
_ROOT_DIR = Path(__file__).resolve().parent.parent
_BACKEND_DIR = _ROOT_DIR / "backend"
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

os.environ.setdefault("VERCEL", "1")

from app.main import app  # noqa: E402,F401
