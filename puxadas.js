'use strict';
// Tela Puxadas: cada uma guardada, comparada por faixa de giro, com o etanol do dia.
const MEDIDAS = [
  { k: 'trilho', nome: 'Pressão', un: 'bar', f: l => Math.min(...l), casas: 0, pede: 'altap', regra: 'o menor valor em cada faixa' },
  { k: 'stft', nome: 'Correção', un: '%', f: l => Math.max(...l), casas: 0, regra: 'o maior valor em cada faixa' },
  { k: 'ponto', nome: 'Ponto', un: '°', f: meio, casas: 1, regra: 'o valor do meio em cada faixa' },
  { k: 'turbo', nome: 'Turbo', un: 'bar', f: l => Math.max(...l), casas: 2, regra: 'o maior valor em cada faixa' },
  { k: 'lamr', nome: 'Mistura', un: 'λ', f: l => Math.max(...l), casas: 2, regra: 'o mais pobre em cada faixa' },
];
// Junta as leituras em faixas de 250 giros, sem o começo, quando a pressão ainda está subindo.
function porGiro(p, k) {
  const i = p.c.indexOf(k === 'turbo' ? 'map' : k), r = p.c.indexOf('rpm'), o = {}; if (i < 0 || r < 0) return o;
  for (const l of p.l) if (l[0] >= 600 && l[i] !== null && l[r] !== null) (o[Math.round(l[r] / 250) * 250] ??= []).push(k === 'turbo' ? (l[i] - 94) / 100 : l[i]);
  return o;
}
const curva = (p, m, k = m.k) => { const g = porGiro(p, k); return Object.keys(g).map(Number).sort((a, b) => a - b).map(r => [r, k === m.pede ? Math.max(...g[r]) : m.f(g[r])]); };
// Compara misturas de etanol. Só fala em «melhor» com puxadas que valem em misturas diferentes.
function melhorMistura(l) {
  const v = l.filter(p => p.vale && p.eta), g = {}; for (const p of v) (g[Math.round(p.eta / 2) * 2] ??= []).push(p);
  const k = Object.keys(g).map(Number).sort((a, b) => b - a), seg = 'Etanol mais baixo dá menos folga contra detonação, e a detonação ainda não aparece aqui.';
  if (!k.length) return { n: -1, t: 'Ainda não há medida que valha', sub: 'Vale a partir de 4.500 giros com o pé embaixo. Faça só em dinamômetro, com o preparador.' };
  if (k.length < 2) return { n: -1, t: `Só há medida com ${k[0]}% de etanol`, sub: 'Para comparar falta outra mistura, na mesma condição. ' + seg };
  const nota = p => p.nivel * 10 + (p.razao !== null && p.razao !== undefined ? 1 - p.razao : (250 - p.trilho) / 250), r = k.map(e => [e, meio(g[e].map(nota)), g[e]]).sort((a, b) => a[1] - b[1]), ruim = v.every(p => p.nivel === 2), dif = v.some(p => Math.abs(p.giro - v[0].giro) > 400 || Math.abs(p.dur - v[0].dur) > 1);
  return { n: ruim ? 2 : 1, t: ruim ? 'Faltou combustível em todas' : `A pressão segurou melhor com ${r[0][0]}%`, sub: (ruim ? `A queda foi menor com ${r[0][0]}% de etanol. ` : '') + `Medidas: ${r.map(x => `${x[0]}% (${x[2].length})`).join(', ')}. ` + (r.some(x => x[2].length < 2) ? 'Uma medida por mistura é pouco para decidir. ' : '') + (dif ? 'E as puxadas não foram iguais em giro e duração. ' : '') + seg };
}
let medida = 0, dupla = null;
const rotulo = p => horaDe(p.em).replace(' às ', ' ') + (p.eta ? ` · E${R(p.eta)}` : '');
function grafico(a, b, m) {
  const L = 46, T = 14, WW = 362, H = 230, B = H - 28, sr = [[a, '#6cc8ff'], ...(b ? [[b, '#ff9d5c']] : [])].map(([p, cor]) => ({ cor, l: curva(p, m), ped: m.pede ? curva(p, m, m.pede) : [] })), pts = sr.flatMap(s => [...s.l, ...s.ped]);
  if (pts.length < 2) return el('p', { class: 'vazio' }, 'Essa medida não foi lida nestas puxadas.');
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs, x0 + 500), fo = (Math.max(...ys) - Math.min(...ys)) * .12 || 1, y0 = Math.min(...ys) - fo, y1 = Math.max(...ys) + fo, X = v => L + (v - x0) / (x1 - x0) * (WW - L - 10), Y = v => B - (v - y0) / (y1 - y0) * (B - T);
  const s = document.createElementNS(NS, 'svg'), add = (t, q, tx) => { const e = document.createElementNS(NS, t); for (const k in q) e.setAttribute(k, q[k]); if (tx !== undefined) e.textContent = tx; s.append(e); };
  s.setAttribute('viewBox', `0 0 ${WW} ${H}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${m.nome} por giro. Os números estão na tabela abaixo.`); s.style.cssText = 'width:100%;display:block';
  for (let i = 0; i <= 3; i++) { const v = y0 + fo + (y1 - y0 - 2 * fo) * i / 3; add('line', { x1: L, x2: WW - 10, y1: Y(v), y2: Y(v), stroke: '#2b2f36' }); add('text', { x: L - 7, y: Y(v) + 5, fill: '#b4bac4', 'font-size': 14, 'text-anchor': 'end' }, v.toFixed(m.casas).replace('.', ',').replace('-', '−')); }
  const pas = x1 - x0 > 2600 ? 1000 : 500; for (let r = Math.ceil(x0 / pas) * pas; r <= x1; r += pas) add('text', { x: X(r), y: H - 6, fill: '#b4bac4', 'font-size': 14, 'text-anchor': 'middle' }, MIL(r));
  for (const q of sr) { if (q.ped.length) add('polyline', { points: q.ped.map(p => X(p[0]) + ',' + Y(p[1])).join(' '), fill: 'none', stroke: q.cor, 'stroke-width': 2, 'stroke-dasharray': '3 6', opacity: .8 }); add('polyline', { points: q.l.map(p => X(p[0]) + ',' + Y(p[1])).join(' '), fill: 'none', stroke: q.cor, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }); }
  return s;
}
function tabela(a, b, m) {
  const ca = Object.fromEntries(curva(a, m)), cb = b ? Object.fromEntries(curva(b, m)) : {}, f = v => v === undefined ? '–' : v.toFixed(m.casas).replace('.', ',').replace('-', '−'), r = [...new Set([...Object.keys(ca), ...Object.keys(cb)])].map(Number).filter(x => x % 500 === 0).sort((x, y) => x - y);
  return el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Giro'), el('th', { scope: 'col', style: 'color:#6cc8ff' }, rotulo(a)), b ? el('th', { scope: 'col', style: 'color:#ff9d5c' }, rotulo(b)) : null)), el('tbody', {}, r.map(x => el('tr', {}, el('th', { scope: 'row' }, MIL(x)), el('td', {}, f(ca[x])), b ? el('td', {}, f(cb[x])) : null))));
}
const RESULTADO = { '-1': 'Curta, não testa a bomba', 0: 'A pressão segurou', 1: 'No limite', 2: 'Faltou combustível' };
function linhaPuxada(p) {
  const f = p.fundo, q = qualBomba(p), n1 = (v, u, c = 0) => v === null || v === undefined ? null : v.toFixed(c).replace('.', ',').replace('-', '−') + u, det = el('dl', { class: 'det', hidden: '' }, ...[
    ['Pressão da alta', f?.altap ? `${R(f.trilho)} de ${R(f.altap)} bar a ${MIL(f.rpm)} giros` : n1(f?.trilho ?? p.trilho, ' bar no mínimo')], ['Qual bomba', q ? `${q.t}. Certeza ${q.cert}. ${q.prova}` : null], ['Correção máxima', n1(p.corr, '%')], ['Mistura acima da pedida', n1(p.pobre, ' λ', 2)], ['Ponto acima de 4.000 giros', n1(p.ponto, '°', 1)],
    ['Turbo', n1((p.turbo - 94) / 100, ' bar', 2) + (p.turboRazao ? `, ${pct(p.turboRazao)} do pedido` : '')], ['Falhas com o pé embaixo (1 a 4)', p.mfPe ? p.mfPe.join(', ') : null], [p.mfPe ? 'Contando ao soltar o pé' : 'Falhas, com pé embaixo ou ao soltar', p.mf ? p.mf.join(', ') : null], ['Detonação', p.kn === null || p.kn === undefined ? 'Sem leitura' : N1(p.kn) + '°'], ['Ar e água', [n1(p.ar, '° ar'), n1(p.agua, '° água')].filter(Boolean).join(', ')], ['Duração', n1(p.dur, ' s', 1)]].filter(x => x[1]).flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)]),
    el('button', { class: 'bt b2', onclick: () => { dupla = [p.em, dupla?.[0] ?? null]; if (dupla[0] === dupla[1]) dupla[1] = null; TELAS.find(t => t.id === 'puxadas').chave = null; desenha(); scrollTo(0, 0); } }, 'Pôr na comparação'));
  return el('section', { class: 'card n' + p.nivel }, el('button', { 'aria-expanded': 'false', onclick: e => { det.hidden = !det.hidden; e.currentTarget.setAttribute('aria-expanded', !det.hidden); } }, selo(el('span', { class: 'sel' }), p.nivel), el('span', {}, el('strong', {}, horaDe(p.em)), el('em', {}, `${RESULTADO[p.nivel]}. ${p.eta ? `Etanol ${R(p.eta)}%, ` : ''}até ${MIL(p.giro)} giros`)), el('span', { class: 'gr' }, f?.altap ? pct(f.trilho / f.altap) : p.razao ? pct(p.razao) : p.trilho ? R(p.trilho) + ' bar' : '')), det);
}
TELAS.push({ id: 'puxadas', nome: 'Puxadas', chave: null, monta(r) { r.append(el('h2', {}, 'Puxadas e mapa'), abasPuxadas(), el('div', { id: 'mx' }), el('div', { id: 'mp' }), el('div', { id: 'px' })); }, pinta() { pintaPartes(); pintaMistura();
  const l = [...E.puxadas].sort((a, b) => b.em - a.em), k = l.length + '|' + l[0]?.em + '|' + medida + '|' + dupla; if (k === this.chave) return; this.chave = k;
  if (!l.length) return $('px').replaceChildren(el('p', { class: 'vazio' }, 'Nenhuma guardada ainda. A página guarda sozinha toda vez que o motor passa de 1,5 segundo com o pé embaixo.'));
  const m = MEDIDAS[medida], ach = em => l.find(p => p.em === em), v = l.filter(p => p.vale), a = ach(dupla?.[0]) ?? v[0] ?? l[0], b = dupla ? ach(dupla[1]) : v.find(p => p !== a), mm = melhorMistura(l);
  $('px').replaceChildren(el('div', { class: 'faixa n' + mm.n }, el('b', {}, mm.t), el('span', {}, mm.sub)),
    el('div', { class: 'abas', role: 'group', 'aria-label': 'Medida' }, MEDIDAS.map((x, i) => el('button', { 'aria-pressed': i === medida, onclick: () => { medida = i; desenha(); } }, x.nome))),
    el('div', { class: 'quadro' }, grafico(a, b, m), el('p', { class: 'nota' }, `${m.nome} em ${m.un}, ${m.regra}.` + (m.pede && [a, b].some(p => p && curva(p, m, m.pede).length) ? ' Pontilhado: o que o motor pediu.' : '')), tabela(a, b, m)),
    el('h3', {}, 'Todas'), ...l.map(linhaPuxada));
} });
