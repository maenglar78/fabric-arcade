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
    data = build_game_data()
    product = json.loads(
        Path(__file__).with_name("product-content.json").read_text(encoding="utf-8")
    )
    if set(product["content"]) != set(data["content"]):
        raise ValueError("English product content must cover every round")
    if set(product["achievements"]) != set(data["achievements"]):
        raise ValueError("English product content must cover every achievement")
    if set(product["finalDescriptions"]) != {rank["finalId"] for rank in data["ranks"]}:
        raise ValueError("English product content must cover every final rank")
    for round_id, content in product["content"].items():
        if set(content["options"]) != set(data["content"][round_id]["options"]):
            raise ValueError(f"English product content must cover every option: {round_id}")
    data["content"] = product["content"]
    data["achievements"] = product["achievements"]
    for rank in data["ranks"]:
        rank["finalDescription"] = product["finalDescriptions"][rank["finalId"]]
    (generated / "game-data.json").write_text(
        json.dumps(data, ensure_ascii=False, sort_keys=True, indent=2) + "\n",
        encoding="utf-8",
    )
    (frontend / "public").mkdir(exist_ok=True)
    shutil.copyfile(
        GAME_DIR / "control-room" / "engine.js", frontend / "public" / "blackout-engine.js",
    )
    print("Synchronized game matrix, narrative and existing JavaScript Judge")


if __name__ == "__main__":
    sync_game()
