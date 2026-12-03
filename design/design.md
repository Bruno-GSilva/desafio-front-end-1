---
name: Caçador CCXP26 — tela Hoje (bento Marvel)
colors:
  primary: "#e62429"
  primary-hover: "#c81e22"
  secondary: "#1f5bc4"
  tertiary: "#ffc928"
  neutral: "#151515"
  surface: "#ffffff"
  on-primary: "#ffffff"
  on-tertiary: "#151515"
  wine: "#9b1117"
  sky: "#1592d6"
  orange: "#f2702a"
  green: "#0f8a5f"
typography:
  heading:
    fontFamily: Overpass, system-ui, sans-serif
    fontSize: 23px
    fontWeight: 900
    lineHeight: 1.12
  title:
    fontFamily: Overpass, system-ui, sans-serif
    fontSize: 15px
    fontWeight: 900
    lineHeight: 1.15
  body:
    fontFamily: Overpass, system-ui, sans-serif
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
  label:
    fontFamily: Overpass, system-ui, sans-serif
    fontSize: 12px
    fontWeight: 800
    lineHeight: 1.2
rounded:
  tile: 16px
  button: 12px
  tag: 6px
spacing:
  gap: 10px
  tile-padding: 14px
components:
  tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.tile}"
    padding: "{spacing.tile-padding}"
  next-stop:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.tile}"
    padding: "{spacing.tile-padding}"
  button-done:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.on-tertiary}"
    rounded: "{rounded.button}"
  button-done-hover:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.neutral}"
  plan-tile:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.tertiary}"
    rounded: "{rounded.tile}"
  tips-tile:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.tile}"
  marvel-tile:
    backgroundColor: "{colors.wine}"
    textColor: "{colors.surface}"
    rounded: "{rounded.tile}"
  tag-queue:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.tag}"
---

## Overview
Tela Hoje do Caçador CCXP26 em blocos (bento) com cara de quadrinho Marvel: contorno preto grosso, sombra deslocada de gibi e cores fortes. Feita para o celular, em pé, no meio do pavilhão: a próxima parada e o botão Já fiz aparecem primeiro, depois os atalhos e a rota.

## Colors
Vermelho Marvel (`primary`) na próxima parada e no dia escolhido; dourado (`tertiary`) só no botão principal e nos destaques do bloco preto; azul (`secondary`) para Dicas e o botão Mudar; vinho para Marvel Day. Cores de serviço nos ícones de Achar perto: azul (banheiro), céu (água), laranja (comida), verde (brinde). Texto sempre preto sobre claro ou branco sobre cor forte.

## Typography
Uma família só (a do app). Títulos de bloco em caixa alta, peso 900. Nome da próxima parada grande (23 px). Etiquetas pequenas em peso 800.

## Layout
Grade de 2 colunas iguais com 10 px entre blocos; blocos ocupam 1 ou 2 colunas e os da mesma linha têm a mesma altura. A partir de 700 px de largura (tablet, celular deitado) a grade vira 4 colunas: atalhos à esquerda, rota à direita.

## Elevation & Depth
Sem sombra borrada: profundidade só pela sombra sólida deslocada (4 px) em preto, como quadro de gibi. Ao tocar, o bloco desce 3 px e a sombra encolhe.

## Shapes
Blocos com cantos de 16 px, botões 12 px, etiquetas 6 px, ícones em bolhas redondas com contorno preto.

## Components
Dias em chips com dia da semana e número grande; bloco da próxima parada com retícula de pontos; botão Já fiz largo e dourado; Achar perto em grade 2×2 de ícones; blocos-botão (Montar meu dia, Marvel Day, Dicas) com seta; Marvel Day e Dicas abrem um bloco largo logo abaixo; paradas da rota com horário em negrito, brinde em verde com ícone e etiquetas coloridas.

## Do's and Don'ts
- Fazer: manter o contorno preto e a sombra sólida em todo bloco novo.
- Fazer: alvos de toque com 44 px ou mais.
- Não fazer: blocos inclinados ou fundo escuro na tela inteira.
- Não fazer: mais de uma cor forte dentro do mesmo bloco além do dourado do botão principal.
