# HANDOFF: Caçador CCXP26

Atualizado em 30/11/2026 (São Paulo).

## Objetivo
PWA de fã (não oficial) para a CCXP26 (São Paulo Expo, 3 a 6/12/2026). Feito para o Bruno e divulgado no grupo de WhatsApp da CCXP. Serve para:
- fazer o máximo de ativações e pegar brindes, com uma rota otimizada por dia;
- ver os painéis com estrela, marcados como "Garantir" (reserva tempo de fila) ou "Se der";
- usar um mapa 3D/2D alinhado ao mapa oficial, com trajeto De → Para;
- funcionar offline.

As respostas ao Bruno são em português, escaneáveis: títulos curtos em negrito e uma ideia por linha. Ele usa o app no celular (cerca de 360 px de largura).

## Onde está
- Código: `/home/claude/ccxp-app` (some com a sessão; a fonte de verdade é o GitHub).
- Repo: `Bruno-GSilva/desafio-front-end-1`. A branch local `feat/cacador` é publicada como **`cacador-ccxp26`** no remoto `gh`.
- No ar: https://cacador-ccxp26.vercel.app. Projeto Vercel `cacador-ccxp26`, team `team_muar5rZMxGLimTBmimf7xwum`.
- Versão no ar: `VERSAO = 'df105bdc3d'` (06/12 15h40, rodada agendada) (e2e passou contra o site publicado).
- Nesta sessão o clone está em `/home/claude/desafio-front-end-1` e o remoto se chama `origin` (push: `git push origin cacador-ccxp26`).

## Como rodar, testar e publicar
1. Recuperar o código numa sessão nova: `git clone https://github.com/Bruno-GSilva/desafio-front-end-1 ccxp-app && cd ccxp-app && git checkout cacador-ccxp26`. Se o repo não estiver acessível, adicionar com `add_repo`.
2. Depois de mexer em qualquer coisa em `public/`: `node scripts/build_sw.mjs` (gera um novo VERSAO no sw.js).
3. Testes de unidade: `npm test`. Na última rodada: 52 passaram, 0 falharam.
4. Testes de navegador:
   - subir o servidor: `python3 -m http.server 8774 -d public &`
   - rodar: `python3 tests/e2e.py http://localhost:8774 mapa`
   - esperado: `FALHAS: 0`
5. Commit com o rodapé obrigatório:
   ```
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   Claude-Session: https://claude.ai/code/session_016epTAS4XPSmw4Zq4uo9tkc
   ```
6. Push: `git push gh feat/cacador:refs/heads/cacador-ccxp26`.
7. Publicar com `mcp__Vercel__create_deployment`:
   - parâmetros: `teamId=team_muar5rZMxGLimTBmimf7xwum`, `forceNew=1`, `skipAutoDetectionConfirmation=1`
   - requestBody: `{"name":"cacador-ccxp26","project":"cacador-ccxp26","target":"production","gitSource":{"type":"github","org":"Bruno-GSilva","repo":"desafio-front-end-1","ref":"cacador-ccxp26"}}`
8. Conferir se subiu: `curl -s https://cacador-ccxp26.vercel.app/sw.js | grep VERSAO` deve bater com `public/sw.js`. Depois rodar o e2e contra a URL publicada.
9. Atualizar dados do site:
   - render: `python3 scripts/render_pagina.py https://ccxp.com.br/programacao /tmp/prog`
   - copiar `/tmp/prog.txt` para `sources/palcos/prog_text.txt`
   - extrair: `node scripts/extract_palcos.mjs` (desde 04/12 mantém de `data/palcos.json` os dias que o site já tirou)
   - as ativações vêm de `scripts/extract_ativacoes.mjs` e `scripts/build_data.mjs`
10. Grade de ruas do mapa: `python3 scripts/build_andar.py` (grava `andar` em `data/` e em `public/data/mapa.json`).
11. Auditoria com fotos: `python3 tools/auditoria2.py`. As fotos saem em `/tmp/aud2`.

