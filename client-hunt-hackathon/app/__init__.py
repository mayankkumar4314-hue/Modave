"""Root package shim so `uvicorn app.main:app` works from the project root as well as inside `backend/`."""

import sys
from pathlib import Path

_BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
_BACKEND_APP_DIR = _BACKEND_DIR / "app"

if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

__path__ = [str(_BACKEND_APP_DIR)]
