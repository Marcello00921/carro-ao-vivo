// node teste/roda.js [cena]   Página de verdade, carro de mentira. Dados reais em privado/ (fora do git). Prints em privado/prints.
const fs = require('fs'), path = require('path'), http = require('http'), raiz = path.join(__dirname, '..'), pv = path.join(raiz, 'privado');
let pw; for (const p of [process.env.PW, 'playwright'].filter(Boolean)) try { pw = require(p); break; } catch { /* próximo */ }
const sim = require('./simulador.js'), am = JSON.parse(fs.readFileSync(pv + '/amostras.json')), esc = JSON.parse(fs.readFileSync(pv + '/escalares.json')); fs.mkdirSync(pv + '/prints', { recursive: true });
const FIXO = { nf: 1, carga: 50, ltft: -1.56, agua: 90, ar: 48, fora: 24, pedal: 15, eta: 92, baro: 94, cat: 600, cabs: 30, mf1: 0, mf2: 0, mf3: 0, mf4: 0, kr1: 0, kr2: 0, kr3: 0, kr4: 0, c1219: 4504, altaf: 59.4, tinj: .99, kv1: 1743, kv2: 1337, kv3: 1401, kv4: 2398, pt4: 1 }, COD = { '03': '43010444', '07': '47010444', '0A': '4A00' };
// Junta as amostras rápidas com os valores lentos (temperatura, falhas) da mesma hora.
function trecho(ini, fim) { const a = Date.parse(ini + '-04:00'), b = Date.parse(fim + '-04:00'), l = am.filter(x => x.ms >= a && x.ms <= b).map(x => Object.fromEntries(Object.entries(x).filter(y => y[1] !== null))); let e = null; return { a, b, l: l.map(x => { e = esc.filter(y => y.ms <= x.ms + 1500).at(-1); return { ...e, ...x }; }) }; }
let ruim = 0; const ok = (n, c, x = '') => { console.log((c ? 'ok    ' : 'FALHA ') + n + (x !== '' ? '  [' + x + ']' : '')); if (!c) ruim++; };
const tipo = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(raiz, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipo[path.extname(f)] ?? 'text/plain' }); r.end(fs.readFileSync(f)); });
const LINK = '#' + Buffer.from(JSON.stringify({ u: 'https://teste.supabase.co', k: 'k', c: 'c' })).toString('base64');
async function abre(ctx, op, { link = true, rede = { ligada: true }, inicio } = {}) {
  const p = await ctx.newPage(); p.erros = []; p.envios = []; p.on('pageerror', e => p.erros.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load|ERR_|access control|teste.supabase/.test(m.text()) && p.erros.push(m.text()));
  let ult = 0; await p.route('https://teste.supabase.co/**', async r => { if (!rede.ligada) return r.abort(); if (Date.now() - ult < 800) return r.fulfill({ status: 429, body: '{}', headers: { 'access-control-allow-origin': '*' } }); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }); ult = Date.now(); const d = JSON.parse(r.request().postData()); p.envios.push({ tam: r.request().postData().length, d: d.dados }); await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(p.pedido ? { p: p.pedido } : {}) }); });
  await p.clock.install({ time: inicio }); await p.addInitScript(sim, op); await p.goto(`http://127.0.0.1:${srv.address().port}/` + (link ? LINK : '')); await p.waitForSelector('#go'); return p;
}
const foto = (p, n, cheia = false) => p.screenshot({ path: `${pv}/prints/${n}.png`, fullPage: cheia });
const frase = p => p.evaluate(() => document.querySelector('#frase b').textContent), vira = (p, id) => p.click(`nav button[data-id=${id}]`);
const cenas = {};
for (const f of fs.readdirSync(__dirname).filter(x => /^cena/.test(x)).sort()) Object.assign(cenas, require('./' + f));
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const nome = process.env.NAVEGADOR ?? 'webkit', b = await pw[nome].launch(process.env.EXE ? { executablePath: process.env.EXE } : {});
  const quer = process.argv.slice(2);
  try { for (const c in cenas) if (!quer.length || quer.includes(c)) { console.log('\n## ' + c); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: nome !== 'firefox', hasTouch: true, locale: 'pt-BR', timezoneId: 'America/Campo_Grande' }); await cenas[c]({ ctx, abre, trecho, foto, frase, vira, ok, FIXO, COD, esc, am, espera: ms => new Promise(r => setTimeout(r, ms)) }); await ctx.close(); } }
  catch (e) { console.log('ERRO', e); ruim++; } finally { await b.close(); srv.close(); }
  console.log(ruim ? `\n${ruim} falha(s)` : '\ntudo passou'); process.exit(ruim ? 1 : 0);
})();
