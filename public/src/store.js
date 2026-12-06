const CHAVE = 'cacador-ccxp26-v1';
const vazio = () => ({ status: {}, notas: {}, estrelas: {}, prefs: {}, filas: {}, prioridades: {} });
// O site da CCXP trocou o endereço (slug) de algumas ativações; o progresso salvo acompanha.
export const RENOMEADAS = {
  'extra-fanta-escape': 'fabrica-assombrada-de-fanta',
  'chiaroscuro-studios-artistas-presentes-no-stand-quinta-feira': 'artistas-presentes-no-stand-quinta-feira',
  'chiaroscuro-studios-artistas-presentes-no-stand-sexta-feira': 'artistas-presentes-no-stand-sexta-feira',
  'chiaroscuro-studios-artistas-presentes-no-stand-sabado': 'artistas-presentes-no-stand-sabado',
  'chiaroscuro-studios-artistas-presentes-no-stand-domingo': 'artistas-presentes-no-stand-domingo',
  'chiaroscuro-studios-macro-toys-by-chiaroscuro-studios': 'macro-toys-by-chiaroscuro-studios',
  'chiaroscuro-studios-blue-relic-by-chiaroscuro-studios': 'blue-relic-by-chiaroscuro-studios',
  '03-12-18-00-as-19-00-guilda-fantasia-do-trono-ao-anel-1': '03-12-18-00-as-19-00-guilda-fantasia-do-trono-ao-anel',
  'prefeitura-de-sao-paulo-felipe-folgosi': 'felipe-folgosi-quadrinhos-e-autografos',
  'patties-burger': 'encontro-de-fas-kadu-nasmar-e-gab-vaccaro',
};
// sessões que mudaram de horário no site (o id é palco-dia-hora)
export const SESSOES_MOVIDAS = { 'omelete-06-1510': 'thunder-06-1345', 'omelete-03-1550': 'omelete-03-1545', 'omelete-03-1615': 'omelete-03-1600',
  'omelete-04-1350': 'omelete-04-1345', 'omelete-04-1405': 'omelete-04-1400', 'blast-04-1930': 'blast-04-1845',
  'omelete-04-1805': 'omelete-04-1800', 'omelete-04-1935': 'omelete-04-1930',
  'omelete-05-1535': 'omelete-05-1530', 'omelete-05-1825': 'omelete-05-1800', 'omelete-05-1840': 'omelete-05-1845', 'omelete-05-1920': 'omelete-05-1930',
  'thunder-06-1415': 'thunder-06-1345', 'blast-06-1715': 'thunder-06-1345', 'magic-05-1545': 'magic-05-1715', 'creators-05-1900': 'creators-05-1530',
  'omelete-06-1555': 'omelete-06-1545', 'omelete-06-1620': 'omelete-06-1615', 'omelete-06-1630': 'omelete-06-1700',
  'blast-06-1615': 'blast-06-1630', 'blast-06-1815': 'blast-06-1745', 'blast-06-1910': 'blast-06-1845' };
function migrar(e) {
  for (const [velho, novo] of Object.entries(SESSOES_MOVIDAS)) if (velho in e.estrelas) { if (!(novo in e.estrelas)) e.estrelas[novo] = e.estrelas[velho]; delete e.estrelas[velho]; }
  for (const campo of ['status', 'notas']) for (const [velho, novo] of Object.entries(RENOMEADAS))
    if (velho in e[campo]) { if (!(novo in e[campo])) e[campo][novo] = e[campo][velho]; delete e[campo][velho]; }
  return e;
}

export function criarStore(storage = globalThis.localStorage) {
  let estado = vazio(), persistente = true;
  try {
    const s = storage.getItem(CHAVE);
    if (s) estado = migrar({ ...vazio(), ...JSON.parse(s) });
    storage.setItem(CHAVE + '-teste', '1');
  } catch { persistente = false; }
  const salvar = () => { if (!persistente) return; try { storage.setItem(CHAVE, JSON.stringify(estado)); } catch { persistente = false; api.persistente = false; } };
  const set = (campo, k, v) => { if (v === null || v === '' || v === undefined) delete estado[campo][k]; else estado[campo][k] = v; salvar(); };
  const api = {
    persistente,
    get: () => estado,
    setStatus: (slug, st) => set('status', slug, st),
    setNota: (slug, txt) => set('notas', slug, txt),
    setEstrela: (id, cfg) => set('estrelas', id, cfg),
    setPosicao(p) { estado.posicao = p; salvar(); },
    setPref: (k, v) => set('prefs', k, v),
    setFila: (slug, min) => set('filas', slug, min),
    setPrioridade: (slug, nivel) => set('prioridades', slug, nivel),
    resetar(parte) {
      if (parte === 'progresso') { estado.status = {}; estado.notas = {}; }
      else if (parte === 'estrelas') estado.estrelas = {};
      else if (parte === 'tudo') estado = vazio();
      salvar();
    },
    exportar: () => btoa(unescape(encodeURIComponent(JSON.stringify(estado)))),
    importar(b64) {
      try {
        const o = JSON.parse(decodeURIComponent(escape(atob(b64.trim()))));
        if (!o || typeof o !== 'object' || typeof o.status !== 'object') return false;
        estado = migrar({ ...vazio(), ...o }); salvar(); return true;
      } catch { return false; }
    },
  };
  return api;
}
