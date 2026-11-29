# Caçador CCXP26 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A PWA that works offline and helps Bruno do as many CCXP26 activations as possible (Thu–Sat) and catch the Thunder/Omelete panels he stars, with a 3D map aligned to the official map.

**Architecture:** Python/Node scripts turn the official sources (the site's `__NEXT_DATA__`, the schedule endpoint, the map PDF) into static JSON. A plain-JS static front end (ES modules, no framework) reads that JSON, keeps progress in localStorage and computes each day's route. A service worker caches everything. Deployed to Vercel as a static site.

**Tech Stack:** HTML/CSS/JS (ES modules), three.js r128 + OrbitControls (vendored), Node 18+ `node:test`, Python 3 (pdftoppm/poppler, OpenCV, numpy), Playwright (verification), Vercel.

**Spec:** `docs/2026-11-29-cacador-ccxp26-design.md`

## Global Constraints

- Days: Thu 03/12, Fri 04/12, Sat 05/12. Sunday 06/12 is hidden by default, with an option to show it.
- Never invent a gift: `brinde` is a string or `null`. `null` is shown as "brinde não informado".
- Never invent a location: an activation with no pin has `estande: null`, appears in the list as "local não informado no mapa oficial", and gets no point in 3D.
- Every derived field keeps its source sentence (`*_fonte`), which must be a literal substring of the site text.
- Default queue time: Thunder 120 min, Omelete 60 min. Editable per panel.
- Star modes: `garantir` (blocks queue + panel) | `se-der` (reminder only).
- Works offline after the first visit. three.js and fonts are local (no CDN).
- 3D renders only while the Map tab is visible.
- UI text in pt-BR. Phone first (~380 px). Touch targets 44 px.
- Backup: "copiar backup" / "colar backup" (base64 JSON of the state).

## Review Focus

1. **Opening with no signal** after the first visit → the full app appears with the latest cached data (Task 8 Playwright offline test).
2. **Planning at home before 03/12, or after 05/12** → the day selector opens on Thu (or the nearest day) and does not discard windows "as if they were past" (Task 5 test `diaPadrao`).
3. **A window or panel already past on the current day** → it is not suggested. A `garantir` panel already running → its block stops counting (Task 5 test `ignora passado`).
4. **localStorage blocked or wiped** → the app works without saving and shows "progresso não está sendo salvo" (Task 5 test `store sem storage`).
5. **Unknown brand on the map, or an activation for Sunday only** → it gets no pin and stays out of the Thu–Sat routes (Task 2 validation + Task 5 test).

---

## File structure

```
ccxp-app/
  docs/…                         spec and plan
  sources/                       downloaded files (untrusted data): experiencias.html, mapa.pdf, palcos-*.json
  scripts/
    extract_ativacoes.mjs        experiencias.html → data/raw-ativacoes.json
    locate_pins.py               mapa.pdf → data/mapa.json (pins, icons, outline, streets)
    extract_palcos.mjs           source → data/palcos.json
    build_data.mjs               raw + enriquecimento + mapa → public/data/ativacoes.json (validates)
  data/
    raw-ativacoes.json
    enriquecimento.json          per slug: brinde, dias, janela, agendamento, estande, *_fonte
    marcas-estande.json          brand → pin number (or icon id)
    mapa.json, palcos.json
  public/
    index.html, styles.css, manifest.webmanifest, sw.js, icons/
    data/ativacoes.json, data/palcos.json, data/mapa.json, data/versao.json
    vendor/three.min.js, vendor/OrbitControls.js
    src/store.js, src/roteiro.js, src/tempo.js, src/app.js
    src/views/hoje.js, caca.js, palcos.js, detalhe.js, mapa3d.js
  tests/*.test.mjs, tests/e2e.py
```

---

### Task 1: Extract the activations

**Files:** Create `scripts/extract_ativacoes.mjs`, `tests/extract.test.mjs`, `data/raw-ativacoes.json`

**Interfaces:**
- Produces: `extrairAtivacoes(html: string) → Ativacao[]` with `{slug, marca, titulo, tipos: string[], agendamentoSite: string, descricao, comoParticipar, restricoes, regras}` (the texts come from `questionsAndAnswers` by `question`, trimmed and case-insensitive).

- [ ] Download `https://ccxp.com.br/experiencias` to `sources/experiencias.html` (empty folder of its own).
- [ ] Test `extrai 84 com campos`: `length === 84`; all have `slug`, `descricao`, `comoParticipar`; the KFC one has `comoParticipar === 'Fila por ordem de chegada.'`.
- [ ] Run `node --test tests/extract.test.mjs` → FAIL.
- [ ] Implement it (regex on `__NEXT_DATA__`, `JSON.parse`, map). The CLI writes `data/raw-ativacoes.json`.
- [ ] Test → PASS. `git init` + commit.

### Task 2: Enrichment (gift, days, window, booth)

**Files:** Create `data/enriquecimento.json`, `data/marcas-estande.json`, `scripts/build_data.mjs`, `tests/build.test.mjs`

**Interfaces:**
- Consumes: `raw-ativacoes.json`; `mapa.json` (Task 3; until then, use only the pin numbers 1–88).
- Produces: `public/data/ativacoes.json` = `Ativacao & {brinde: string|null, brinde_fonte: string|null, dias: ('03'|'04'|'05'|'06')[], janela: {ini:'HH:MM', fim:'HH:MM'}|null, janela_fonte, agendamento: 'nao'|'app'|'misto', estande: number|string|null}`; `validar(lista, raw) → string[]` (errors).

- [ ] Claude reads all 84 texts and fills in `enriquecimento.json`. Rules:
  - `dias` comes from the title date for the Guilda, otherwise all 4 days unless the text restricts it.
  - `agendamento` comes from `schedules` ("Não" → nao, "Sim, via APP" → app, "Misto…" → misto).
  - `estande` comes from `marcas-estande.json` (KFC→35, 3 Corações→18, Ciberland→24, Patties→27, Guilda→`'guilda'` icon, Pokémon Company→59, …; Oral-B / Disney+ / Pluto TV → null unless the map shows them).
- [ ] Test `validacao`: real data → `validar()` returns `[]`. A fake case where `brinde_fonte` is not in the text → error. A slug missing from the enrichment → error. A `dias` value outside 03–06 → error.
- [ ] Test `sem invenção`: every item with `estande === null` lacks `x/z` in the output.
- [ ] Implement `build_data.mjs` (merge + `validar` + write; exit 1 on error) → PASS. Commit.

### Task 3: Map aligned to the official drawing

**Files:** Create `scripts/locate_pins.py`, `data/mapa.json`, `tests/test_mapa.py`

**Interfaces:**
- Produces: `mapa.json` = `{largura, altura, contorno: [[x,y]…], ruas: [{nome, pontos}], pinos: {"1".."88": [{x,y}]}, icones: {palco_thunder:{x,y}, palco_omelete, palco_blast, palco_omni, palco_magic_market?, artists_valley, ccxp_store, ccxplay, cosplay_universe, fotos_autografos, fotos_creators, guilda, lounge_creators, banheiro:[…], alimentacao:[…], …}}`, all normalized to 0–1 within the scroll.

- [ ] Render `sources/mapa.pdf` at 150 dpi (`pdftoppm -r 150`).
- [ ] Numbered pins: take the bbox of the number text (`pdftotext -bbox`) and use the center of the circle around it. Repeated pins become lists.
- [ ] Icon pins: crop each icon from the legend (the band under the map) and run `cv2.matchTemplate` over the map region (multi-scale 0.3–0.6, threshold 0.75, NMS). Visually check a debug PNG with circles drawn on it.
- [ ] Outline: mask the beige/sand floor color (HSV), take the largest contour, `approxPolyDP`. Streets: the positions of the "RUA X" / "EPIC STREET" text.
- [ ] Test `test_mapa`: the 88 numbers are present; all coordinates fall in 0–1; `palco_thunder` and `palco_omelete` exist; each pin lies inside the outline (or ≤2% from it).
- [ ] Run `pytest tests/test_mapa.py` → PASS. Look at the debug overlay. Commit.

### Task 4: Thunder and Omelete schedule

**Files:** Create `scripts/extract_palcos.mjs`, `data/palcos.json`, `tests/palcos.test.mjs`

**Interfaces:**
- Produces: `palcos.json` = `[{id, palco:'thunder'|'omelete', dia:'03'..'06', ini:'HH:MM', fim:'HH:MM', titulo, convidados: string[]}]`.

- [ ] Find the endpoint: look in the `/programacao` page chunk for `fetch(` and `idAlumpa` (Thunder 23008, Omelete 23007). Download to `sources/`. If the endpoint is not reachable: stop and ask Bruno for prints (plan B in the spec).
- [ ] Test: ≥1 session for each stage on 03, 04 and 05; `ini < fim`; no duplicate ids.
- [ ] Implement the normalization → PASS. Commit.

### Task 5: State and route

**Files:** Create `public/src/store.js`, `public/src/tempo.js`, `public/src/roteiro.js`, `tests/roteiro.test.mjs`, `tests/store.test.mjs`

**Interfaces:**
- `store.js`: `criarStore(storage?) → {get(), setStatus(slug, 'feito'|'quero'|'pular'|null), setNota(slug, txt), setEstrela(id, {modo:'garantir'|'se-der', filaMin}|null), exportar(): string, importar(b64): boolean, persistente: boolean}`
- `tempo.js`: `diaPadrao(agora: Date) → '03'|'04'|'05'` (before 03 → '03'; after 05 → '05'; Sunday → '05'); `minutos('HH:MM') → number`
- `roteiro.js`: `planejarDia({dia, agora: Date|null, ativacoes, palcos, estado, mapa}) → Item[]`, where `Item = {tipo:'ativacao'|'painel'|'lembrete', ref, ini?, fim?, bloqueia: boolean}`

Algorithm (not determined by the tests): (1) filter by `dia` ∈ `dias`, status ∉ {feito, pular}; (2) fixed blocks = `garantir` panels (`ini - filaMin` → `fim`) + activations with `janela`; (3) `se-der` panels become non-blocking `lembrete` items; (4) free activations ordered by nearest neighbor from the entrance (pin 2, closest to the Rua 1 / entrance), with `quero` first in a tie (distance ≤ 0.05); (5) merge on the timeline: fixed blocks at their time, free ones in the gaps (average estimate of 20 min each). If `agora` is the same day, discard anything that ended before `agora`.

- [ ] Tests:
  - `filtra dia e domingo`
  - `garantir bloqueia fila+painel` (Thunder 14:00–15:00 with fila 120 → block 12:00–15:00)
  - `se-der vira lembrete`
  - `ignora passado` (agora 16:30, janela 16:00–17:00 stays; janela 15:00–16:00 goes)
  - `feito some`
  - `diaPadrao` (29/11 → '03'; 04/12 → '04'; 06/12 → '05')
  - `store sem storage` (storage throws → `persistente === false` and set/get work in memory)
  - `backup ida e volta`
- [ ] Run → FAIL. Implement → PASS. Commit.

### Task 6: Screens (Hoje, Caça, Palcos, Detalhe)

**Files:** Create `public/index.html`, `public/styles.css`, `public/src/app.js`, `public/src/views/{hoje,caca,palcos,detalhe}.js`; Test `tests/e2e.py` (Playwright, 390×844)

**Interfaces:** each view exports `render(root: HTMLElement, ctx: {dados, store, rerender, abrirDetalhe(slug)})`. Bottom tab bar: Hoje · Caça · Mapa · Palcos. Detalhe is an overlay. Route via `#hoje|#caca|#mapa|#palcos`.

- **Hoje:**
  - Selector Qui / Sex / Sáb (default `diaPadrao`)
  - Counter "X feitas · Y brindes"
  - "Antes de ir" block with `agendamento ≠ nao` until 03/12
  - The route list with a countdown for windows and blocks
- **Caça:** search + chips (tem brinde · sem agendamento · tipo · status). Each card shows marca, título, brinde (or "brinde não informado"), local.
- **Palcos:** Thunder/Omelete tabs per day, star, Garantir/Se der switch, "chegar X min antes" field.
- **Detalhe:** description, how to take part (simple markdown: `**`, line breaks), restrictions, gift with source, days/window, booking, location (+ "ver no mapa"), Feito/Quero/Pular, note.
- Footer: copy/paste backup, warning when `persistente === false`.
- Visual: parchment and brown in the spirit of the official map, high contrast in sunlight.

- [ ] e2e test `fluxo basico`:
  - open → Hoje on Thu
  - Caça → search "KFC" → 1 card → Detalhe → "Feito"
  - reload → still done
  - Palcos → star a Thunder panel as Garantir → Hoje shows the block
  - no console errors
  - no horizontal overflow at 360 px
- [ ] Implement → PASS. Screenshot each tab at 390 px and look at them. Commit.

### Task 7: Corrected 3D map

**Files:** Create `public/src/views/mapa3d.js`, `public/vendor/three.min.js`, `public/vendor/OrbitControls.js` (from npm `three@0.128.0`)

**Interfaces:** `render(root, ctx)` + `pausar()` / `retomar()` called by app.js when switching tabs. Focus via `ctx.foco = slug|estande`.

- Floor = `mapa.contorno` extruded. Streets drawn as strips with labels.
- Blocks for booths at the pins (scale: map width 0–1 → 48 world units).
- Pins for the stages and services from `icones`, with a distinct shape and label (Thunder and Omelete highlighted).
- "Só pendentes" toggle: done items turn gray and low.
- Tap → Detalhe. "Ver no mapa" flies to the booth.

- [ ] e2e test `mapa`: the canvas is non-empty (center pixel ≠ background after 1 s); tapping the booth of KFC (projected from the pin) opens Detalhe KFC; switching to Hoje stops the rAF (counter stops).
- [ ] Implement → PASS. Screenshot the top view next to the official PDF crop and compare the alignment visually. Commit.

### Task 8: Offline and update

**Files:** Create `public/sw.js`, `public/manifest.webmanifest`, `public/icons/{192,512}.png`, `public/data/versao.json`; Modify `public/src/app.js`

- sw: precache the full list (generated by `build_data.mjs` into `sw.js` as `PRECACHE` + `VERSAO`). Cache-first for assets. Network-first with a 3 s timeout for `data/*.json`. If `versao.json` changed → toast "dados atualizados".
- Manifest: name "Caçador CCXP26", standalone, theme brown.

- [ ] e2e test `offline`: visit, wait for `navigator.serviceWorker.ready`, `context.set_offline(True)`, reload → Hoje renders with activations; Mapa renders.
- [ ] Implement → PASS. Commit.

### Task 9: Publish and final check

- [ ] Deploy `public/` to Bruno's Vercel (Vercel MCP: create the project `cacador-ccxp26`, deploy static). Get the URL.
- [ ] Final check on the public URL: e2e (basic flow + offline) against the URL; screenshots at 390 px; review a sample of 10 gifts against the site text.
- [ ] Hand the link to Bruno with instructions for "Adicionar à tela inicial".