## Mapa do código
- `public/src/app.js`: carrega os dados, liga as abas, mede a altura do topo (`--topo`), trata o voltar do Android e abre os botões `?` (tutorial) e engrenagem (`views/ajustes.js`).
- `public/src/store.js`: `localStorage` `cacador-ccxp26-v1` com status, notas, estrelas, prefs e posição. Tem `resetar(parte)`, `exportar` e `importar`.
- `public/src/sessoes.js`: as 11 seções da programação (PALCOS), cada uma com nome, ponto no mapa e fila padrão. Também tem `buscarSessoes`.
- `public/src/guia.js`:
  - `caminho()`: A* 4-direções na grade `mapa.andar` (ruas de terra detectadas pela cor). Custa mais fora da rua e em cada curva.
  - `instrucoes()`, `marvel()`, `destaquesDoDia()` (Jensen), `espelhos()` (Omelete que repete Thunder/Blast), `acontecendoAgora()`, `ics()`.
- `public/src/roteiro.js`: `planejarDia` (vizinho mais próximo, com os horários fixos encaixados).
- Views:
  - `hoje.js`: cartão Marvel recolhível, destaques, rota.
  - `caca.js`: lista de ativações.
  - `palcos.js`: chips de 11 seções, busca de convidados, dicas de F&A.
  - `mapa3d.js`: three.js r128, modos Rota/Trajeto/Tudo e 2D/3D.
  - `detalhe.js`: folha da ativação.
  - `ajustes.js`: tutorial, backup e os 3 resets com confirmação.
- `public/src/tutorial.js`: chave `cacador-tutorial-2`.
- Dados em `public/data/`:
  - `ativacoes.json`: 84 itens, 83 nos dias abertos.
  - `palcos.json`: 428 sessões em thunder, omelete, blast, universe, magic, omni, chiaroscuro, fa, creators, valley e rpg.
  - `mapa.json`: pinos, ícones, ruas e `andar`.
  - `mapa.jpg`: textura do mapa oficial.
  - `logos/`.

