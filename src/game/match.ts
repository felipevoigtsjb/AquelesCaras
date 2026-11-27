import { FIXED, JURORS, MAX_BOTS, PARTICIPANTS } from './config';
import { createRng, pick, type Rng } from './rng';
import type {
  MatchEvent,
  MatchState,
  PhaseName,
  Player,
  PlayerId,
  Timers,
  VoteRecord,
} from './types';

export interface PlayerSetup {
  name: string;
  characterId: number;
  role: Player['role'];
  isBot?: boolean;
}

export interface MatchOptions {
  players: PlayerSetup[];
  timers: Timers;
  seed?: number;
}

type Listener = (event: MatchEvent, state: MatchState) => void;

/**
 * Máquina de estados da partida (GDD, seção 3).
 * Não depende de nada visual: na Fase 2 roda no servidor como fonte da verdade.
 */
export class MatchEngine {
  readonly state: MatchState;
  readonly timers: Timers;
  private readonly rng: Rng;
  private listeners: Listener[] = [];

  constructor(options: MatchOptions) {
    validateSetup(options.players);
    this.timers = { ...options.timers };
    this.rng = createRng(options.seed ?? Date.now());
    const seats = { participante: 0, jurado: 0 };
    const players: Player[] = options.players.map((p, id) => ({
      id,
      name: p.name,
      role: p.role,
      seat: seats[p.role]++,
      isBot: !!p.isBot,
      characterId: p.characterId,
      eliminated: false,
      eliminatedRound: null,
    }));
    this.state = {
      phase: 'lobby',
      timeLeft: 0,
      phaseDuration: 0,
      phaseElapsed: 0,
      round: 0,
      isFinal: false,
      players,
      truthId: null,
      theme: '',
      waitingTheme: false,
      speakerId: null,
      storyOrder: [],
      storyIndex: 0,
      jurorOrder: [],
      jurorTurnIndex: 0,
      currentQuestion: null,
      questions: [],
      votes: {},
      voteCandidates: [],
      voteAttempt: 0,
      voteHistory: [],
      lastEliminatedId: null,
      result: null,
      bestLieCandidates: [],
      bestLieVotes: {},
      bestLie: null,
    };
  }

