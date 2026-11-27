import { describe, expect, it } from 'vitest';
import { DEFAULT_TIMERS } from './config';
import { MatchEngine, type PlayerSetup } from './match';
import { knowsTruth, voiceStatus } from './rules';

function setup(bots = 0): PlayerSetup[] {
  return Array.from({ length: 10 }, (_, i) => ({
    name: `J${i}`,
    characterId: i,
    role: i < 5 ? 'participante' : 'jurado',
    isBot: i >= 10 - bots,
  }));
}

const JURORS = [5, 6, 7, 8, 9];

function newMatch(seed = 1, bots = 0) {
  const m = new MatchEngine({ players: setup(bots), timers: DEFAULT_TIMERS, seed });
  m.start();
  return m;
}

/** Do sorteio até a primeira votação. */
function toFirstVote(m: MatchEngine, theme = 'Uma viagem que deu errado') {
  m.skipPhase(); // sorteio -> tema
  expect(m.submitTheme(m.state.truthId!, theme)).toBe(true);
  m.skipPhase(); // preparação -> histórias
  for (let i = 0; i < 5; i++) {
    expect(m.state.phase).toBe('historia');
    m.finishSpeaking(m.state.speakerId!);
  }
  skipQuestionsAndDiscussion(m);
}

function skipQuestionsAndDiscussion(m: MatchEngine) {
  while (m.state.phase === 'pergunta') m.passQuestion(m.state.speakerId!);
  expect(m.state.phase).toBe('discussao');
  m.skipPhase();
  expect(m.state.phase).toBe('votacao');
}

function allVote(m: MatchEngine, target: number) {
  for (const j of JURORS) m.castVote(j, target);
}

const liarsOf = (m: MatchEngine) => [0, 1, 2, 3, 4].filter((id) => id !== m.state.truthId);

describe('configuração', () => {
  it('rejeita bots como participantes', () => {
    const p = setup();
    p[0].isBot = true;
    expect(() => new MatchEngine({ players: p, timers: DEFAULT_TIMERS })).toThrow(/Bots só podem ser jurados/);
  });
  it('aceita no máximo 2 bots', () => {
    expect(() => new MatchEngine({ players: setup(2), timers: DEFAULT_TIMERS })).not.toThrow();
    expect(() => new MatchEngine({ players: setup(3), timers: DEFAULT_TIMERS })).toThrow(/No máximo 2 bots/);
  });
  it('não permite personagem repetido', () => {
    const p = setup();
    p[1].characterId = 0;
    expect(() => new MatchEngine({ players: p, timers: DEFAULT_TIMERS })).toThrow(/repetir/);
  });
});

describe('preparação', () => {
  it('sorteia o dono da verdade entre os participantes', () => {
    const m = newMatch(42);
    expect([0, 1, 2, 3, 4]).toContain(m.state.truthId);
  });
  it('só o dono da verdade define o tema, e o jogo espera se o tempo acabar', () => {
    const m = newMatch();
    m.skipPhase();
    const liar = liarsOf(m)[0];
    expect(m.submitTheme(liar, 'Tema do mentiroso')).toBe(false);
    m.tick(DEFAULT_TIMERS.tema + 5);
    expect(m.state.phase).toBe('tema');
    expect(m.state.waitingTheme).toBe(true);
    expect(m.state.theme).toBe('');
    m.tick(100);
    expect(m.state.phase).toBe('tema');
    expect(m.submitTheme(m.state.truthId!, '  Meu primeiro emprego  ')).toBe(true);
    expect(m.state.theme).toBe('Meu primeiro emprego');
    expect(m.state.phase).toBe('preparacao');
  });
  it('cada participante conta a história uma vez, em ordem', () => {
    const m = newMatch();
    m.skipPhase();
    m.submitTheme(m.state.truthId!, 'x');
    m.skipPhase();
    const speakers: number[] = [];
    while (m.state.phase === 'historia') {
      speakers.push(m.state.speakerId!);
      m.tick(DEFAULT_TIMERS.historia);
    }
    expect(speakers).toEqual([0, 1, 2, 3, 4]);
    expect(m.state.phase).toBe('pergunta');
  });
});

