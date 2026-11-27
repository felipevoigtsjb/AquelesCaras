# Aqueles Caras Game: Documento de Design (GDD)

> **Versão:** 1.1 · **Data:** 27/11/2026
> Este documento é a referência oficial do jogo. Qualquer mudança de regra deve ser feita aqui primeiro.

---

## 1. Conceito

Jogo de **storytelling e dedução social** por voz, no navegador.

**5 participantes** contam uma história cada sobre o mesmo tema, mas **só uma é verdadeira**. **5 jurados** fazem perguntas, discutem e eliminam quem acham que está mentindo, até descobrir quem é o **dono da verdade**.

- **Tom:** engraçado e leve.
- **Estilo visual:** personagens e cenários em voxel (blocos).
- **Formato:** party game multiplayer com pessoas reais e voz obrigatória.

---

## 2. Jogadores e papéis

| Papel | Quantidade | Quem pode ser |
|---|---|---|
| **Participante** | 5 | Apenas humanos |
| **Jurado** | 5 | Humanos ou bots (no máximo 2 bots) |
| **Espectador** | Ilimitado | Pessoas assistindo ao vivo e participantes eliminados |

- **Mínimo de humanos por partida:** 8 (5 participantes e 3 jurados).
- **Microfone obrigatório** para participantes e jurados humanos.
- **Times:** Participantes contra Jurados.
  - **Participantes:** protegem o dono da verdade.
  - **Jurados:** tentam descobrir o dono da verdade.
- Os papéis **não invertem** entre partidas (por enquanto).

### Participantes
- Um deles é sorteado como **dono da verdade** e conta uma história real.
- Os outros 4 são **mentirosos** e contam histórias inventadas.
- **Todos os participantes sabem quem é o dono da verdade.** Os jurados não sabem.

---

## 3. Fluxo da partida

### 3.1 Preparação
1. O jogo **sorteia em segredo** o dono da verdade e revela só aos participantes.
2. O **dono da verdade escolhe o tema**, com base na história real dele, e o **digita num campo de texto**.
   - **O jogo nunca define o tema.**
3. O tema é anunciado a todos e fica escrito na tela e nas fichas.
4. Os mentirosos têm um tempo para **preparar a história falsa** sobre o tema.
   - Podem pedir **ajuda ao jogo**, que sugere histórias falsas prontas (ver seção 8).
   - Os participantes podem **conversar entre si** num canal de voz privado para combinar estratégia. Os jurados não ouvem.

### 3.2 Histórias
5. Cada participante vai até o **ponto de fala** (a fogueira) e conta sua história por voz, **uma única vez**.
6. O jogo gera uma **ficha** para cada jurado com:
   - um **resumo breve** de cada história;
   - a opção **"ver mais"** para ler a história completa.

### 3.3 Rodadas de eliminação
Repetem-se até sobrarem **2 participantes**. Partindo de 5, são 3 rodadas de eliminação.

7. **Perguntas:** cada jurado pode fazer **1 pergunta por rodada** a um participante à sua escolha.
   - Pode **passar a vez**. A pergunta **não acumula** para a próxima rodada.
   - O participante perguntado vai ao ponto de fala para responder.
8. **Discussão:** os jurados conversam entre si. Os participantes **ouvem**, mas ficam mutados.
9. **Votação:** cada jurado vota em quem acha que **está mentindo**. O mais votado (maioria simples) é **eliminado**.
10. **Empate:** nova discussão (tempo de desempate) e nova votação.
    - Se empatar de novo, o jogo **sorteia** um dos empatados para eliminar.
11. **Se o dono da verdade for eliminado, o jogo continua normalmente.** Ninguém fica sabendo até a revelação.
12. O participante eliminado **sai da sala e vira espectador**.

### 3.4 Final
13. Com 2 participantes, acontece uma última rodada (perguntas, discussão e votação).
14. Os jurados escolhem **quem está mentindo**. O outro é apontado como **dono da verdade**.

### 3.5 Revelação
15. O jogo revela tudo:
    - quem era o dono da verdade;
    - em que rodada cada participante foi eliminado;
    - como cada jurado votou em cada rodada.
