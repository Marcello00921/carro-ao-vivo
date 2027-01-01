'use strict';
// Quanto etanol cabe no que as bombas entregam. Conta com as puxadas deste carro; nunca diz «seguro» sem ver detonação.
// Ar que um litro de combustível queima: etanol 0,789 kg/L × 9,0; gasolina pura 0,745 kg/L × 14,7.
const arPorLitro = e => 7.1 * e + 10.95 * (1 - e), menosVolume = (de, para) => 1 - arPorLitro(de) / arPorLitro(para);
// Etanol na gasolina desde 01/08/2026 (Resolução CNPE 9/2026, temporária): comum 32%, premium 25%. Rever se mudar.
const ALVO = .94, PREMIUM = .25, COMUM = .32, TANQUE = 50, E_MIN = .5;
// Litros de gasolina para ir de uma mistura a outra, com o que já está no tanque.
const litrosGasolina = (tem, de, para, gas = PREMIUM) => para >= de ? 0 : tem * (de - para) / (para - gas);
// Pontos em que a bomba estava no limite: giro alto, turbo cheio, mistura rica. Demanda = ar por volta ÷ o ar que o litro queima.
function pontosBomba(l) {
  const o = [];
  for (const p of l) {
    if (!p.vale || !p.eta || !p.c || !p.l) continue; const i = k => p.c.indexOf(k), [r, m, a, t, q] = ['rpm', 'map', 'lamr', 'trilho', 'altap'].map(i); if ([r, m, a, t, q].some(x => x < 0)) continue;
    for (const x of p.l) if (x[r] > 4500 && x[m] > 185 && x[a] > .6 && x[a] < .88 && x[q] > 200 && x[t] > 0) o.push({ em: p.em, d: x[m] / x[a] / arPorLitro(p.eta / 100), ar: x[m] / x[a], lam: x[a], y: x[t] / x[q] });
  }
  return o;
}
function reta(l) {
  const n = l.length, mx = l.reduce((s, p) => s + p.d, 0) / n, my = l.reduce((s, p) => s + p.y, 0) / n; let sxx = 0, sxy = 0, syy = 0;
  for (const p of l) { sxx += (p.d - mx) ** 2; sxy += (p.d - mx) * (p.y - my); syy += (p.y - my) ** 2; }
  return sxx > 0 ? { a: sxy / sxx, b: my - sxy / sxx * mx, r2: syy > 0 ? sxy * sxy / sxx / syy : 0 } : null;
}
// Mistura em que a pressão ficaria em 94% do pedido com o turbo de hoje. A faixa vem de refazer a conta sem cada puxada.
function misturaQueCabe(l) {
  const pts = pontosBomba(l), ems = [...new Set(pts.map(p => p.em))]; if (pts.length < 15 || ems.length < 2) return null;
  const ar = pts.map(p => p.ar).sort((a, b) => a - b), pico = ar[Math.floor(ar.length * .9)], lam = meio(pts.map(p => p.lam));
  const acha = q => { const f = reta(q); return f && f.a < 0 ? { d: (ALVO - f.b) / f.a, r2: f.r2 } : null; };
  const t = acha(pts); if (!t) return null; const ve = ems.map(e => acha(pts.filter(p => p.em !== e))?.d).filter(Number.isFinite), et = d => (10.95 - pico / d) / 3.85, todos = [t.d, ...ve].map(et);
  return { e: et(t.d), lo: Math.min(...todos), hi: Math.max(...todos), d: t.d, lam, pico, r2: t.r2, n: pts.length, puxadas: ems.length, turbo: e => (t.d * arPorLitro(e) * lam - 94) / 100, sobra: e => t.d * arPorLitro(e) / pico };
}
// O que dá para conferir antes de andar forte numa mistura. Cada item com o número que o sustenta.
function confere(l, v, piIni) {
  const u = l.filter(p => p.vale).at(-1); if (!u) return [];
  const dia = l.filter(p => p.vale && p.em > u.em - 3600000), raz = Math.min(...dia.map(p => p.razao ?? 1)), pob = Math.max(...dia.map(p => p.pobre ?? 0)), sep = dia.every(p => p.mfPe), mf = dia.reduce((s, p) => s + ((sep ? p.mfPe : p.mf) ?? []).reduce((a, b) => a + b, 0), 0), ar = Math.max(...dia.map(p => p.ar ?? 0)), pi = piIni && [1, 2, 3, 4].every(n => v['pi' + n] !== undefined) ? [1, 2, 3, 4].reduce((s, n) => s + v['pi' + n], 0) - piIni.reduce((a, b) => a + b, 0) : null;
  return [
    { t: 'Pressão da alta', n: raz >= ALVO ? 0 : 2, s: `${pct(raz)} do pedido na pior puxada. Precisa de 94%` },
    { t: 'Mistura real', n: pob <= .03 ? 0 : pob <= .06 ? 1 : 2, s: `${N2(pob)} λ acima da pedida` },
    { t: 'Falhas com o pé embaixo', n: mf === 0 ? 0 : !sep || mf <= 2 ? 1 : 2, s: mf === 0 ? 'Nenhuma' : !sep ? `${mf}, sem separar do pops and bangs. Repita a puxada` : `${mf} em ${dia.length} ${dia.length > 1 ? 'puxadas' : 'puxada'}` },
    { t: 'Ar na admissão', n: ar <= 60 ? 0 : 1, s: `${R(ar)}° no mais quente` },
    { t: 'Pré-ignição', n: pi === null ? -1 : pi > 0 ? 2 : 0, s: pi === null ? 'Ainda não lida hoje' : pi > 0 ? `${pi} nesta viagem` : 'Nenhuma nesta viagem' },
    { t: 'Detonação', n: -1, s: 'A página ainda não consegue ver neste carro' },
    { t: 'Mapa nessa mistura', n: -1, s: 'Só o preparador confirma' },
  ];
}
// O mapa visto por fora: o que ele pede em cada giro com uma mistura e com a outra. Mostra se ele recua quando o etanol cai.
function mapaPorFora(l) {
  const u = l.filter(p => p.eta && p.c && p.l); if (!u.length) return null; const alto = Math.max(...u.map(p => p.eta)), nova = u.at(-1).eta, tem2 = alto - nova >= 4;
  const junta = eta => { const o = {}; let kr = 0; for (const p of u) { if (Math.abs(p.eta - eta) > 2) continue; const i = k => p.c.indexOf(k), [r, m, mp, pt, la] = ['rpm', 'map', 'mapp', 'ponto', 'lamb'].map(i), ks = ['kr1', 'kr2', 'kr3', 'kr4'].map(i).filter(x => x >= 0);
    for (const x of p.l) { if (ks.some(k => x[k] < 0)) kr++; if (!(x[m] >= 195) || !(x[mp] >= 200) || x[r] < 2250) continue; const g = Math.round(x[r] / 500) * 500, q = o[g] ??= { t: [], p: [], l: [] }; q.t.push((x[mp] - 94) / 100); if (x[pt] !== null) q.p.push(x[pt]); if (x[la] !== null) q.l.push(x[la]); } }
    return { eta, kr, g: Object.fromEntries(Object.entries(o).map(([g, q]) => [g, { t: meio(q.t), p: meio(q.p), l: meio(q.l), n: q.t.length }])) }; };
  const a = junta(alto), b = tem2 ? junta(nova) : null, com = b ? Object.keys(a.g).filter(g => b.g[g] && a.g[g].n >= 2 && b.g[g].n >= 2) : [], dif = k => meio(com.map(g => b.g[g][k] - a.g[g][k]).filter(Number.isFinite));
  return { a, b, com, dp: com.length >= 2 ? dif('p') : null, dt: com.length >= 2 ? dif('t') : null };
}
function vereditoMapa(c) {
  if (!c) return { n: -1, t: 'Sem puxada gravada', s: 'Faça uma puxada curta para começar.' };
  if ((c.b ?? c.a).kr) return { n: 2, t: 'Possível detonação', s: 'Um dos valores de atraso do ponto saiu do zero. Não acelere forte nessa mistura. Ainda falta provar o que esse código é.' };
  if (!c.b) return { n: -1, t: `Só há medida com ${R(c.a.eta)}%`, s: 'Mude a mistura e repita a mesma puxada para ver se o mapa muda.' };
  if (c.dp === null || c.dt === null) return { n: -1, t: 'Falta puxada igual', s: 'As duas misturas precisam passar pelos mesmos giros com o pé embaixo.' };
  const x = `Com ${R(c.b.eta)}%, o ponto mudou ${c.dp > 0 ? '+' : ''}${N1(c.dp).replace('-', '−')}° e o turbo pedido ${c.dt > 0 ? '+' : ''}${N2(c.dt).replace('-', '−')} bar.`;
  if (c.dp > 1) return { n: 2, t: 'O ponto avançou com menos etanol', s: x + ' É o contrário do esperado. Não acelere forte.' };
  if (c.dp <= -1 || c.dt <= -.05) return { n: 0, t: 'O mapa recuou com menos etanol', s: x + ' É sinal de que ele leva a mistura em conta. Ar mais quente também faz recuar.' };
  return { n: 1, t: 'O mapa pediu quase igual', s: x + ' Quem protege é só o sensor de detonação. Sem pé cheio nessa mistura.' };
}
function quadroMapa(l) {
  const c = mapaPorFora(l), v = vereditoMapa(c), f = (o, k, q) => o?.[k] === undefined || o[k] === null ? '–' : q(o[k]).replace('-', '−'), gs = c ? [...new Set([...Object.keys(c.a.g), ...Object.keys(c.b?.g ?? {})])].map(Number).sort((a, b) => a - b) : [];
  const col = (c?.b ? [c.a, c.b] : c ? [c.a] : []), cor = ['#6cc8ff', '#ff9d5c'];
  return [el('h3', {}, 'O que o mapa pede'), el('div', { class: 'faixa n' + v.n }, el('b', {}, v.t), el('span', {}, v.s)), gs.length ? el('div', { class: 'quadro', style: 'margin-top:8px' }, ...[['Turbo pedido, bar', 't', N1], ['Ponto usado, graus', 'p', N1], ['Mistura pedida, λ', 'l', N2]].map(([nome, k, q]) => el('table', { style: 'margin-bottom:10px' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, nome), col.map((x, i) => el('th', { scope: 'col', style: `color:${cor[i]}` }, R(x.eta) + '%')))), el('tbody', {}, gs.map(g => el('tr', {}, el('th', { scope: 'row' }, MIL(g)), col.map(x => el('td', {}, f(x.g[g], k, q))))))))) : null];
}
let alvoE = .85, chaveMx = null;
function pintaMistura() {
  const r = document.getElementById('mx'); if (!r) return; const v = E.ligado ? agora() : {};
  if (v.eta !== undefined && v.litros !== undefined) { const g = lembra('tanque', null); if (!g || Math.abs(g.l - v.litros) >= .5 || Math.abs(g.e - v.eta) >= .5) guarda('tanque', JSON.stringify({ e: v.eta, l: v.litros, em: Date.now() })); }
  const g = lembra('tanque', null), up = E.puxadas.at(-1), e0 = (v.eta ?? g?.e ?? up?.eta) / 100, tem = v.litros ?? g?.l, c = misturaQueCabe(E.puxadas), lc = confere(E.puxadas, v, vivo.piIni), k = JSON.stringify([alvoE, Math.round(e0 * 200), tem === undefined ? 0 : Math.round(tem * 2), E.puxadas.length, lc.map(x => x.s)]);
  if (k === chaveMx) return; chaveMx = k; if (!(e0 > 0)) return r.replaceChildren(el('p', { class: 'vazio' }, 'Conecte para ler o etanol e o tanque.'));
  const P = e => Math.round(e * 100) + '%', gl = litrosGasolina(tem ?? 10, e0, alvoE), gc = litrosGasolina(tem ?? 10, e0, alvoE, COMUM), cabe = c ? c.sobra(alvoE) : null, filhos = [];
  if (c) { const so = c.hi < E_MIN; filhos.push(el('div', { class: 'faixa n' + (c.sobra(e0) >= 1 ? 0 : 1) }, el('b', {}, c.sobra(e0) >= 1 ? 'A bomba dá conta desta mistura' : so ? 'Só a mistura não resolve' : `A pressão caberia perto de ${P(Math.max(E_MIN, c.e))}`),
    el('span', {}, c.sobra(e0) >= 1 ? `Hoje: ${P(e0)}.` : `Com o turbo de hoje. ${so ? '' : `Entre uma puxada e outra, variou de ${P(Math.max(E_MIN, c.lo))} a ${P(Math.min(1, c.hi))}. `}Hoje está em ${P(e0)}, e falta ${P(Math.max(0, 1 - c.sobra(e0)))} de combustível no pico.`), el('span', {}, `Estimativa com ${c.n} leituras de ${c.puxadas} puxadas. Certeza ${c.r2 > .7 ? 'média' : 'baixa'}. É conta de bomba, não liberação: baixe aos poucos e com o preparador.`))); }
  else filhos.push(el('div', { class: 'faixa' }, el('b', {}, 'Falta medida para calcular'), el('span', {}, 'Precisa de duas puxadas que passem de 4.500 giros, gravadas nesta página.')));
  filhos.push(el('h3', {}, 'Quero chegar em'), el('div', { class: 'abas', role: 'group', 'aria-label': 'Etanol desejado' }, [.88, .85, .8, .75, .7].map(x => el('button', { style: 'flex:1 1 17%', 'aria-pressed': x === alvoE, onclick: () => { alvoE = x; desenha(); } }, P(x)))));
  const linhas = alvoE >= e0 ? [['Gasolina', 'Nada: já está abaixo disso']] : [['Gasolina premium', `${N1(gl)} L` + (tem === undefined ? ' a cada 10 L' : '')], ['Ou gasolina comum', `${N1(gc)} L` + (tem === undefined ? ' a cada 10 L' : '')], tem === undefined ? null : ['Tanque agora', `${R(tem)} L` + (v.litros === undefined ? ', última leitura' : '')], tem !== undefined && tem + gc > TANQUE ? ['Atenção', 'Não cabe no tanque. Gaste um pouco antes'] : null, ['O motor passa a pedir', `${N1(menosVolume(e0, alvoE) * 100)}% menos volume`],
    c ? ['A bomba dá conta?', cabe >= 1 ? 'Sim, pela conta' : `Ainda não: faltam ${N1((1 - cabe) * 100)}%`] : null, c && cabe < 1 ? ['Ou turbo máximo acima de 4.000', `${N1(c.turbo(alvoE))} bar, no mapa`] : null].filter(Boolean);
  filhos.push(el('div', { class: 'quadro' }, el('table', {}, el('tbody', {}, linhas.map(([a, b]) => el('tr', {}, el('th', { scope: 'row' }, a), el('td', { style: 'font-weight:700' }, b)))))), el('p', { class: 'nota' }, 'Conta com premium de 25% e comum de 32% de etanol. Prefira a premium. Ande leve até o número de etanol parar de mudar.'));
  const ruim = lc.some(x => x.n === 2); filhos.push(el('h3', {}, 'Pode andar forte?'), el('div', { class: 'faixa n' + (ruim ? 2 : 1) }, el('b', {}, !lc.length ? 'Ainda sem medida' : ruim ? 'Não, do jeito que está' : 'Não dá para garantir'), el('span', {}, ruim ? 'Os itens em vermelho precisam sumir antes.' : 'Sem ver detonação, a página não diz que é seguro.')), ...lc.map(x => el('section', { class: 'card n' + x.n }, el('div', { class: 'linha' }, selo(el('span', { class: 'sel' }), x.n), el('span', {}, el('strong', {}, x.t), el('em', {}, x.s)), el('span')))), ...quadroMapa(E.puxadas));
  r.replaceChildren(...filhos.filter(Boolean));
}
if (typeof module !== 'undefined') module.exports = { arPorLitro, menosVolume, litrosGasolina, misturaQueCabe, pontosBomba, mapaPorFora, vereditoMapa };
