import type { MatchState, PhaseName, Player } from './types';

export type VoiceChannel = 'sala' | 'participantes';

export interface VoiceStatus {
  canSpeak: boolean;
  /** Canal em que a fala é ouvida. 'participantes' = jurados não ouvem. */
  channel: VoiceChannel | null;
}

const MUTED: VoiceStatus = { canSpeak: false, channel: null };

/**
 * Quem pode falar em cada momento (GDD, seção 4).
 * Na Fase 2 esta função controla o mute automático do chat de voz.
 */
export function voiceStatus(state: MatchState, player: Player): VoiceStatus {
  if (player.eliminated) return MUTED; // eliminados viram espectadores
  switch (state.phase) {
    case 'preparacao':
      return player.role === 'participante' ? { canSpeak: true, channel: 'participantes' } : MUTED;
    case 'historia':
    case 'resposta':
      return state.speakerId === player.id ? { canSpeak: true, channel: 'sala' } : MUTED;
    case 'pergunta':
      // Bots perguntam em texto na tela.
      return state.speakerId === player.id && !player.isBot ? { canSpeak: true, channel: 'sala' } : MUTED;
    case 'discussao':
    case 'desempate':
      return player.role === 'jurado' && !player.isBot ? { canSpeak: true, channel: 'sala' } : MUTED;
    // Provisório (não definido no GDD): conversa livre depois da revelação.
    case 'revelacao':
    case 'melhorMentira':
    case 'fim':
      return player.isBot ? MUTED : { canSpeak: true, channel: 'sala' };
    default:
      return MUTED;
  }
}

/** O ouvinte escuta esse canal? */
export function canHear(listener: Player | null, channel: VoiceChannel): boolean {
  if (channel === 'sala') return true;
  return !!listener && listener.role === 'participante';
}

/** Fases de espera, em que os jogadores andam livremente pela arena (GDD 11.3). */
const FREE_MOVE: PhaseName[] = [
  'lobby',
  'tema',
  'preparacao',
  'discussao',
  'desempate',
  'votacao',
  'eliminacao',
  'revelacao',
  'melhorMentira',
  'fim',
];

export function canMoveFreely(phase: PhaseName): boolean {
  return FREE_MOVE.includes(phase);
}

/** O participante com a palavra vai até a fogueira. Jurados perguntam do próprio lugar. */
export function speakerGoesToFire(state: MatchState): boolean {
  return state.phase === 'historia' || state.phase === 'resposta';
}

/** O jogador pode saber quem é o dono da verdade? */
export function knowsTruth(state: MatchState, viewer: Player | null): boolean {
  if (state.phase === 'revelacao' || state.phase === 'melhorMentira' || state.phase === 'fim') return true;
  if (state.phase === 'lobby') return false;
  return !!viewer && viewer.role === 'participante';
}
