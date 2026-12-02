"""Blackout Milano — ranks, finals and achievements (Milestone 1).

Transcribed from specs/blackout-milano/GAME-DESIGN.md, sections "Ranghi",
"Finali" and "Achievement".
"""
from __future__ import annotations

from typing import List, NamedTuple


class RankTier(NamedTuple):
    min_score: int
    rank_name: str
    final_id: str
    final_title: str
    final_description: str


# Ordered lowest to highest; compute_rank() picks the highest tier the score
# qualifies for.
RANKS: List[RankTier] = [
    RankTier(
        200, "Digital Firefighter", "digital-firefighter", "Digital Firefighter",
        "Il blackout viene fermato attraverso recovery e interventi manuali. "
        "La città è salva, ma il post-mortem sarà lungo.",
    ),
    RankTier(
        250, "Emergency Operator", "emergency-operator", "Emergency Operator",
        "La crisi viene risolta, ma rimangono debito tecnico, costi elevati "
        "e alcuni servizi degradati.",
    ),
    RankTier(
        350, "Resilience Architect", "resilience-architect", "Resilience Architect",
        "La città viene salvata con un compromesso controllato su capacità, "
        "costo o tempi di ripristino.",
    ),
    RankTier(
        450, "Guardian of the Grid", "guardian-of-the-grid", "Guardian of the Grid",
        "Milano viene stabilizzata, i servizi essenziali restano operativi e la "
        "sequenza completa dell'incidente è disponibile per l'analisi.",
    ),
]


def compute_rank(score: int) -> RankTier:
    """Return the highest RankTier whose min_score the score satisfies.

    Raises ValueError if score is below the lowest documented threshold
    (200); this should be unreachable given the decision matrix minimums
    (see decision_matrix.MIN_SCORE).
    """
    applicable = [tier for tier in RANKS if score >= tier.min_score]
    if not applicable:
        raise ValueError(f"Score {score} is below the minimum documented rank threshold (200).")
    return max(applicable, key=lambda tier: tier.min_score)


ACHIEVEMENTS = {
    "first-signal": "Signal Acquired — Completare il primo round",
    "data-skeptic": "Trust, but Verify — Ottenere 100 nel round KQL (round 2)",
    "cascade-breaker": "Cascade Breaker — Grid Stability finale >= 75",
    "budget-keeper": "Capacity Keeper — Capacity Reserve finale >= 30",
    "grid-guardian": "Guardian of the Grid — Ottenere almeno 450 punti",
}
