import type { OptionId, RoundId } from './game';

export interface FabricItem {
  kind: string;
  name: string;
  role: string;
}

export interface Lesson {
  activate: string;
  items: readonly FabricItem[];
  steps: readonly string[];
  selection: string;
  tradeoff: string;
  takeaway: string;
  cu: number[];
}

export interface RoundLesson {
  objective: string;
  introduction: string;
  principle: string;
  stack: readonly string[];
  sources: readonly { url: string; supports: string }[];
  options: Record<OptionId, Lesson>;
}

const rtiItems: readonly FabricItem[] = [
  { kind: 'Eventstream', name: 'Ingestion', role: 'Receives supplier readings and reports and routes the stream to the destination KQL database in the Eventhouse.' },
  { kind: 'Eventhouse', name: 'Real-time processing', role: 'Hosts KQL databases and provides resources to ingest and analyze events.' },
  { kind: 'KQL Database', name: 'Queryable data', role: 'Organizes data in tables and materialized views: query results maintained over time. Transformations, retention and operational reads are defined here.' },
];
const queryItems: readonly FabricItem[] = [
  rtiItems[1], rtiItems[2],
  { kind: 'KQL Queryset', name: 'Analysis', role: 'The environment for writing and running queries and comparing the three strategies. It stores queries, not a second copy of the entire database.' },
];
const recoveryItems: readonly FabricItem[] = [
  { kind: 'Data Pipeline', name: 'Orchestration', role: 'Calls notebooks and coordinates activities: which must await earlier completion and which may start together. It does not calculate the electrical constraints of the grid itself.' },
  { kind: 'Notebook', name: 'Planning', role: 'Runs code that reads grid connections and builds a recovery plan using the selected criterion.' },
  { kind: 'Notebook', name: 'Validation', role: 'Checks that required components are available for each intervention and records whether the step is allowed, completed or deferred.' },
  { kind: 'Lakehouse', name: 'Context and results', role: 'Stores dependencies, recovery plans and validation outcomes. These are tables in the same analytical storage, not separate items.' },
];
const allocationItems: readonly FabricItem[] = [
  { kind: 'Lakehouse', name: 'Context and constraints', role: 'Stores districts, essential services, dependencies and allocation plans. All three alternatives use the same inputs.' },
  { kind: 'Notebook', name: 'Optimization', role: 'Compares plans within the energy budget and saves the selected plan, its criterion and the constraints it satisfies.' },
];
const commandItems: readonly FabricItem[] = [
  { kind: 'Activator', name: 'Detection', role: 'Contains the rule detecting the critical condition and can trigger a pipeline or a notification.' },
  { kind: 'Data Pipeline', name: 'Coordinated execution', role: 'Coordinates plan activities after an authorized start and distinguishes permitted actions from pending requests.' },
  { kind: 'Notebook', name: 'Application policy', role: 'Checks allowed actions, conditions, approvals and the ability to undo interventions.' },
  { kind: 'Lakehouse', name: 'Operational audit', role: 'Stores the action catalog, approval requests and outcomes as tables in the same analytical storage.' },
];

const streamSource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/event-streams/overview', supports: 'event ingestion and routing to Fabric destinations.' };
const eventhouseSource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/eventhouse', supports: 'Eventhouse hosting KQL databases, tables and events for analysis.' };
const viewSource = { url: 'https://learn.microsoft.com/en-us/kusto/management/materialized-views/materialized-view-use-cases?view=microsoft-fabric', supports: 'KQL materialized views for deduplication and time-based aggregation.' };
const retentionSource = { url: 'https://learn.microsoft.com/en-us/kusto/management/retention-policy?view=microsoft-fabric', supports: 'independent retention for tables and views; nonpersisted ingress with zero retention and a transactional update policy.' };
const updateSource = { url: 'https://learn.microsoft.com/en-us/kusto/management/update-policy?view=microsoft-fabric', supports: 'ingestion-time transformation into target tables with distinct schemas and policies.' };
const querySource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/kusto-query-set', supports: 'selecting the KQL database and executing queries in a Queryset; diagnostic criteria are scenario logic.' };
const foreachSource = { url: 'https://learn.microsoft.com/en-us/fabric/data-factory/foreach-activity', supports: 'pipeline ForEach, Sequential, Items and Batch count concurrency limits.' };
const notebookSource = { url: 'https://learn.microsoft.com/en-us/fabric/data-factory/notebook-activity', supports: 'pipeline Notebook activities, notebook selection and parameters.' };
const lakehouseSource = { url: 'https://learn.microsoft.com/en-us/fabric/data-engineering/lakehouse-overview', supports: 'Lakehouse Delta tables and Spark notebooks to read, transform and write data.' };
const activatorSource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/data-activator/activator-trigger-fabric-items', supports: 'item selection in Activator Action; passing parameters to items in preview.' };
const notificationSource = { url: 'https://learn.microsoft.com/en-us/fabric/real-time-intelligence/data-activator/activator-introduction', supports: 'condition detection, triggering Fabric items and Teams or email notifications.' };

