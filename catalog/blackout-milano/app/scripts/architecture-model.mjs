const node = (id, icon, label, detail, col, row = 0) => ({ id, icon, label, detail, col, row });
const table = (id, label, detail, col, row = 0) => ({ ...node(id, null, label, detail, col, row), objectType: 'Table' });
const materializedView = (id, label, detail, col, row = 0) => ({ ...node(id, null, label, detail, col, row), objectType: 'Materialized view' });
const graph = (id, title, description, nodes, edges, database = false) => ({ id, title, description, nodes, edges, database });
const input = () => node('input', null, 'Telemetry', 'Supplier events', 0);
const stream = () => node('stream', 'stream', 'MilanoGridStream', 'Eventstream', 1);
const element = (id, kind, label, detail, col, row = 0, parent = null, icon = null) =>
  ({ ...node(id, icon, label, detail, col, row), kind, parent });
const container = (id, kind, label, icon, parent = null) => ({ id, kind, label, icon, parent });
const grouped = (id, title, description, nodes, edges, groups) =>
  ({ ...graph(id, title, description, nodes, edges), groups });

const diagnosis = (option, title, queryName, criterion, result, caveat) => grouped(
  `round_2_${option}`, title,
  `MilanoGrid_EH contains database GridOperations and table GridTelemetry. EmergencyAnalysis contains query ${queryName}, not another database. ${caveat}`,
  [
    element('telemetry', 'Table', 'GridTelemetry', 'Events from the same session', 0, 0, 'db'),
    element('query', 'KQL query', queryName, criterion, 2, 0, 'queryset'),
    element('result', 'Query result', result, 'Not a new Fabric item', 3),
    ...(option === 'C' ? [element('origin', 'Application check', 'Source provenance', 'AssetId is not enough', 1, 1)] : []),
  ],
  [['telemetry', 'query', 'Reads'], ['query', 'result', 'Returns'],
    ...(option === 'C' ? [['origin', 'query', 'Validate or extend the query', 562]] : [])],
  [container('eh', 'Eventhouse', 'MilanoGrid_EH', 'eventhouse'),
    container('db', 'KQL Database', 'GridOperations', 'db', 'eh'),
    container('queryset', 'KQL Queryset', 'EmergencyAnalysis', 'query')],
);

const recovery = (option, title, criterion, mode) => grouped(
  `round_3_${option}`, title,
  `A Lakehouse contains dependencies, plans and outcomes. MilanoEmergencyRecovery contains Notebook activities and a ForEach (${mode}); selected notebooks remain separate items. Plan criterion: ${criterion}.`,
  [
    element('dependencies', 'Table', 'asset_dependencies', 'Dependency model', 0, 0, 'lake'),
    element('plans', 'Table', 'recovery_plans', 'Saved plans', 0, 1, 'lake'),
    element('runs', 'Table', 'recovery_runs', 'Checks and outcomes', 0, 2, 'lake'),
    element('planner', 'Notebook', 'PlanRecovery', `Logic: ${criterion}`, 1, 0, null, 'notebook'),
    element('validator', 'Notebook', 'ValidateRecoveryStep', 'Preconditions and outcomes', 1, 2, null, 'notebook'),
    element('planactivity', 'Notebook activity', 'Calculate the plan', 'Select PlanRecovery', 2, 0, 'pipeline'),
    element('iteration', 'Notebook activity', 'Validate a stage', 'Select ValidateRecoveryStep', 3, 1, 'foreach'),
    element('finish', 'Notebook activity', 'Check outcomes', 'After all iterations', 2, 2, 'pipeline'),
  ],
  [['dependencies', 'planner', 'Reads'], ['planactivity', 'planner', 'Run notebook'],
    ['planner', 'plans', 'Writes', 292, 'bottom'], ['planactivity', 'foreach', 'Pass the plan'],
    ['iteration', 'validator', 'Run notebook', 562], ['validator', 'runs', 'Writes'],
    ['foreach', 'finish', 'After all iterations'], ['finish', 'validator', 'Run notebook']],
  [container('lake', 'Lakehouse', 'MilanoGrid_LH', 'lakehouse'),
    container('pipeline', 'Data Pipeline', 'MilanoEmergencyRecovery', 'pipeline'),
    container('foreach', 'ForEach activity', mode, null, 'pipeline')],
);

