"""Milestone 1 gate tests for Blackout Milano's offline engine.

Covers the T1 "Logica pura" checklist in
specs/blackout-milano/TEST-AND-RECOVERY-PLAN.md:
- punteggio, delta, idempotenza, ranghi, finali
- tutte le 243 combinazioni di scelte
- clamp degli indicatori tra 0 e 100

No Fabric dependency: this test suite runs entirely offline.
"""
import itertools
import sys
import uuid
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
ENGINE_DIR = ROOT / "catalog" / "blackout-milano"
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from engine import (  # noqa: E402
    DECISION_MATRIX,
    MAX_SCORE,
    MIN_SCORE,
    ROUND_ORDER,
    BlackoutMilanoJudge,
    INITIAL_INDICATORS,
    OutOfOrderRoundError,
    UnknownOptionError,
    UnknownRoundError,
    UnknownSessionError,
    compute_rank,
)

OPTIONS = ("A", "B", "C")


def new_session_id() -> str:
    return f"test-{uuid.uuid4()}"


def play_path(judge: BlackoutMilanoJudge, session_id: str, options_by_round: dict):
    judge.start_session(session_id)
    last_result = None
    for round_id in ROUND_ORDER:
        last_result = judge.submit_decision(session_id, round_id, options_by_round[round_id])
    return last_result


# ---------------------------------------------------------------------------
# Decision matrix integrity (matches GAME-DESIGN.md "Punteggio")
# ---------------------------------------------------------------------------

def test_decision_matrix_has_five_rounds_of_three_options():
    assert ROUND_ORDER == ["round_1", "round_2", "round_3", "round_4", "boss"]
    for round_id in ROUND_ORDER:
        assert set(DECISION_MATRIX[round_id]["options"].keys()) == set(OPTIONS)


def test_max_and_min_score_match_design_doc():
    # "5 decisioni x 100 = 500" and the lowest rank tier floor (200).
    assert MAX_SCORE == 500
    assert MIN_SCORE == 200


def test_fixed_best_answers_are_balanced_across_all_three_letters():
    best = "".join(
        max(DECISION_MATRIX[r]["options"], key=lambda o: DECISION_MATRIX[r]["options"][o]["points"])
        for r in ROUND_ORDER
    )
    assert best == "BCACB"
    assert set(best) == set(OPTIONS)
    assert max(best.count(option) for option in OPTIONS) <= 2
    for r in ROUND_ORDER:
        assert list(DECISION_MATRIX[r]["options"]) == list(OPTIONS)
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    play_path(judge, session_id, dict(zip(ROUND_ORDER, best)))
    assert judge.get_state(session_id).score == 500


def test_indicators_start_at_documented_values():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    state = judge.start_session(session_id)
    assert state.indicators == INITIAL_INDICATORS
    assert state.score == 0


# ---------------------------------------------------------------------------
# All 243 combinations (5 rounds x 3 options)
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("combo", list(itertools.product(OPTIONS, repeat=len(ROUND_ORDER))))
def test_all_243_combinations_reach_a_valid_final_state(combo):
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    options_by_round = dict(zip(ROUND_ORDER, combo))

    result = play_path(judge, session_id, options_by_round)
    state = judge.get_state(session_id)

    # Gate: ogni percorso raggiunge un finale.
    assert state.is_completed
    assert MIN_SCORE <= state.score <= MAX_SCORE
    tier = compute_rank(state.score)
    assert tier is not None

    # Gate: nessun indicatore esce da 0-100.
    for value in state.indicators.values():
        assert 0 <= value <= 100

    # The last resolved round's score_after must match the session total.
    assert result.score_after == state.score


