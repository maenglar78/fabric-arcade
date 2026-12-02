"""Blackout Milano — offline game engine package (Milestone 1).

Pure Python, zero Fabric dependency. Implements the decision matrix, state
model and Judge described in ../../../specs/blackout-milano/GAME-DESIGN.md
and TECHNICAL-DESIGN.md, so the scoring/state logic can be built and tested
before any Fabric item exists (see IMPLEMENTATION-BACKLOG.md, Milestone 1).
"""
from .content import ROUND_CONTENT
from .decision_matrix import DECISION_MATRIX, MAX_SCORE, MIN_SCORE, ROUND_ORDER
from .export_matrix import build_game_data, build_game_data_json
from .judge import (
    BlackoutMilanoJudge,
    OutOfOrderRoundError,
    UnknownOptionError,
    UnknownRoundError,
    UnknownSessionError,
)
from .model import INITIAL_INDICATORS, DecisionResult, GameState, clamp
from .ranks import ACHIEVEMENTS, RANKS, RankTier, compute_rank

__all__ = [
    "DECISION_MATRIX",
    "MAX_SCORE",
    "MIN_SCORE",
    "ROUND_ORDER",
    "ROUND_CONTENT",
    "build_game_data",
    "build_game_data_json",
    "BlackoutMilanoJudge",
    "OutOfOrderRoundError",
    "UnknownOptionError",
    "UnknownRoundError",
    "UnknownSessionError",
    "INITIAL_INDICATORS",
    "DecisionResult",
    "GameState",
    "clamp",
    "ACHIEVEMENTS",
    "RANKS",
    "RankTier",
    "compute_rank",
]
