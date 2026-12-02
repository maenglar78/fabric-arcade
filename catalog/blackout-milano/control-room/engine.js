/*
 * Blackout Milano — Control Room offline game engine (Milestone 2).
 *
 * Hand-written JavaScript mirror of catalog/blackout-milano/engine/judge.py.
 * It must stay behaviourally identical to the Python Judge: same scoring,
 * same clamping, same idempotency, same round ordering, same achievements.
 *
 * Cross-checked against the Python engine by
 * tests/test_blackout_milano_control_room.py (runs this file under Node and
 * compares every one of the 243 combinations against the Python results).
 *
 * No DOM access here on purpose: this file must run under Node (for testing)
 * and inside the sandboxed Fabric notebook iframe alike.
 */
(function (root, factory) {
    if (typeof module === "object" && module.exports) {
        module.exports = factory();
    } else {
        root.BlackoutMilano = factory();
    }
})(typeof self !== "undefined" ? self : this, function () {
    "use strict";

    function clamp(value) {
        return Math.max(0, Math.min(100, value));
    }

    function nowIso() {
        return new Date().toISOString();
    }

    /** Raised when a session_id has never been started. */
    class UnknownSessionError extends Error {}
    /** Raised when round_id is not part of the decision matrix. */
    class UnknownRoundError extends Error {}
    /** Raised when option_id is not one of the round's strategies. */
    class UnknownOptionError extends Error {}
    /** Raised when a round is submitted before its predecessor is resolved. */
    class OutOfOrderRoundError extends Error {}

    class BlackoutMilanoJudge {
        /**
         * @param {object} gameData - output of export_matrix.build_game_data()
         *   (roundOrder, decisionMatrix, initialIndicators, ranks, ...).
         */
        constructor(gameData) {
            this.roundOrder = gameData.roundOrder;
            this.matrix = gameData.decisionMatrix;
            this.initialIndicators = gameData.initialIndicators;
            this.ranks = gameData.ranks; // ascending by minScore
            this.sessions = new Map();
        }

        startSession(sessionId, startedAt) {
            if (!this.sessions.has(sessionId)) {
                this.sessions.set(sessionId, {
                    sessionId: sessionId,
                    indicators: Object.assign({}, this.initialIndicators),
                    score: 0,
                    narrativeTimeMinutes: 0,
                    resolvedRounds: {},
                    achievements: new Set(),
                    startedAt: startedAt || nowIso(),
                    completedAt: null,
                });
            }
            return this.sessions.get(sessionId);
        }

        getState(sessionId) {
            const state = this.sessions.get(sessionId);
            if (!state) {
                throw new UnknownSessionError(sessionId);
            }
            return state;
        }

        isCompleted(state) {
            return Object.keys(state.resolvedRounds).length === this.roundOrder.length;
        }

        _nextRound(state) {
            for (const roundId of this.roundOrder) {
                if (!state.resolvedRounds[roundId]) {
                    return roundId;
                }
            }
            return null;
        }

        /**
         * Resolve a round's decision for a session. Idempotent: calling this
         * twice with the same (sessionId, roundId) returns the cached result
         * without reapplying points or deltas.
         */
        submitDecision(sessionId, roundId, optionId, resolvedAt) {
            const state = this.getState(sessionId);

            if (!this.matrix[roundId]) {
                throw new UnknownRoundError(roundId);
            }

            const cached = state.resolvedRounds[roundId];
            if (cached) {
                return cached;
            }

            const expectedRound = this._nextRound(state);
            if (roundId !== expectedRound) {
                throw new OutOfOrderRoundError(
                    "Expected round '" + expectedRound + "', got '" + roundId + "'."
                );
            }

            const roundDef = this.matrix[roundId];
            const option = roundDef.options[optionId];
            if (!option) {
                throw new UnknownOptionError(optionId);
            }

            const newIndicators = Object.assign({}, state.indicators);
            for (const key of Object.keys(option.deltas)) {
                newIndicators[key] = clamp(newIndicators[key] + option.deltas[key]);
            }

            const result = {
                roundId: roundId,
                optionId: optionId,
                points: option.points,
                deltasApplied: Object.assign({}, option.deltas),
                narrativeTimeDeltaMinutes: option.narrative_time_delta_minutes,
                indicatorsAfter: newIndicators,
                scoreAfter: state.score + option.points,
            };

            state.indicators = newIndicators;
            state.score = result.scoreAfter;
            state.narrativeTimeMinutes += option.narrative_time_delta_minutes;
            state.resolvedRounds[roundId] = result;

            for (const achievementId of this._roundAchievements(result)) {
                state.achievements.add(achievementId);
            }

            if (this.isCompleted(state)) {
                state.completedAt = resolvedAt || nowIso();
                for (const achievementId of this._finalAchievements(state)) {
                    state.achievements.add(achievementId);
                }
            }

            return result;
        }

        rank(sessionId) {
            const state = this.getState(sessionId);
            return this.computeRank(state.score);
        }

        computeRank(score) {
            const applicable = this.ranks.filter((tier) => score >= tier.minScore);
            if (applicable.length === 0) {
                throw new Error("Score " + score + " is below the minimum documented rank threshold.");
            }
            return applicable.reduce((best, tier) => (tier.minScore > best.minScore ? tier : best));
        }

        _roundAchievements(result) {
            const achievements = [];
            if (result.roundId === "round_1") {
                achievements.push("first-signal");
            }
            if (result.roundId === "round_2" && result.points === 100) {
                achievements.push("data-skeptic");
            }
            return achievements;
        }

        _finalAchievements(state) {
            const achievements = [];
            if (state.indicators.grid_stability >= 75) {
                achievements.push("cascade-breaker");
            }
            if (state.indicators.capacity_reserve >= 30) {
                achievements.push("budget-keeper");
            }
            if (state.score >= 450) {
                achievements.push("grid-guardian");
            }
            return achievements;
        }
    }

    return {
        BlackoutMilanoJudge: BlackoutMilanoJudge,
        clamp: clamp,
        UnknownSessionError: UnknownSessionError,
        UnknownRoundError: UnknownRoundError,
        UnknownOptionError: UnknownOptionError,
        OutOfOrderRoundError: OutOfOrderRoundError,
    };
});