const allocation = (option, title, objective, outcome) => grouped(
  `round_4_${option}`, title,
  `MilanoGrid_LH contains four shared tables. AllocateEmergencyPower is the Notebook; ${objective} is its internal logic, not an item. The result belongs to the scenario with energy budget 100.`,
  [
    element('districts', 'Table', 'districts', 'Population and loads', 0, 0, 'lake'),
    element('services', 'Table', 'critical_services', 'Essential services', 1, 0, 'lake'),
    element('dependencies', 'Table', 'asset_dependencies', 'Dependencies and fragility', 0, 2, 'lake'),
    element('allocations', 'Table', 'recovery_allocations', 'Plan, objective and constraints', 1, 2, 'lake'),
    element('objective', 'Application logic', objective, 'Energy budget: 100', 2, 1, 'notebook'),
    element('result', 'Model result', outcome, 'Not a new Fabric item', 3, 2),
  ],
  [['lake', 'notebook', 'Read inputs'], ['objective', 'allocations', 'Write plan', 562],
    ['allocations', 'result', 'Describe result']],
  [container('lake', 'Lakehouse', 'MilanoGrid_LH', 'lakehouse'),
    container('notebook', 'Notebook', 'AllocateEmergencyPower', 'notebook')],
);

const commander = (option, title, mode, description) => grouped(
  `boss_${option}`, title, description,
  [
    element('rule', 'Activator rule', 'Grid alarm', 'Signal condition', 0, 0, 'activator'),
    element('activity', 'Notebook activity', 'Evaluate plan', 'Select ValidateActionPolicy', 1, 0, 'pipeline'),
    element('policy', 'Application logic', mode, 'Checks to implement', 2, 0, 'notebook'),
    element('actions', 'Authorized execution', 'Plan actions', option === 'B' ? 'Authorized reversible only' : option === 'C' ? 'Only after valid approval' : 'Including irreversible actions', 3),
    element('catalog', 'Table', 'action_catalog', 'Actions and preconditions', 1, 2, 'lake'),
    element('requests', 'Table', 'action_requests', option === 'B' ? 'pending-approval' : option === 'C' ? 'Recorded approvals' : 'Plan requests', 2, 2, 'lake'),
    element('audit', 'Table', 'action_audit', 'Decisions and outcomes', 3, 2, 'lake'),
    ...(option === 'C' ? [
      element('notify', 'Notification', 'Teams or email', 'Not an approval', 0, 1),
      element('human', 'Human process', 'Verified approval', 'Process to implement', 1, 1),
    ] : []),
  ],
  [
    ...(option === 'C'
      ? [['rule', 'notify', 'Send notification'], ['notify', 'human', 'Request decision'],
        ['human', 'activity', 'Start after confirmation'], ['human', 'requests', 'Record approval'],
        ['requests', 'policy', 'Verify approval']]
      : [['rule', 'activity', 'Run Pipeline'], ['policy', 'requests', option === 'B' ? 'Prepare other actions' : 'Record requests']]),
    ['activity', 'policy', 'Run notebook'], ['catalog', 'policy', 'Reads', 562],
    ['policy', 'actions', 'Allows'], ['policy', 'audit', 'Record checks'],
    ['actions', 'audit', 'Record outcomes'],
  ],
  [container('activator', 'Activator', 'BlackoutCommander', null),
    container('pipeline', 'Data Pipeline', 'MilanoContainment', 'pipeline'),
    container('notebook', 'Notebook', 'ValidateActionPolicy', 'notebook'),
    container('lake', 'Lakehouse', 'MilanoGrid_LH', 'lakehouse')],
);

