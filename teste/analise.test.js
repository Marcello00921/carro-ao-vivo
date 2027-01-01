// node teste/analise.test.js [amostras.json]   As amostras reais ficam em privado/, fora do git.
const fs = require('fs'), path = require('path'), a = require('../analise.js'), arq = process.argv[2] ?? path.join(__dirname, '../privado/amostras.json');
let ruim = 0; const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FALHA ') + n + ' ' + x); if (!c) ruim++; };
// Sem dado nenhum: nunca pode dizer «Tudo certo».
ok('sem dado não vira tudo certo', a.manchete(a.analisa({ h: [], v: {}, mf: null })).n === -1);
const base = { rpm: 2000, map: 60, mapp: 60, borb: 20, lamr: 1, lamb: 1, trilho: 120, altap: 121, stft: 1, ltft: -1, ecu: 13.4 }, h = Array.from({ length: 60 }, (_, i) => ({ ...base, ms: i * 250 }));
const v = { ...base, agua: 90, mf1: 0, mf2: 0, mf3: 0, mf4: 0 }, mf = { ses: [0, 0, 0, 0], total: [0, 0, 0, 0], min: 3 };
let m = a.manchete(a.analisa({ h, v, mf, cod: { conf: [], pend: [] } })); ok('motor bom', m.n === 0 && m.t === 'Tudo certo' && /detonação/.test(m.sub), m.sub);
ok('detonação cega não vira certa', a.analisa({ h, v, mf, vivo: { knLidas: 352, knValor: -.75 } }).find(x => x.s === 'Detonação').n === -1);
ok('água quente é grave', a.manchete(a.analisa({ h, v: { ...v, agua: 113 }, mf })).n === 2);
ok('uma leitura ruim sozinha não alarma', a.perigo([{ ...base, borb: 88, map: 200, cg: 900, trilho: 250, altap: 250 }, { ...base, borb: 88, map: 200, cg: 1000, trilho: 90, altap: 250 }]) === null);
// Os arquivos dividem o mesmo espaço na página: nome repetido derruba um deles.
const juntos = fs.readFileSync(path.join(__dirname, '../carrega.js'), 'utf8').match(/\[(.*?)\]/)[1].match(/\w+/g).map(f => fs.readFileSync(path.join(__dirname, `../${f}.js`), 'utf8')).join('\n'); let rep = ''; try { new Function(juntos); } catch (e) { rep = e.message; } ok('nenhum nome repetido entre os arquivos', !rep, rep);
{ const src = fs.readFileSync(path.join(__dirname, '../carro.js'), 'utf8'), i = src.indexOf('function somaEstudo'), f = src.indexOf('async function estuda');
  const E2 = { estudo: {} }, y = new Function('A', 'W', 'REFS', 'E', src.slice(i, f) + '; return { somaEstudo, parecido };')(d => d[0], d => d[0] * 256 + d[1], ['rpm', 'agua'], E2); for (let n = 0; n < 100; n++) { const r = 900 + n * 20; y.somaEstudo('X', [r * 4 >> 8, r * 4 & 255], { rpm: r, agua: 90 + n % 3 }); }
  const q = y.parecido(E2.estudo.X); ok('estudo acha que o código anda com o giro', q[0][0] === 'rpm' && q[0][1] > .99 && Math.abs(q[1][1]) < .2, JSON.stringify(q)); }
{ global.meio ??= a.meio; const M = require('../mistura.js'), q = [[4510, 229], [4600, 232], [4700, 228], [4800, 226], [4900, 222], [5000, 218], [5100, 216], [5200, 214]], faz = em => ({ em, vale: true, eta: 92, c: ['ms', 'rpm', 'map', 'lamr', 'trilho', 'altap'], l: q.map(([r, m], j) => [j * 300, r, m, .82, 250 * (1.9 - .0038 * m / .82), 250]) }), c = M.misturaQueCabe([faz(1), faz(2)]);
  ok('gasolina para baixar o etanol fecha a conta', Math.abs((29 * .92 + M.litrosGasolina(29, .92, .85) * .25) / (29 + M.litrosGasolina(29, .92, .85)) - .85) < 1e-9 && M.litrosGasolina(29, .85, .9) === 0);
  ok('acha a mistura que cabe', c && Math.abs((1.9 - .0038 * c.pico * M.arPorLitro(.92) / M.arPorLitro(c.e)) - .94) < .002, c?.e.toFixed(3));
  ok('com uma puxada só não inventa', M.misturaQueCabe([faz(1)]) === null); 
  const puxa = (em, eta, p, tb, kr = 0) => ({ em, eta, c: ['ms', 'rpm', 'map', 'mapp', 'ponto', 'lamb', 'kr1'], l: [2500, 2600, 3000, 3100, 3500, 3600].map((r, j) => [j, r, 225, tb, p, .85, kr]) }), vm = l => M.vereditoMapa(M.mapaPorFora(l));
  Object.assign(global, { N1: x => x.toFixed(1), N2: x => x.toFixed(2), R: Math.round });
  ok('uma mistura só não compara', vm([puxa(1, 92, 6, 230)]).n === -1);
  ok('ponto recuou: mapa leva em conta', vm([puxa(1, 92, 6, 230), puxa(2, 70, 3, 230)]).n === 0);
  ok('tudo igual: atenção', vm([puxa(1, 92, 6, 230), puxa(2, 70, 6, 230)]).n === 1);
  ok('ponto avançou: grave', vm([puxa(1, 92, 6, 230), puxa(2, 70, 8, 230)]).n === 2);
  ok('atraso saiu do zero: grave', vm([puxa(1, 92, 6, 230), puxa(2, 70, 3, 230, -1.5)]).n === 2); }
