import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pega = (qa, chave) => {
  const q = qa.find(x => x.question.trim().toUpperCase().startsWith(chave));
  return q ? q.answer.trim() : '';
};

export function extrairAtivacoes(html) {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('__NEXT_DATA__ não encontrado');
  const lista = JSON.parse(m[1]).props.pageProps.list.initialActivationsArray;
  // o site às vezes publica ativação sem slug: gera um a partir da marca e do título
  const slugify = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return lista.map(a => ({
    slug: a.slug || slugify(`${a.brand}-${a.title}`),
    marca: a.brand.trim(),
    titulo: a.title.trim(),
    tipos: a.types.map(t => t.trim()),
    agendamentoSite: (a.schedules[0] || 'Não').trim(),
    descricao: pega(a.questionsAndAnswers, 'DESCRIÇÃO'),
    comoParticipar: pega(a.questionsAndAnswers, 'COMO PARTICIPAR'),
    restricoes: pega(a.questionsAndAnswers, 'RESTRIÇÕES'),
    regras: pega(a.questionsAndAnswers, 'REGRAS'),
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = readFileSync(process.argv[2] || 'sources/experiencias.html', 'utf8');
  const l = extrairAtivacoes(html);
  writeFileSync('data/raw-ativacoes.json', JSON.stringify(l, null, 1));
  console.log(l.length, 'ativações');
}
