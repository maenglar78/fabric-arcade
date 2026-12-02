"""Blackout Milano — decision matrix (Milestone 1).

Points and indicator deltas are transcribed from the "Effetti" tables in
specs/blackout-milano/GAME-DESIGN.md, round by round, so game logic and
design documentation cannot silently drift apart.

NOTE on the Boss round ("Ninety Seconds"): GAME-DESIGN.md publishes points
for its three strategies but, unlike rounds 1-4, does not publish an
"Effetti" table. Documented assumption, in the same spirit as the open
"Assunzioni da confermare" list in specs/blackout-milano/README.md: the Boss
round affects score only, with zero indicator deltas, until narrative effects
are specified and confirmed. This keeps state fully deterministic without
inventing unverified narrative numbers.
"""
from __future__ import annotations

from typing import Dict, TypedDict


class RoundOption(TypedDict):
    points: int
    narrative_time_delta_minutes: int
    deltas: Dict[str, int]


class Round(TypedDict):
    name: str
    workload: str
    options: Dict[str, RoundOption]


ROUND_ORDER = ["round_1", "round_2", "round_3", "round_4", "boss"]

_ZERO_DELTAS: Dict[str, int] = {
    "grid_stability": 0,
    "critical_services": 0,
    "data_integrity": 0,
    "capacity_reserve": 0,
    "public_trust": 0,
    "emergency_budget": 0,
}

DECISION_MATRIX: Dict[str, Round] = {
    "round_1": {
        "name": "The Data Storm",
        "workload": "Eventstream, Eventhouse",
        "options": {
            "A": {
                "points": 70,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": 5, "critical_services": 0, "data_integrity": 8,
                    "capacity_reserve": -8, "public_trust": 0, "emergency_budget": -4,
                },
            },
            "B": {
                "points": 100,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": 2, "critical_services": 0, "data_integrity": 15,
                    "capacity_reserve": -18, "public_trust": 0, "emergency_budget": -8,
                },
            },
            "C": {
                "points": 40,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": 8, "critical_services": 0, "data_integrity": -12,
                    "capacity_reserve": 4, "public_trust": 0, "emergency_budget": 0,
                },
            },
        },
    },
    "round_2": {
        "name": "Phantom Blackout",
        "workload": "Eventhouse, KQL Queryset",
        "options": {
            "A": {
                "points": 40,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": 2, "critical_services": 0, "data_integrity": -8,
                    "capacity_reserve": 0, "public_trust": -6, "emergency_budget": 0,
                },
            },
            "B": {
                "points": 70,
                "narrative_time_delta_minutes": -1,
                "deltas": {
                    "grid_stability": 6, "critical_services": 0, "data_integrity": 4,
                    "capacity_reserve": 0, "public_trust": 2, "emergency_budget": 0,
                },
            },
            "C": {
                "points": 100,
                "narrative_time_delta_minutes": -2,
                "deltas": {
                    "grid_stability": 12, "critical_services": 0, "data_integrity": 10,
                    "capacity_reserve": 0, "public_trust": 6, "emergency_budget": 0,
                },
            },
        },
    },
    "round_3": {
        "name": "Recovery Under Pressure",
        "workload": "Data Factory (demonstrative, non-blocking)",
        "options": {
            "A": {
                "points": 100,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": 16, "critical_services": 8, "data_integrity": 0,
                    "capacity_reserve": 0, "public_trust": 4, "emergency_budget": -8,
                },
            },
            "B": {
                "points": 40,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": -8, "critical_services": 5, "data_integrity": 0,
                    "capacity_reserve": 0, "public_trust": 12, "emergency_budget": -18,
                },
            },
            "C": {
                "points": 70,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": 9, "critical_services": 15, "data_integrity": 0,
                    "capacity_reserve": 0, "public_trust": -5, "emergency_budget": -5,
                },
            },
        },
    },
    "round_4": {
        "name": "The Last Megawatts",
        "workload": "Lakehouse (precomputed, no live Spark session)",
        "options": {
            "A": {
                "points": 40,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": -6, "critical_services": 3, "data_integrity": 0,
                    "capacity_reserve": 0, "public_trust": 15, "emergency_budget": -4,
                },
            },
            "B": {
                "points": 70,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": 8, "critical_services": 18, "data_integrity": 0,
                    "capacity_reserve": 0, "public_trust": -4, "emergency_budget": -5,
                },
            },
            "C": {
                "points": 100,
                "narrative_time_delta_minutes": 0,
                "deltas": {
                    "grid_stability": 18, "critical_services": 8, "data_integrity": 0,
                    "capacity_reserve": 0, "public_trust": 3, "emergency_budget": -7,
                },
            },
        },
    },
    "boss": {
        "name": "Ninety Seconds",
        "workload": "Activator (demonstrative, non-blocking)",
        "options": {
            "A": {"points": 40, "narrative_time_delta_minutes": 0, "deltas": dict(_ZERO_DELTAS)},
            "B": {"points": 100, "narrative_time_delta_minutes": 0, "deltas": dict(_ZERO_DELTAS)},
            "C": {"points": 70, "narrative_time_delta_minutes": 0, "deltas": dict(_ZERO_DELTAS)},
        },
    },
}

# "5 decisioni x 100 = 500" — GAME-DESIGN.md, "Punteggio".
MAX_SCORE = len(ROUND_ORDER) * 100

# Lowest reachable total: worst-scoring option in every round (40 x 5 = 200),
# which matches the floor of the lowest rank tier ("Digital Firefighter",
# 200-249) in ranks.py — every path reaches a final.
MIN_SCORE = sum(
    min(option["points"] for option in DECISION_MATRIX[round_id]["options"].values())
    for round_id in ROUND_ORDER
)
