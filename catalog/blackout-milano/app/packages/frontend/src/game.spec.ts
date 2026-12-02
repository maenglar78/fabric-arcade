import { describe, expect, it } from 'vitest';
import { gameData, options, PresenterSession, rounds } from './game';
import { lessons, summarizeCu } from './teaching';

describe('shared presenter session', () => {
  it('gates teaching and choices until the vote is resolved', () => {
    const game = new PresenterSession();
    expect(() => game.navigate('teaching')).toThrow('Make your decision');
    expect(() => game.navigate('capacity')).toThrow('Make your decision');
    expect(() => game.choose('B')).toThrow('Select Make a decision');
    expect(() => game.nextRound()).toThrow('Complete');
  });

  it('preserves session and score and never resumes through navigation', () => {
    const game = new PresenterSession();
    game.openPoll();
    game.choose('B');
    const id = game.id;
    const remaining = game.remainingMs;
    game.navigate('teaching');
    game.tick(Date.now() + 30_000);
    game.navigate('capacity');
    game.navigate('control');
    expect(game.id).toBe(id);
    expect(game.remainingMs).toBe(remaining);
    expect(game.running).toBe(false);
    expect(game.state.score).toBe(100);
    game.choose('C');
    expect(game.state.score).toBe(100);
    expect(game.result?.optionId).toBe('B');
  });

  it('uses elapsed time, clamps expiry and does not invent a decision', () => {
    const game = new PresenterSession();
    game.resume(1000);
    game.tick(11_000);
    expect(game.remainingMs).toBe(410_000);
    game.pause(21_000);
    game.tick(60_000);
    expect(game.remainingMs).toBe(400_000);
    game.resume(70_000);
    game.tick(900_000);
    expect(game.remainingMs).toBe(0);
    expect(game.running).toBe(false);
    expect(game.result).toBeUndefined();
    expect(() => game.resume()).toThrow('Resume');
  });

  it('reaches 500 with BCACB and starts the boss with 90 seconds', () => {
    const game = new PresenterSession();
    for (const [index, option] of (['B', 'C', 'A', 'C', 'B'] as const).entries()) {
      if (index === 4) expect(game.remainingMs).toBe(90_000);
      game.openPoll();
      game.choose(option);
      if (index < 4) game.nextRound();
    }
    expect(game.completed).toBe(true);
    expect(game.state.score).toBe(500);
    expect(game.judge.rank(game.id).rankName).toBe('Guardian of the Grid');
    expect(() => game.nextRound()).toThrow('Complete');
  });

  const paths = options.flatMap((a) => options.flatMap((b) =>
    options.flatMap((c) => options.flatMap((d) => options.map((e) => [a, b, c, d, e])))));
  it.each(paths.map((path) => [path.join(''), path] as const))(
    'completes path %s with the exported matrix score',
    (_name, path) => {
      const game = new PresenterSession();
      let expected = 0;
      path.forEach((option, index) => {
        game.openPoll();
        game.choose(option);
        expected += gameData.decisionMatrix[rounds[index]].options[option].points;
        game.navigate('teaching');
        game.navigate('control');
        if (index < 4) game.nextRound();
      });
      expect(game.state.score).toBe(expected);
      expect(game.completed).toBe(true);
      expect(expected).toBeGreaterThanOrEqual(200);
      expect(expected).toBeLessThanOrEqual(500);
    },
  );
});

describe('all fifteen teaching cases', () => {
  const expectedTotals = {
    round_1: { A: 710, B: 1130, C: 500 },
    round_2: { A: 340, B: 580, C: 670 },
    round_3: { A: 720, B: 850, C: 730 },
    round_4: { A: 610, B: 720, C: 870 },
    boss: { A: 1130, B: 830, C: 380 },
  };
  for (const round of rounds) {
    it(`${round} identifies the objective and verified product references`, () => {
      expect(lessons[round].introduction.length).toBeGreaterThan(100);
      expect(lessons[round].principle.length).toBeGreaterThan(50);
      expect(lessons[round].sources.length).toBeGreaterThan(0);
      for (const source of lessons[round].sources) {
        expect(source.url).toMatch(/^https:\/\/learn.microsoft.com\//);
        expect(source.supports.length).toBeGreaterThan(35);
      }
    });
    for (const option of options) {
      it(`${round}/${option} specifies items, configuration, selection criteria and unchanged CU`, () => {
        const lesson = lessons[round].options[option];
        for (const key of ['activate', 'selection', 'tradeoff', 'takeaway'] as const) {
          expect(lesson[key].length).toBeGreaterThan(35);
        }
        expect(lesson.items.length).toBeGreaterThanOrEqual(2);
        for (const item of lesson.items) {
          expect(item.kind.length).toBeGreaterThan(3);
          expect(item.name.length).toBeGreaterThan(5);
          expect(item.role.length).toBeGreaterThan(35);
        }
        expect(lesson.steps).toHaveLength(4);
        for (const step of lesson.steps) expect(step.length).toBeGreaterThan(70);
        const summary = summarizeCu(lesson.cu);
        expect(summary.total).toBe(expectedTotals[round][option]);
        expect(summary.total).toBe(lesson.cu.reduce((sum, cu) => sum + cu * 10, 0));
        expect(summary.peak).toBe(Math.max(...lesson.cu));
      });
    }
  }
  it('does not make the best round 1 answer the cheapest', () => {
    expect(summarizeCu(lessons.round_1.options.B.cu).total)
      .toBeGreaterThan(summarizeCu(lessons.round_1.options.A.cu).total);
    expect(summarizeCu(lessons.round_1.options.B.cu).total)
      .toBeGreaterThan(summarizeCu(lessons.round_1.options.C.cu).total);
    expect(lessons.round_1.principle).toContain('The lowest consumption does not always win');
    expect(lessons.round_1.options.A.items).toEqual(lessons.round_1.options.B.items);
    expect(lessons.round_1.options.C.items).toEqual(lessons.round_1.options.B.items);
  });
  it.each([[], [NaN], Array(12).fill(-1), Array(12).fill(Infinity)])(
    'rejects malformed or negative synthetic profiles',
    (...values) => expect(() => summarizeCu(values)).toThrow('12 finite'),
  );
});
