import { Activity, ArrowRight, Database, MapPin, ShieldCheck, Users, Workflow } from 'lucide-react';
import { lessons } from './teaching';
import { MilanoSkyline } from './MilanoSkyline';

const stations = [
  { title: 'Listen to the grid', icon: Activity, items: lessons.round_1.options.A.items,
    role: 'Grid sensors continuously send readings and reports, such as a voltage drop in a district. Eventstream MilanoGridStream collects these messages and routes them to Eventhouse MilanoGrid_EH. The Eventhouse hosts the KQL database GridOperations, where events are stored in tables. Reading and comparing these reports helps establish where and when problems occur. In round one, you decide how to prepare the data: handle duplicates, standardize timestamps and choose which information to retain.' },
  { title: 'Decide which signals to trust', icon: Database, items: lessons.round_2.options.A.items.filter(item => item.kind === 'KQL Queryset'),
    role: 'Sensors can send conflicting reports about the same district. KQL Queryset EmergencyAnalysis is the environment for writing and running queries: requests to analyze data. It connects to GridOperations and reads the same tables without creating another database. You can count recent readings, examine sensor history or seek confirmation from separate origins in the same interval. These criteria answer different questions: more messages do not imply greater accuracy, a positive history does not guarantee a correct reading, and different sensors may share an origin. In round two, choose how to distinguish a grid anomaly from a data error.' },
  { title: 'Prepare and coordinate recovery', icon: Workflow,
    items: [...lessons.round_3.options.A.items, ...lessons.round_4.options.A.items.filter(item => item.kind === 'Notebook')],
    role: 'Finding the fault is not enough: establish which interventions can start, which must wait and how to distribute available energy. Lakehouse MilanoGrid_LH stores grid components, connections and dependent services alongside recovery plans and validation outcomes. Notebook PlanRecovery uses this context to build a plan and order interventions. Notebook ValidateRecoveryStep checks the required conditions for each step in the grid model and records its outcome. Data Pipeline MilanoEmergencyRecovery coordinates notebook calls and sequential or parallel activities. Correct order depends on grid connections, not merely on the technical ability to start activities together. Notebook AllocateEmergencyPower compares energy allocation across districts and essential services using your chosen objective.' },
  { title: 'Decide what may start', icon: ShieldCheck,
    items: lessons.boss.options.A.items.filter(item => item.kind !== 'Lakehouse'),
    role: 'When signals meet an alarm condition, Activator BlackoutCommander detects it and triggers the configured response: a notification or Data Pipeline MilanoContainment. The pipeline coordinates plan activities. Notebook ValidateActionPolicy checks permitted actions, required approvals and outcome recording using explicitly defined rules. These checks are application logic implemented in the Notebook: Activator detects the condition but does not independently decide whether a grid intervention is safe or authorized. Receiving a notification is not approving an action. In the final round, choose which interventions start automatically and which await a human decision, considering urgency, consequences and reversibility.' },
];

