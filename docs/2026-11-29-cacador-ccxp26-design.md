# Caçador CCXP26 — design

Data: 29/11/2026 · Para: Bruno · Evento: CCXP26, São Paulo Expo, 3 a 6/12/2026

## 1. Intenção (o porquê)

Bruno vai à CCXP26 na **quinta (3/12), sexta (4/12) e sábado (5/12)**. Ele não vai no domingo.
Ele quer **participar do máximo de ativações possível e sair com o máximo de brindes**.
O mapa oficial (PDF ilustrado) é difícil de usar no celular.
O app existe para responder, a qualquer momento do dia, à pergunta: **"qual é a próxima ativação que vale a pena e como chego lá?"**

## 2. Objetivos

- Reunir **todas as ativações do site oficial** (ccxp.com.br/experiencias, 84 hoje) com: o que é, como participar, restrições, brinde, onde fica, dias e janelas de horário.
- Mostrar de forma clara **qual é o brinde** de cada ativação, ou avisar quando o site não informa.
- **Checklist** pessoal: feito, quero fazer, pular. Fica salvo no celular.
- **Roteiro por dia** (Qui, Sex, Sáb): agrupa as ativações próximas no pavilhão e respeita as janelas de horário fixas (ex.: missões da Guilda com validação de 1 h).
- **Mapa 3D corrigido**, alinhado ao mapa ilustrado oficial, com os números, palcos, serviços e áreas no lugar certo. Destaca o que ainda falta fazer.
- **Funciona sem internet** depois da primeira abertura. Fica instalável na tela inicial (PWA).

- **Palcos Thunder e Omelete**: a programação de Qui a Sáb. Bruno e quem vai com ele querem ver alguns artistas. Cada painel pode ganhar estrela, e cada painel com estrela tem uma chave escolhida pelo Bruno:
  - **Garantir**: o roteiro reserva o tempo de fila mais a duração do painel. As ativações só entram antes e depois.
  - **Se der**: o roteiro só avisa a hora do painel. Bruno decide na hora.

## 3. Fora do escopo (non-goals)

- Programação dos outros palcos (Blast!, Magic, Omni, Universe…), Fotos & Autógrafos pagos, compras na CCXP Store.
- Login, contas, compartilhar o progresso com amigos, sincronizar entre aparelhos.
- Atualização automática a partir do site da CCXP pelo próprio app. As atualizações são publicadas por Claude (ver §7).

## 4. Anti-objetivos (fracasso mesmo que "funcione")

- O app não abre ou fica em branco sem sinal dentro do pavilhão.
- Uma localização errada faz o Bruno andar até o lugar errado.
- Uma ativação de domingo, ou com janela já encerrada, aparece como sugestão.
- Um brinde é inventado. Se o site não diz, o app mostra "brinde não informado".
- O 3D trava o celular ou drena a bateria.

## 5. Restrições

- Uso no celular, com uma mão e sinal ruim. Tela de ~380 px.
- Ingresso comum (assumido): horário de abertura conforme o site para cada dia. Confirmar os horários de sábado.
- Hospedagem: conta da Vercel do Bruno (conector já ligado). Site estático, sem backend.
- Fonte dos dados: o JSON embutido na página /experiencias (`__NEXT_DATA__ → list.initialActivationsArray`), com os campos brand, title, types, schedules e questionsAndAnswers (DESCRIÇÃO / COMO PARTICIPAR / RESTRIÇÕES / REGRAS).
- Fonte dos palcos: a página /programacao do site (Palco Thunder id 23008, Palco Omelete id 23007). Os dados carregam no navegador, então o endpoint é descoberto durante a construção. Se não for acessível, o plano B é o Bruno colar a programação ou mandar um print.
- Fonte das posições: o PDF oficial do mapa (MAPA_SITE_CCXP_26), renderizado em alta resolução.

## 6. Abordagens consideradas

| Abordagem | Prós | Contras |
|---|---|---|
| 1. Página no Claude | rápida | precisa de internet; checklist só no navegador |
| 2. Página no Claude com dados na nuvem | checklist sincronizado | precisa de internet |
| **3. PWA na Vercel (escolhida)** | abre offline, instalável, checklist local | mais trabalho de montar |

**Escolhida: 3**, decisão do Bruno. O motivo: o maior risco é ficar sem sinal dentro do pavilhão.

## 7. Como funciona (decidido)

