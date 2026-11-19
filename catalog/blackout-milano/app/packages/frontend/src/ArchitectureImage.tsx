import { useRef } from 'react';
import manifest from './generated/architectures.json';
import type { OptionId, RoundId } from './game';

const legends: Record<RoundId, string> = {
  round_1: 'Un Eventhouse contiene un database KQL. I blocchi azzurri sono tabelle e quelli viola viste materializzate, non altri database.',
  round_2: 'Eventhouse, database KQL e tabella sono livelli distinti. Il KQL Queryset contiene la query; il risultato e la verifica delle origini non sono nuovi item.',
  round_3: 'Il Lakehouse contiene tabelle. La Data Pipeline contiene attività, incluso ForEach; le attività Notebook selezionano i due notebook, che restano item separati.',
  round_4: 'Il Lakehouse contiene le tabelle condivise. Il Notebook contiene la logica di ottimizzazione; funzione obiettivo e risultato non sono nuovi item Fabric.',
  boss: 'Activator contiene la regola, la Pipeline contiene l’attività e il Notebook contiene i controlli applicativi. Catalogo, richieste e audit sono tabelle del Lakehouse. Notifica e approvazione sono passi del processo.',
};

export function ArchitectureImage({ roundId, optionId }: { roundId: RoundId; optionId: OptionId }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const key: `${RoundId}_${OptionId}` = `${roundId}_${optionId}`;
  const diagram = manifest[key];
  const titleId = `architecture-${key}`;
  return <><figure className="space-y-400 rounded-2xl border bg-card p-400" aria-label="Architettura della soluzione">
    <figcaption className="flex flex-wrap items-center justify-between gap-300">
      <h4 className="font-heading text-500 font-semibold">Architettura della soluzione</h4>
      <button type="button" className="text-300 text-primary underline" onClick={() => dialog.current?.showModal()}>Ingrandisci immagine</button>
    </figcaption>
    <img className="h-auto w-full rounded-xl" src={diagram.src} alt={`${diagram.title}. ${diagram.description}`} />
    <p className="text-300 text-muted-foreground">Architettura proposta. {legends[roundId]} Le frecce indicano richiami, dipendenze o letture e scritture, non nuovi item.</p>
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
        <button type="button" className="rounded-xl border px-400 py-300 text-300 text-primary" onClick={() => dialog.current?.close()}>Chiudi immagine</button>
      </div>
      <div className="overflow-auto"><img className="h-auto w-diagram max-w-diagram rounded-xl" src={diagram.src} alt={diagram.description} /></div>
      <p className="text-300 text-muted-foreground">Scorri l’immagine per leggere tutti i blocchi. Premi Esc o Chiudi immagine per tornare alla spiegazione.</p>
    </dialog>
  </>;
}
