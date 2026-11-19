"""Refresh the app's assets from the existing authoritative game sources."""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

GAME_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME_DIR))

from engine.export_matrix import build_game_data  # noqa: E402


def sync_game() -> None:
    frontend = Path(__file__).resolve().parents[1] / "packages" / "frontend"
    generated = frontend / "src" / "generated"
    generated.mkdir(parents=True, exist_ok=True)
    (generated / "game-data.json").write_text(
        json.dumps(build_game_data(), ensure_ascii=False, sort_keys=True, indent=2) + "\n",
        encoding="utf-8",
    )
    (frontend / "public").mkdir(exist_ok=True)
    shutil.copyfile(
        GAME_DIR / "control-room" / "engine.js", frontend / "public" / "blackout-engine.js",
    )
    print("Synchronized game matrix, narrative and existing JavaScript Judge")


if __name__ == "__main__":
    sync_game()