**Telas** (barra inferior com 4 abas):
1. **Hoje**: seletor Qui / Sex / Sáb (abre no dia atual). Mostra o roteiro sugerido em ordem, com destaque para o que tem horário fixo ("valida das 16:00 às 17:00, faltam 40 min"). Também mostra um contador de feitas e brindes ganhos.
2. **Caça**: lista completa de ativações com busca e filtros (tem brinde · sem agendamento · tipo · status · marca). Cada cartão mostra: marca, título, brinde em destaque, local e status.
3. **Mapa 3D**: pavilhão alinhado ao mapa oficial. Toque num estande para abrir o detalhe; botões para vista de cima e 3D. Mostra só as pendentes ou todas.
4. **Palcos**: grade de Thunder e Omelete por dia. Mostra título, hora, convidados e uma estrela. Ao dar estrela, aparece a chave Garantir / Se der e o campo "chegar X min antes". Os padrões, que são decisão de Claude: Thunder 120 min, Omelete 60 min.
5. **Detalhe** (abre por cima): o que é, como participar, restrições, brinde, onde fica, dias e horários, se precisa agendar pelo app oficial, e os botões Feito / Quero / Pular, com uma nota livre ("pegou pin, fila de 20 min").

**Dados** (`data/ativacoes.json`, gerado uma vez e revisado):
- Os campos do site ficam como estão.
- Campos derivados, extraídos por Claude lendo cada texto:
  - `brinde`: texto curto, ou `null` quando não informado
  - `dias`: quais dias vale. Missões da Guilda têm data no título
  - `janela`: horário fixo, quando existir
  - `agendamento`: não / app / misto
  - `estande`: número do mapa e posição
- Todo campo derivado guarda a frase de origem, para conferência.

**Mapa**:
- O PDF é renderizado em alta resolução para localizar o centro de cada pino numerado (1–88) e dos pinos de ícone (palcos, Artists' Valley, serviços).
- Essas coordenadas viram a planta 3D: o contorno do pavilhão, as ruas e as casinhas na grade real do desenho.
- As ativações são ligadas ao estande pela marca (ex.: KFC → 35; Guilda → Magic Market). As sem número ficam com o ponto do espaço correspondente.

**Roteiro**:
- Por dia, filtra o que vale naquele dia e não foi feito nem pulado.
- Primeiro fixa os painéis marcados como "Garantir" (do início da fila até o fim do painel) e as janelas de horário das ativações. Os painéis "Se der" aparecem como lembrete na linha do tempo, sem bloquear tempo.
- Preenche o resto agrupando por proximidade, começando pela entrada (Portão / Rua 1).
- Recalcula ao marcar algo como feito.

**Offline**:
- Service worker faz cache de tudo: HTML, JS, three.js local (não via CDN), dados e fontes.
- Com internet, busca `ativacoes.json` novo. Se a versão mudou, mostra "dados atualizados".

**Atualizações**: Claude publica uma nova versão dos dados se o site mudar até o dia 3/12, ou quando o Bruno pedir durante o evento.

## 8. Decisões de Claude (o Bruno pode corrigir)

- JavaScript puro + three.js r128 local, sem framework, para ser leve.
- O progresso fica no localStorage do celular. Também há um botão "copiar backup" / "colar backup", para não perder nada se o navegador limpar os dados.
- O 3D só renderiza quando a aba Mapa está aberta (bateria).
- Domingo fica oculto por padrão, com a opção de mostrar.
- Endereço: subdomínio padrão da Vercel (ex.: cacador-ccxp26.vercel.app).
- **"Antes de ir"**: 7 ativações pedem agendamento pelo app oficial (3 só pelo app, 4 mistas). Elas aparecem num bloco no topo da aba Hoje até o dia 3, para o Bruno agendar antes que as vagas acabem.
- Marcas que têm ativação mas não têm número no mapa (ex.: Oral-B, Disney+, Pluto TV) aparecem na lista com "local não informado no mapa oficial". Elas não ganham um ponto inventado no 3D.
- Os horários de sábado são pesquisados no site durante a construção.

## 9. Fica a cargo de quem constrói

- Visual: cores e tipografia no espírito do mapa oficial (pergaminho, marrom, ilustrado), legível ao sol.
- Detalhes do algoritmo de proximidade.
- Como lidar com marca que tem várias ativações no mesmo estande (agrupar no mapa, separar na lista).