def test_243_combinations_cover_full_score_and_rank_range():
    judge = BlackoutMilanoJudge()
    scores = set()
    ranks_seen = set()
    for combo in itertools.product(OPTIONS, repeat=len(ROUND_ORDER)):
        session_id = new_session_id()
        options_by_round = dict(zip(ROUND_ORDER, combo))
        play_path(judge, session_id, options_by_round)
        state = judge.get_state(session_id)
        scores.add(state.score)
        ranks_seen.add(compute_rank(state.score).rank_name)

    assert min(scores) == MIN_SCORE
    assert max(scores) == MAX_SCORE
    # All four documented ranks must be reachable across the 243 paths.
    assert ranks_seen == {
        "Digital Firefighter",
        "Emergency Operator",
        "Resilience Architect",
        "Guardian of the Grid",
    }


# ---------------------------------------------------------------------------
# Representative paths from TEST-AND-RECOVERY-PLAN.md ("Matrice dei percorsi")
# ---------------------------------------------------------------------------

def test_max_path_reaches_guardian_of_the_grid():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    best_option = {
        r: max(DECISION_MATRIX[r]["options"], key=lambda o: DECISION_MATRIX[r]["options"][o]["points"])
        for r in ROUND_ORDER
    }
    play_path(judge, session_id, best_option)
    state = judge.get_state(session_id)
    assert state.score == MAX_SCORE == 500
    assert compute_rank(state.score).rank_name == "Guardian of the Grid"
    assert "grid-guardian" in state.achievements


def test_min_path_reaches_digital_firefighter():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    worst_option = {
        r: min(DECISION_MATRIX[r]["options"], key=lambda o: DECISION_MATRIX[r]["options"][o]["points"])
        for r in ROUND_ORDER
    }
    play_path(judge, session_id, worst_option)
    state = judge.get_state(session_id)
    assert state.score == MIN_SCORE == 200
    assert compute_rank(state.score).rank_name == "Digital Firefighter"


def test_all_median_path_reaches_resilience_architect():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()

    def median_option(round_id):
        options = DECISION_MATRIX[round_id]["options"]
        ordered = sorted(options, key=lambda o: options[o]["points"])
        return ordered[1]

    median = {r: median_option(r) for r in ROUND_ORDER}
    play_path(judge, session_id, median)
    state = judge.get_state(session_id)
    assert state.score == 350
    assert compute_rank(state.score).rank_name == "Resilience Architect"


# ---------------------------------------------------------------------------
# Idempotency (TECHNICAL-DESIGN.md, "Idempotenza")
# ---------------------------------------------------------------------------

def test_resolving_same_round_twice_does_not_double_apply():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    judge.start_session(session_id)

    first = judge.submit_decision(session_id, "round_1", "B")
    second = judge.submit_decision(session_id, "round_1", "B")
    assert first == second

    state = judge.get_state(session_id)
    assert state.score == 100  # not 200
    assert state.indicators["data_integrity"] == INITIAL_INDICATORS["data_integrity"] + 15


def test_second_submission_ignores_a_different_option_id():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    judge.start_session(session_id)

    first = judge.submit_decision(session_id, "round_1", "B")
    # A second call with a different (even invalid-looking) option is still
    # treated as a resolved-round no-op, per "un secondo comando restituisce
    # lo stato già risolto".
    second = judge.submit_decision(session_id, "round_1", "C")
    assert first == second
    assert judge.get_state(session_id).score == 100


def test_start_session_is_idempotent():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    state1 = judge.start_session(session_id)
    judge.submit_decision(session_id, "round_1", "B")
    state2 = judge.start_session(session_id)
    assert state1 is state2
    assert state2.score == 100  # restarting did not reset progress


# ---------------------------------------------------------------------------
# Ordering and error handling
# ---------------------------------------------------------------------------

def test_out_of_order_round_is_rejected():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    judge.start_session(session_id)
    with pytest.raises(OutOfOrderRoundError):
        judge.submit_decision(session_id, "round_2", "A")


