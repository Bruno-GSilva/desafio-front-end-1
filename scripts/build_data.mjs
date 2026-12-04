import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIAS = ['03', '04', '05', '06'];
const texto = a => [a.titulo, a.descricao, a.comoParticipar, a.restricoes, a.regras].join('\n');
const norm = s => s.replace(/\s+/g, ' ');

export function montar(raw, enr, marcas, mapa) {
  return raw.map(a => {
    const e = enr[a.slug];
    if (!e) throw new Error(`sem enriquecimento: ${a.slug}`);
    const tituloEx = Object.entries(marcas.titulos).find(([t]) => a.titulo.includes(t));
    const estande = tituloEx ? tituloEx[1] : (marcas.marcas[a.marca] ?? null);
    const ag = /^sim/i.test(a.agendamentoSite) ? 'app' : /^misto/i.test(a.agendamentoSite) ? 'misto' : 'nao';
    const o = { ...a, ...e, agendamento: ag, senha: /senha/i.test(a.comoParticipar), estande };
    let p = null;
    if (typeof estande === 'number') p = mapa.pinos[String(estande)]?.[0];
    else if (typeof estande === 'string') { const ic = mapa.icones[estande]; p = Array.isArray(ic) ? ic[0] : ic; }
    if (p) { o.x = p.x; o.y = p.y; }
    return o;
  });
}

export function montarExtras(extras, mapa) {
  return extras.map(e => {
    const p = mapa.pinos[String(e.estande)]?.[0];
    if (!p) throw new Error(`extra sem estande no mapa: ${e.slug}`);
    if (!e.fonte?.rotulo) throw new Error(`extra sem fonte: ${e.slug}`);
    return { senha: false, agendamento: 'nao', ...e, x: p.x, y: p.y };
  });
}

/** Brindes relatados nos grupos/guia em estandes sem nenhuma ativação viram uma ativação "fora do site" automática. */
export function extrasDosGrupos(dicas, mapa, existentes) {
  const tem = new Set(existentes.map(a => a.estande)), por = new Map();
  for (const x of dicas?.dicas || []) {
    if (x.tipo !== 'brinde' || typeof x.estande !== 'number' || tem.has(x.estande) || !mapa.pinos[String(x.estande)]?.[0]) continue;
    if (!por.has(x.estande)) por.set(x.estande, []);
    por.get(x.estande).push(x);
  }
  return [...por].map(([est, l]) => {
    const n = mapa.nomes?.[String(est)] || {}, marca = l.find(x => x.marca)?.marca || n.nome || n.marca || `Estande ${est}`;
    const curtos = [...new Set(l.map(x => x.curto || x.texto))];
    const p = mapa.pinos[String(est)][0];
    return { slug: `grupo-${est}`, marca, titulo: `Brinde no estande ${marca}`, tipos: ['Brinde'], agendamentoSite: 'Não',
      descricao: l.map(x => x.texto).join(' '), comoParticipar: 'Passe no estande e pergunte pelo brinde.', restricoes: '', regras: '',
      brinde: curtos.join(' · '), brinde_fonte: null, compra: l.every(x => x.compra), dias: ['03', '04', '05', '06'], dias_fonte: null,
      janela: null, janela_fonte: null, estande: est, extra: true, fonte: { rotulo: 'Relato de participante (grupos ou guia Jovvi), não oficial', url: '' },
      senha: false, agendamento: 'nao', x: p.x, y: p.y };
  });
}

export function validar(lista, raw) {
  const erros = [];
  const porMarca = {};
  for (const r of raw) (porMarca[r.marca] ??= []).push(norm(texto(r)));
  for (const a of lista) {
    const proprios = porMarca[a.marca] || [];
    const contem = f => proprios.some(t => t.includes(norm(f)));
    if (a.brinde !== null && (!a.brinde_fonte || !contem(a.brinde_fonte))) erros.push(`${a.slug}: brinde_fonte não está no texto`);
    if (a.brinde === null && a.brinde_fonte) erros.push(`${a.slug}: fonte sem brinde`);
    if (!Array.isArray(a.dias) || a.dias.some(d => !DIAS.includes(d))) erros.push(`${a.slug}: dias inválidos`);
    if (a.dias_fonte && !contem(a.dias_fonte)) erros.push(`${a.slug}: dias_fonte não está no texto`);
    if (a.janela && (!/^\d\d:\d\d$/.test(a.janela.ini) || !/^\d\d:\d\d$/.test(a.janela.fim) || a.janela.ini >= a.janela.fim)) erros.push(`${a.slug}: janela inválida`);
    if (a.janela && !contem(a.janela_fonte || '\u0000')) erros.push(`${a.slug}: janela_fonte não está no texto`);
    if (a.estande === null && (a.x !== undefined || a.y !== undefined)) erros.push(`${a.slug}: posição inventada`);
  }
  return erros;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ler = p => JSON.parse(readFileSync(p, 'utf8'));
  const raw = ler('data/raw-ativacoes.json');
  const l = montar(raw, ler('data/enriquecimento.json'), ler('data/marcas-estande.json'), ler('data/mapa.json'));
  const erros = validar(l, raw);
  for (const a of l) if (a.estande !== null && a.x === undefined) erros.push(`${a.slug}: estande ${a.estande} sem posição no mapa`);
  if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
  // Ativações fora do site oficial (estandes com brinde que a CCXP não lista): data/extras.json, com fonte própria.
  const extras = montarExtras(ler('data/extras.json'), ler('data/mapa.json'));
  const slugs = new Set(l.map(a => a.slug));
  for (const e of extras) { if (slugs.has(e.slug)) { console.error('extra repetida', e.slug); process.exit(1); } l.push(e); }
  const grupos = extrasDosGrupos(ler('public/data/dicas.json'), ler('data/mapa.json'), l);
  l.push(...grupos);
  writeFileSync('public/data/ativacoes.json', JSON.stringify(l));
  console.log(l.length, 'ativações ok (' + (extras.length + grupos.length) + ' fora do site, ' + grupos.length + ' automáticas dos grupos),', l.filter(a => a.brinde).length, 'com brinde');
}