16. **Melhor mentira** (seção 10.2).

---

## 4. Regras de voz

| Momento | Quem pode falar |
|---|---|
| Preparação | Participantes entre si, em canal privado (jurados não ouvem) |
| História | Apenas quem está contando |
| Pergunta | Apenas o jurado que pergunta |
| Resposta | Apenas o participante perguntado |
| Discussão e desempate | Todos os jurados (participantes mutados, só ouvem) |
| Espectadores | Nunca falam nem interagem, só assistem |

- Quem está falando recebe um **indicador visual**: na arena Fogueira, o fogo acende mais forte e ilumina o personagem.
- O personagem **não** anima a boca nem gesticula ao falar. O indicador basta.
- Bots jurados fazem as perguntas **em texto na tela**.

---

## 5. Tempos

Todos são **configuráveis pelo anfitrião** da sala. Os valores abaixo são o padrão.

| Momento | Padrão |
|---|---|
| Escolha do tema (dono da verdade) | 30 s |
| Preparação dos mentirosos | 30 s |
| História (cada participante) | 1 min |
| Resposta a uma pergunta | 45 s |
| Discussão dos jurados | 1 min |
| Desempate | 45 s |

**Duração estimada** no pior caso, com todas as perguntas feitas e o tempo todo usado:

| Fase | Conta | Tempo |
|---|---|---|
| Tema e preparação | 30 s + 30 s | 1 min |
| Histórias | 5 × 1 min | 5 min |
| Rodadas | 4 rodadas (3 eliminações e a final) de cerca de 5 min | cerca de 20 min |
| **Total** | | **25 a 30 min** |

Futuro: predefinições como "Rápida" e "Padrão".

---

## 6. Condição de vitória

- **Jurados vencem** se, na final, apontarem corretamente o dono da verdade.
- **Participantes vencem** se:
  - o dono da verdade for eliminado antes da final; **ou**
  - os jurados errarem na final.

---

## 7. Bots

- Bots **só podem ser jurados** (no máximo 2 por partida), porque o resto do jogo é por voz.
- Completam vagas automaticamente quando faltam jurados humanos.
- Julgam com base nas **fichas** (transcrições e resumos) e nas respostas.
- Fazem perguntas em **texto na tela** e votam como qualquer jurado.

---

## 8. Ajuda do jogo

- Os mentirosos podem pedir **sugestões de histórias falsas** sobre o tema escolhido.
- A ajuda é opcional.
- **O jogo nunca define ou sugere o tema**, só histórias falsas.

> **Implicação técnica:** como o tema é livre, as sugestões precisam ser **geradas por IA** na hora. O mesmo recurso de IA atende as fichas (transcrição e resumo) e os bots jurados.

---

## 9. Personagens

- Os personagens são **apenas avatares visuais**, sem habilidades nem efeito nas regras.
- **10 personagens base**, todos liberados desde o início.
- **Sem repetição** na mesma partida.
- **Jurados usam uma toga** na cor do time (azul-lua) por cima do personagem, para diferenciar visualmente dos participantes.
- O jogador escolhe o personagem preferido no **hub**. Se ele já estiver em uso na sala, escolhe outro livre no lobby.

| # | Nome | Visual |
|---|---|---|
| 1 | **Téo** | Moletom azul, óculos e fone de ouvido |
| 2 | **Nina** | Boina amarela, cachos e brincos dourados |
| 3 | **Fred** | Barba ruiva, camisa verde e headset |
| 4 | **Bip** | Robô branco com visor, detalhes roxos e antena rosa |
| 5 | **Miau** | Gato astronauta com traje branco e capacete de vidro |
| 6 | **Dona Zuzu** | Vovó de coque branco, óculos redondos e cardigã roxo |
| 7 | **Kiko** | Skatista de boné virado e camiseta listrada |
| 8 | **Chef Bento** | Chapéu de cozinheiro alto e avental |
| 9 | **Luna** | Escoteira com lenço no pescoço e chapéu de explorador |
| 10 | **Rex** | Dinossauro verde de camiseta |