def test_unknown_session_raises():
    judge = BlackoutMilanoJudge()
    with pytest.raises(UnknownSessionError):
        judge.get_state("does-not-exist")
    with pytest.raises(UnknownSessionError):
        judge.submit_decision("does-not-exist", "round_1", "A")


def test_unknown_round_raises():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    judge.start_session(session_id)
    with pytest.raises(UnknownRoundError):
        judge.submit_decision(session_id, "round_99", "A")


def test_unknown_option_raises():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    judge.start_session(session_id)
    with pytest.raises(UnknownOptionError):
        judge.submit_decision(session_id, "round_1", "Z")


# ---------------------------------------------------------------------------
# Achievements (GAME-DESIGN.md, "Achievement")
# ---------------------------------------------------------------------------

def test_first_signal_achievement_after_round_1():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    judge.start_session(session_id)
    judge.submit_decision(session_id, "round_1", "A")
    assert "first-signal" in judge.get_state(session_id).achievements


def test_data_skeptic_achievement_requires_100_points_in_round_2():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    judge.start_session(session_id)
    judge.submit_decision(session_id, "round_1", "A")
    judge.submit_decision(session_id, "round_2", "C")  # round_2 option C = 100 pts
    assert "data-skeptic" in judge.get_state(session_id).achievements

    session_id_2 = new_session_id()
    judge.start_session(session_id_2)
    judge.submit_decision(session_id_2, "round_1", "A")
    judge.submit_decision(session_id_2, "round_2", "A")  # 40 pts, no achievement
    assert "data-skeptic" not in judge.get_state(session_id_2).achievements


def test_cascade_breaker_and_budget_keeper_evaluated_only_at_completion():
    judge = BlackoutMilanoJudge()
    session_id = new_session_id()
    judge.start_session(session_id)
    judge.submit_decision(session_id, "round_1", "A")
    # Achievements tied to final indicators must not appear before the game
    # is completed (they are evaluated once, at Boss resolution).
    assert "cascade-breaker" not in judge.get_state(session_id).achievements
    assert "budget-keeper" not in judge.get_state(session_id).achievements

    for round_id in ["round_2", "round_3", "round_4", "boss"]:
        best = max(
            DECISION_MATRIX[round_id]["options"],
            key=lambda o: DECISION_MATRIX[round_id]["options"][o]["points"],
        )
        judge.submit_decision(session_id, round_id, best)

    state = judge.get_state(session_id)
    assert state.is_completed
    if state.indicators["grid_stability"] >= 75:
        assert "cascade-breaker" in state.achievements
    if state.indicators["capacity_reserve"] >= 30:
        assert "budget-keeper" in state.achievements


# ---------------------------------------------------------------------------
# Ranks (GAME-DESIGN.md, "Ranghi")
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "score,expected_rank",
    [
        (200, "Digital Firefighter"),
        (249, "Digital Firefighter"),
        (250, "Emergency Operator"),
        (349, "Emergency Operator"),
        (350, "Resilience Architect"),
        (449, "Resilience Architect"),
        (450, "Guardian of the Grid"),
        (500, "Guardian of the Grid"),
    ],
)
def test_compute_rank_boundaries(score, expected_rank):
    assert compute_rank(score).rank_name == expected_rank


def test_compute_rank_below_minimum_raises():
    with pytest.raises(ValueError):
        compute_rank(199)


# ---------------------------------------------------------------------------
# Session isolation (TECHNICAL-DESIGN.md, "Gestione sessione")
# ---------------------------------------------------------------------------

def test_sessions_are_isolated():
    judge = BlackoutMilanoJudge()
    session_a = new_session_id()
    session_b = new_session_id()
    judge.start_session(session_a)
    judge.start_session(session_b)

    judge.submit_decision(session_a, "round_1", "B")

    state_a = judge.get_state(session_a)
    state_b = judge.get_state(session_b)
    assert state_a.score == 100
    assert state_b.score == 0
    assert "round_1" not in state_b.resolved_rounds
