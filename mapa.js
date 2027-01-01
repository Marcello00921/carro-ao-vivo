'use strict';
// O mapa remontado por fora: o que o módulo usou e pediu em cada giro e carga, por mistura. Só observa; não lê o arquivo nem grava.
const CARGAS = [30, 60, 90, 120, 150, 180, 210], GIROS = [1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500], ROTC = ['−0,5', '−0,2', '0,1', '0,4', '0,7', '1,0', '1,3+'], BASTA = 5;
const CAMPOS = [{ k: 'ponto', nome: 'Ponto', un: 'graus, o que foi usado', q: 1, t: 1 }, { k: 'mapp', nome: 'Turbo', un: 'bar, o que o mapa pede', q: 2, t: .05, f: v => (v - 94) / 100 }, { k: 'lamb', nome: 'Mistura', un: 'λ, o que o mapa pede', q: 2, t: .02 }, { k: 'altap', nome: 'Alta', un: 'bar, o que o mapa pede', q: 0, t: 5 }, { k: 'baixap', nome: 'Baixa', un: 'bar, o que o mapa pede', q: 1, t: .2 }];
// Base medida em 31/12 e 01/01 com 92% de etanol: [giro, carga, leituras, ponto, turbo, mistura, alta, baixa].
const BASE92 = [[1500,1,284,18,-.47,1,112,3.4],[1500,2,508,21.5,-.15,1,132,3.4],[1500,3,228,14,.2,1,172,3.4],[1500,4,59,11,.87,1,189,3.4],[2000,1,52,21,-.48,1,143,3.4],[2000,2,162,20,-.13,1,170,3.4],[2000,3,372,15,.13,1,200,3.4],[2000,4,140,12.5,.6,1,205,3.4],[2000,5,39,10.5,.9,1,207,3.4],[2000,6,6,7,.97,.98,210,3.4],[2500,2,5,17,-.13,1,193,3.4],[2500,3,56,14,.15,1,205,3.4],[2500,4,109,14,.41,1,206,3.4],[2500,5,39,12.5,.71,1,216,3.4],[2500,6,28,9.3,.95,.93,224,3.4],[2500,7,3,4.5,1.26,.95,233,3.4],[3000,3,3,12.5,.21,1,201,3.6],[3000,4,7,12.5,.47,1,216,3.5],[3000,5,22,12,.73,1,228,3.4],[3000,6,13,10.5,.91,.95,238,3.4],[3000,7,9,5,1.33,.86,240,3.4],[3500,7,13,5,1.41,.83,246,3.5],[4000,6,5,11,1.06,.85,247,3.6],[4000,7,10,6.5,1.41,.82,247,3.7],[4500,7,14,6,1.35,.81,247,3.9],[5000,7,14,9,1.26,.82,248,4.1],[5500,7,3,6.5,1.33,.82,248,4]];
const faixaCarga = m => { let k = 0; while (k < CARGAS.length && m >= CARGAS[k]) k++; return k; };
// Cada casa guarda até 41 valores por campo e mostra o do meio: troca de marcha e susto não entortam o número.
function comBase() { const g = {}; for (const [r, c, n, ...v] of BASE92) g[r + '_' + c] = { n, v: v.map((x, i) => [i === 1 ? x * 100 + 94 : x]) }; return { 92: g }; }
let mapaG = null, mapaAnt = null, mapaSalvo = 0;
const mapaDados = () => mapaG ??= (x => x && x.v === 2 ? x.g : comBase())(lembra('mapaG', null));
function somaMapa(x) {
  const a = mapaAnt; mapaAnt = x; if (!a || x.ms - a.ms > 1500 || !(x.rpm >= 1250) || !(x.ponto >= 3) || x.rpm >= 5750 || !(x.map >= 30)) return false;
  // Ponto abaixo de 3 graus é pops and bangs, troca de marcha ou marcha lenta: fica de fora. Só vale com giro e carga firmes, e com a mistura já lida.
  if (Math.abs(x.rpm - a.rpm) >= 200 || Math.abs(x.map - a.map) >= 20) return false; const e = fresco('eta', 60000); if (e === undefined) return false;
  const g = mapaDados(), es = Object.keys(g).map(Number), m = es.find(y => Math.abs(y - e) <= 2) ?? Math.round(e), q = g[m] ??= {}, id = Math.round(x.rpm / 500) * 500 + '_' + faixaCarga(x.map), c = q[id] ??= { n: 0, v: CAMPOS.map(() => []) };
  c.n++; CAMPOS.forEach((f, i) => { const v = x[f.k]; if (v === undefined || v === null) return; c.v[i].push(Math.round(v * 100) / 100); if (c.v[i].length > 41) c.v[i].shift(); });
  if (x.ms - mapaSalvo > 20000) { mapaSalvo = x.ms; guarda('mapaG', JSON.stringify({ v: 2, g })); } return true;
}
const valorCasa = (c, i) => { const v = c ? meio(c.v[i]) : null; return v === null || v === undefined ? null : (CAMPOS[i].f ? CAMPOS[i].f(v) : v); };
// O que falta, da carga leve para a pesada. Turbo cheio em giro baixo força o motor e nunca é pedido. Acima de 3.500 giros não se pede nada: é lá que falta combustível.
function faltaMapa(q) { const o = []; const max = { 1500: 4, 2000: 5, 2500: 6, 3000: 7, 3500: 7 }; for (const c of [3, 4, 5, 6, 7]) for (const r of [2000, 2500, 3000, 3500, 1500]) if (c <= max[r] && !((q?.[r + '_' + c]?.n ?? 0) >= BASTA)) o.push([r, c]); return o; }
function comparaMapas(a, b) { const ids = Object.keys(a).filter(k => b[k] && a[k].n >= BASTA && b[k].n >= BASTA && +k.split('_')[1] >= 4), d = ids.map(k => valorCasa(b[k], 0) - valorCasa(a[k], 0)).filter(Number.isFinite), t = ids.map(k => valorCasa(b[k], 1) - valorCasa(a[k], 1)).filter(Number.isFinite); return { n: d.length, dp: d.length ? meio(d) : null, dt: t.length ? meio(t) : null }; }
let campoM = 0, mistM = null, chaveMp = null;
function pintaMapa() {
  const r = document.getElementById('mp'), g = mapaDados(), es = Object.keys(g).map(Number).sort((a, b) => b - a), e0 = E.ligado ? fresco('eta', 60000) : undefined, at = mistM ?? es.find(y => Math.abs(y - e0) <= 2) ?? es[0], q = g[at] ?? {}, tot = Object.values(q).reduce((s, c) => s + c.n, 0), k = [campoM, at, es, Math.floor(tot / 5)].join('|'); if (k === chaveMp) return; chaveMp = k;
  const f = CAMPOS[campoM], ok = Object.values(q).filter(c => c.n >= BASTA).length, fal = faltaMapa(q), vs = Object.values(q).map(c => valorCasa(c, campoM)).filter(v => v !== null), lo = Math.min(...vs), hi = Math.max(...vs), fmt = v => v.toFixed(f.q).replace('.', ',').replace('-', '−');
  const cel = c => { const v = valorCasa(c, campoM); if (v === null) return el('td', { style: 'color:#565c66;text-align:center;padding:9px 0' }, '·'); const p = hi > lo ? (v - lo) / (hi - lo) : .5; return el('td', { style: `text-align:center;padding:9px 0;font-size:14px;font-weight:600;background:rgba(108,200,255,${(.06 + p * .44).toFixed(2)});opacity:${c.n >= BASTA ? 1 : .5}` }, fmt(v)); };
  const ref = es[0], cmp = at !== ref ? comparaMapas(g[ref], q) : null;
  const partes = [el('div', { class: 'faixa n' + (cmp && cmp.n >= 3 ? (cmp.dp > 1 ? 2 : cmp.dp <= -1 || cmp.dt <= -.05 ? 0 : 1) : -1) },
    el('b', {}, cmp && cmp.n >= 3 ? (cmp.dp > 1 ? 'O ponto avançou nesta mistura' : cmp.dp <= -1 || cmp.dt <= -.05 ? 'O mapa recua nesta mistura' : 'O mapa pede quase igual') : `Mapa com ${at}%: ${ok} casas medidas`),
    el('span', {}, cmp && cmp.n >= 3 ? `Contra ${ref}%, em ${cmp.n} casas com turbo: ponto ${cmp.dp > 0 ? '+' : ''}${N1(cmp.dp).replace('-', '−')}° e turbo pedido ${cmp.dt > 0 ? '+' : ''}${N2(cmp.dt).replace('-', '−')} bar.` : 'Remontado só com o que o módulo mostra enquanto você anda. Enche sozinho.')),
    fal.length ? el('div', { class: 'faixa', style: 'margin-top:8px' }, el('b', { style: 'font-size:21px' }, `Falta agora: ${MIL(fal[0][0])} giros, turbo em ${ROTC[fal[0][1] - 1].replace('+', '')} bar`), el('span', {}, `Segure firme por uns 3 segundos, em lugar livre. ${fal.length > 1 ? `Depois faltam ${fal.length - 1}.` : 'É a última.'}`)) : el('p', { class: 'nota' }, 'Até 3.500 giros está completo. Acima disso a página não pede nada, porque a pressão de combustível cai.'),
    es.length > 1 ? el('div', { class: 'abas', role: 'group', 'aria-label': 'Mistura' }, es.map(x => el('button', { 'aria-pressed': x === at, onclick: () => { mistM = x; desenha(); } }, x + '%'))) : null,
    el('div', { class: 'abas', role: 'group', 'aria-label': 'Tabela' }, CAMPOS.map((x, i) => el('button', { 'aria-pressed': i === campoM, onclick: () => { campoM = i; desenha(); } }, x.nome))),
    el('div', { class: 'quadro', style: 'padding:8px 6px' }, el('table', { style: 'table-layout:fixed' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col', style: 'width:54px;font-size:13px' }, 'Giro'), ROTC.map(x => el('th', { scope: 'col', style: 'text-align:center;padding:9px 0;font-size:13px' }, x)))), el('tbody', {}, GIROS.map(rr => el('tr', {}, el('th', { scope: 'row', style: 'font-size:14px;padding:9px 2px' }, MIL(rr)), CARGAS.map((_, i) => cel(q[rr + '_' + (i + 1)])))))), el('p', { class: 'nota' }, `${f.nome} em ${f.un}. Colunas: turbo em bar; negativo é vácuo. Apagado: menos de ${BASTA} leituras.`))];
  r.replaceChildren(...partes.filter(Boolean));
}
// Três partes na mesma tela, para não virar uma página sem fim.
let parteP = 'mx';
function abasPuxadas() { return el('div', { class: 'abas', id: 'pp', role: 'group', 'aria-label': 'Parte' }, [['mx', 'Mistura'], ['mp', 'Mapa'], ['px', 'Puxadas']].map(([id, n]) => { const b = el('button', { onclick: () => { parteP = id; desenha(); } }, n); b.dataset.p = id; return b; })); }
function pintaPartes() { for (const b of document.querySelectorAll('#pp button')) b.setAttribute('aria-pressed', b.dataset.p === parteP); for (const id of ['mx', 'mp', 'px']) document.getElementById(id).hidden = id !== parteP; if (parteP === 'mp') pintaMapa(); }
