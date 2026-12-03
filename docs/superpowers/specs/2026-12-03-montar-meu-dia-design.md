# Montar meu dia — design curto (03/12/2026)

**Por quê:** o Bruno quer escolher as ativações dele rápido e visualmente e ter um roteiro realista, porque algumas filas duram horas.

**Abordagens:** (A) tela própria "Montar meu dia" com cartões grandes, tempo de fila e barra "cabe no dia" — escolhida; (B) botão "+ Meu roteiro" na Caça — descartada (112 itens misturados, roteiro separado da escolha).

**Como fica (decidido com o Bruno):**
- Rota `#montar`, aberta por um botão grande na Hoje (acima da rota) e na Caça. Não vira aba nova.
- Seletor de dia, chips (Com brinde, Sem agendamento, Marvel na quinta, Escolhidas) e busca.
- Cartão grande por ativação do dia: logo, marca, título curto, brinde, ⏱ fila estimada, tags (agendamento, horário fixo). Tocar no cartão marca/desmarca (status `quero`, o mesmo da rota "Minhas"). O ⏱ é um botão que troca a estimativa: 15 → 30 → 60 → 120 min.
- Barra fixa embaixo: "N escolhidas · ~Xh · cabe ✓" ou "passa Xh do horário". Botão "Ver meu roteiro" leva à rota "Minhas" da Hoje.
- Roteiro usa a duração de cada parada (fila + 5 min de caminhada) em vez dos 20 min fixos. Parada com fila ≥ 60 min ganha "vá cedo".

**Chamadas minhas (o Bruno pode corrigir):**
- Fila padrão: 20 min; agendamento só pelo app 30; misto 45; senha 30; relatos dos grupos em `dicas.json` → `filas` (por estande) valem mais; a escolha da pessoa vale mais que tudo (`store.filas[slug]`).
- "Quero" continua valendo para todos os dias em que a ativação existe.
- Tempo disponível: do agora (ou da abertura) até o fechamento do dia, menos os painéis marcados como "Garantir".