describe('rodadas', () => {
  it('cada jurado faz no máximo 1 pergunta por rodada, e passar não acumula', () => {
    const m = newMatch();
    m.skipPhase();
    m.submitTheme(m.state.truthId!, 'x');
    m.skipPhase();
    for (let i = 0; i < 5; i++) m.finishSpeaking(m.state.speakerId!);
    expect(m.currentJurorId).toBe(5);
    expect(m.passQuestion(5)).toBe(true);
    expect(m.currentJurorId).toBe(6);
    expect(m.askQuestion(5, 0, 'Pergunta extra?')).toBe(false); // passou, não acumula
    expect(m.askQuestion(6, 2, 'Onde foi isso?')).toBe(true);
    expect(m.state.phase).toBe('resposta');
    expect(m.state.speakerId).toBe(2);
    m.tick(DEFAULT_TIMERS.resposta);
    expect(m.currentJurorId).toBe(7);
    const asked = m.state.questions.filter((q) => q.round === 1);
    expect(asked).toHaveLength(2);
    expect(asked[0].targetId).toBeNull();
  });

  it('elimina por maioria simples e segue até a final com 2 participantes', () => {
    const m = newMatch(7);
    toFirstVote(m);
    const liars = liarsOf(m);
    allVote(m, liars[0]);
    expect(m.state.phase).toBe('eliminacao');
    expect(m.player(liars[0]).eliminated).toBe(true);
    m.skipPhase();
    expect(m.state.round).toBe(2);
    skipQuestionsAndDiscussion(m);
    expect(m.state.voteCandidates).not.toContain(liars[0]);
    allVote(m, liars[1]);
    m.skipPhase();
    skipQuestionsAndDiscussion(m);
    allVote(m, liars[2]);
    m.skipPhase();
    expect(m.state.isFinal).toBe(true);
    expect(m.participants()).toHaveLength(2);
    expect(m.state.round).toBe(4);
  });

  it('empate abre desempate só entre os empatados; segundo empate é sorteado', () => {
    const m = newMatch(3);
    toFirstVote(m);
    m.castVote(5, 0);
    m.castVote(6, 0);
    m.castVote(7, 1);
    m.castVote(8, 1);
    m.castVote(9, 2);
    expect(m.state.phase).toBe('desempate');
    expect(m.state.voteCandidates).toEqual([0, 1]);
    m.skipPhase();
    expect(m.state.phase).toBe('votacao');
    expect(m.castVote(5, 2)).toBe(false); // 2 não está no desempate
    m.castVote(5, 0);
    m.castVote(6, 1);
    m.skipPhase(); // demais não votaram: 1 x 1
    expect(m.state.phase).toBe('eliminacao');
    const last = m.state.voteHistory.at(-1)!;
    expect(last.drawn).toBe(true);
    expect([0, 1]).toContain(last.result);
  });

  it('votação sem nenhum voto também empata e vai ao desempate', () => {
    const m = newMatch();
    toFirstVote(m);
    m.skipPhase();
    expect(m.state.phase).toBe('desempate');
    expect(m.state.voteCandidates).toHaveLength(5);
  });
});

function playToFinal(m: MatchEngine, eliminateOrder: number[]) {
  toFirstVote(m);
  for (const id of eliminateOrder) {
    allVote(m, id);
    m.skipPhase();
    skipQuestionsAndDiscussion(m);
  }
}

describe('final e vitória', () => {
  it('jurados vencem ao acertar; melhor mentira por votação', () => {
    const m = newMatch(11);
    const liars = liarsOf(m);
    playToFinal(m, liars.slice(0, 3));
    allVote(m, liars[3]); // aponta o mentiroso restante
    expect(m.state.result).toMatchObject({ juryCorrect: true, winner: 'jurados', declaredTruthId: m.state.truthId });
    expect(m.state.phase).toBe('revelacao');
    m.skipPhase();
    expect(m.state.phase).toBe('melhorMentira');
    expect(m.state.bestLie).toBeNull();
    expect(m.state.bestLieCandidates.sort()).toEqual([...liars].sort());
    expect(m.castBestLie(liars[0], liars[0])).toBe(false); // não vota em si
    for (const p of m.state.players) m.castBestLie(p.id, p.id === liars[1] ? liars[2] : liars[1]);
    expect(m.state.bestLie).toMatchObject({ winnerId: liars[1], automatic: false });
    m.skipPhase();
    expect(m.state.phase).toBe('fim');
  });

  it('participantes vencem se os jurados errarem; melhor mentira automática', () => {
    const m = newMatch(12);
    const liars = liarsOf(m);
    playToFinal(m, liars.slice(0, 3));
    allVote(m, m.state.truthId!); // apontam o dono da verdade como mentiroso
    expect(m.state.result).toMatchObject({ juryCorrect: false, winner: 'participantes', declaredTruthId: liars[3] });
    m.skipPhase();
    expect(m.state.bestLie).toMatchObject({ winnerId: liars[3], automatic: true });
  });

  it('se o dono da verdade sair antes da final, o jogo continua e os participantes vencem', () => {
    const m = newMatch(13);
    const liars = liarsOf(m);
    playToFinal(m, [m.state.truthId!, liars[0], liars[1]]);
    expect(m.player(m.state.truthId!).eliminated).toBe(true);
    expect(m.state.isFinal).toBe(true);
    allVote(m, liars[2]);
    expect(m.state.result).toMatchObject({ juryCorrect: false, winner: 'participantes', declaredTruthId: liars[3] });
    m.skipPhase();
    expect(m.state.bestLie).toMatchObject({ winnerId: liars[3], automatic: true });
  });
});

describe('regras de voz e informação', () => {
  it('na preparação só os participantes falam, em canal privado', () => {
    const m = newMatch();
    m.skipPhase();
    m.submitTheme(m.state.truthId!, 'x');
    expect(voiceStatus(m.state, m.player(0))).toEqual({ canSpeak: true, channel: 'participantes' });
    expect(voiceStatus(m.state, m.player(5)).canSpeak).toBe(false);
  });
  it('na história só quem conta fala; na discussão só jurados humanos', () => {
    const m = newMatch(1, 2);
    m.skipPhase();
    m.submitTheme(m.state.truthId!, 'x');
    m.skipPhase();
    expect(voiceStatus(m.state, m.player(0)).canSpeak).toBe(true);
    expect(voiceStatus(m.state, m.player(1)).canSpeak).toBe(false);
    for (let i = 0; i < 5; i++) m.finishSpeaking(m.state.speakerId!);
    skipQuestionsAndDiscussion(m);
    m.skipPhase(); // votação vazia -> desempate
    expect(voiceStatus(m.state, m.player(5)).canSpeak).toBe(true);
    expect(voiceStatus(m.state, m.player(9)).canSpeak).toBe(false); // bot
    expect(voiceStatus(m.state, m.player(0)).canSpeak).toBe(false);
  });
  it('jurados não sabem quem é o dono da verdade até a revelação', () => {
    const m = newMatch();
    expect(knowsTruth(m.state, m.player(0))).toBe(true);
    expect(knowsTruth(m.state, m.player(5))).toBe(false);
  });
});
