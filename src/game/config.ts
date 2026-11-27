import type { Timers } from './types';

/** Tempos padrão do GDD (seção 5). */
export const DEFAULT_TIMERS: Timers = {
  tema: 30,
  preparacao: 30,
  historia: 60,
  resposta: 45,
  discussao: 60,
  desempate: 45,
  // Tempos abaixo não foram definidos no GDD: valores provisórios.
  pergunta: 20,
  votacao: 20,
  melhorMentira: 20,
};

export const TIMER_LABELS: Record<keyof Timers, string> = {
  tema: 'Escolha do tema',
  preparacao: 'Preparação dos mentirosos',
  historia: 'História',
  pergunta: 'Fazer pergunta',
  resposta: 'Resposta',
  discussao: 'Discussão dos jurados',
  desempate: 'Desempate',
  votacao: 'Votação',
  melhorMentira: 'Voto da melhor mentira',
};

/** Fases curtas de transição (não configuráveis). */
export const FIXED = {
  sorteio: 5,
  eliminacao: 5,
  revelacao: 12,
  melhorMentiraAutomatica: 8,
};

export const PARTICIPANTS = 5;
export const JURORS = 5;
export const MAX_BOTS = 2;
export const MIN_HUMANS = 8;