## Feito nesta sessão (commits)
- `306732a`: auditoria de UI do mapa corrigida, foco em Marvel Day, 2D em pé, destaque do Jensen (sem foto), tutorial no botão `?`.
- `a83370d`: aviso quando o site repete no Omelete um painel do Thunder ou do Blast.
- `f32b2e4`: programação completa (todos os palcos, Fotos & Autógrafos com preço, Artists' Valley com mesa, RPG com mestre) e busca de convidados.
- `72d4a2d`: cartão do Marvel Day começa recolhido.
- `94dc263`: engrenagem de Ajustes (tutorial, backup e resetar progresso, estrelas ou tudo, com toque duplo). O rodapé saiu da Hoje e da Caça.
- `72ecd4d`: rotas pelas ruas do desenho (A*), passo a passo novo e placar curto no cabeçalho em telas estreitas.
- `6aa9d7c` (30/11): trajeto enquadra a linha inteira (3D e 2D, conferindo a projeção na área livre), 2D/3D no Trajeto reenquadra a rota, passo a passo cita estande/palco da esquina e junta viradas coladas, busca por número exato (5 → 50–59; 1 → entrada de convidados).

## Pendente / pedidos abertos
- Bruno vai mandar **prints de posts do Instagram da CCXP**. O Instagram bloqueia leitura automática. Quando chegarem, incluir brindes, ativações e mudanças de horário.
- Combinado: **na quarta (2/12), reler o site** e atualizar ativações, brindes e painéis que ainda estão "Em breve" (Thunder de quinta, por exemplo).
- Bruno achou o trajeto "melhor, mas não tão intuitivo". Auditoria visual de 29/11 feita; ele aprovou e foram corrigidos os 4 itens principais (commit `6aa9d7c`).
- Atalhos Banheiro/Água/Comida/Brinde do Trajeto ganharam linha própria (`.perto-ir`, 4 colunas).
- Segunda leva (30/11), todos os itens da auditoria: portões/porta/saída acham as entradas; repetidos ganham o estande mais perto ainda não usado (sem "(2)"; 2º pino do mesmo estande fica `oculto`, só serve para tocar no mapa); passo a passo virou cartão no painel (Passo N de M, Anterior/Próximo, "Ver todos" abre a lista, último passo vira Cheguei); trocar de aba volta ao topo; área de toque dos botões ?/engrenagem 42x44 via ::after; links de "Agende antes de ir" com mais espaço; placeholder curto; "Achar perto" em 4 colunas; "Como chegar" não quebra; folha do estande mostra o nome do mapa e a marca embaixo; cabeçalho não gruda com o celular deitado; depois de 6/12 20h a Hoje mostra o resumo (feitas, brindes agrupados).
- **Ativações fora do site (03/12)**: `data/extras.json` (Nintendo, Topps, Panini x2, Funko, Big Head, JBC, Fanta), juntadas em build_data.mjs (`montarExtras`), com `extra: true`, `fonte` e etiqueta 'Fora do site oficial'. A tarefa agendada NÃO deve apagar esse arquivo.
- **MAPA NO AR (03/12, pedido do Bruno): "Mapa simplificado" do GA ao Quadrado** (`data/ga/MAPA_GA_AO_QUADRADO_CCXP26_A3.pdf`, não oficial; crédito escrito no canto da imagem). Gerado por `python3 scripts/mapa_ga.py data/ga/MAPA_GA_AO_QUADRADO_CCXP26_A3.pdf`, que lê o mapa ILUSTRADO guardado em `data/ilustrado/` e grava `data/mapa.json` + `public/data/mapa.jpg` (depois `npm run build`). Mapa em 3D normal (hastes, 2D/3D) com `soRua: true`: a rota anda só pelo cinza das ruas, saindo pela porta do estande; o 2D não gira e mostra uma faixa legível; a linha da Rota mostra um trecho por vez (linhaTrecho em mapa3d.js): de onde a pessoa está, ou da parada anterior, até a parada escolhida, na ordem da rota (prioridade primeiro). Ruas horizontais agora se chamam Avenida 4/3/2/1 (como no desenho); estandes pela tabela NOVOS (px do recorte), serviços/entradas pelas tabelas SERVICOS/ENTRADAS; grade `andar` = cinza das ruas. Sem `portas` (o guia usa os raios em 4 direções). Conferência em /tmp/mapa_conferir.png. **Voltar ao ilustrado**: `cp data/ilustrado/mapa.json data/mapa.json && cp data/ilustrado/mapa.jpg public/data/mapa.jpg && npm run build`.
- Mapa simplificado (o de @luanamiyuki, `data/plano/`) tirado do ar em 30/11 a pedido do Bruno (rota cortava estandes, 2D girado, 3D distorcido). Arquivos em `data/plano/` (mapa.json + mapa.jpg). Pacote feito (30/11): o código entende `estilo: 'plano'` no mapa.json — só 2D sem girar, sem hastes/cartões (número pequeno no chão), linha fina, etiquetas pequenas, rota só pela rua saindo pelas `portas` (meio dos lados do próprio retângulo do PDF, via pdfplumber). Testes em tests/plano.test.mjs. Para ativar: `cp data/plano/mapa.json data/mapa.json && cp data/plano/mapa.jpg public/data/mapa.jpg && npm run build`. Prévia no branch `cacador-ccxp26-plano`. Histórico: mapa trocado (30/11) pelo mapa simplificado que o Bruno mandou: `data/mapa_ccxp_2026.pdf` (crédito @luanamiyuki e @mamyn3rd, fica visível no desenho). `python3 scripts/novo_mapa.py data/mapa_ccxp_2026.pdf` gera `public/data/mapa.jpg` e reescreve `data/mapa.json` (posições pelo nome no PDF; serviços e entradas levados pela grade de ruas; grade `andar` = branco/cinza dentro do contorno). Atenção: o script lê o `data/mapa.json` ANTIGO como origem; rodar de novo em cima do novo distorce os serviços — para refazer, partir do mapa.json do commit fe1e0a1. Conferência visual em /tmp/mapa_conferir.png. Limites em guia.js (corredor dos portões y>0.86, ruas verticais 0.33–0.84) e dist com fator 0.295 foram ajustados ao novo desenho.
- Dados relidos do site em 30/11: 90 ativações (6 novas da Chiaroscuro, sem slug no site — extract_ativacoes gera slug a partir de marca+título), 437 sessões (Thunder de quinta preenchido, Percy Jackson, CCXP Orchestra, Shrek no Blast…). Três "Em breve" do Thunder mudaram de horário e sumiram (03 12:15, 05 12:45, 06 16:30); estrela marcada neles se perde.
- Dados relidos de novo em 02/12 (23h): 113 ativações (23 novas: TuzzyCards x6, Capcom x3, Warner Godzilla/Duna, Chiaroscuro e parceiros, Pokémon GO 10 anos, Parade The Boys, Sampa Sky, Sketch Robot, BB Visa pelúcia Caramelo…) e 447 sessões (Thunder 19h Doutor Destino, Blast quase todo preenchido, Jovem Nerd + Jambô no Valley…). O site passou a mandar slug para as ativações da Chiaroscuro, Guilda, Folgosi e Patties: `RENOMEADAS` em store.js migra o progresso salvo; `SESSOES_MOVIDAS` migra estrela de sessão que mudou de horário (omelete-06-1510 → 1515). Marcas novas ligadas em data/marcas-estande.json.
- Dicas dos grupos de WhatsApp (02/12 23h40): `public/data/dicas.json` (links de agendamento só de domínio .com.br das marcas, brindes extras, filas, macetes), lidas do Supabase da Maya (grupos VIVA O ÉPICO e LINKS E QR CODES). Aparecem recolhidas na Hoje ("Dicas do grupo") e como "Dica do grupo" na folha da ativação do mesmo estande. Teste em tests/dicas.test.mjs. Para atualizar: editar o JSON e `node scripts/build_sw.mjs`.
- Tarefa agendada "Atualizar Caçador CCXP26" (3x/dia, 8h35, 15h35 e 20h35 de 3 a 6/12): relê o site da CCXP e os grupos (desde `processadoAte` do dicas.json), atualiza dados e dicas, testa, publica e avisa o Bruno.
- **Aviso final (05/12, pedido do Bruno)**: a partir de dom 6/12 20h (SP) o app mostra SÓ um cartão no meio da tela: "Obrigado por usar o meu site da CCXP!" + contato (85) 99748-9130 (link wa.me). `eventoAcabou` em tempo.js, `avisoFinal` em app.js (aberto às 20h recarrega sozinho). Testes de navegador pulam o aviso com localStorage `cacador-sem-fim`=1; e2e `fim()` confere o aviso.
- Rodada 06/12 15h40: palcos dom: Blast Diabo Veste Prada 16h30, Bruna Surfistinha 2 17h45, Rafael Bittencourt 18h45 (SESSOES_MOVIDAS); Piano Blast 18h cancelado (CANCELADAS no teste); Omelete 18h45 Pablo e Luizão e Encerramento 19h. Ativações sem mudança. Dicas: HP pin acabou 14h e lotes (10h15/12h/15h13), Crunchyroll 14h, Fanta 14h30, Jeep metálico esgotou, Dark Lab 13h/cofre, Topps, Mentos, Panini R$160, Free Fire, furtos (77).
- Rodada 06/12 08h40: site sem mudanças (114 ativações, 463 sessões). Dicas: Warner 8h30 travou/esgotou, próximo lote 12h30–13h; HBO 1º lote sáb 10h30–11h; print do QR (agendamento some); sobras na porta dos estandes no fim do domingo; Grey's (Disney+) abre 11h (75).
- Rodada 05/12 20h40: palcos dom: Omelete reorganizado (HSM 12h e 15h15, Agatha Christie 15h30, Nova Éden 15h45, Marta/Petrobras 16h15, Avenida Brasil 2 17h, Bruna Surfistinha 2 17h15, Hype HP 17h45, Encerramento 18h45); Thunder dom 10h45 'Em breve' saiu. Movidas em SESSOES_MOVIDAS (omelete-06-1510 agora vai p/ thunder-06-1345). Ativações sem mudança. Dicas: HP (portão 3, 2–4h, fechou 18h50), 3 Corações copo acabou, Resident Evil só fila, Redragon frase da vez, Shopee Bory Splash, Dark Lab, Topps foto sabre, sobras no domingo (74).
- Rodada 05/12 15h40: palcos de sábado à tarde: Omelete reorganizado (Choque 15h30, DC Comics 16h, Hadestown 18h, Globoplay 18h15/18h30, Hype Road House 18h45, Vought Rising 19h30, musicais 19h45/20h15), Choque no Creators 15h30, Corrida do Dragão 17h15; dom: Crunchyroll+Emicida no Thunder 13h45 (Kagurabachi do Blast saiu e virou parte dele). Tudo em SESSOES_MOVIDAS; teste de espelhos com os horários novos. Ativações sem mudança. Dicas: HP lotes 10h30/12h30/16h30 (atualizar na mão), Fanta (site aberto 10 min antes), Jeep acabou cedo, Paramount 1º e 2º boné, Redragon 5h+, Thunder sábado, Shopee Shopito, 3 Corações quiz HP, Popeyes; HBO juntada (72).
- Rodada 05/12 08h40: site sem mudanças (114 ativações, 455 sessões). Dicas: Prime abre 00h e acompanhante precisa de CPF; Paramount só 1º ganha boné (2º nécessaire), meia aleatória; Voltron/Prime dão bottom a quem perde; Jeep #JeepAvenger; Funko 2 Pops = pôster + ecobag; pelúcia Caramelo do BB por compras no cartão; LOTR só foto; Thunder preferencial no térreo. Zona Criativa e pôsteres da Paramount juntados (72).
- Rodada 04/12 20h40: palcos dom: Omelete Nova Éden 15h55–16h20 e novo 'Marta, O Filme' (Petrobras) 16h20; Valley Torto Arado HQ 15h (mesa 1). Ativações sem mudança. Dicas: Thunder fácil na sexta à tarde, Zona Criativa deu copo e fechou, F&A com atrasos. Teste do McFarlane confere o palcos.json quando o site já escondeu a sessão.
- Rodada 04/12 17h10 (pedido): Thunder sexta trocou: McFarlane 18h e Christopher Lloyd 19h (mesmos ids, estrela fica no horário; teste atualizado); Emicida dom 15h15 virou 'Resenha Crunchyroll com Emicida'. Dicas: Thunder vazio às 16h, F&A chamando por horário, loja LOTR 2h (73). Valley -N de sessões já passadas não regravado.
- Rodada 04/12 15h40: palcos: Omelete de sexta à tarde mudou (Meta/Muse 17h, Aranhaverso 17h30/17h45, Tribunal 18h05→18h, Todd McFarlane 19h35→19h30, em SESSOES_MOVIDAS); Stallone saiu de A Corte do Rei. Ativações sem mudança. Dicas: Paramount fila virtual (link /filas/espera), HP 4–7h, Duna sacola 18h, Jeep volta 17h, 3 Corações fechou 12h15, Dark Lab, Prime baralho, horário de entrada, F&A fila única; Nintendo e Redragon juntadas (72).
- Rodada 04/12 08h40: site sem mudanças (114 ativações; palcos só perderam sessões de 03/12, não regravado). Dicas: Warner esgota em segundos às 8h30, Prime abriu à meia-noite (reabre com desistência), Redragon e Vought/Voltron atualizados, revista varia de fiscal, Thunder x Omelete; 7 dicas repetidas juntadas (68 no total).
- Rodada 03/12 20h40: site: Thunder sex 17h virou SONY PICTURES; Fanta entrou no site oficial (`fabrica-assombrada-de-fanta`), a extra `extra-fanta-escape` saiu de extras.json (RENOMEADAS migra). Dicas: credencial 2h30, filas pausadas, Paramount sem assinatura (meia p/ quem agenda), HP ~1h com agendamento, Fandom Box sacola acabou, Nintendo 18h, tomada no Sebrae; Fanta e Mentos juntadas. Testes: palcos.test tolera dia inteiro já passado (site esconde) e confere >400 no data/palcos.json; e2e fixa o relógio em 03/12 11h no fluxo básico (depois do horário a rota fica recolhida). Palcos: mesclar o extract com /tmp/palcos_antigo.json (só troca/adiciona ids).
- Rodada 03/12 16h20 (pedido): dicas de matérias da imprensa (origem 'imprensa' em dicas.json): BB Caça ao Caramelo e Fandom Quest, Free Fire, Warner, Mentos Fresh Dive, DAN DA DAN, Crunchyroll. Site sem mudanças.
- Rodada 03/12 16h00 (pedido): Paramount (fila virtual longa, algumas ativações conferem assinatura), HP 4–6h.
- Rodada 03/12 15h35: site sem mudanças (113 ativações); dicas dos grupos: fila do HP 5–6h sem agendamento, Jeep 1h30–2h com pausas, Paramount (meia + boné top 3), Crunchyroll em lotes, Shein leque, Magicarket, Asmodee, Redragon por sorteio, power bank grande vai pro locker. **Atenção**: durante o evento o site esconde as sessões de hoje que já começaram; NÃO regravar palcos.json só com o extract (perde as passadas): só aplicar se houver sessão nova/alterada, mantendo as antigas. tests/palcos.test.mjs passou a tolerar sessões já passadas.
- Rodada 03/12 08h35: site da CCXP sem mudanças (113 ativações, 447 sessões); dicas: Thunder (pulseira não garante entrada, nova leva às 9h), lockers pagos, Iron Studios juntado à dica de PcD.
- Rota "Minhas" (03/12): com alguma ativação do dia marcada como Quero, a rota da Hoje e do Mapa usa só as marcadas (`planejarDia({ soQuero })`, `rotaSoQuero` em hoje.js); botão Minhas (N) / Todas do dia salva `prefs.rota`.
- "Minha lista" (04/12, substitui o Montar meu dia, mesma rota `#montar`): to-do simples. Adiciona na Caça pelo botão "+ Lista" (status quero). Na lista: ▲▼ para subir/descer (salva em `prefs.ordem`), ⏱ fila, "✓ Já fiz", "Tirar", feitas recolhidas com Desfazer. Ordenar: Mais perto (vizinho mais próximo), Menor fila, Brinde primeiro, Horário fixo (`ordenarPor` em src/montar.js). A rota do Hoje/Mapa segue essa ordem (`planejarDia({posicao})` via `ordemLista`).
- Busca da Caça também acha "Outros brindes nos estandes" (guia Jovvi + grupos com marca, em estandes sem ativação). JBL virou extra (`extra-jbl`, estande 33). Desde 04/12 o build cria sozinho uma ativação `grupo-<estande>` para todo brinde de `dicas.json` num estande sem ativação (`extrasDosGrupos` em scripts/build_data.mjs). O site não deve mudar mais; novidades vêm só dos grupos.
- (antigo) "Montar meu dia" (03/12, `#montar`, views/montar.js + src/montar.js, design em docs/superpowers/specs/2026-12-03-montar-meu-dia-design.md): cartões grandes para escolher (status quero), ⏱ fila estimada ajustável (15/30/60/120, salva em `store.filas`; padrão 20, app 30, misto 45, relatos em `dicas.json.filas` por estande), barra "cabe no dia" e "Ver meu roteiro". O roteiro usa fila + 5 min de caminhada por parada; fila ≥ 60 min mostra "vá cedo". Botões na Hoje e na Caça.
- Não mexido: títulos em CAIXA ALTA vêm assim do site da CCXP.
- Ideia discutida e deixada de lado pelo Bruno: GPS no mapa oficial + bússola + passo a passo em cartão sobre o mapa.
- `sources/` não vai pro git: em sessão nova 2 testes de unidade falham (extract/palcos) até rodar o passo 9 de novo.
- Skills criadas e talvez salvas por ele: `auditoria-visual-app`, `handoff-salvar`, `handoff-retomar`.

## Decisões e restrições (não quebrar)
- Só fazer push na branch **`cacador-ccxp26`**. Nunca na `main`.
- **Não usar chaves de API** tiradas do JS do site da CCXP (a tentativa com Typesense foi negada). Ler só páginas públicas renderizadas.
- **Sem foto de pessoas reais** baixada da web (o Bruno pediu foto do Jensen e foi recusado; o destaque é só texto).
- VM da Maya: mudanças só via `vm_tarefa_criar`, com aprovação do Bruno por senha. Nunca mexer em `/home/bruno/maya` ou `/opt/maya-v2`, nem reiniciar serviços.
- O app avisa que é não oficial. Onde o site da CCXP é ambíguo (painéis repetidos entre palcos), mostrar o aviso em vez de escolher um palco.
- Jensen, Stallone e Samuel L. Jackson são convidados de estúdio e **não têm sessão de Fotos & Autógrafos**.
- Design: sinalização de evento. Fundo branco, tinta `#1d1f24`, placa amarela `#ffd400`, vermelho do Marvel Day `#c8202f`, fonte Overpass. Nada de visual "cara de IA".

## Armadilhas conhecidas
- O token do `gh` é inválido e o MCP da Vercel não sobe arquivos grandes. Por isso o deploy é sempre via `gitSource` (passo 7).
- Sempre rodar `build_sw.mjs` depois de mexer em `public/`. Sem isso, o celular não atualiza.
- No A*, usar `Float64Array` para os custos. Com `Float32` a checagem de estado obsoleto descarta caminhos válidos.
- Ao detectar a cor da rua, exigir `r >= g + 8`. Sem isso, a grama conta como rua.
- Em 360 px o cabeçalho aperta. O `.pl-b` esconde a contagem de brindes abaixo de 420 px.
- O site da CCXP põe painéis do Thunder e do Blast também na lista do Omelete (A Corte do Rei, Road House/Vought, Hadestown, Harry Potter, Emicida…).
- `render_pagina.py` precisa clicar em "CARREGAR MAIS" (já clica) e usa o proxy em `HTTPS_PROXY`.
- Os testes de toque no mapa dependem de focar o estande antes de tocar, por causa do culling dos sprites.

## Próximo passo sugerido
Esperar o retorno do Bruno sobre o trajeto no celular. Se não houver nada novo até quarta, rodar o passo 9 em 2/12 para atualizar a programação e as ativações, depois testar e publicar.

- Mapa (04/12): sem Rota/Trajeto/Tudo. Topo tem uma barra "Para onde vai?" (abre o trajeto De→Para; no trajeto vira "‹ Voltar à minha rota") e o botão WC (serviços). Padrão é a rota da Minha lista; tocar num estande fora da rota abre a folha dele; tocar de novo na parada selecionada abre a folha. A camada "Tudo" (cartões por estande) fica sempre escondida.
- Trajeto (04/12): painel só com De/Para (reticências, × no destino), ⇅ e "Passo a passo". Banheiro/Água/Comida/Brinde foram para a folha "Para onde vai?". "Cheguei" fica no último passo. Celular em pé no 3D: trajeto longo enquadra o começo legível em vez do pavilhão inteiro.
- Dicas da Hoje (04/12): organizadas por estande/marca (`dicasPorMarca` em src/dicas.js): uma linha recolhida por marca com logo e tags Agendar/Brinde/Fila, busca no topo e "Dicas gerais do evento" no fim.
- Bruno autorizou (04/12) publicar sempre sem pedir aprovação; se não gostar, ele pede para voltar.
- Detalhe (04/12): cabeçalho em linha (logo + marca/título + ×), status logo abaixo, cartão de brinde em destaque (uma frase por linha, fonte embaixo), Onde/Quando/Agendamento/Restrições num cartão com ícones SVG, "O que é" longo recolhido. Fotos de brinde: a Maya só guarda texto e links (tabelas grupo_mensagens e brindes); imagens do WhatsApp não ficam salvas.
- Agendamentos em dicas.json têm campo opcional `abre` (quando o agendamento libera, relato dos grupos): aparece no quadro "Quando abre o agendamento" das Dicas e na linha Agendamento do detalhe. Manter ao atualizar.
- Detalhe (04/12 tarde): agendamento nunca diz "app oficial da CCXP" (site diz 'via site'/'via APP' da marca); linha Agendamento traz Abre + obs + botão 'Agendar no site da marca' (dicas.agendamentos do estande). Dicas dos grupos viram lista com rótulo (Como ganhar/Fila/Dica), sem repetir o nome da marca (`dicasDaAtivacao` em montar.js). md() agora vira links [t](https://...).
- dicas.json ganhou `fotos` [{estande, nome, ativacao, url}] (guia Caçadores de Brindes: https://filescadadores.marcosjunior.dev/brindes.json, imagens linkadas do servidor deles com crédito) e `abre_fonte` nos agendamentos. HBO (FAQ oficial): vagas na abertura do dia + 1 lote manhã, 1 tarde, 1 noite; cadastro no webapp obrigatório até para fila física.
- Palcos (04/12): sem o aviso de "tema também em outro palco" (fica igual ao site oficial; `espelhos` em guia.js não é mais usado na tela). Sessões de sexta re-extraídas às 11h30; ids que mudaram de horário vão em SESSOES_MOVIDAS.
