export type Role = 'participante' | 'jurado';
export type PlayerId = number;

export interface Player {
  id: PlayerId;
  name: string;
  role: Role;
  /** Lugar na arena (0 a 4) dentro do grupo do papel. */
  seat: number;
  isBot: boolean;
  characterId: number;
  eliminated: boolean;
  eliminatedRound: number | null;
}

export type PhaseName =
  | 'lobby'
  | 'sorteio'
  | 'tema'
  | 'preparacao'
  | 'historia'
  | 'pergunta'
  | 'resposta'
  | 'discussao'
  | 'votacao'
  | 'desempate'
  | 'eliminacao'
  | 'revelacao'
  | 'melhorMentira'
  | 'fim';

/** Tempos em segundos. Todos configuráveis pelo anfitrião. */
export interface Timers {
  tema: number;
  preparacao: number;
  historia: number;
  pergunta: number;
  resposta: number;
  discussao: number;
  desempate: number;
  votacao: number;
  melhorMentira: number;
}

export interface QuestionRecord {
  round: number;
  jurorId: PlayerId;
  /** null = o jurado passou a vez. */
  targetId: PlayerId | null;
  text: string;
}

export interface VoteRecord {
  round: number;
  final: boolean;
  /** 0 = votação normal, 1 = votação após o desempate. */
  attempt: number;
  candidates: PlayerId[];
  /** jurado -> participante votado (null = não votou). */
  votes: Record<PlayerId, PlayerId | null>;
  leaders: PlayerId[];
  /** Resultado: eliminado (ou apontado como mentiroso na final). */
  result: PlayerId | null;
  drawn: boolean;
}

export interface MatchResult {
  /** Na final: quem os jurados apontaram como mentiroso. */
  accusedId: PlayerId;
  /** Na final: quem ficou apontado como dono da verdade. */
  declaredTruthId: PlayerId;
  juryCorrect: boolean;
  winner: 'jurados' | 'participantes';
}

export interface BestLie {
  winnerId: PlayerId;
  automatic: boolean;
  drawn: boolean;
  votes: Record<PlayerId, PlayerId | null>;
}

export interface MatchState {
  phase: PhaseName;
  /** Segundos restantes na fase. */
  timeLeft: number;
  phaseDuration: number;
  /** Segundos decorridos na fase atual. */
  phaseElapsed: number;
  round: number;
  isFinal: boolean;
  players: Player[];
  truthId: PlayerId | null;
  theme: string;
  /** Tempo do tema acabou sem tema: o jogo espera o dono da verdade (regra provisória). */
  waitingTheme: boolean;
  /** Quem está com a palavra agora (história, pergunta ou resposta). */
  speakerId: PlayerId | null;
  storyOrder: PlayerId[];
  storyIndex: number;
  /** Jurados na ordem das perguntas da rodada. */
  jurorOrder: PlayerId[];
  jurorTurnIndex: number;
  currentQuestion: QuestionRecord | null;
  questions: QuestionRecord[];
  /** Votos da votação em andamento. */
  votes: Record<PlayerId, PlayerId | null>;
  voteCandidates: PlayerId[];
  voteAttempt: number;
  voteHistory: VoteRecord[];
  lastEliminatedId: PlayerId | null;
  result: MatchResult | null;
  bestLieCandidates: PlayerId[];
  bestLieVotes: Record<PlayerId, PlayerId | null>;
  bestLie: BestLie | null;
}

export type MatchEvent =
  | { type: 'phase'; phase: PhaseName }
  | { type: 'theme'; theme: string }
  | { type: 'question'; question: QuestionRecord }
  | { type: 'vote'; jurorId: PlayerId }
  | { type: 'tie'; candidates: PlayerId[] }
  | { type: 'drawn'; candidates: PlayerId[]; chosen: PlayerId }
  | { type: 'eliminated'; playerId: PlayerId }
  | { type: 'result'; result: MatchResult }
  | { type: 'bestLie'; bestLie: BestLie };