export const architectures = [
  graph('round_1_A', 'Round 1 / A - Clean operational data',
    'One Eventhouse (MilanoGrid_EH), one KQL database (GridOperations): GridIngress and GridClean tables, GridOperational materialized view. Raw data is not archived.',
    [input(), stream(), table('ingress', 'GridIngress', 'Zero retention / transient', 2),
      table('clean', 'GridClean', 'Update policy / timestamp UTC', 3),
      materializedView('operational', 'GridOperational', 'Deduplication by EventId', 3, 1),
      node('read', null, 'Operational reads', 'Not a forensic archive', 1, 1)],
    [['input', 'stream'], ['stream', 'ingress'], ['ingress', 'clean'], ['clean', 'operational'], ['operational', 'read']], true),
  graph('round_1_B', 'Round 1 / B - Raw data and operational view',
    'One Eventhouse (MilanoGrid_EH), one KQL database (GridOperations): GridRaw and GridNormalized tables, GridOperational materialized view. Raw data remains available for forensic analysis.',
    [input(), stream(), table('raw', 'GridRaw', 'Original payload and times', 2),
      node('forensic', null, 'Forensic reads', 'Incident reconstruction', 1, 1),
      table('normalized', 'GridNormalized', 'Update policy / timestamp UTC', 2, 1),
      materializedView('operational', 'GridOperational', 'Deduplication by EventId', 3, 1)],
    [['input', 'stream'], ['stream', 'raw'], ['raw', 'forensic'], ['raw', 'normalized'], ['normalized', 'operational']], true),
  graph('round_1_C', 'Round 1 / C - Aggregates and critical detail',
    'One Eventhouse (MilanoGrid_EH), one KQL database (GridOperations): GridIngress, GridNormalized and GridCritical tables; Grid10s materialized view. Noncritical detail has short retention.',
    [input(), stream(), table('ingress', 'GridIngress', 'Short retention', 2),
      table('critical', 'GridCritical', 'Update policy / critical assets', 3),
      table('normalized', 'GridNormalized', 'Normalize / short retention', 2, 1),
      materializedView('aggregate', 'Grid10s', 'Aggregate every 10 seconds', 3, 1)],
    [['input', 'stream'], ['stream', 'ingress'], ['ingress', 'normalized'], ['normalized', 'critical'], ['normalized', 'aggregate']], true),
  diagnosis('A', 'Round 2 / A - Authoritative source', 'DetectByAuthoritativeSource', 'Frequency / last 10 minutes', 'Most frequent source', 'Frequency does not certify accuracy.'),
  diagnosis('B', 'Round 2 / B - Historical reliability', 'DetectByReliability', 'Historical OK percentage', 'ReliabilityScorePct', 'Diagnostic weight is a rule to define, not an already guaranteed result.'),
  diagnosis('C', 'Round 2 / C - Independent consensus', 'DetectByConsensus', 'Distinct AssetId / one minute', 'At least two AssetId', 'The starting query does not prove independence: verified provenance is needed.'),
  recovery('A', 'Round 3 / A - Dependencies first', 'dependency-first', 'Sequential = true'),
  recovery('B', 'Round 3 / B - Parallel districts', 'parallel-districts', 'Batch count = 3'),
  recovery('C', 'Round 3 / C - Critical services first', 'critical-first', 'Plan by criticality'),
  allocation('A', 'Round 4 / A - Population', 'population', '8,000 citizens / 1 service'),
  allocation('B', 'Round 4 / B - Essential services', 'critical-services', '5,000 citizens / 3 services'),
  allocation('C', 'Round 4 / C - Resilience', 'resilience', '6,000 citizens / 2 services'),
  commander('A', 'Boss / A - All automatic', 'all-actions',
    'Activator contains the rule and starts the Data Pipeline. Its activity selects the Notebook; the logic also permits irreversible actions. Catalog, requests and audit are tables in the same Lakehouse.'),
  commander('B', 'Boss / B - Controlled automation', 'reversible-only',
    'The items remain the same. The Notebook permits only authorized reversible actions; others become pending-approval rows, not new executions. Reversibility and checks are application logic.'),
  commander('C', 'Boss / C - Human confirmation', 'approved-only',
    'Activator sends Teams or email, not a pipeline start. The human process must record valid confirmation before starting it. The Notebook verifies evidence; a notification is not approval.'),
];
