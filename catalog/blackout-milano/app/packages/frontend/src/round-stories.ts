import type { OptionId, RoundId } from './game';

interface SceneFrame {
  title: string;
  caption: string;
}

interface SceneCard {
  label: string;
  states: readonly [string, string, string];
}

interface RoundStory {
  visual: 'telemetry' | 'diagnosis' | 'recovery' | 'allocation' | 'command';
  title: string;
  incident: string;
  optionLabels: Record<OptionId, string>;
  optionConsequences: Record<OptionId, string>;
  heading: string;
  question: string;
  cityTitle: string;
  cityCaption: string;
  situation: string;
  problem: string;
  decision: string;
  closing: string;
  observations: readonly [{ value: string; label: string }, { value: string; label: string }, { value: string; label: string }];
  frames: readonly [SceneFrame, SceneFrame, SceneFrame];
  cards: readonly SceneCard[];
  optionHints: Record<OptionId, string>;
}

export const roundStories: Record<RoundId, RoundStory> = {
  round_1: {
    visual: 'telemetry',
    title: 'The Data Storm',
    incident: 'Milano is receiving 28,000 events per second from two providers. Some messages are duplicated and timestamps use different formats.',
    optionLabels: {
      A: 'Normalize and deduplicate before saving.',
      B: 'Retain the raw data and build a clean operational view.',
      C: 'Aggregate every 10 seconds and retain detail only for critical assets.',
    },
    optionConsequences: {
      A: 'Clean reads and contained cost, but the original message representations are no longer available.',
      B: 'Raw data enables incident review; the clean view supports the Control Room.',
      C: 'The stream is lightweight and responsive, but aggregation limits detailed analysis.',
    },
    heading: 'The fault is in the grid. The first problem is in the data.',
    question: 'How will you organize ingestion, retention and operational reads?',
    cityTitle: 'MILANO',
    cityCaption: 'The city is waiting for a reliable signal.',
    situation: 'Milano receives 28,000 events per second from two providers. Some messages are duplicated and timestamps use different formats.',
    problem: 'The Control Room needs orderly, timely reads, but must also be able to revisit the received data when the incident is investigated later.',
    decision: 'Choose how to separate ingestion, retention and operational reads.',
    closing: '',
    observations: [{ value: '28,000', label: 'events/s' }, { value: '7%', label: 'duplicates' }, { value: '2', label: 'timestamp formats' }],
    frames: [
      { title: '01 · The grid speaks', caption: 'Sensors from two suppliers describe the same blackout. Hospitals, transport and districts depend on what you can understand.' },
      { title: '02 · The wave arrives', caption: '28,000 events arrive every second, but 7% repeat events already received. Dates and times also arrive in two formats: messages need preparation before comparison.' },
      { title: '03 · A strategy is needed', caption: 'You need both a clear view of the grid and the information to reconstruct the incident. Decide which data to retain and which transformations to apply.' },
    ],
    cards: [],
    optionHints: {
      A: 'An update policy transforms incoming messages and standardizes times. A materialized view maintains a deduplicated result.',
      B: 'A table retains original messages. From these, derive standardized timestamps and a deduplicated operational view, separating analysis from retention.',
      C: 'A materialized view summarizes events in 10-second intervals. A separate table retains detail for components classified as critical.',
    },
  },
  round_2: {
    visual: 'diagnosis',
    title: 'Phantom Blackout',
    incident: 'Three sensors across North, Center and South report a voltage drop on the same backbone. The continuity sensor serving a medical facility on that backbone does not record the same drop.',
    optionLabels: {
      A: 'Use the source with the most matching readings in the last ten minutes.',
      B: 'Give more weight to sensors with a more consistent history of correct readings.',
      C: 'Confirm the drop when two independent sources report it in the same interval.',
    },
    optionConsequences: {
      A: 'This is fast because it favors the most prevalent signal. But a source sending many matching readings can repeat the same error: quantity is not reliability.',
      B: 'This is more informed than simply counting messages, but historical reliability may not describe a sensor during a new crisis.',
      C: 'This reduces the risk of counting the same error twice. However, you must know whether the sensors truly have separate origins.',
    },
    heading: 'Three districts raise the alarm. The signals disagree.',
    question: 'Which criterion will you use to decide whether the blackout is real?',
    cityTitle: 'GRID OR NOISE?',
    cityCaption: 'Before acting, you need to trust the diagnosis.',
    situation: 'Three sensors across North, Center and South report a drop on the same backbone. The independent sensor at the connected medical facility does not record the same drop.',
    problem: 'Readings may reflect a real fault, a faulty sensor, a delayed message or sensors sharing the same origin.',
    decision: 'Choose a criterion to turn conflicting signals into a diagnosis.',
    closing: '',
    observations: [{ value: '3', label: 'districts' }, { value: '?', label: 'hospital confirmation' }, { value: 'Sources', label: 'to verify' }],
    frames: [
      { title: '01 · Alarms arrive', caption: 'Districts report a voltage drop. The Control Room starts checking: an alarm is not yet a diagnosis.' },
      { title: '02 · Readings diverge', caption: 'Hospitals do not confirm it. Faulty sensors, delays and shared origins can distort what looks like agreement between measurements.' },
      { title: '03 · Choose the criterion', caption: 'Compare three diagnostic strategies on the same events. Before declaring a fault, you need to know which evidence supports it.' },
    ],
    cards: [
      { label: 'Districts', states: ['Drop reported', 'Alarms present', 'Evidence to compare'] },
      { label: 'Hospitals', states: ['No confirmation', 'Conflicting readings', 'Diagnosis needed'] },
      { label: 'Origins', states: ['Sensors to verify', 'Possible delays', 'Criterion to choose'] },
    ],
    optionHints: {
      A: 'Select the source with the most matching readings in the recent window.',
      B: 'Calculate how often the sensor reported correctly in its past readings.',
      C: 'Look for confirmation in the same interval and verify that the sensors truly have separate origins.',
    },
  },
  round_3: {
    visual: 'recovery',
    title: 'Recovery Under Pressure',
    incident: 'A power line supplies a hospital, a metro station and other district services. All need restoration, but depend on a backbone and intermediate components that are still offline.',
    optionLabels: {
      A: 'Restore the infrastructure supporting the hospital, metro and other services first, verifying each step.',
      B: 'Restore the hospital, metro and local services in parallel, up to three interventions at a time.',
      C: 'Power the hospital and metro immediately and defer other services, without waiting for the full dependency sequence.',
    },
    optionConsequences: {
      A: 'The first step is not the most visible service, but it establishes the required conditions. The hospital, metro and other services start after their supporting dependencies.',
      B: 'Visible services return quickly, but may use the same backbone before it is ready. Speed does not remove a dependency.',
      C: 'Capacity quickly focuses on the most visible services. This can work if the necessary dependencies are available, but does not create missing prerequisites.',
    },
    heading: 'Restarting everything at once could black out the city again.',
    question: 'Which intervention plan will you choose to restore the hospital?',
    cityTitle: 'RELIGHT MILANO',
    cityCaption: 'Urgency does not remove dependencies.',
    situation: 'The hospital, metro and other services await restoration. Their power supply depends on a shared backbone and intermediate components.',
    problem: 'The hospital is still offline and the Control Room must define a recovery plan. Time is limited: decide which interventions to start and in which order.',
    decision: 'Choose the intervention plan to restore the hospital.',
    closing: '',
    observations: [{ value: '1', label: 'shared line' }, { value: 'Order', label: 'to choose' }, { value: 'Outcomes', label: 'to verify' }],
    frames: [
      { title: '01 · Services are waiting', caption: 'The hospital, metro and other services need to return online. The same infrastructure connects requests that appear separate.' },
      { title: '02 · The dependency is hidden', caption: 'The most urgent service may depend on a backbone or intermediate component that is still offline.' },
      { title: '03 · Prepare recovery', caption: 'The plan must specify whether to start with the visible service or the infrastructure needed to make it available.' },
    ],
    cards: [
      { label: 'Shared line', states: ['Status to verify', 'Common dependency', 'Planning constraint'] },
      { label: 'Hospital / metro', states: ['Services waiting', 'Shared power supply', 'Conditions to verify'] },
      { label: 'Districts', states: ['Recovery requests', 'Loads to coordinate', 'Order to choose'] },
    ],
    optionHints: {
      A: 'The plan orders components by dependency and verifies each step before proceeding.',
      B: 'The pipeline starts up to three interventions at once and combines their outcomes in a final check.',
      C: 'The plan prioritizes components supplying essential services, but still needs to verify all their dependencies.',
    },
  },
  round_4: {
    visual: 'allocation',
    title: 'The Last Megawatts',
    incident: 'Remaining energy cannot restore everything. You have 100 units available and data on population, essential services and grid fragility.',
    optionLabels: {
      A: 'Distribute energy to restore power to as many citizens as possible.',
      B: 'Prioritize hospitals and other highly critical services.',
      C: 'Choose the plan that reduces the risk of a second blackout.',
    },
    optionConsequences: {
      A: 'This maximizes visible coverage, but may allocate energy to fragile components that increase the risk of another blackout.',
      B: 'This protects essential services, but does not guarantee a reduction in grid fragility that could cause another blackout.',
      C: 'This gives up maximum citizen or service coverage to protect fragile dependencies. In this comparison it supplies 6,000 citizens and protects two critical services, avoiding the most vulnerable links.',
    },
    heading: 'There is not enough energy for everyone. Decide what to protect.',
    question: 'Which outcome will you protect with the available energy?',
    cityTitle: 'LIMITED ENERGY',
    cityCaption: 'Same budget. Different consequences.',
    situation: 'Remaining energy cannot power every district and service. Choose which outcomes should receive the 100 available units.',
    problem: 'Each plan protects a different outcome: more citizens, more critical services or a grid less exposed to another blackout.',
    decision: 'Choose the outcome that should guide energy allocation.',
    closing: '',
    observations: [{ value: '100', label: 'energy units' }, { value: 'Same', label: 'data and constraints' }, { value: '3', label: 'objectives' }],
    frames: [
      { title: '01 · Demand exceeds supply', caption: 'You can distribute 100 energy units, but they are not enough for everyone. All three strategies must respect the same supply limit.' },
      { title: '02 · Priorities compete', caption: 'A densely populated district, an essential service and a fragile line have different needs. Choosing a priority changes who is protected and which risks remain.' },
      { title: '03 · Choose the objective', caption: 'The Notebook compares plans using an explicit criterion. You are not choosing a new tool, but the result you want to achieve.' },
    ],
    cards: [
      { label: 'Population', states: ['Demand to meet', 'Coverage to assess', 'Possible objective'] },
      { label: 'Essential services', states: ['Priority loads', 'Criticality to weigh', 'Possible objective'] },
      { label: 'Dependencies', states: ['Grid constraints', 'Fragility to assess', 'Possible objective'] },
    ],
    optionHints: {
      A: 'The plan seeks the maximum number of citizens restored within the budget.',
      B: 'The plan weights service criticality and prioritizes essential services.',
      C: 'The plan penalizes choices that rely on the most fragile grid links.',
    },
  },
  boss: {
    visual: 'command',
    title: 'Ninety Seconds',
    incident: 'Grid frequency becomes unstable again. The plan proposes activating a reserve, limiting demand and, if necessary, isolating the line shared by two hospitals. You have 90 seconds to decide which actions can start.',
    optionLabels: {
      A: 'Start everything automatically, including isolating the line shared by two hospitals.',
      B: 'Automatically activate the reserve and limit demand; prepare approval for line isolation.',
      C: 'Send a recommendation and await human approval even for the reserve and demand limit.',
    },
    optionConsequences: {
      A: 'This is the fastest choice, but also authorizes irreversible actions without distinguishing their impacts.',
      B: 'This preserves speed where risk is bounded and blocks irreversible consequences until explicitly authorized.',
      C: 'This preserves complete control, but even reversible actions wait until an authorized person responds.',
    },
    heading: 'Ninety seconds to decide how much to automate.',
    question: 'Which actions can start automatically, and which must await authorization?',
    cityTitle: 'FINAL WINDOW',
    cityCaption: 'Detecting risk does not authorize every action.',
    situation: 'Grid frequency becomes unstable again. Two hospitals depend on the same line and 90 seconds remain to organize the response.',
    problem: 'Activating the reserve and limiting demand are reversible: they can be undone to restore the previous state. Isolating the shared line is irreversible for this process: it also cuts power to both hospitals and the system has no automatic restoration.',
    decision: 'Choose the boundary between detection, authorization and execution.',
    closing: '',
    observations: [{ value: '85%+', label: 'synthetic capacity' }, { value: '2', label: 'hospitals' }, { value: '90 s', label: 'game window' }],
    frames: [
      { title: '01 · The condition triggers', caption: 'Frequency becomes unstable and two hospitals share the same line. The rule detects the signal; execution is not yet authorized.' },
      { title: '02 · The plan has different impacts', caption: 'Activating the reserve and limiting demand can be undone. Isolating the shared line also disconnects hospitals and has no automatic restoration.' },
      { title: '03 · Bound the automation', caption: 'Choose which interventions can start automatically and which need a human decision. The alarm rule stays the same: execution control changes.' },
    ],
    cards: [
      { label: 'Reversible actions', states: ['To prepare', 'Undo path to verify', 'Not yet executed'] },
      { label: 'High impact', states: ['To assess', 'Consequences to verify', 'Not yet executed'] },
      { label: 'Authorization', states: ['Scope to choose', 'Checks to define', 'Strategy required'] },
    ],
    optionHints: {
      A: 'The automatic response also authorizes shared-line isolation, disconnecting both hospitals without automatic restoration.',
      B: 'The rule activates the reserve and limits demand; it records line isolation as pending approval.',
      C: 'The rule starts no interventions: an authorized person must approve even the reserve and demand limit.',
    },
  },
};
