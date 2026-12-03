# Estrutura — Caçador CCXP26, tela Hoje em bento

## Viewports
- Principal: 390×844 (celular)
- Secundários: 360×780, 768×1024, celular deitado 780×360

## Regiões (de cima para baixo, esquerda para direita)
Grade de 2 colunas iguais; blocos ocupam 1 ou 2 colunas. Blocos da mesma linha têm a mesma altura.

### Cabeçalho (fixo, já existe)
- Componentes: título, placar, botão Ajuda, botão Ajustes.
- Conteúdo: "Caçador CCXP26", "0/112 feitas".

### Dias (2 colunas)
- Componentes: 4 chips com dia da semana pequeno em cima e número grande embaixo.
- Conteúdo: QUI 3, SEX 4, SÁB 5, DOM 6.

### Acontecendo agora (2 colunas, só durante o evento e quando houver)
- Componentes: lista curta com tempo, nome, botões Como chegar e Lembrar.
- Conteúdo: "Agora, termina em [tempo]" / "Começa em [tempo]", [Ativação ou painel].

### Próxima parada (2 colunas)
- Componentes: rótulo, nome grande, local com ícone de pino, etiqueta de brinde, botão principal largo, 2 botões secundários lado a lado.
- Conteúdo: "Próxima parada", "SOS Mata Atlântica: Faça parte dessa mudança", "Estande 49, mezanino (suba pelo Portão 4)", "Já fiz", "Como participar", "Ver rota".

### Achar perto (1 coluna) | Montar meu dia (1 coluna)
- Componentes: título + grade 2×2 de botões com ícone e nome | título, linha de status, seta.
- Conteúdo: Banheiro, Água, Comida, Brinde | "Montar meu dia", "Escolha suas ativações" ou "[N] escolhidas · cabe ✓".

### Marvel Day (1 coluna, só na quinta) | Dicas (1 coluna; 2 colunas nos outros dias)
- Componentes: título, contagem, abre/fecha a lista | título, subtítulo, abre/fecha a lista.
- Conteúdo: "Quinta é Marvel Day", "24 itens" | "Dicas", "Agendamentos, brindes e macetes".
- Ao abrir, a lista ocupa as 2 colunas logo abaixo.

### Destaques nos palcos (2 colunas, quando houver)
- Componentes: cartões de painel com hora, palco, botões Quero ver e Como chegar.
- Conteúdo: [Painel], [Palco], [hora].

### Rota do dia (2 colunas)
- Componentes: título, linha "Você está na entrada · Mudar", seletor Minhas / Todas (quando há escolhidas) ou dica para marcar Quero, lista de paradas compactas, bloco recolhido "Mais N que não cabem hoje".
- Parada compacta: horário em negrito à esquerda, nome em 1–2 linhas, estande em 1 linha, etiquetas (Brinde, Fila ~[tempo], Agendamento, Horário fixo), círculo de feito à direita.
- Conteúdo: "Rota de Qui 3", "12:00 SOS Mata Atlântica · Estande 49", "Mais 82 ativações que não cabem hoje".

### Barra de abas (fixa, já existe)
- Conteúdo: Hoje, Caça, Mapa, Palcos.

## Estados
- Vazio: sem paradas no dia → bloco da rota mostra "Nada pendente para [dia]. Veja outras ativações na aba Caça."; Próxima parada some.
- Carregando: blocos com a mesma forma em cinza claro até os dados chegarem.
- Erro: se os dados não carregam, o aviso atual do app no lugar dos blocos.
- Lista longa: rota mostra só o que cabe no dia; o resto fica recolhido.
- Depois do evento: Próxima parada vira o resumo do que foi feito.

## Mobile
- ≤ 360 px: Achar perto e Montar meu dia continuam lado a lado; ícones menores, nomes embaixo.
- 768 px ou mais e celular deitado: 2 colunas de conteúdo — à esquerda Próxima parada e os atalhos, à direita a Rota.

Wireframe: estrutura.html