export const lessons: Record<RoundId, RoundLesson> = {
  round_1: {
    objective: 'Technology enables all three strategies. The requirement decides which to choose.',
    introduction: 'Eventstream receives events and routes them into the KQL database in the Eventhouse. All alternatives use the same items: the data path changes, from originals to transformed tables and monitoring views.',
    principle: 'The lowest consumption does not always win. Here you must reconstruct the incident: retaining raw data, the messages in their original received form, is a requirement, not waste to eliminate.',
    stack: ['Eventstream', 'Eventhouse', 'KQL Database'],
    sources: [streamSource, eventhouseSource, viewSource, retentionSource, updateSource],
    options: {
      A: {
        activate: 'Build normalized, deduplicated operational data without a complete archive of everything received.',
        items: rtiItems,
        steps: [
          'In the workspace, select Eventstream and an Eventhouse destination connected to the KQL database.',
          'Define GridIngress as a transient table: zero retention means no persistent raw archive, with recoverability disabled. A transactional update policy transforms incoming data into GridClean, standardizing event timestamps.',
          'Define GridOperational on GridClean as a materialized view, maintaining a result without duplicates sharing SessionId and EventId, the session and event identifiers. Define conflict handling and the historical lookback window. This is a KQL deduplication rule, not an Eventstream exactly-once delivery guarantee.',
          'Operational queries read GridOperational. Original data is not a queryable archive: the clean result cannot reconstruct every received copy and representation.',
        ],
        selection: 'Eventstream handles continuous arrival; the KQL database transforms messages and supplies deduplicated operational reads. This supports current-state monitoring but does not keep a complete archive for later investigation.',
        tradeoff: 'Transformation and view maintenance still require compute. More importantly, losing originals prevents checking every copy and representation received. The incident reconstruction requirement remains unmet.',
        takeaway: 'Cleaner data does not replace retained original data.',
        cu: [5, 8, 10, 9, 7, 6, 5, 5, 4, 4, 4, 4],
      },
      B: {
        activate: 'Separate two needs: retaining original events for incident analysis and providing clean operational reads.',
        items: rtiItems,
        steps: [
          'Select Eventstream and route events, without removing copies, into the raw table in the KQL database.',
          'Set GridRaw retention to cover the required investigation period. Retain the original payload, EventId, provenance, provider timestamp and receipt timestamp.',
          'An update policy writes GridNormalized with comparable timestamps without changing GridRaw. Create GridOperational on GridNormalized as a materialized view maintaining an operational result without duplicates of the same SessionId and EventId.',
          'Query GridOperational for monitoring and return to GridRaw for incident reconstruction. Original table, normalized table and view remain in the same KQL database. Set their retention independently: view expiry does not automatically delete source-table data.',
        ],
        selection: 'The items are the same as A, but retention differs. The decisive requirement is returning to what actually arrived, not only what was selected for display.',
        tradeoff: 'More data is retained and transformed. That cost is justified by incident reconstruction: compare consumption against the requirement fulfilled, not against an absolute minimum.',
        takeaway: 'The best choice may consume more because it preserves the value you need.',
        cu: [8, 10, 12, 12, 11, 10, 9, 9, 8, 8, 8, 8],
      },
      C: {
        activate: 'Keep ten-second summaries and retain full detail only for components classified as critical to essential services.',
        items: rtiItems,
        steps: [
          'Select Eventstream and the same KQL database. The ingress table receives events; an update policy transforms and writes normalized data.',
          'Define Grid10s on GridNormalized as a materialized view maintaining district summaries in ten-second intervals: counts, minima, maxima and averages rather than the complete sequence of readings.',
          'A second update policy selects critical-component events and retains full rows in GridCritical. Define critical membership in the model: Fabric does not decide this classification automatically.',
          'Keep GridIngress and GridNormalized briefly, and Grid10s and GridCritical longer. Retention defines when data may expire. Once source detail is lost, summaries cannot reconstruct all individual noncritical events.',
        ],
        selection: 'This answers a different question: observing grid trends while keeping detail for selected priority components. The items are the same, but granularity differs: one record per event versus one summary per interval.',
        tradeoff: 'Summaries can reduce retained detail, but an average does not preserve order, individual variations or all evidence. A lower synthetic CU profile does not make C suitable for the forensic requirement.',
        takeaway: 'Saving resources by discarding information helps only if that information will not be needed.',
        cu: [4, 6, 7, 6, 5, 4, 3, 3, 3, 3, 3, 3],
      },
    },
  },
  round_2: {
    objective: 'Same data and KQL engine. The rule for trusting an alarm changes.',
    introduction: 'Open a KQL Queryset connected to the database. All three alternatives read the same events and change only how reports are interpreted.',
    principle: 'Counting messages, measuring past behavior and seeking independent confirmation answer different questions. A more complex query cannot make the wrong measurement correct.',
    stack: ['Eventhouse', 'KQL Database', 'KQL Queryset'],
    sources: [eventhouseSource, querySource],
    options: {
      A: {
        activate: 'Temporarily entrust diagnosis to the source with the most recent readings in the district.',
        items: queryItems,
        steps: [
          'In KQL Queryset, select an Eventhouse / KQL Database source and connect to the database.',
          'Select DetectByAuthoritativeSource and read GridTelemetry. SessionId limits analysis to this game; EventId identifies copies of an event. Deduplicate the result and consider the last ten minutes.',
          'Count readings by AssetId, the sensor or component identifier, and district. Select the most frequent source; LatestTimestamp is the time of its latest reading, not certification of accuracy.',
          'Before treating the source as authoritative, verify the measurement: this query selects reading frequency, not sensor accuracy or consistency.',
        ],
        selection: 'The Queryset organizes the comparison; the KQL database performs the calculation. A single source can be appropriate when its authority is verified, not merely because it sends more messages.',
        tradeoff: 'A source with many readings may dominate even when measuring incorrectly. Two messages representing the same observation with different identifiers may also look distinct. Check how data originates, not just its count.',
        takeaway: 'The most frequent source is not automatically the most reliable.',
        cu: [3, 4, 5, 4, 3, 3, 2, 2, 2, 2, 2, 2],
      },
      B: {
        activate: 'Use history to estimate asset reliability before weighting its signals.',
        items: queryItems,
        steps: [
          'In the same KQL Queryset, select the KQL database and DetectByReliability. Keep SessionId and the period unchanged to compare criteria on the same data.',
          'The query deduplicates results and calculates TotalTicks and OkTicks, readings with status OK, by sensor and district. ReliabilityScorePct is the percentage of OK readings used as a historical score.',
          'Define how the ranking becomes a weight: how much influence each source has. The starting query does not already apply this weighted decision; an OK status alone does not prove a correct grid measurement.',
          'Define valid history, exclude identified contaminated intervals and explicitly specify the rule converting historical score into weight.',
        ],
        selection: 'KQL provides event-history aggregations. Value comes from the quality of that history and validation of the criterion, not from adding another item.',
        tradeoff: 'The score depends on the selected history. An anomalous period or misclassified status can favor the wrong source. Explain why the period and statuses are suitable for evaluating the sensor.',
        takeaway: 'A historical score is a hypothesis to validate, not a guarantee of truth.',
        cu: [5, 7, 8, 7, 6, 5, 4, 4, 3, 3, 3, 3],
      },
      C: {
        activate: 'Seek confirmation from independent origins in the same time window before declaring an anomaly.',
        items: queryItems,
        steps: [
          'Select the KQL database and DetectByConsensus in KQL Queryset and filter the same session.',
          'Remove copies sharing EventId and consider DEGRADED and OFFLINE statuses. Group reports for the same district into one-minute intervals to compare the same moment.',
          'The starting query counts distinct AssetId values and requires at least two reports. Different identifiers do not prove independent origins: two sensors may share a gateway collecting and forwarding their messages.',
          'Verify each sensor origin. If sensors share an origin, extend the rule to count it only once. Also define timestamp alignment and late-arriving reading handling.',
        ],
        selection: 'Seek confirmation from sources that do not share the same possible error. The Queryset and database stay the same: diagnosis quality depends on provenance and the rule expressed in KQL.',
        tradeoff: 'A second confirmation can take time and require additional provenance data. Without verifying independence, two sensors may confirm a shared error rather than a grid fault.',
        takeaway: 'Counting independent origins differs from counting messages or identifiers.',
        cu: [6, 8, 9, 8, 7, 6, 5, 4, 4, 4, 3, 3],
      },
    },
  },
  round_3: {
    objective: 'The pipeline coordinates activities. The plan must respect grid connections.',
    introduction: 'The Lakehouse stores which components must be available before a service can restart. One notebook builds the plan; another validates each step. The recovery pipeline coordinates execution.',
    principle: 'Before increasing parallelism, establish which activities can genuinely start together.',
    stack: ['Data Pipeline', 'Notebook', 'Lakehouse'],
    sources: [foreachSource, notebookSource, lakehouseSource],
    options: {
      A: {
        activate: 'Build a dependency-first plan: a service can restart only after the infrastructure it depends on.',
        items: recoveryItems,
        steps: [
          'Define the dependency table in the Lakehouse, describing which components must be available before others.',
          'Open the recovery pipeline, add a Notebook activity and select the notebook calculating dependency-first order.',
          'Add a ForEach activity in Sequential mode and call the validation notebook for each step.',
          'Record checks in recovery_runs and require a successful preceding stage before the next starts. A reference sequence is backbone, hospital, metro, districts.',
        ],
        selection: 'The Data Pipeline coordinates notebook calls; the planning notebook establishes order and the validation notebook checks each step. The Lakehouse retains plans and outcomes. Sequence matters when services share components that must be ready first.',
        tradeoff: 'Waiting for each outcome lengthens the path but avoids treating a service as ready before its infrastructure. Not every activity must always wait for all others: the model must distinguish real constraints from independent interventions.',
        takeaway: 'Correct order comes from the dependency model, not just the parallelism setting.',
        cu: [4, 7, 8, 7, 8, 7, 6, 7, 6, 5, 4, 3],
      },
      B: {
        activate: 'Prepare an activity branch per district and allow up to three concurrent iterations. Compare final outcomes to validate the overall plan.',
        items: recoveryItems,
        steps: [
          'Select the Lakehouse and ask the planning notebook for parallel-districts: an intervention list organized by district.',
          'In the same Data Pipeline, select ForEach, which repeats checks for each district. Disable Sequential and set Batch count to three: this permits up to three concurrent iterations, not a guarantee that all are always active.',
          'Call the validation notebook as a Notebook activity for each district. Concurrent branches record outcomes in recovery_runs; a shared check reads them after all branches complete.',
          'Before authorizing the plan, check whether districts share a line or other resources. A limit of three controls concurrent iterations; it does not prove electrical independence.',
        ],
        selection: 'The same pipeline and notebooks organize concurrent branches. This helps when activities do not interfere and resources suffice. ForEach limits computer work; the connection model must establish grid compatibility.',
        tradeoff: 'Elapsed time may fall, but more activities need resources in the same interval. The CU chart shows notebook and pipeline compute, not electrical current. Keep these checks separate.',
        takeaway: 'Less elapsed time does not automatically mean less consumption or less risk.',
        cu: [10, 18, 22, 16, 8, 4, 2, 1, 1, 1, 1, 1],
      },
      C: {
        activate: 'Prioritize hospitals and emergency services over deferrable demand. The plan must still consider the lines and components supplying them.',
        items: recoveryItems,
        steps: [
          'Add essential-service classification in the Lakehouse. The planning notebook reads it alongside grid connections.',
          'Call the planning notebook from the Data Pipeline using critical-first. It lists essential services before deferrable demand.',
          'A ForEach activity traverses the list and calls the validation notebook for each intervention. Record both permitted and deferred steps in recovery_runs.',
          'Compare the plan with asset_dependencies: a backbone not classified as a critical service can still be indispensable to a hospital.',
        ],
        selection: 'The notebook applies service priority; the pipeline coordinates the resulting activities without removing dependency constraints.',
        tradeoff: 'A hospital can have the highest priority while depending on a shared backbone supplying several areas. Focusing only on the recipient can defer the infrastructure needed for its restoration.',
        takeaway: 'Service priority does not always equal dependency priority.',
        cu: [6, 10, 12, 10, 8, 6, 5, 4, 4, 3, 3, 2],
      },
    },
  },
  round_4: {
    objective: 'Same energy budget, same data. The optimization objective changes.',
    introduction: 'The optimization notebook reads the same districts, essential services and connections from the Lakehouse. It compares plans within a common budget of 100 energy units: game units, not Fabric CU.',
    principle: 'Technology can compare plans, but you define the criterion. Serving more citizens, protecting more essential services and reducing grid fragility lead to different results.',
    stack: ['Lakehouse', 'Notebook'],
    sources: [lakehouseSource, notebookSource],
    options: {
      A: {
        activate: 'Among plans satisfying budget and grid constraints, choose the one supplying the most citizens.',
        items: allocationItems,
        steps: [
          'Open the Lakehouse in the workspace and select district, essential-service and dependency tables.',
          'Open the optimization notebook, attach the Lakehouse and set the common energy budget to 100.',
          'Define the population objective in notebook code: compare feasible plans and prioritize the number of citizens served.',
          'Save the plan, objective and constraints in recovery_allocations. In this comparison A allocates 100 units, serves 8,000 citizens and protects one critical service.',
        ],
        selection: 'The Lakehouse retains common inputs and comparison results; the Notebook calculates with Spark. The objective function is the code rule preferring one plan over another, not a built-in Lakehouse option.',
        tradeoff: 'Maximum coverage can leave a fragile dependency or highly critical services with few users exposed.',
        takeaway: 'Optimizing the most visible number may overlook the most important constraint.',
        cu: [7, 9, 11, 9, 7, 5, 3, 2, 2, 2, 2, 2],
      },
      B: {
        activate: 'Allocate energy by valuing essential-service continuity more highly, even when those services serve fewer people than a large residential district.',
        items: allocationItems,
        steps: [
          'Select the same Lakehouse and notebook without changing inputs or the energy budget.',
          'Set the critical-services objective in the optimization notebook and assign explicit service weights.',
          'Compare feasible plans by the priority of protected services. An essential service can outweigh a larger population: make that choice explicit in the model.',
          'Save the result in recovery_allocations. B allocates 100 units, serves 5,000 citizens and protects three critical services.',
        ],
        selection: 'The notebook reads the same data but ranks plans by protected-service priority. The criterion changes, not the product.',
        tradeoff: 'More essential services are protected but fewer citizens receive power than in the population plan. Shared-link failure risk remains: still check for cascading outages.',
        takeaway: 'Protecting more critical services and minimizing systemic risk are not the same objective.',
        cu: [8, 11, 13, 11, 8, 6, 4, 3, 2, 2, 2, 2],
      },
      C: {
        activate: 'Choose the modeled plan that avoids concentrating recovery on fragile links and contains the risk of a second blackout.',
        items: allocationItems,
        steps: [
          'Select the Lakehouse and optimization notebook with the same data and budget of 100.',
          'Set resilience, the ability to withstand new faults, as the objective. Define a function penalizing fragile links: coefficients are model weights to validate, not Fabric-certified probabilities.',
          'Compare feasible plans and penalize excessive reliance on fragile links. This may select a different plan from maximum population or service coverage.',
          'Save the plan, coefficients and constraints in recovery_allocations. C allocates 100 units, serves 6,000 citizens and protects two critical services, excluding the modeled fragile dependencies.',
        ],
        selection: 'Use resilience when avoiding another interruption is the dominant objective. The Notebook makes fragility weights explicit; the Lakehouse preserves data and results for repeatable comparison. Neither guarantees a model of every possible fault.',
        tradeoff: 'Accept less than maximum citizen or service coverage to contain overall system risk. This trade-off is valuable only if modeled connections and fragility represent what needs protection.',
        takeaway: 'A good plan states both what it protects and what it gives up.',
        cu: [10, 14, 16, 13, 10, 7, 5, 3, 3, 2, 2, 2],
      },
    },
  },
  boss: {
    objective: 'Activator detects when to intervene. The execution process decides what can start.',
    introduction: 'Activator detects the alarm, the containment pipeline coordinates activities and the policy notebook checks rules before permitting actions. The Lakehouse records requests and decisions. Authorization, approval and undo checks must be implemented: choosing Activator does not add them automatically.',
    principle: 'Automating a decision is not enough: bound the possible damage and the time needed to authorize it.',
    stack: ['Activator', 'Data Pipeline', 'Notebook', 'Lakehouse'],
    sources: [activatorSource, notificationSource, notebookSource, lakehouseSource],
    options: {
      A: {
        activate: 'The critical condition automatically starts the entire plan, including shared-line isolation.',
        items: commandItems,
        steps: [
          'Open Activator and define the monitored object and alarm condition. The 85% belongs to the game emergency data: it is not the CU utilization of the capacity hosting this app.',
          'In Action, select Run Pipeline and the containment pipeline from the catalog. Activator parameter passing is in preview: names and types must match the pipeline.',
          'Add a Notebook activity to the pipeline and select the policy notebook in all-actions mode, admitting the entire plan. It reads interventions from the action_catalog Lakehouse table.',
          'Reserve activation and demand limitation are permitted alongside irreversible shared-line isolation without human approval; action_audit records outcomes.',
        ],
        selection: 'Activator detects, the pipeline coordinates and the notebook applies rules. This choice prioritizes speed by granting the process a broad action scope.',
        tradeoff: 'If the alarm is wrong, a high-impact action can still start. Detecting a threshold and authorizing its consequences are different responsibilities.',
        takeaway: 'A trigger is not universal authorization to act.',
        cu: [12, 20, 24, 18, 12, 8, 5, 4, 3, 3, 2, 2],
      },
      B: {
        activate: 'Automate only reserve activation and demand limitation; line isolation remains pending approval.',
        items: commandItems,
        steps: [
          'Select the same Activator rule and containment pipeline: the starting condition does not change.',
          'Call the policy notebook in reversible-only mode. It checks the allowlist of permitted actions, preconditions, permissions and rollback: a verified procedure for undoing effects where possible.',
          'Reserve activation and demand limitation enter the automatic path. Write a pending-approval request for shared-line isolation in action_requests without starting that intervention.',
          'Define who may approve, how decisions are recorded and how the notebook validates them. A parameter name or reversible label does not replace checks; action_audit records admitted, deferred and rejected actions.',
        ],
        selection: 'Keep speed where the impact radius is bounded. The items are the same as A: the implemented authorization boundary changes.',
        tradeoff: 'This needs a reliable action catalog, a tested undo procedure and an authorized approval process. An action named reversible is not automatically safe: Activator cannot infer effects from its name.',
        takeaway: 'Controlled automation also defines what must not start.',
        cu: [8, 13, 16, 12, 9, 6, 5, 4, 3, 3, 2, 2],
      },
      C: {
        activate: 'The rule sends a recommendation and starts neither reversible actions nor line isolation.',
        items: commandItems,
        steps: [
          'In Activator, select a Teams or email notification instead of Run Pipeline. The message describes the alarm and recommendation; this rule does not automatically start the pipeline.',
          'An authorized person reviews all three actions and records a decision. No plan intervention executes automatically before approval.',
          'After verification, the authorized process starts the containment pipeline; the policy notebook validates approval before permitted activities and records outcomes in the Lakehouse.',
          'Design approval beyond the notification: sending a message does not collect valid confirmation or ensure the 90-second window is met.',
        ],
        selection: 'Choose notification when every action requires human evaluation. Pipeline, notebook and Lakehouse remain the later execution path, not the automatic rule action.',
        tradeoff: 'Control increases, but human availability and response times must be assured. Lower synthetic CU does not measure waiting cost or the risk of intervening too late.',
        takeaway: 'Human decision time matters as much as technology response time.',
        cu: [3, 5, 6, 5, 4, 3, 2, 2, 2, 2, 2, 2],
      },
    },
  },
};

export const intervalSeconds = 10;

export function summarizeCu(values: readonly number[]) {
  if (values.length !== 12 || values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error('The CU model requires 12 finite, nonnegative interval averages.');
  }
  return {
    peak: Math.max(...values),
    total: values.reduce((sum, value) => sum + value * intervalSeconds, 0),
  };
}
