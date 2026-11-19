const node = (id, icon, label, detail, col, row = 0) => ({ id, icon, label, detail, col, row });
const table = (id, label, detail, col, row = 0) => ({ ...node(id, null, label, detail, col, row), objectType: 'Tabella' });
const materializedView = (id, label, detail, col, row = 0) => ({ ...node(id, null, label, detail, col, row), objectType: 'Vista materializzata' });
const graph = (id, title, description, nodes, edges, database = false) => ({ id, title, description, nodes, edges, database });
const input = () => node('input', null, 'Telemetria', 'Eventi dei fornitori', 0);
const stream = () => node('stream', 'stream', 'MilanoGridStream', 'Eventstream', 1);
const element = (id, kind, label, detail, col, row = 0, parent = null, icon = null) =>
  ({ ...node(id, icon, label, detail, col, row), kind, parent });
const container = (id, kind, label, icon, parent = null) => ({ id, kind, label, icon, parent });
const grouped = (id, title, description, nodes, edges, groups) =>
  ({ ...graph(id, title, description, nodes, edges), groups });

const diagnosis = (option, title, queryName, criterion, result, caveat) => grouped(
  `round_2_${option}`, title,
  `MilanoGrid_EH contiene il database GridOperations e la tabella GridTelemetry. EmergencyAnalysis contiene la query ${queryName}, non un altro database. ${caveat}`,
  [
    element('telemetry', 'Tabella', 'GridTelemetry', 'Eventi della stessa sessione', 0, 0, 'db'),
    element('query', 'Query KQL', queryName, criterion, 2, 0, 'queryset'),
    element('result', 'Risultato query', result, 'Non e un nuovo item Fabric', 3),
    ...(option === 'C' ? [element('origin', 'Verifica applicativa', 'Provenienza delle origini', 'AssetId non basta', 1, 1)] : []),
  ],
  [['telemetry', 'query', 'Legge'], ['query', 'result', 'Restituisce'],
    ...(option === 'C' ? [['origin', 'query', 'Validare o estendere la query', 562]] : [])],
  [container('eh', 'Eventhouse', 'MilanoGrid_EH', 'eventhouse'),
    container('db', 'Database KQL', 'GridOperations', 'db', 'eh'),
    container('queryset', 'KQL Queryset', 'EmergencyAnalysis', 'query')],
);

const recovery = (option, title, criterion, mode) => grouped(
  `round_3_${option}`, title,
  `Un Lakehouse contiene dipendenze, piani ed esiti. MilanoEmergencyRecovery contiene attivita Notebook e un ForEach (${mode}); i notebook selezionati restano item separati. Criterio del piano: ${criterion}.`,
  [
    element('dependencies', 'Tabella', 'asset_dependencies', 'Modello delle dipendenze', 0, 0, 'lake'),
    element('plans', 'Tabella', 'recovery_plans', 'Piani salvati', 0, 1, 'lake'),
    element('runs', 'Tabella', 'recovery_runs', 'Verifiche ed esiti', 0, 2, 'lake'),
    element('planner', 'Notebook', 'PlanRecovery', `Logica: ${criterion}`, 1, 0, null, 'notebook'),
    element('validator', 'Notebook', 'ValidateRecoveryStep', 'Precondizioni ed esiti', 1, 2, null, 'notebook'),
    element('planactivity', 'Attivita Notebook', 'Calcola il piano', 'Seleziona PlanRecovery', 2, 0, 'pipeline'),
    element('iteration', 'Attivita Notebook', 'Valida uno stadio', 'Seleziona ValidateRecoveryStep', 3, 1, 'foreach'),
    element('finish', 'Attivita Notebook', 'Controlla gli esiti', 'Dopo tutte le iterazioni', 2, 2, 'pipeline'),
  ],
  [['dependencies', 'planner', 'Legge'], ['planactivity', 'planner', 'Avvia notebook'],
    ['planner', 'plans', 'Scrive', 292, 'bottom'], ['planactivity', 'foreach', 'Passa il piano'],
    ['iteration', 'validator', 'Avvia notebook', 562], ['validator', 'runs', 'Scrive'],
    ['foreach', 'finish', 'Dopo tutte le iterazioni'], ['finish', 'validator', 'Avvia notebook']],
  [container('lake', 'Lakehouse', 'MilanoGrid_LH', 'lakehouse'),
    container('pipeline', 'Data Pipeline', 'MilanoEmergencyRecovery', 'pipeline'),
    container('foreach', 'Attivita ForEach', mode, null, 'pipeline')],
);