export function MissionBriefing({ onEnter }: { onEnter: () => void }) {
  return <section aria-label="Mission briefing" className="space-y-600">
    <div className="mission-briefing-hero rounded-3xl border border-primary/30 bg-card p-600 lg:p-800">
      <MilanoSkyline className="briefing-city" />
      <div className="mission-briefing-copy">
        <p className="mb-300 flex items-center gap-200 text-300 font-semibold uppercase tracking-widest text-primary"><MapPin aria-hidden className="icon-size-300" />Milano · Data Control Room</p>
        <h1 className="font-heading text-hero-900 font-bold leading-hero-900">The city goes dark.<br />Your decisions start here.</h1>
        <p className="mt-400 text-500 leading-500">You are the data specialist in the Control Room. An unstable power grid puts hospitals, transport and districts under pressure. Coordinating recovery requires reliable information, not just more speed.</p>
        <button type="button" onClick={onEnter} className="mission-primary-action mt-600">
          Enter the Control Room<ArrowRight aria-hidden className="icon-size-300" />
        </button>
      </div>
    </div>

    <div className="grid gap-400 lg:grid-cols-3">
      <article className="rounded-2xl border bg-card p-600">
        <Users aria-hidden className="mb-300 icon-size-500 text-primary" />
        <h2 className="text-500 font-semibold">Your role</h2>
        <p className="mt-300 leading-400">Turn signals into decisions: interpret telemetry, verify dependencies and bound automation. You choose each strategy yourself and discover its consequences. This is a single-player mission.</p>
      </article>
      <article className="rounded-2xl border bg-card p-600">
        <MapPin aria-hidden className="mb-300 icon-size-500 text-primary" />
        <h2 className="text-500 font-semibold">Your location</h2>
        <p className="mt-300 leading-400">Milano. The power grid shows early instability: some districts are dark and the problem could spread to hospitals, the metro and essential services. From the Control Room, understand what is happening and coordinate interventions before the blackout spreads.</p>
      </article>
      <article className="rounded-2xl border bg-card p-600">
        <ShieldCheck aria-hidden className="mb-300 icon-size-500 text-primary" />
        <h2 className="text-500 font-semibold">Your mission</h2>
        <p className="mt-300 leading-400">Protect essential services, maintain trustworthy data and choose sustainable interventions. The Microsoft Fabric architecture uses Eventstream to collect signals, Eventhouse to analyze them, and notebooks and pipelines to prepare and coordinate interventions. Evaluate consumption, timeliness and risk together: no single indicator decides.</p>
      </article>
    </div>

    <section aria-label="Reference Fabric architecture" className="space-y-400">
      <div>
        <p className="mb-200 text-300 font-semibold uppercase tracking-widest text-primary">Control Room tools</p>
        <h2 className="font-heading text-hero-800 font-semibold">One platform. Different responsibilities.</h2>
        <p className="mt-300 text-400 leading-400 text-muted-foreground">This Microsoft Fabric design connects signal collection, analysis and intervention coordination. Eventstream receives sensor telemetry and routes it to Eventhouse: the KQL database contains tables and views analyzed through KQL Queryset. The Lakehouse stores grid components, the connections supporting hospitals and transport, and recovery plans. Notebooks use this data to prepare interventions; Data Pipelines coordinate execution. Activator detects alarm conditions and triggers configured actions. In each round, choose which data to retain, which signals to trust, how to order interventions and where to require human approval.</p>
      </div>
      <div className="grid gap-400 lg:grid-cols-2">{stations.map(({ title, icon: Icon, items, role }, index) =>
        <article key={title} className="rounded-2xl border bg-card p-600">
          <div className="flex items-center gap-300"><Icon aria-hidden className="icon-size-400 shrink-0 text-primary" /><h3 className="text-500 font-semibold"><span className="mr-200 font-numeric text-primary">0{index + 1}</span>{title}</h3></div>
          <p className="mt-400 leading-400">{role}</p>
          <ul className="mt-400 flex flex-wrap gap-200">{items.map(item => <li key={item.name} className="max-w-full rounded-xl border bg-muted px-300 py-200 text-300">
            <span className="font-semibold text-primary">{item.kind}</span><span className="block break-words font-monospace">{item.name}</span>
          </li>)}</ul>
        </article>)}</div>
    </section>

    <section aria-label="How to play" className="rounded-2xl border border-primary/30 bg-primary/10 p-600">
      <h2 className="text-500 font-semibold">Five decisions, one city to keep running</h2>
      <ol className="mt-400 grid list-inside list-decimal gap-400 lg:grid-cols-3">
        <li>Discover what is happening in Milano, the affected services and the problem to solve. Each animated scene loops through three narrative stages.</li>
        <li>Compare three strategies and the Fabric tools that would implement them. Select Make a decision, then choose your option and observe its consequences. The round timer starts only when you press Resume.</li>
        <li>After choosing, explore all three alternatives: items, configuration and trade-offs. Capacity Lab compares compute work in CU and retained storage. Gameplay does not require executing any workload.</li>
      </ol>
      <p className="mt-400 text-300 text-muted-foreground">All scenario data and metrics are synthetic, not live telemetry, measured consumption or cost estimates. Revisit the briefing and explanations without losing decisions or score. Analysis and scene playback pause the round timer; press Resume to restart it.</p>
    </section>
  </section>;
}
