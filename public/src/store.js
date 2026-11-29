const CHAVE = 'cacador-ccxp26-v1';
const vazio = () => ({ status: {}, notas: {}, estrelas: {}, prefs: {} });

export function criarStore(storage = globalThis.localStorage) {
  let estado = vazio(), persistente = true;
  try {
    const s = storage.getItem(CHAVE);
    if (s) estado = { ...vazio(), ...JSON.parse(s) };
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
        estado = { ...vazio(), ...o }; salvar(); return true;
      } catch { return false; }
    },
  };
  return api;
}