const allocation = (option, title, objective, outcome) => grouped(
  `round_4_${option}`, title,
  `MilanoGrid_LH contiene quattro tabelle condivise. AllocateEmergencyPower e il Notebook; ${objective} e la logica al suo interno, non un item. Il risultato appartiene allo scenario con budget energetico 100.`,
  [
    element('districts', 'Tabella', 'districts', 'Popolazione e carichi', 0, 0, 'lake'),
    element('services', 'Tabella', 'critical_services', 'Servizi essenziali', 1, 0, 'lake'),
    element('dependencies', 'Tabella', 'asset_dependencies', 'Dipendenze e fragilita', 0, 2, 'lake'),
    element('allocations', 'Tabella', 'recovery_allocations', 'Piano, obiettivo e vincoli', 1, 2, 'lake'),
    element('objective', 'Logica applicativa', objective, 'Budget energetico: 100', 2, 1, 'notebook'),
    element('result', 'Risultato del modello', outcome, 'Non e un nuovo item Fabric', 3, 2),
  ],
  [['lake', 'notebook', 'Legge gli input'], ['objective', 'allocations', 'Scrive il piano', 562],
    ['allocations', 'result', 'Descrive il risultato']],
  [container('lake', 'Lakehouse', 'MilanoGrid_LH', 'lakehouse'),
    container('notebook', 'Notebook', 'AllocateEmergencyPower', 'notebook')],
);

const commander = (option, title, mode, description) => grouped(
  `boss_${option}`, title, description,
  [
    element('rule', 'Regola Activator', 'Allarme della rete', 'Condizione sul segnale', 0, 0, 'activator'),
    element('activity', 'Attivita Notebook', 'Valuta il piano', 'Seleziona ValidateActionPolicy', 1, 0, 'pipeline'),
    element('policy', 'Logica applicativa', mode, 'Controlli da implementare', 2, 0, 'notebook'),
    element('actions', 'Esecuzione autorizzata', 'Azioni del piano', option === 'B' ? 'Solo reversibili autorizzate' : option === 'C' ? 'Solo dopo approvazione valida' : 'Incluse azioni irreversibili', 3),
    element('catalog', 'Tabella', 'action_catalog', 'Azioni e precondizioni', 1, 2, 'lake'),
    element('requests', 'Tabella', 'action_requests', option === 'B' ? 'pending-approval' : option === 'C' ? 'Approvazioni registrate' : 'Richieste del piano', 2, 2, 'lake'),
    element('audit', 'Tabella', 'action_audit', 'Decisioni ed esiti', 3, 2, 'lake'),
    ...(option === 'C' ? [
      element('notify', 'Notifica', 'Teams o email', 'Non e una approvazione', 0, 1),
      element('human', 'Processo umano', 'Approvazione verificata', 'Processo da implementare', 1, 1),
    ] : []),
  ],
  [
    ...(option === 'C'
      ? [['rule', 'notify', 'Invia notifica'], ['notify', 'human', 'Richiede decisione'],
        ['human', 'activity', 'Avvio dopo conferma'], ['human', 'requests', 'Registra approvazione'],
        ['requests', 'policy', 'Verifica approvazione']]
      : [['rule', 'activity', 'Run Pipeline'], ['policy', 'requests', option === 'B' ? 'Prepara le altre azioni' : 'Registra richieste']]),
    ['activity', 'policy', 'Avvia notebook'], ['catalog', 'policy', 'Legge', 562],
    ['policy', 'actions', 'Ammette'], ['policy', 'audit', 'Registra controlli'],
    ['actions', 'audit', 'Registra esiti'],
  ],
  [container('activator', 'Activator', 'BlackoutCommander', null),
    container('pipeline', 'Data Pipeline', 'MilanoContainment', 'pipeline'),
    container('notebook', 'Notebook', 'ValidateActionPolicy', 'notebook'),
    container('lake', 'Lakehouse', 'MilanoGrid_LH', 'lakehouse')],
);

