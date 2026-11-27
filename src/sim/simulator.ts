import type { MatchEngine } from '../game/match';
import { createRng, pick, type Rng } from '../game/rng';
import type { PlayerId } from '../game/types';

const THEMES = [
  'A vez que eu me perdi numa viagem',
  'Meu primeiro emprego',
  'Um animal que mudou meu dia',
  'A maior vergonha da escola',
  'Uma comida que deu muito errado',
  'O dia em que conheci alguém famoso',
];

const QUESTIONS = [
  'Quantos anos você tinha quando isso aconteceu?',
  'Quem mais estava com você?',
  'Em que cidade foi isso?',
  'O que você fez logo depois?',
  'Como você se sentiu na hora?',
  'Alguém tirou foto disso?',
  'Qual era a cor da roupa que você usava?',
  'Por que você nunca contou isso antes?',
];

/**
 * Controla todos os jogadores que o usuário não está controlando (Fase 1: modo simulação).
 * Cada ação acontece após um pequeno atraso, para parecer uma pessoa jogando.
 */
export class Simulator {
  private rng: Rng;
  /** Ação agendada por jogador: tempo de fase (s) em que ela acontece. */
  private plans = new Map<PlayerId, number>();
  private planKey = '';

  constructor(
    private match: MatchEngine,
    private isControlled: (id: PlayerId) => boolean,
    seed = Date.now(),
  ) {
    this.rng = createRng(seed ^ 0x5eed);
  }

  update(): void {
    const s = this.match.state;
    // Reinicia os planos sempre que muda a fase ou quem tem a palavra.
    const key = `${s.phase}|${s.speakerId}|${s.round}|${s.voteAttempt}|${s.storyIndex}|${s.jurorTurnIndex}`;
    if (key !== this.planKey) {
      this.planKey = key;
      this.plans.clear();
    }
    const t = s.phaseElapsed;
    const due = (id: PlayerId, min: number, max: number) => {
      if (this.isControlled(id)) return false;
      if (!this.plans.has(id)) this.plans.set(id, min + this.rng() * (max - min));
      return t >= this.plans.get(id)!;
    };

    switch (s.phase) {
      case 'tema':
        if (s.truthId != null && due(s.truthId, 2, 5)) this.match.submitTheme(s.truthId, pick(this.rng, THEMES));
        break;
      case 'historia':
      case 'resposta': {
        const id = s.speakerId;
        // Fala entre 40% e 100% do tempo disponível.
        if (id != null && due(id, s.phaseDuration * 0.4, s.phaseDuration * 0.95)) this.match.finishSpeaking(id);
        break;
      }
      case 'pergunta': {
        const id = this.match.currentJurorId;
        if (id == null || !due(id, 1.5, 4)) break;
        if (this.rng() < 0.75) {
          const target = pick(this.rng, this.match.participants());
          this.match.askQuestion(id, target.id, pick(this.rng, QUESTIONS));
        } else {
          this.match.passQuestion(id);
        }
        break;
      }
      case 'votacao':
        for (const j of this.match.jurors()) {
          if (s.votes[j.id] == null && due(j.id, 1, 6)) {
            this.match.castVote(j.id, pick(this.rng, s.voteCandidates));
          }
        }
        break;
      case 'melhorMentira':
        if (s.bestLie) break;
        for (const id of this.match.bestLieVoters()) {
          if (s.bestLieVotes[id] == null && due(id, 1, 6)) {
            const options = s.bestLieCandidates.filter((c) => c !== id);
            this.match.castBestLie(id, pick(this.rng, options));
          }
        }
        break;
      default:
        break;
    }
  }
}
