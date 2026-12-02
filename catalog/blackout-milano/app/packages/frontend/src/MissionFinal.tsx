import { Award, BookOpen, ChartNoAxesCombined, Check, ShieldCheck } from 'lucide-react';
import { gameData } from './game';

type MissionFinalProps = {
  score: number;
  rankName: string;
  onReviewTeaching: () => void;
  onReviewCapacity: () => void;
};

export function MissionFinal({
  score,
  rankName,
  onReviewTeaching,
  onReviewCapacity,
}: MissionFinalProps) {
  const currentRank = gameData.ranks.find(rank => rank.rankName === rankName);

  return (
    <section className="space-y-600" aria-label="Mission completed">
      <div className="control-hero relative overflow-hidden rounded-3xl border border-primary/40 bg-primary/10 p-600 text-center lg:p-800">
        <div className="mx-auto mb-400 flex h-800 w-800 items-center justify-center rounded-full border border-primary/40 bg-card text-primary">
          <ShieldCheck aria-hidden className="icon-size-900" />
        </div>
        <p className="text-300 font-semibold uppercase tracking-widest text-primary">Mission completed</p>
        <h1 className="mt-300 font-heading text-hero-900 font-bold leading-hero-900">{rankName}</h1>
        <p className="mt-400 font-numeric text-hero-900 font-bold" data-testid="final-score">
          {score}<span className="text-500 text-muted-foreground"> / {gameData.maxScore}</span>
        </p>
        <p className="mx-auto mt-400 max-w-3xl text-500 leading-500">
          {currentRank?.finalDescription}
        </p>
      </div>

      <section aria-labelledby="rank-scale-title" className="rounded-3xl border bg-card p-600 lg:p-800">
        <div className="mb-500 flex items-center gap-300">
          <Award aria-hidden className="icon-size-500 text-primary" />
          <div>
            <p className="text-300 font-semibold uppercase tracking-widest text-primary">Rank scale</p>
            <h2 id="rank-scale-title" className="font-heading text-600 font-semibold">Your mission result</h2>
          </div>
        </div>
        <ol className="grid gap-400 lg:grid-cols-4">
          {gameData.ranks.map((rank, index) => {
            const nextRank = gameData.ranks[index + 1];
            const upperBound = nextRank ? nextRank.minScore - 1 : gameData.maxScore;
            const isCurrent = rank.rankName === rankName;
            return (
              <li
                key={rank.finalId}
                aria-current={isCurrent ? 'step' : undefined}
                className={`relative rounded-2xl border p-500 ${isCurrent ? 'border-primary bg-primary/10 ring-2 ring-primary/20' : 'border-border bg-muted/30'}`}
              >
                {isCurrent && (
                  <span className="absolute right-300 top-300 inline-flex items-center gap-200 rounded-full bg-primary px-300 py-200 text-300 font-semibold text-primary-foreground">
                    <Check aria-hidden className="icon-size-300" />Rank achieved
                  </span>
                )}
                <p className="font-numeric text-300 font-semibold text-primary">{rank.minScore}–{upperBound}</p>
                <h3 className={`mt-500 font-heading text-500 font-semibold ${isCurrent ? 'pr-800 text-primary' : ''}`}>{rank.rankName}</h3>
                <p className="mt-300 text-400 leading-400 text-muted-foreground">{rank.finalDescription}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="flex flex-wrap justify-center gap-300">
        <button type="button" className="inline-flex items-center justify-center gap-200 rounded-xl border border-border bg-card px-400 py-300 text-400 font-semibold transition-colors hover:border-primary hover:bg-primary/10" onClick={onReviewTeaching}>
          <BookOpen aria-hidden className="icon-size-300" />Review the final decision
        </button>
        <button type="button" className="inline-flex items-center justify-center gap-200 rounded-xl border border-border bg-card px-400 py-300 text-400 font-semibold transition-colors hover:border-primary hover:bg-primary/10" onClick={onReviewCapacity}>
          <ChartNoAxesCombined aria-hidden className="icon-size-300" />Review the CU comparison
        </button>
      </div>
    </section>
  );
}
