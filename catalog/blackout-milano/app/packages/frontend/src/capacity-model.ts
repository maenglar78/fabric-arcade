import { intervalSeconds, summarizeCu } from './teaching';
import type { OptionId, RoundId } from './game';

export const capacityReference = { sku: 'F32', cu: 32 } as const;
export const timepointSeconds = 30;
export const storageHorizonDays = 30;

export function capacitySummary(profile: readonly number[]) {
  const { peak, total } = summarizeCu(profile);
  const duration = profile.length * intervalSeconds;
  const samples = Array.from({ length: profile.length / 3 }, (_, index) => {
    const mean = profile.slice(index * 3, index * 3 + 3).reduce((sum, cu) => sum + cu, 0) / 3;
    return { seconds: (index + 1) * timepointSeconds, utilization: mean / capacityReference.cu * 100 };
  });
  return {
    total, duration, peakCu10s: peak, samples,
    averagePercent: total / duration / capacityReference.cu * 100,
    peakPercent30s: Math.max(...samples.map(sample => sample.utilization)),
  };
}

interface StoredDataset { name: string; dailyGb: number; retentionDays: number }
export const storageModels: Record<OptionId, readonly StoredDataset[]> = {
  A: [
    { name: 'GridIngress', dailyGb: 100, retentionDays: 0 },
    { name: 'GridClean', dailyGb: 25, retentionDays: 7 },
    { name: 'GridOperational', dailyGb: 23.25, retentionDays: 7 },
  ],
  B: [
    { name: 'GridRaw', dailyGb: 100, retentionDays: 30 },
    { name: 'GridNormalized', dailyGb: 25, retentionDays: 7 },
    { name: 'GridOperational', dailyGb: 23.25, retentionDays: 7 },
  ],
  C: [
    { name: 'GridIngress', dailyGb: 100, retentionDays: 1 },
    { name: 'GridNormalized', dailyGb: 25, retentionDays: 1 },
    { name: 'Grid10s', dailyGb: 2, retentionDays: 30 },
    { name: 'GridCritical', dailyGb: 5, retentionDays: 30 },
  ],
};

export function projectStorage(option: OptionId, day: number): number {
  if (!Number.isInteger(day) || day < 0) throw new RangeError('Storage day must be a nonnegative integer');
  return storageModels[option].reduce((sum, dataset) => sum + dataset.dailyGb * Math.min(day, dataset.retentionDays), 0);
}

interface StorageLesson { keep: string; tradeoff: string }
export const storageLessons: Record<RoundId, Record<OptionId, StorageLesson>> = {
  round_1: {
    A: { keep: 'Retain GridClean, containing standardized events, and GridOperational, the deduplicated operational view, for seven days. Original messages pass through GridIngress without remaining in a persistent archive.', tradeoff: 'Prepared data remains queryable, but not the original contents and timestamps of every received copy. This retention choice cannot fully reconstruct what arrived during the incident.' },
    B: { keep: 'Retain GridRaw, the original-message table, for thirty days, and GridNormalized and GridOperational for seven days. Each table or view has independent retention: its own storage period.', tradeoff: 'The original archive supports evidence checks and reprocessing with different rules. Retention must cover the expected investigation period; the chart shows the effects of these assumptions.' },
    C: { keep: 'Retain GridIngress and GridNormalized for one day. Keep Grid10s, the ten-second summary, and GridCritical, detail for components classified as critical, for thirty days.', tradeoff: 'After source tables expire, trends and critical events remain. However, a count or average cannot recover all individual events from other components.' },
  },
  round_2: {
    A: { keep: 'The query reads existing GridTelemetry events and returns the source with the most recent readings. It does not write a second telemetry table: original data retains its own retention policy.', tradeoff: 'Changing the diagnostic criterion does not automatically change archived data. To retain the decision result, define which information to save and for how long.' },
    B: { keep: 'Read existing history to calculate ReliabilityScorePct, the percentage of OK readings. Here the score is a query result, not an additional maintained database table.', tradeoff: 'To repeat the diagnosis later, scores, the examined period and rule version could be saved. That is an additional choice requiring defined volume and retention.' },
    C: { keep: 'Seek confirmation within the same stored events. Provenance describes which sensors share an origin; it does not require a complete telemetry copy for each source.', tradeoff: 'Conflicting reports also help reconstruct why an alarm was accepted or rejected. Set retention to support diagnosis verification after the emergency.' },
  },
  round_3: {
    A: { keep: 'The Lakehouse retains asset_dependencies for grid connections, recovery_plans for the ordered plan and recovery_runs for check outcomes. Steps read the same inputs without copying them for every activity.', tradeoff: 'Space depends on plan count, outcome detail and validation-history retention. Sequential execution does not eliminate these records.' },
    B: { keep: 'All three plan iterations read the same Lakehouse data. Record plans and outcomes per run: do not create three Lakehouses or three full input copies.', tradeoff: 'Concurrent activities can concentrate compute in the same interval. Storage instead depends on saved results, copies and intermediate data; this example introduces no extra input copies.' },
    C: { keep: 'Save the essential-service-first plan in recovery_plans and outcomes and deferred steps in recovery_runs. Reference the connection-model version used to construct it.', tradeoff: 'Service priority alone does not determine stored volume. History must explain both what was restored and what was left waiting.' },
  },
  round_4: {
    A: { keep: 'The same inputs remain in the Lakehouse. Save the population plan in recovery_allocations with its energy budget, constraints and input-data version.', tradeoff: 'Citizens supplied is not a GB measurement. Storage assessment needs saved-plan count, result detail and retention of previous versions.' },
    B: { keep: 'Save the critical-services plan, essential-service priority weights and satisfied constraints in the same recovery_allocations table. Changing the objective does not duplicate input tables.', tradeoff: 'A different criterion does not inherently imply different volume. If saving intermediate results or checkpoints, explicitly define which to keep and for how long.' },
    C: { keep: 'Save the resilience plan considering grid fragility, together with model weights, examined connections and data version. This supports repeatable, explainable comparison.', tradeoff: 'History supports comparison of objectives and justification of sacrifices. Retention depends on how long decisions must remain verifiable, not on Notebook CU consumption.' },
  },
  boss: {
    A: { keep: 'Retain the action catalog and action_audit history: the triggered rule, parameters, passed checks and outcomes. Also record attempts to undo effects.', tradeoff: 'Automatic execution must remain verifiable. For irreversible interventions, tracing signals, authorizations and conditions behind the decision is especially important.' },
    B: { keep: 'Keep action_catalog for actions and requirements, action_requests for pending approvals, and action_audit for admitted, rejected and deferred actions in the Lakehouse.', tradeoff: 'A pending request records a decision; it is not another copy of all events. Retain evidence, approvals and undo checks to reconstruct the authorization path.' },
    C: { keep: 'Retain the recommendation, approver identity, decision, timing and outcomes. A Teams or email notification informs the recipient; approval must be collected, verified and recorded separately.', tradeoff: 'Human decisions also need a protected, queryable audit trail. Define required evidence and access without inferring stored volume from automation level.' },
  },
};
