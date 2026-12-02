import { useRef } from 'react';
import manifest from './generated/architectures.json';
import type { OptionId, RoundId } from './game';

const legends: Record<RoundId, string> = {
  round_1: 'An Eventhouse contains a KQL database. Blue blocks are tables and purple blocks are materialized views, not additional databases.',
  round_2: 'Eventhouse, KQL database and table are distinct levels. The KQL Queryset contains the query; its result and the source validation are not new items.',
  round_3: 'The Lakehouse contains tables. The Data Pipeline contains activities, including ForEach; Notebook activities select the two notebooks, which remain separate items.',
  round_4: 'The Lakehouse contains shared tables. The Notebook contains optimization logic; the objective function and result are not new Fabric items.',
  boss: 'Activator contains the rule, the Pipeline contains the activity and the Notebook contains application checks. Catalog, requests and audit are Lakehouse tables. Notification and approval are process steps.',
};

export function ArchitectureImage({ roundId, optionId }: { roundId: RoundId; optionId: OptionId }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const key: `${RoundId}_${OptionId}` = `${roundId}_${optionId}`;
  const diagram = manifest[key];
  const titleId = `architecture-${key}`;
  return <><figure className="space-y-400 rounded-2xl border bg-card p-400" aria-label="Solution architecture">
    <figcaption className="flex flex-wrap items-center justify-between gap-300">
      <h4 className="font-heading text-500 font-semibold">Solution architecture</h4>
      <button type="button" className="text-300 text-primary underline" onClick={() => dialog.current?.showModal()}>Enlarge image</button>
    </figcaption>
    <img className="h-auto w-full rounded-xl" src={diagram.src} alt={`${diagram.title}. ${diagram.description}`} />
    <p className="text-300 text-muted-foreground">Proposed architecture. {legends[roundId]} Arrows indicate calls, dependencies or reads and writes, not new items.</p>
  </figure>
    <dialog ref={dialog} aria-labelledby={titleId} className="m-auto max-h-screen w-stage max-w-full space-y-400 overflow-auto rounded-2xl border bg-card p-600 text-foreground backdrop:bg-background/80"
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.currentTarget.close();
        }
      }}>
      <div className="flex items-center justify-between gap-400">
        <h4 id={titleId} className="font-heading text-500 font-semibold">{diagram.title}</h4>
        <button type="button" className="rounded-xl border px-400 py-300 text-300 text-primary" onClick={() => dialog.current?.close()}>Close image</button>
      </div>
      <div className="overflow-auto"><img className="h-auto w-diagram max-w-diagram rounded-xl" src={diagram.src} alt={diagram.description} /></div>
      <p className="text-300 text-muted-foreground">Scroll the image to read every block. Press Esc or Close image to return to the explanation.</p>
    </dialog>
  </>;
}