const D = require('../dados.js'), motor = { cru: '0042FD', c: 'P0042', t: 'FD', agora: false };
ok('número da VW não vira letra errada', D.dizDtc(motor, 'Motor').startsWith('P1647') && D.dizDtc({ cru: '010600', c: 'P0106' }, 'Central').startsWith('Código interno'));
m = a.analisa({ h, v, mf, cod: { conf: ['P0444'], pend: [] }, mod: { em: 0, o: [{ nome: 'Motor', l: [motor, { cru: '00108C', c: 'P0010', t: '8C', agora: true }] }] } }).find(x => x.s === 'Códigos e EPC');
ok('EPC aponta o volante e não conta o P0444 duas vezes', /volante/.test(m.t) && m.grande === '2', m.prova);
for (const c of ['2E1100', '1003', '1085', '2701', '14FFFFFF', '31010203', '2F1100', '04', 'ATSH7DF\r04', '3E80', '1101']) if (D.PODE.test(c)) ok('bloqueia ' + c, false);
ok('a trava barra gravação, sessão, segurança, apagar e acionar', true);
if (fs.existsSync(arq)) {
  const am = JSON.parse(fs.readFileSync(arq)), px = []; let g = [];
  for (const x of am) { if (a.forteEm(x)) g.push(x); else if (g.length && x.ms - g.at(-1).ms > 1200) { if (g.length > 5 && g.at(-1).ms - g[0].ms > 1500) px.push(g); g = []; } }
  const r = px.map(l => a.resumePuxada(l)); for (const p of r) console.log('     ', a.horaDe(p.em), 'giro', p.giro, 'nível', p.nivel, 'razão', p.razao?.toFixed(3), 'mín', p.trilho, 'corr', p.corr, 'pobre', p.pobre?.toFixed(3), 'turbo', p.turboRazao?.toFixed(2), p.queda ? JSON.stringify([p.queda, p.fundo, p.cmd0, p.cmd1, p.bped0, p.bped1]) : '');
  const vale = r.filter(p => p.vale); ok('duas puxadas que valem', vale.length === 2);
  ok('27/12 grave', vale[0]?.nivel === 2); ok('31/12 grave, não «boa»', vale[1]?.nivel === 2 && vale[1].razao < .88, a.qualBomba(vale[1])?.t);
  ok('as curtas não acusam falta', r.filter(p => !p.vale).every(p => p.razao === null || p.razao > .94));
} else console.log('sem amostras reais: só os testes sintéticos');
process.exit(ruim ? 1 : 0);