export const architectures = [
  graph('round_1_A', 'Round 1 / A - Dato operativo pulito',
    'Un Eventhouse (MilanoGrid_EH), un database KQL (GridOperations): tabelle GridIngress e GridClean, vista materializzata GridOperational. Il grezzo non viene archiviato.',
    [input(), stream(), table('ingress', 'GridIngress', 'Retention zero / transitorio', 2),
      table('clean', 'GridClean', 'Update policy / timestamp UTC', 3),
      materializedView('operational', 'GridOperational', 'Deduplicazione per EventId', 3, 1),
      node('read', null, 'Lettura operativa', 'Non un archivio forense', 1, 1)],
    [['input', 'stream'], ['stream', 'ingress'], ['ingress', 'clean'], ['clean', 'operational'], ['operational', 'read']], true),
  graph('round_1_B', 'Round 1 / B - Grezzo e vista operativa',
    'Un Eventhouse (MilanoGrid_EH), un database KQL (GridOperations): tabelle GridRaw e GridNormalized, vista materializzata GridOperational. Il grezzo resta disponibile per l analisi forense.',
    [input(), stream(), table('raw', 'GridRaw', 'Payload e tempi originali', 2),
      node('forensic', null, 'Lettura forense', 'Ricostruzione incidente', 1, 1),
      table('normalized', 'GridNormalized', 'Update policy / timestamp UTC', 2, 1),
      materializedView('operational', 'GridOperational', 'Deduplicazione per EventId', 3, 1)],
    [['input', 'stream'], ['stream', 'raw'], ['raw', 'forensic'], ['raw', 'normalized'], ['normalized', 'operational']], true),
  graph('round_1_C', 'Round 1 / C - Aggregati e dettaglio critico',
    'Un Eventhouse (MilanoGrid_EH), un database KQL (GridOperations): tabelle GridIngress, GridNormalized e GridCritical; vista materializzata Grid10s. Il dettaglio non critico ha retention breve.',
    [input(), stream(), table('ingress', 'GridIngress', 'Retention breve', 2),
      table('critical', 'GridCritical', 'Update policy / asset critici', 3),
      table('normalized', 'GridNormalized', 'Normalizzazione / breve retention', 2, 1),
      materializedView('aggregate', 'Grid10s', 'Aggregazione ogni 10 secondi', 3, 1)],
    [['input', 'stream'], ['stream', 'ingress'], ['ingress', 'normalized'], ['normalized', 'critical'], ['normalized', 'aggregate']], true),
  diagnosis('A', 'Round 2 / A - Fonte autorevole', 'DetectByAuthoritativeSource', 'Frequenza / ultimi 10 minuti', 'Fonte piu frequente', 'Frequenza non certifica accuratezza.'),
  diagnosis('B', 'Round 2 / B - Affidabilita storica', 'DetectByReliability', 'Percentuale OK nello storico', 'ReliabilityScorePct', 'Il peso della diagnosi e una regola da definire, non un risultato gia garantito.'),
  diagnosis('C', 'Round 2 / C - Consenso indipendente', 'DetectByConsensus', 'AssetId distinti / un minuto', 'Almeno due AssetId', 'La query di partenza non prova indipendenza: serve provenienza verificata.'),
  recovery('A', 'Round 3 / A - Dipendenze prima', 'dependency-first', 'Sequential = true'),
  recovery('B', 'Round 3 / B - Quartieri in parallelo', 'parallel-districts', 'Batch count = 3'),
  recovery('C', 'Round 3 / C - Servizi critici prima', 'critical-first', 'Piano per criticita'),
  allocation('A', 'Round 4 / A - Popolazione', 'population', '8.000 cittadini / 1 servizio'),
  allocation('B', 'Round 4 / B - Servizi essenziali', 'critical-services', '5.000 cittadini / 3 servizi'),
  allocation('C', 'Round 4 / C - Resilienza', 'resilience', '6.000 cittadini / 2 servizi'),
  commander('A', 'Boss / A - Tutto automatico', 'all-actions',
    'Activator contiene la regola e avvia la Data Pipeline. La sua attivita seleziona il Notebook; la logica ammette anche azioni irreversibili. Catalogo, richieste e audit sono tabelle dello stesso Lakehouse.'),
  commander('B', 'Boss / B - Automazione controllata', 'reversible-only',
    'Gli item restano gli stessi. Il Notebook ammette solo azioni reversibili autorizzate; le altre diventano righe pending-approval, non nuove esecuzioni. Reversibilita e controlli sono logica applicativa.'),
  commander('C', 'Boss / C - Conferma umana', 'approved-only',
    'Activator invia Teams o email, non avvia la pipeline. Il processo umano deve registrare una conferma valida prima di avviarla. Il Notebook verifica la prova; una notifica non equivale a una approvazione.'),
];
