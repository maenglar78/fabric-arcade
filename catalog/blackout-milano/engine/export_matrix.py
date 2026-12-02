"""Blackout Milano — export the offline engine's data as JSON for the
browser-side Control Room (Milestone 2).

Single source of truth: decision_matrix.py, ranks.py and content.py. This
module only serializes; it must never redefine or duplicate a number that
already lives in those modules.
"""
from __future__ import annotations

import json
from typing import Any, Dict

from .content import ROUND_CONTENT
from .decision_matrix import DECISION_MATRIX, MAX_SCORE, MIN_SCORE, ROUND_ORDER
from .model import INITIAL_INDICATORS
from .ranks import ACHIEVEMENTS, RANKS


def build_game_data() -> Dict[str, Any]:
    """Return a JSON-serializable dict with everything the Control Room's
    JavaScript engine needs to mirror the Python Judge offline."""
    return {
        "roundOrder": list(ROUND_ORDER),
        "decisionMatrix": DECISION_MATRIX,
        "content": ROUND_CONTENT,
        "initialIndicators": dict(INITIAL_INDICATORS),
        "ranks": [
            {
                "minScore": tier.min_score,
                "rankName": tier.rank_name,
                "finalId": tier.final_id,
                "finalTitle": tier.final_title,
                "finalDescription": tier.final_description,
            }
            for tier in RANKS
        ],
        "achievements": dict(ACHIEVEMENTS),
        "maxScore": MAX_SCORE,
        "minScore": MIN_SCORE,
    }


def build_game_data_json(indent: int = 2) -> str:
    """Deterministic JSON serialization (sorted keys) so the generated
    Control Room HTML is diff-stable across regenerations."""
    return json.dumps(build_game_data(), indent=indent, ensure_ascii=False, sort_keys=True)
