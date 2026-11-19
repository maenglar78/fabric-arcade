import gameData from './generated/game-data.json';

export { gameData };
export type RoundId = keyof typeof gameData.content;
export type OptionId = 'A' | 'B' | 'C';
export type View = 'control' | 'teaching' | 'capacity';
export const options: OptionId[] = ['A', 'B', 'C'];
export const rounds: RoundId[] = gameData.roundOrder.map((id) => {
  if (!(id in gameData.content)) throw new Error(`Unknown round in game data: ${id}`);
  return id as RoundId;
});

export interface RoundResult {
  roundId: RoundId;
  optionId: OptionId;
  points: number;
  scoreAfter: number;
  indicatorsAfter: Record<string, number>;
}

export interface JudgeState {
  score: number;
  indicators: Record<string, number>;
  resolvedRounds: Partial<Record<RoundId, RoundResult>>;
  achievements: Set<string>;
}

interface Judge {
  startSession(id: string): JudgeState;
  getState(id: string): JudgeState;
  submitDecision(id: string, round: RoundId, option: OptionId): RoundResult;
  rank(id: string): { finalTitle: string; rankName: string };
}

export interface EngineModule {
  BlackoutMilanoJudge: new (data: typeof gameData) => Judge;
}

declare global {
  interface Window { BlackoutMilano?: EngineModule }
}

export class PresenterSession {
  readonly id: string;
  readonly judge: Judge;
  roundIndex = 0;
  phase: 'briefing' | 'voting' | 'resolved' = 'briefing';
  view: View = 'control';
  remainingMs = 420_000;
  running = false;
  private lastTick = 0;

  constructor(engine = window.BlackoutMilano, id = crypto.randomUUID()) {
    if (!engine) throw new Error('Motore del gioco non caricato. Ricaricare la pagina.');
    this.id = id;
    this.judge = new engine.BlackoutMilanoJudge(gameData);
    this.judge.startSession(this.id);
  }

  get roundId() { return rounds[this.roundIndex]; }
  get state() { return this.judge.getState(this.id); }
  get result() { return this.state.resolvedRounds[this.roundId]; }
  get completed() { return Object.keys(this.state.resolvedRounds).length === rounds.length; }

  tick(now = Date.now()) {
    if (!this.running) return;
    this.remainingMs = Math.max(0, this.remainingMs - Math.max(0, now - this.lastTick));
    this.lastTick = now;
    if (this.remainingMs === 0) this.running = false;
  }

  resume(now = Date.now()) {
    if (this.view !== 'control' || this.completed || this.remainingMs === 0) {
      throw new Error('Riprendere dalla Control Room con un round ancora attivo.');
    }
    this.lastTick = now;
    this.running = true;
  }

  pause(now = Date.now()) {
    this.tick(now);
    this.running = false;
  }

  navigate(view: View, now = Date.now()) {
    if (view !== 'control' && !this.result) {
      throw new Error('Chiudere il voto prima di mostrare le spiegazioni.');
    }
    if (view !== 'control') this.pause(now);
    this.view = view;
  }

  openPoll() {
    if (this.phase !== 'briefing') throw new Error('Il voto può aprirsi solo dal briefing.');
    this.phase = 'voting';
  }

  choose(option: OptionId) {
    if (this.phase === 'resolved') return this.result;
    if (this.phase !== 'voting') throw new Error('Aprire il voto prima di applicare la risposta.');
    const result = this.judge.submitDecision(this.id, this.roundId, option);
    this.phase = 'resolved';
    this.pause();
    return result;
  }

  nextRound() {
    if (this.phase !== 'resolved' || this.completed) {
      throw new Error('Completare il round corrente prima di avanzare.');
    }
    this.roundIndex += 1;
    this.phase = 'briefing';
    this.view = 'control';
    this.running = false;
    this.remainingMs = this.roundId === 'boss' ? 90_000 : 420_000;
  }
}
