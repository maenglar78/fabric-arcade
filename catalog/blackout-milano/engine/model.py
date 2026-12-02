"""Blackout Milano — offline state model (Milestone 1).

Pure Python dataclasses. No Fabric dependency.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, Optional

INDICATOR_NAMES = (
    "grid_stability",
    "critical_services",
    "data_integrity",
    "capacity_reserve",
    "public_trust",
    "emergency_budget",
)

# Initial values from specs/blackout-milano/GAME-DESIGN.md, "Indicatori di stato".
INITIAL_INDICATORS: Dict[str, int] = {
    "grid_stability": 62,
    "critical_services": 88,
    "data_integrity": 71,
    "capacity_reserve": 65,
    "public_trust": 76,
    "emergency_budget": 100,
}


def clamp(value: int) -> int:
    """Clamp an indicator to the 0-100 range required by GAME-DESIGN.md
    ("nessun indicatore esce da 0-100", Milestone 1 gate)."""
    return max(0, min(100, value))


@dataclass(frozen=True)
class DecisionResult:
    """Outcome of resolving a single round's decision.

    Immutable and cached per (session_id, round_id) by the Judge so that
    resolving the same round twice is idempotent (TECHNICAL-DESIGN.md,
    "Idempotenza").
    """

    round_id: str
    option_id: str
    points: int
    deltas_applied: Dict[str, int]
    narrative_time_delta_minutes: int
    indicators_after: Dict[str, int]
    score_after: int


@dataclass
class GameState:
    """Per-session mutable state. Matches the "Gestione sessione" minimal
    state list in TECHNICAL-DESIGN.md."""

    session_id: str
    indicators: Dict[str, int] = field(default_factory=lambda: dict(INITIAL_INDICATORS))
    score: int = 0
    narrative_time_minutes: int = 0
    resolved_rounds: Dict[str, DecisionResult] = field(default_factory=dict)
    achievements: set = field(default_factory=set)
    started_at: Optional[str] = None
    completed_at: Optional[str] = None

    @classmethod
    def new(cls, session_id: str, started_at: Optional[str] = None) -> "GameState":
        return cls(session_id=session_id, started_at=started_at)

    @property
    def is_completed(self) -> bool:
        from .decision_matrix import ROUND_ORDER

        return len(self.resolved_rounds) == len(ROUND_ORDER)

    def snapshot(self) -> dict:
        """Plain-dict snapshot shaped after the `GameEvents` KQL table
        columns in TECHNICAL-DESIGN.md, for future reuse when this state is
        published as a Fabric event (Milestone 3)."""
        return {
            "SessionId": self.session_id,
            "Score": self.score,
            "GridStability": self.indicators["grid_stability"],
            "CriticalServices": self.indicators["critical_services"],
            "DataIntegrity": self.indicators["data_integrity"],
            "CapacityReserve": self.indicators["capacity_reserve"],
            "PublicTrust": self.indicators["public_trust"],
            "EmergencyBudget": self.indicators["emergency_budget"],
            "NarrativeTimeMinutes": self.narrative_time_minutes,
            "ResolvedRounds": list(self.resolved_rounds.keys()),
            "Achievements": sorted(self.achievements),
            "StartedAt": self.started_at,
            "CompletedAt": self.completed_at,
        }
