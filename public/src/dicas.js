// Dicas dos grupos organizadas por estande/marca, para o painel "Dicas" da tela Hoje.
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const PREFIXO = /^([^:]{2,32}):\s*/;

/** Tira o "Marca:" do começo do texto quando ele repete o nome do grupo. */
export function semPrefixo(texto, ...nomes) {
  const m = String(texto).match(PREFIXO); if (!m) return texto;
  const p = norm(m[1]).split(/[\s(]/)[0];
  const bate = nomes.filter(Boolean).map(norm).some(g => p && (g.includes(p) || p.includes(g.split(/[\s(]/)[0])));
  return bate ? texto.slice(m[0].length).replace(/^./, c => c.toUpperCase()) : texto;
}

/** { grupos: [{ chave, marca, estande, agendamentos, itens, brinde, fila }], gerais: [dica] } */
export function dicasPorMarca(d, mapa) {
  const nomes = mapa?.nomes || {}, grupos = new Map(), gerais = [];
  const grupo = (est, marca) => {
    const temEst = typeof est === 'number', k = temEst ? 'e' + est : 'm' + norm(marca).split(/[\s(]/)[0];
    if (!grupos.has(k)) grupos.set(k, { chave: k, marca: (temEst && nomes[est]?.nome) || String(marca || '').replace(/\s*\(.*$/, '') || `Estande ${est}`, estande: temEst ? est : null, agendamentos: [], itens: [] });
    const g = grupos.get(k);
    if (temEst && marca && !g.explicita) { g.marca = String(marca).replace(/\s*\(.*$/, ''); g.explicita = true; } // nome dado pelo grupo ("HBO Max") vale mais que o do mapa
    return g;
  };
  for (const a of d?.agendamentos || []) grupo(a.estande, a.marca).agendamentos.push(a);
  for (const x of d?.dicas || []) {
    if (typeof x.estande === 'number') { grupo(x.estande, x.marca).itens.push(x); continue; }
    const marca = x.marca || (x.tipo === 'brinde' && (String(x.texto).match(/^([A-Z][\w+\-é ]{1,20}?)\s*[:(]/) || [])[1]);
    if (marca) grupo(null, marca).itens.push(x); else gerais.push(x);
  }
  const l = [...grupos.values()].map(({ explicita, ...g }) => ({ ...g, brinde: g.itens.some(x => x.tipo === 'brinde'), fila: g.itens.some(x => x.tipo === 'fila') }));
  l.sort((a, b) => (b.agendamentos.length > 0) - (a.agendamentos.length > 0) || norm(a.marca).localeCompare(norm(b.marca)));
  return { grupos: l, gerais };
}
