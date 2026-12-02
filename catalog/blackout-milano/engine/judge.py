"""Blackout Milano — offline Judge / game engine (Milestone 1).

Pure Python state machine implementing the scoring rules from
specs/blackout-milano/GAME-DESIGN.md and the session/idempotency rules from
specs/blackout-milano/TECHNICAL-DESIGN.md. No Fabric dependency: this is the
"motore di gioco offline" required by Milestone 1 of
specs/blackout-milano/IMPLEMENTATION-BACKLOG.md, testable entirely with
pytest before any Fabric item exists.
"""
from __future__ import annotations

from typing import Dict, Optional, Set

from .decision_matrix import DECISION_MATRIX, ROUND_ORDER
from .model import DecisionResult, GameState, clamp
from .ranks import RankTier, compute_rank


class UnknownSessionError(KeyError):
    """Raised when a session_id has never been started."""


class UnknownRoundError(KeyError):
    """Raised when round_id is not part of the decision matrix."""


class UnknownOptionError(KeyError):
    """Raised when option_id is not one of the round's strategies."""


class OutOfOrderRoundError(ValueError):
    """Raised when a round is submitted before its predecessor is resolved.

    Blackout Milano always presents its five decisions in a fixed sequence
    (round_1..round_4, then boss); GAME-DESIGN.md's game loop describes one
    incident at a time, so the offline Judge enforces that order.
    """


class BlackoutMilanoJudge:
    """In-memory, per-process Judge. One instance can track many sessions.

    The Judge is the sole source of truth for round state, points, deltas,
    rank and final, per TECHNICAL-DESIGN.md ("Judge"): it does not depend on
    Slido, Activator, or pipeline completion, and never uses AI-generated
    output to compute scores.
    """

    def __init__(self) -> None:
        self._sessions: Dict[str, GameState] = {}

    def start_session(self, session_id: str, started_at: Optional[str] = None) -> GameState:
        """Create (or idempotently return) a session's initial state."""
        if session_id not in self._sessions:
            self._sessions[session_id] = GameState.new(session_id, started_at)
        return self._sessions[session_id]

    def get_state(self, session_id: str) -> GameState:
        state = self._sessions.get(session_id)
        if state is None:
            raise UnknownSessionError(session_id)
        return state

    def submit_decision(
        self,
        session_id: str,
        round_id: str,
        option_id: str,
        resolved_at: Optional[str] = None,
    ) -> DecisionResult:
        """Resolve a round's decision for a session.

        Idempotent: calling this twice with the same (session_id, round_id)
        returns the cached DecisionResult without reapplying points or
        deltas, per TECHNICAL-DESIGN.md ("Applicare due volte la stessa
        scelta non deve sommare due volte punti o delta").
        """
        state = self.get_state(session_id)

        if round_id not in DECISION_MATRIX:
            raise UnknownRoundError(round_id)

        cached = state.resolved_rounds.get(round_id)
        if cached is not None:
            return cached

        expected_round = self._next_round(state)
        if round_id != expected_round:
            raise OutOfOrderRoundError(f"Expected round '{expected_round}', got '{round_id}'.")

        round_def = DECISION_MATRIX[round_id]
        if option_id not in round_def["options"]:
            raise UnknownOptionError(option_id)

        option = round_def["options"][option_id]

        new_indicators = dict(state.indicators)
        for key, delta in option["deltas"].items():
            new_indicators[key] = clamp(new_indicators[key] + delta)

        result = DecisionResult(
            round_id=round_id,
            option_id=option_id,
            points=option["points"],
            deltas_applied=dict(option["deltas"]),
            narrative_time_delta_minutes=option["narrative_time_delta_minutes"],
            indicators_after=new_indicators,
            score_after=state.score + option["points"],
        )

        state.indicators = new_indicators
        state.score = result.score_after
        state.narrative_time_minutes += option["narrative_time_delta_minutes"]
        state.resolved_rounds[round_id] = result

        state.achievements.update(self._round_achievements(result))

        if state.is_completed:
            state.completed_at = resolved_at
            state.achievements.update(self._final_achievements(state))

        return result

    def rank(self, session_id: str) -> RankTier:
        """Current rank tier for the session's current score.

        Can be called mid-game (e.g. for a live scoreboard); once the Boss
        round is resolved, this is the session's authoritative final rank.
        """
        state = self.get_state(session_id)
        return compute_rank(state.score)

    @staticmethod
    def _next_round(state: GameState) -> Optional[str]:
        for round_id in ROUND_ORDER:
            if round_id not in state.resolved_rounds:
                return round_id
        return None

    @staticmethod
    def _round_achievements(result: DecisionResult) -> Set[str]:
        achievements: Set[str] = set()
        if result.round_id == "round_1":
            achievements.add("first-signal")
        if result.round_id == "round_2" and result.points == 100:
            achievements.add("data-skeptic")
        return achievements

    @staticmethod
    def _final_achievements(state: GameState) -> Set[str]:
        achievements: Set[str] = set()
        if state.indicators["grid_stability"] >= 75:
            achievements.add("cascade-breaker")
        if state.indicators["capacity_reserve"] >= 30:
            achievements.add("budget-keeper")
        if state.score >= 450:
            achievements.add("grid-guardian")
        return achievements