Os personagens 1 a 5 foram criados no Claude Design e reconstruídos em voxel via código. Os personagens 6 a 10 serão criados no mesmo estilo.

---

## 10. Progressão

**Princípio:** nada dá vantagem na partida. Tudo é visual ou de status.

### 10.1 XP e nível da conta

| Ação | XP |
|---|---|
| Completar uma partida | +50 |
| Seu time vencer | +50 |
| Jurado: votar em um mentiroso numa rodada | +10 por rodada |
| Participante: o dono da verdade sobreviver a uma rodada | +10 por rodada |
| Dono da verdade: chegar à final | +20 |
| Ganhar "Melhor mentira" | +30 |

Cada nível libera itens numa **trilha de recompensas** fixa.

### 10.2 Melhor mentira
- **Se os jurados acertarem na final:** todos os jogadores votam na mentira mais convincente.
- **Se os jurados errarem na final:** o mentiroso que os jurados apontaram como dono da verdade ganha **automaticamente**, sem votação.
  - Isso inclui o caso em que o dono da verdade foi eliminado antes da final. Os 2 finalistas são mentirosos, e ganha aquele que os jurados apontaram como verdade.

### 10.3 Estatísticas por papel

| Papel | Estatística |
|---|---|
| Jurado | **Faro:** % de votos certos |
| Mentiroso | Quantos votos de jurados atraiu |
| Dono da verdade | % de vezes que chegou à final ou venceu |

### 10.4 Títulos e conquistas
Aparecem embaixo do nome do jogador na sala.

- **Detector de Mentiras:** 50 votos certos como jurado.
- **Cara de Pau:** ganhou "Melhor mentira" 10 vezes.
- **Verdade Inabalável:** venceu 5 vezes como dono da verdade.
- **Contador de Histórias:** jogou 100 partidas.

### 10.5 Recompensas visuais
- Acessórios (chapéus, óculos, capas).
- Variações de cor dos personagens.
- Efeito do ponto de fala (cor do fogo ou holofote, partículas).
- Moldura do nome.

### 10.6 Missões semanais
Exemplos: "Jogue 3 partidas como jurado", "Chegue à final como dono da verdade".

### 10.7 Futuro
- Modo ranqueado com temporadas.
- Personagens extras além dos 10 base.
- **Monetização:** nenhuma por enquanto.

---

## 11. Arena

### 11.1 Estrutura comum a todas as arenas
Toda arena segue a mesma estrutura, então criar uma nova é só trocar o cenário:
- 5 lugares de jurado;
- 5 lugares de participante;
- 1 ponto de fala;
- área livre para andar.

**Tamanho:** 16 × 12 m. O personagem tem cerca de 1 m de altura (estilo chibi).

### 11.2 Arena padrão: Fogueira

```
                🌲    🌲    🌲    🌲
     [J1]  [J2]  [J3]  [J4]  [J5]     ← jurados num banco de tronco
                    🔥                ← fogueira = ponto de fala
     (P1)  (P2)  (P3)  (P4)  (P5)     ← participantes em tocos de árvore
                🌲  ⛺   🌲   🌲
```

- Noite estrelada, lanternas penduradas e barracas ao redor.
- **Quem fala** é levado automaticamente até a fogueira, que acende mais forte. No fim, volta ao seu lugar.
- **Participante eliminado:** o toco apaga e o personagem sai da sala.

### 11.3 Movimento e câmera
- Cada jogador vê o próprio personagem em **terceira pessoa**.
- **Movimento livre** apenas nos momentos de espera (preparação, discussão, entre rodadas).
- **Espectadores:** câmera fixa da sala inteira, com corte automático para o ponto de fala quando alguém fala.

---

## 12. Hub e lobby

### 12.1 Hub
- **Jogar:** entra numa sala pública que precisa de jogadores.
- **Criar sala:** sala privada com código de convite.
- **Entrar com código.**
- **Assistir:** lista de partidas ao vivo.
- **Personagem:** escolha do personagem preferido, exibido em terceira pessoa.
- **Teste de microfone:** obrigatório antes de entrar numa sala.
- **Configurações:** volume, dispositivo de áudio e sensibilidade do microfone.

