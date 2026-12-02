import { describe, expect, it } from 'vitest';
import { options, rounds } from './game';
import { lessons, summarizeCu } from './teaching';
import { capacityReference, capacitySummary, projectStorage, storageLessons, storageModels } from './capacity-model';

describe('Capacity Metrics-inspired model', () => {
  it('uses capacity units rather than CPU and aggregates actual 30-second means', () => {
    expect(capacityReference).toEqual({ sku: 'F32', cu: 32 });
    const result = capacitySummary(lessons.round_1.options.A.cu);
    expect(result.total).toBe(710);
    expect(result.duration).toBe(120);
    expect(result.peakCu10s).toBe(10);
    expect(result.averagePercent).toBeCloseTo(18.489583333);
    expect(result.peakPercent30s).toBeCloseTo(23.958333333);
    expect(result.samples.map(sample => sample.seconds)).toEqual([30, 60, 90, 120]);
    expect(result.samples.map(sample => sample.utilization)).toEqual([
      23 / 3 / 32 * 100, 22 / 3 / 32 * 100, 14 / 3 / 32 * 100, 12 / 3 / 32 * 100,
    ]);
  });

  it('represents exactly 100% and above-limit utilization without changing units', () => {
    expect(capacitySummary(Array<number>(12).fill(32)).peakPercent30s).toBe(100);
    expect(capacitySummary(Array<number>(12).fill(64)).averagePercent).toBe(200);
    expect(capacitySummary(Array<number>(12).fill(0)).total).toBe(0);
  });

  it.each(rounds)('%s preserves CU-second totals independently for all alternatives', round => {
    for (const option of options) {
      const source = lessons[round].options[option].cu;
      const result = capacitySummary(source);
      expect(result.total).toBe(summarizeCu(source).total);
      expect(result.samples.reduce((sum, sample) => sum + sample.utilization / 100 * 32 * 30, 0)).toBeCloseTo(result.total);
      expect(result.peakPercent30s).toBeLessThanOrEqual(result.peakCu10s / 32 * 100);
      expect(result.averagePercent).toBeLessThanOrEqual(result.peakPercent30s);
      expect(result.samples).toHaveLength(4);
    }
  });

  it.each([[], [1], Array<number>(12).fill(-1), Array<number>(12).fill(NaN), Array<number>(12).fill(Infinity)].map(profile => [profile]))(
    'rejects malformed or invalid source profiles %#', profile => expect(() => capacitySummary(profile)).toThrow('12 finite'),
  );
});

describe('explicit logical-storage projection', () => {
  it.each([
    ['A', 337.75], ['B', 3337.75], ['C', 335],
  ] as const)('projects %s from individual retention policies, not CU', (option, expected) => {
    expect(projectStorage(option, 0)).toBe(0);
    expect(projectStorage(option, 30)).toBe(expected);
    expect(projectStorage(option, 90)).toBe(expected);
    for (let day = 0; day < 30; day++) expect(projectStorage(option, day + 1)).toBeGreaterThanOrEqual(projectStorage(option, day));
  });

  it('expires raw and normalized detail independently and preserves forensic volume', () => {
    expect(projectStorage('A', 7)).toBe(337.75);
    expect(projectStorage('A', 8)).toBe(337.75);
    expect(projectStorage('B', 30) - projectStorage('A', 30)).toBe(3000);
    expect(projectStorage('C', 1)).toBe(132);
    expect(projectStorage('C', 2)).toBe(139);
    expect(storageModels.C.map(dataset => dataset.retentionDays)).toEqual([1, 1, 30, 30]);
  });

  it.each([-1, 0.5, NaN, Infinity])('rejects invalid day %s', day => expect(() => projectStorage('A', day)).toThrow(RangeError));

  it.each(rounds)('%s explains storage for every answer', round => {
    for (const option of options) {
      expect(storageLessons[round][option].keep.length).toBeGreaterThan(80);
      expect(storageLessons[round][option].tradeoff.length).toBeGreaterThan(80);
    }
  });
});