  on(listener: Listener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  // ---------- consultas ----------

  player(id: PlayerId): Player {
    return this.state.players[id];
  }

  participants(includeEliminated = false): Player[] {
    return this.state.players.filter(
      (p) => p.role === 'participante' && (includeEliminated || !p.eliminated),
    );
  }

  jurors(): Player[] {
    return this.state.players.filter((p) => p.role === 'jurado');
  }

  /** Jurado da vez na fase de pergunta. */
  get currentJurorId(): PlayerId | null {
    const s = this.state;
    return s.phase === 'pergunta' ? s.jurorOrder[s.jurorTurnIndex] ?? null : null;
  }

  isVoting(): boolean {
    return this.state.phase === 'votacao';
  }

  // ---------- ciclo ----------

  start(): void {
    if (this.state.phase !== 'lobby') throw new Error('A partida já começou.');
    const parts = this.participants();
    this.state.truthId = pick(this.rng, parts).id;
    this.enter('sorteio', FIXED.sorteio);
  }

  /** Avança o relógio. `dt` em segundos. */
  tick(dt: number): void {
    const s = this.state;
    if (s.phase === 'lobby' || s.phase === 'fim') return;
    s.phaseElapsed += dt;
    if (s.waitingTheme) return;
    s.timeLeft = Math.max(0, s.timeLeft - dt);
    if (s.timeLeft <= 0) this.onTimeout();
  }

  /** Encerra a fase atual como se o tempo tivesse acabado (uso de teste e depuração). */
  skipPhase(): void {
    const s = this.state;
    if (s.phase === 'lobby' || s.phase === 'fim') return;
    if (s.phase === 'tema' && !s.theme) {
      s.waitingTheme = true;
      s.timeLeft = 0;
      return;
    }
    s.timeLeft = 0;
    this.onTimeout();
  }

  // ---------- ações dos jogadores ----------

  submitTheme(playerId: PlayerId, text: string): boolean {
    const s = this.state;
    const theme = text.trim();
    if (s.phase !== 'tema' || playerId !== s.truthId || !theme) return false;
    s.theme = theme.slice(0, 120);
    s.waitingTheme = false;
    this.emit({ type: 'theme', theme: s.theme });
    this.enter('preparacao', this.timers.preparacao);
    return true;
  }

  /** O jogador com a palavra encerra a própria fala antes do tempo. */
  finishSpeaking(playerId: PlayerId): boolean {
    const s = this.state;
    if ((s.phase !== 'historia' && s.phase !== 'resposta') || s.speakerId !== playerId) return false;
    this.onTimeout();
    return true;
  }

  askQuestion(jurorId: PlayerId, targetId: PlayerId, text: string): boolean {
    const s = this.state;
    const q = text.trim();
    const target = s.players[targetId];
    if (s.phase !== 'pergunta' || this.currentJurorId !== jurorId) return false;
    if (!target || target.role !== 'participante' || target.eliminated || !q) return false;
    const record = { round: s.round, jurorId, targetId, text: q.slice(0, 200) };
    s.questions.push(record);
    s.currentQuestion = record;
    this.emit({ type: 'question', question: record });
    this.enter('resposta', this.timers.resposta, targetId);
    return true;
  }

  passQuestion(jurorId: PlayerId): boolean {
    if (this.state.phase !== 'pergunta' || this.currentJurorId !== jurorId) return false;
    this.recordPass();
    this.nextJurorTurn();
    return true;
  }

  castVote(jurorId: PlayerId, targetId: PlayerId): boolean {
    const s = this.state;
    const juror = s.players[jurorId];
    if (s.phase !== 'votacao' || !juror || juror.role !== 'jurado') return false;
    if (!s.voteCandidates.includes(targetId)) return false;
    s.votes[jurorId] = targetId;
    this.emit({ type: 'vote', jurorId });
    if (this.jurors().every((j) => s.votes[j.id] != null)) this.resolveVote();
    return true;
  }

  /** Votação da melhor mentira: todos os jogadores votam, ninguém vota em si mesmo. */
  castBestLie(voterId: PlayerId, targetId: PlayerId): boolean {
    const s = this.state;
    if (s.phase !== 'melhorMentira' || s.bestLie) return false;
    if (voterId === targetId || !s.bestLieCandidates.includes(targetId)) return false;
    if (!s.players[voterId]) return false;
    s.bestLieVotes[voterId] = targetId;
    if (this.bestLieVoters().every((id) => s.bestLieVotes[id] != null)) this.resolveBestLie();
    return true;
  }

  /** Quem pode votar na melhor mentira (todos, exceto quem só teria a si mesmo como opção). */
  bestLieVoters(): PlayerId[] {
    const c = this.state.bestLieCandidates;
    return this.state.players.filter((p) => c.some((id) => id !== p.id)).map((p) => p.id);
  }

  // ---------- transições ----------

  private onTimeout(): void {
    const s = this.state;
    switch (s.phase) {
      case 'sorteio':
        this.enter('tema', this.timers.tema);
        break;
      case 'tema':
        // O jogo nunca define o tema: espera o dono da verdade (regra provisória).
        s.waitingTheme = true;
        s.timeLeft = 0;
        break;
      case 'preparacao':
        s.storyOrder = this.participants().map((p) => p.id);
        s.storyIndex = 0;
        this.enter('historia', this.timers.historia, s.storyOrder[0]);
        break;
      case 'historia':
        s.storyIndex++;
        if (s.storyIndex < s.storyOrder.length) {
          this.enter('historia', this.timers.historia, s.storyOrder[s.storyIndex]);
        } else {
          this.startRound(1);
        }
        break;
      case 'pergunta':
        this.recordPass();
        this.nextJurorTurn();
        break;
      case 'resposta':
        s.currentQuestion = null;
        this.nextJurorTurn();
        break;
      case 'discussao':
      case 'desempate':
        this.openVote();
        break;
      case 'votacao':
        this.resolveVote();
        break;
      case 'eliminacao':
        this.startRound(s.round + 1);
        break;
      case 'revelacao':
        this.startBestLie();
        break;
      case 'melhorMentira':
        if (!s.bestLie) this.resolveBestLie();
        else this.enter('fim', 0);
        break;
      default:
        break;
    }
  }

  private startRound(round: number): void {
    const s = this.state;
    s.round = round;
    s.isFinal = this.participants().length === 2;
    s.jurorOrder = this.jurors().map((j) => j.id);
    s.jurorTurnIndex = -1;
    s.voteAttempt = 0;
    s.voteCandidates = this.participants().map((p) => p.id);
    this.nextJurorTurn();
  }

  private nextJurorTurn(): void {
    const s = this.state;
    s.currentQuestion = null;
    s.jurorTurnIndex++;
    if (s.jurorTurnIndex < s.jurorOrder.length) {
      this.enter('pergunta', this.timers.pergunta, s.jurorOrder[s.jurorTurnIndex]);
    } else {
      this.enter('discussao', this.timers.discussao);
    }
  }

  private recordPass(): void {
    const s = this.state;
    const jurorId = this.currentJurorId;
    if (jurorId == null) return;
    s.questions.push({ round: s.round, jurorId, targetId: null, text: '' });
  }

  private openVote(): void {
    this.state.votes = {};
    this.enter('votacao', this.timers.votacao);
  }

  private resolveVote(): void {
    const s = this.state;
    const counts = new Map<PlayerId, number>();
    for (const c of s.voteCandidates) counts.set(c, 0);
    for (const j of this.jurors()) {
      const v = s.votes[j.id];
      if (v != null && counts.has(v)) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    const max = Math.max(...counts.values());
    const leaders = [...counts.entries()].filter(([, n]) => n === max).map(([id]) => id);
    const record: VoteRecord = {
      round: s.round,
      final: s.isFinal,
      attempt: s.voteAttempt,
      candidates: [...s.voteCandidates],
      votes: Object.fromEntries(this.jurors().map((j) => [j.id, s.votes[j.id] ?? null])),
      leaders,
      result: null,
      drawn: false,
    };
    s.voteHistory.push(record);

    if (leaders.length === 1) {
      record.result = leaders[0];
      this.applyVerdict(leaders[0]);
    } else if (s.voteAttempt === 0) {
      // Empate: nova discussão, depois nova votação só entre os empatados.
      s.voteAttempt = 1;
      s.voteCandidates = leaders;
      this.emit({ type: 'tie', candidates: leaders });
      this.enter('desempate', this.timers.desempate);
    } else {
      const chosen = pick(this.rng, leaders);
      record.result = chosen;
      record.drawn = true;
      this.emit({ type: 'drawn', candidates: leaders, chosen });
      this.applyVerdict(chosen);
    }
  }

  private applyVerdict(accusedId: PlayerId): void {
    const s = this.state;
    if (s.isFinal) {
      const declared = this.participants().find((p) => p.id !== accusedId)!;
      const juryCorrect = declared.id === s.truthId;
      s.result = {
        accusedId,
        declaredTruthId: declared.id,
        juryCorrect,
        winner: juryCorrect ? 'jurados' : 'participantes',
      };
      this.emit({ type: 'result', result: s.result });
      this.enter('revelacao', FIXED.revelacao);
      return;
    }
    const p = s.players[accusedId];
    p.eliminated = true;
    p.eliminatedRound = s.round;
    s.lastEliminatedId = accusedId;
    this.emit({ type: 'eliminated', playerId: accusedId });
    this.enter('eliminacao', FIXED.eliminacao);
  }

  private startBestLie(): void {
    const s = this.state;
    const result = s.result!;
    s.bestLieVotes = {};
    if (!result.juryCorrect) {
      // Jurados erraram: quem foi apontado como dono da verdade ganha automaticamente (GDD 10.2).
      s.bestLieCandidates = [result.declaredTruthId];
      s.bestLie = { winnerId: result.declaredTruthId, automatic: true, drawn: false, votes: {} };
      this.emit({ type: 'bestLie', bestLie: s.bestLie });
      this.enter('melhorMentira', FIXED.melhorMentiraAutomatica);
      return;
    }
    s.bestLieCandidates = this.participants(true)
      .filter((p) => p.id !== s.truthId)
      .map((p) => p.id);
    s.bestLie = null;
    this.enter('melhorMentira', this.timers.melhorMentira);
  }

  private resolveBestLie(): void {
    const s = this.state;
    const counts = new Map<PlayerId, number>(s.bestLieCandidates.map((id) => [id, 0]));
    for (const v of Object.values(s.bestLieVotes)) {
      if (v != null && counts.has(v)) counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    const max = Math.max(...counts.values());
    const leaders = [...counts.entries()].filter(([, n]) => n === max).map(([id]) => id);
    const winnerId = leaders.length === 1 ? leaders[0] : pick(this.rng, leaders);
    s.bestLie = {
      winnerId,
      automatic: false,
      drawn: leaders.length > 1,
      votes: { ...s.bestLieVotes },
    };
    this.emit({ type: 'bestLie', bestLie: s.bestLie });
    this.enter('melhorMentira', FIXED.melhorMentiraAutomatica);
  }

  private enter(phase: PhaseName, duration: number, speakerId: PlayerId | null = null): void {
    const s = this.state;
    s.phase = phase;
    s.phaseDuration = duration;
    s.timeLeft = duration;
    s.phaseElapsed = 0;
    s.speakerId = speakerId;
    s.waitingTheme = false;
    this.emit({ type: 'phase', phase });
  }

  private emit(event: MatchEvent): void {
    for (const l of this.listeners) l(event, this.state);
  }
}

export function validateSetup(players: PlayerSetup[]): void {
  const parts = players.filter((p) => p.role === 'participante');
  const jurors = players.filter((p) => p.role === 'jurado');
  if (parts.length !== PARTICIPANTS) throw new Error(`São necessários ${PARTICIPANTS} participantes.`);
  if (jurors.length !== JURORS) throw new Error(`São necessários ${JURORS} jurados.`);
  if (parts.some((p) => p.isBot)) throw new Error('Bots só podem ser jurados.');
  if (jurors.filter((p) => p.isBot).length > MAX_BOTS) throw new Error(`No máximo ${MAX_BOTS} bots.`);
  const chars = new Set(players.map((p) => p.characterId));
  if (chars.size !== players.length) throw new Error('Personagens não podem se repetir na partida.');
}