### 12.2 Lobby da sala
- 10 vagas: 5 de participante e 5 de jurado.
- **Sala pública:** todas as vagas abertas, e cada jogador escolhe a sua.
- **Sala privada:** o jogador entra normalmente, e o anfitrião pode **mover** jogadores entre vagas e **remover** jogadores da sala.
- O anfitrião ajusta os **tempos** e liga ou desliga os **bots** (no máximo 2 jurados).
- Botão **"Pronto"**. A partida começa quando todos estão prontos.

---

## 13. Segurança

Obrigatório antes de abrir salas públicas:
- **Denunciar** jogador.
- **Silenciar** um jogador apenas para si.
- **Anfitrião remove** jogadores (sala privada).

---

## 14. Visual e som

### 14.1 Paleta

| Uso | Cor |
|---|---|
| Fundo e noite | Azul-noite `#1E2346` |
| Destaque principal (fogo) | Laranja `#FF8A3D` |
| Fala e brilho | Amarelo-brasa `#FFC83A` |
| Texto e painéis | Creme `#FFF6E5` |
| Natureza | Verde-pinheiro `#2F7D5B` |
| Time Jurados | Azul-lua `#5DA9FF` |
| Time Participantes | Laranja-fogo `#FF8A3D` |

### 14.2 Tipografia
- Títulos: fonte pixelada (ex.: Silkscreen).
- Textos: fonte arredondada (ex.: Nunito).

### 14.3 Som
- **Música:** trilha própria no futuro. O MVP sai sem música.
- **Efeitos sonoros:** no futuro.

---

## 15. Plataforma e tecnologia

- **Plataforma:** navegador.
- **Cross-platform:** PC e celular na mesma partida (meta final).
- **MVP:** apenas PC.
- **Tecnologia:** Three.js + TypeScript.
- **Arquitetura:** a lógica da partida (máquina de estados) fica separada da parte visual, pronta para virar autoritativa no servidor na Fase 2.

---

## 16. Fases de desenvolvimento

| Fase | Conteúdo | Objetivo |
|---|---|---|
| **1. Sala e fluxo** | Arena, personagens, câmera, partida completa simulada num só computador | Validar regras e tempos |
| **2. Multiplayer e voz** | Salas online, lobby, voz com mute automático | Jogar com amigos de verdade |
| **3. Inteligência** | Fichas (transcrição e resumo), ajuda com histórias falsas, bots jurados | Recursos de IA |
| **4. Completo** | Hub, progressão, espectadores, segurança | Abrir ao público |

### 16.1 Escopo da Fase 1 (aprovado)

**Entra:**
- Arena Fogueira (16 × 12 m) com os 10 personagens.
- Câmera em terceira pessoa e movimento livre pelo teclado.
- Partida completa: sorteio, tema, preparação, histórias, perguntas, discussão, votação, desempate, final, revelação e "Melhor mentira".
- Tempos configuráveis.
- **Modo simulação:** tudo num computador só. O jogador assume qualquer um dos 10 (teclas 1 a 0), e os demais agem sozinhos. Tema e perguntas são digitados, e a fala vira um indicador com o tempo correndo.

**Não entra:** rede, voz real, IA, hub, progressão, celular.

---

## 17. Pendências

| Item | Situação |
|---|---|
| Tempo para o jurado fazer a pergunta | Provisório: 20 s (configurável) |
| Tempo de votação | Provisório: 20 s (configurável); quem não votar se abstém |
| Tempo do voto da melhor mentira | Provisório: 20 s (configurável) |
| Tempo do tema acabou sem tema | Provisório: o jogo espera o dono da verdade digitar (nunca escolhe o tema) |
| Quem fala na revelação e no fim da partida | Provisório: todos os humanos, conversa livre |
| Onde o jurado faz a pergunta | Provisório: do próprio lugar, com destaque; só participantes vão à fogueira |
| Inversão de papéis entre partidas | Não por enquanto |
| Arenas adicionais | Futuro |
| Música e efeitos sonoros | Futuro |
| Monetização | Nenhuma por enquanto |
