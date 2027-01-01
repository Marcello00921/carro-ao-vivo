'use strict';
// Conversa com o leitor, laço de leitura, memória das puxadas e viagens, e envio. A tela fica em tela.js.
const VERSAO = 15.6;
const u16 = h => `0000${h}-0000-1000-8000-00805f9b34fb`;
// Serviços usados por leitores ELM327 BLE. O leitor não segue padrão: tentamos cada um.
const SERV = [u16('18f0'), 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', u16('fff0'), u16('ffe0'), u16('ffe5'), '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
// O que a tela precisa saber. Ela só lê daqui.
const TELAS = []; // cada arquivo de tela põe a sua aqui
const E = { ligado: false, ocupado: false, msg: '', erro: false, lendo: '', codigos: lembra('codigos', null), modulos: lembra('modulos', null), parecer: lembra('parecer', []), parecerEm: lembra('parecerEm', 0), perigo: null, envio: '', fila: 0, puxadas: [], viagens: [], mapa: '', mil: null, estudo: lembra('estudo', {}) };
let muda = () => {}; // a tela troca por sua função de desenhar
const val = {}, visto = {}, vivo = { kn: false, pi: false, knValor: null, knLidas: 0, piIni: null };
let dev, wr, buf = '', wait = null, on = false, closing = false, voltando = false, pulou = false, sup = new Set(), dids = [], cils = [], lines = [];
let junta = true, erroJunta = 0, juntaVW = true, erroVW = 0, curto = false, erroCurto = 0, falhouDid = {};
let querFalhas = false, querMod = false, nfAnt = null, info = null, ultimoBom = 0;

const log = s => { lines.push(new Date().toLocaleTimeString('pt-BR') + ' ' + s); if (lines.length > 400) lines.splice(0, 100); };
const st = (t, erro = false) => { E.msg = t; E.erro = erro; if (erro) setTimeout(() => { if (E.ligado && E.msg === t) { E.erro = false; muda(); } }, 7000); muda(); };
const pausa = ms => new Promise(r => setTimeout(r, ms));
const poe = (k, v) => { val[k] = v; visto[k] = Date.now(); };
// Valor velho não vale: depois do prazo, some.
const fresco = (k, ms = 6000) => visto[k] && Date.now() - visto[k] <= ms ? val[k] : undefined;
// Dado que muda devagar é lido de vez em quando e vale por mais tempo.
const DEVAGAR = ['agua', 'ar', 'oleo', 'egt', 'fora', 'eta', 'baro', 'ltft', 'tcomb', 'cat', 'nf', 'bat', 'mf1', 'mf2', 'mf3', 'mf4', 'pi1', 'pi2', 'pi3', 'pi4', 'fc1', 'fc2', 'fc3', 'fc4', 'pt1', 'pt2', 'pt3', 'pt4', 'marcha', 'cabs', 'carga', 'litros'];
const prazo = k => DEVAGAR.includes(k) ? 60000 : 6000;
const agora = () => { const o = {}; for (const k in val) { const v = fresco(k, prazo(k)); if (v !== undefined) o[k] = v; } return o; };

function onData(e) {
  buf += new TextDecoder().decode(e.target.value).replace(/\0/g, '');
  const i = buf.indexOf('>'); if (i < 0) return;
  const r = buf.slice(0, i); buf = buf.slice(i + 1);
  if (wait) { const w = wait; wait = null; clearTimeout(w.t); w.ok(r); }
}
async function put(b) {
  if (wr.properties.write && wr.writeValueWithResponse) return wr.writeValueWithResponse(b);
  if (wr.properties.writeWithoutResponse && wr.writeValueWithoutResponse) return wr.writeValueWithoutResponse(b);
  return wr.writeValue(b);
}
async function cmd(c, ms = 3000) {
  if (!PODE.test(c)) throw Error('Comando bloqueado: ' + c);
  if (wait) throw Error('Leitor ocupado');
  buf = '';
  const p = new Promise((ok, no) => { wait = { ok, no, t: setTimeout(() => { wait = null; no(Error('Sem resposta a ' + c)); }, ms) }; });
  p.catch(() => {});
  try { await put(new TextEncoder().encode(c + '\r')); } catch (e) { if (wait) { clearTimeout(wait.t); wait = null; } throw e; }
  let r; try { r = (await p).replace(/SEARCHING\.*/g, '').trim(); }
  // A resposta atrasada não pode ser confundida com a do próximo pedido: espera um pouco e joga fora.
  catch (e) { if (/Sem resposta/.test(e.message)) await pausa(150); throw e; }
  if (!on) log(c + ' → ' + r.replace(/[\r\n]+/g, ' | '));
  return r;
}
async function canal(srv) {
  const list = [];
  for (const u of SERV) { try { list.push(await srv.getPrimaryService(u)); } catch { /* este leitor não tem */ } }
  log('Serviços: ' + (list.map(s => s.uuid).join(', ') || 'nenhum conhecido'));
  for (const s of list) {
    const cs = await s.getCharacteristics(), ns = cs.filter(c => c.properties.notify || c.properties.indicate), ws = cs.filter(c => c.properties.write || c.properties.writeWithoutResponse);
    for (const n of ns) for (const w of ws) {
      try {
        n.addEventListener('characteristicvaluechanged', onData); await n.startNotifications(); wr = w;
        if (/ELM|\d/.test(await cmd('ATI', 2500))) { log('Canal ' + n.uuid.slice(0, 8) + ' / ' + w.uuid.slice(0, 8)); return; }
        throw Error('resposta estranha');
      } catch (e) { log('Canal recusado: ' + e.message); n.removeEventListener('characteristicvaluechanged', onData); try { await n.stopNotifications(); } catch { /* segue */ } }
    }
  }
  throw Error('Conectei, mas este leitor não respondeu. Tire e coloque o leitor e tente de novo.');
}
async function liga() {
  st('Conectando ao leitor…'); await canal(await dev.gatt.connect());
  st('Falando com o carro…'); await cmd('ATZ', 6000).catch(() => {}); await pausa(300);
  for (const c of ['ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATAT1', 'ATSP0']) await cmd(c);
  const r = await cmd('0100', 12000);
  if (!dados(r, '00')) throw Error(/UNABLE|NO DATA|ERROR/.test(r) ? 'O carro não respondeu. Ligue a ignição e tente de novo.' : 'Resposta estranha do carro. Tente de novo.');
  // Em CAN de 11 bits, pergunta só ao módulo do motor.
  if (/6$/.test(await cmd('ATDPN'))) { await cmd('ATSH7E0'); if (!dados(await cmd('0100', 5000), '00')) throw Error('O módulo do motor não respondeu. Tente de novo.'); }
  sup = new Set();
  for (const b of ['00', '20', '40', '60', '80']) {
    if (b !== '00' && !sup.has(b)) break;
    const d = dados(await cmd('01' + b), b); if (!d || d.length < 4) break;
    for (let i = 0; i < 32; i++) if (d[i >> 3] >> (7 - i % 8) & 1) sup.add((parseInt(b, 16) + i + 1).toString(16).toUpperCase().padStart(2, '0'));
  }
  if (sup.has('34')) sup.delete('24'); if (sup.has('23')) sup.delete('59');
  junta = juntaVW = true; erroJunta = erroVW = 0; falhouDid = {};
  // Na segunda vez em diante usa os códigos que este carro já aceitou, e a tela abre sem espera.
  const g = lembra('dids', null), cru = {};
  if (g?.v === VERSAO && ESSENCIAIS.every(c => g.l.includes(c))) dids = g.l; else await provaDids(cru);
  cils = []; vivo.piIni = null;
  for (const n of [1, 2, 3, 4]) { const c = '06A' + (n + 1); try { const x = await cmd(c, 5000); cru[c] = x.replace(/\s+/g, ' ').slice(0, 80); const v = ignicao(x, n); if (v !== null) { cils.push(n); mfAnt[n] = v; poe('mf' + n, v); } } catch (e) { cru[c] = e.message; } }
  mfSes = [0, 0, 0, 0]; mfIni = Date.now(); nfAnt = null; querFalhas = true; hist = []; px = null;
  let vel = null; try { vel = await calibra(); } catch (e) { vel = e.message; }
  junta1('info', { versao: VERSAO, vel, sup: [...sup].join(' '), vw: cru, usa: dids.join(' ') });
  on = true; closing = false; E.ligado = true; ultimoBom = Date.now(); st('Ao vivo');
  try { await navigator.wakeLock?.request('screen'); } catch { /* opcional */ }
  laco();
}
// Se um destes faltou, o carro pode ter recusado por um instante: pergunta tudo de novo na próxima conexão.
const ESSENCIAIS = ['11D7', '11CE', '11A4', '11DD', '10E2', '10E5'];
async function provaDids(cru) {
  dids = []; const tem = new Set();
  for (const c in DID) { if (tem.has(DID[c][0])) continue; try { const r = await cmd('22' + c), v = umDid(bytes(r), c); cru[c] = r.replace(/\s+/g, ' ').slice(0, 40); if (v !== null) { dids.push(c); tem.add(DID[c][0]); poe(DID[c][0], v); } } catch (e) { cru[c] = e.message; } }
  for (const c of IDENT) { try { cru[c] = (await cmd('22' + c)).replace(/\s+/g, ' ').slice(0, 160); } catch (e) { cru[c] = e.message; } }
  if (dids.length) guarda('dids', JSON.stringify({ v: VERSAO, l: dids }));
}
const cabe = (t, v) => v >= t[6] && v <= t[7];
function usa(d, cod) {
  const t = PID[cod], v = t[3](d); if (!cabe(t, v)) return;
  // Água não pula 15 graus de uma leitura para outra: a primeira vez se ignora.
  if (t[0] === 'agua' && val.agua !== undefined && Math.abs(v - val.agua) > 15 && !pulou) { pulou = true; return; } if (t[0] === 'agua') pulou = false;
  poe(t[0], v); if (cod === '01') E.mil = d[0] > 127; if (t[0] === 'map' && val.baro) poe('turbo', (v - val.baro) / 100);
}
// Quantos quadros a resposta ocupa. Dizer isso ao leitor evita que ele fique esperando mais dados.
const quadros = l => { const n = 1 + l.reduce((s, p) => s + 1 + PID[p][5], 0); return n <= 7 ? 1 : 1 + Math.ceil((n - 6) / 7); };
const completo = (r, l) => { const b = bytes(r); let i = 1; if (!b || b[0] !== 0x41) return false; for (const p of l) { if (hx(b[i] ?? 0) !== p) return false; i += 1 + PID[p][5]; } return b.length >= i; };
// Mede os dois jeitos neste carro e só usa o curto se vier completo e for mais rápido.
async function calibra() {
  const l = RAPIDO.filter(p => sup.has(p)), base = '01' + l.join(''), n = quadros(l); curto = false; erroCurto = 0;
  if (l.length < 2 || n > 15) return null;
  const mede = async c => { let ok = 0; const t = performance.now(); for (let i = 0; i < 4; i++) if (completo(await cmd(c), l)) ok++; return [ok, Math.round((performance.now() - t) / 4)]; };
  const a = await mede(base), b = await mede(base + n.toString(16).toUpperCase()); curto = b[0] === 4 && b[1] < a[1] * .95;
  return { normal: a, curto: b, usa: curto };
}
// Lê vários dados num pedido só; se o carro não aceitar, volta a pedir um por um.
async function le(l) {
  l = l.filter(p => sup.has(p)); if (!l.length) return 0;
  if (junta && l.length > 1) {
    const q = quadros(l), b = bytes(await cmd('01' + l.join('') + (curto && q < 16 ? q.toString(16).toUpperCase() : ''))); let i = 1, n = 0;
    if (b && b[0] === 0x41) while (i < b.length) { const p = hx(b[i]), t = PID[p]; if (!t || i + t[5] >= b.length) break; usa(b.slice(i + 1, i + 1 + t[5]), p); i += 1 + t[5]; n++; }
    // Nada reconhecido: pode ser a resposta do pedido anterior chegando tarde. Uma pausa sem pedido realinha a conversa.
    if (n) ultimoBom = Date.now(); else await pausa(250);
    if (n >= l.length) { erroJunta = 0; erroCurto = 0; return n; }
    if (curto) { if (++erroCurto >= 3) { curto = false; log('Pedido curto falhou: voltando ao normal'); } return n; }
    if (++erroJunta < 3) return n;
    junta = false; log('O carro não aceita pedidos juntos: lendo um por um');
  }
  let n = 0; for (const p of l) { const d = dados(await cmd('01' + p), p); if (d && d.length >= PID[p][5]) { usa(d, p); n++; ultimoBom = Date.now(); } } return n;
}
// Um código da VW: confere o código, o tamanho e se o valor é possível.
function umDid(b, c) { if (!b || b[0] !== 0x62 || hx(b[1]) + hx(b[2]) !== c || b.length < 3 + DID[c][5]) return null; const v = DID[c][3](b.slice(3)); return cabe(DID[c], v) ? v : null; }
function poeDid(c, d) {
  const v = umDid([0x62, parseInt(c.slice(0, 2), 16), parseInt(c.slice(2), 16), ...d], c); if (v === null) return; const k = DID[c][0]; poe(k, v); falhouDid[c] = 0;
  if (/^k[nr]\d/.test(k)) { if (vivo['u' + k] !== undefined && vivo['u' + k] !== v) vivo.kn = true; vivo['u' + k] = v; if (k[1] === 'n') { vivo.knValor = v; vivo.knLidas++; } }
}
async function leVW(l) {
  l = l.filter(c => dids.includes(c)); if (!l.length) return;
  if (juntaVW && l.length > 1) {
    const b = bytes(await cmd('22' + l.join(''))); let i = 1, n = 0;
    if (b && b[0] === 0x62) while (i + 2 < b.length) { const c = hx(b[i]) + hx(b[i + 1]), t = DID[c]; if (!t || i + 2 + t[5] > b.length) break; poeDid(c, b.slice(i + 2, i + 2 + t[5])); i += 2 + t[5]; n++; }
    if (n === l.length) { erroVW = 0; return; } if (!n) await pausa(150);
    if (++erroVW >= 4) { juntaVW = false; log('Códigos VW: lendo um por um'); } return;
  }
  for (const c of l) { const b = bytes(await cmd('22' + c)); if (b && b[0] === 0x62 && hx(b[1]) + hx(b[2]) === c && b.length >= 3 + DID[c][5]) poeDid(c, b.slice(3, 3 + DID[c][5])); else if ((falhouDid[c] = (falhouDid[c] ?? 0) + 1) > 20) { dids = dids.filter(x => x !== c); guarda('dids', JSON.stringify({ v: 0, l: [] })); } }
}
// ===== Falhas de ignição por cilindro (serviço 06, contador do ciclo atual) =====
let mfAnt = {}, mfSes = [0, 0, 0, 0], mfIni = 0, mfTotal = lembra('mfTotal', [0, 0, 0, 0]);
async function leIgnicao(n) {
  const v = ignicao(await cmd('06A' + (n + 1), 5000), n); if (v === null) return 0;
  const d = v > mfAnt[n] ? v - mfAnt[n] : 0; mfAnt[n] = v; poe('mf' + n, v);
  if (d) { mfSes[n - 1] += d; mfTotal[n - 1] += d; guarda('mfTotal', JSON.stringify(mfTotal)); if (vg) vg.mf[n - 1] += d; }
  // Na puxada, a primeira leitura de cada cilindro só marca o ponto de partida. O resto falhou mesmo com o pé embaixo.
  if (px && ultForte) { if (pxLido[n]) pxPe[n - 1] += d; else pxLido[n] = true; }
  return d;
}
// ===== Amostras, puxadas e viagens =====
const COL = ['rpm', 'kmh', 'map', 'borb', 'carga', 'ponto', 'lamr', 'lamb', 'trilho', 'ecu', 'stft', 'pedal', 'cat', 'altap', 'baixad', 'baixap', 'bduty', 'kn1', 'kn2', 'kn3', 'kn4', 'mapp', 'altae', 'altaf', 'tinj', 'kr1', 'kr2', 'kr3', 'kr4', 'kv1', 'kv2', 'kv3', 'kv4', 'marcha', 'egt', 'came', 'camp'];
const red = v => v === undefined || v === null ? null : Math.round(v * 100) / 100;
let hist = [], cgIni = null, px = null, pxMf = null, pxPe = [0, 0, 0, 0], pxLido = {}, ultForte = false, vg = null, am = [];
function anota() {
  const ms = Date.now(), x = { ms }; for (const k of [...COL, 'ltft', 'agua']) { const v = fresco(k, DEVAGAR.includes(k) ? 60000 : 2500); if (v !== undefined) x[k] = v; }
  const f = forteEm(x); cgIni = f ? cgIni ?? ms : null; x.cg = f ? ms - cgIni : -1;
  hist.push(x); while (ms - hist[0].ms > 120000) hist.shift();
  if (cfg && manda) { am.push([ms, ...COL.map(k => red(x[k]))]); if (am.length >= 40 || ms - am[0][0] > 3000) fechaAm(); }
  return x;
}
async function puxada(x) {
  ultForte = forteEm(x);
  if (ultForte) { if (!px) { px = []; pxMf = [...mfSes]; pxPe = [0, 0, 0, 0]; pxLido = {}; } px.push(x); return; }
  // Uma troca de marcha derruba a pressão por um instante: só fecha depois de 1,2 s sem carga.
  if (!px || x.ms - px.at(-1).ms < 1200) return;
  const l = px; px = null; if (l.length < 6 || l.at(-1).ms - l[0].ms < 1500) return;
  // Conta desde o começo: a falha pode ter sido lida antes de a puxada fechar.
  for (const n of cils) await leIgnicao(n).catch(() => 0); const mf = mfSes.map((y, i) => y - pxMf[i]);
  const v = agora(), o = resumePuxada(l, { eta: v.eta ?? null, ar: v.ar ?? null, agua: v.agua ?? null, mf: cils.length ? mf : null });
  if (cils.length && cils.every(n => pxLido[n])) o.mfPe = [...pxPe];
  if (!vivo.kn) o.kn = null; const c = COL.filter(k => l.some(y => y[k] !== undefined));
  const passo = Math.ceil(l.length / 150); o.c = ['ms', ...c]; o.l = l.filter((_, i) => i % passo === 0).map(y => [y.ms - l[0].ms, ...c.map(k => red(y[k]))]); o.v = VERSAO;
  E.puxadas.push(o); E.puxadas.sort((a, b) => a.em - b.em); await cofre.poe('puxadas', o.em, o); junta1('puxada', o); if (vg) { vg.puxadas++; vg.pior = Math.max(vg.pior ?? -1, o.nivel); } muda();
}
const ultimaBoa = () => E.puxadas.filter(p => p.vale).at(-1) ?? null;
function viagem(x) {
  if (!(x.rpm > 400)) return; const v = agora();
  vg ??= { em: x.ms, km: 0, giro: 0, kmh: 0, map: 0, agua: 0, mf: [0, 0, 0, 0], puxadas: 0, eta: v.eta ?? null, ms: x.ms };
  const dt = x.ms - vg.ms; if (dt < 3000) vg.km += (x.kmh ?? 0) * dt / 36e5; vg.ms = vg.fim = x.ms;
  vg.giro = Math.max(vg.giro, x.rpm ?? 0); vg.kmh = Math.max(vg.kmh, x.kmh ?? 0); vg.map = Math.max(vg.map, x.map ?? 0); vg.agua = Math.max(vg.agua, v.agua ?? 0); vg.oleo = Math.max(vg.oleo ?? 0, v.oleo ?? 0) || null; vg.eta ??= v.eta ?? null; vg.baro = v.baro ?? vg.baro;
  if (x.cg >= 600) { if (x.trilho > 0) vg.trilho = Math.min(vg.trilho ?? 999, x.trilho); if (x.stft !== undefined) vg.corr = Math.max(vg.corr ?? -99, x.stft); }
  if (!vg.salvo || x.ms - vg.salvo > 15000) { vg.salvo = x.ms; salvaViagem(); }
}
const limpaViagem = o => { const { ms, salvo, ...r } = o; r.km = red(r.km); return r; };
function salvaViagem() { const o = limpaViagem(vg); E.viagens = [...E.viagens.filter(v => v.em !== o.em), o]; cofre.poe('viagens', o.em, o); }
function fechaViagem() { if (!vg) return; if (vg.fim - vg.em < 60000) { E.viagens = E.viagens.filter(v => v.em !== vg.em); cofre.tira('viagens', vg.em); } else { salvaViagem(); junta1('viagem_fim', limpaViagem(vg)); guarda('estudo', JSON.stringify(E.estudo)); junta1('estudo', { em: vg.em, o: Object.fromEntries(Object.entries(E.estudo).map(([c, e]) => [c, [e.n, e.min, e.max, ...parecido(e).slice(0, 3).map(([k, r]) => k + ':' + r.toFixed(2))]])) }); } vg = null; }

// ===== Laço =====
let parecerMs = 0, perigoAte = 0, caraSalva = '', salvoEm = 0;
function pensa(x) {
  const p = perigo(hist); if (p) { E.perigo = p; perigoAte = x.ms + 4000; } else if (x.ms > perigoAte) E.perigo = null;
  if (x.ms - parecerMs < 1000) { if (p) muda(); return; } parecerMs = x.ms;
  const v = agora(); if (vivo.piIni === null && [1, 2, 3, 4].every(n => v['pi' + n] !== undefined)) { vivo.piIni = [v.pi1, v.pi2, v.pi3, v.pi4]; vivo.ptIni = [v.pt1, v.pt2, v.pt3, v.pt4]; }
  E.parecer = analisa({ h: hist, v, ult: ultimaBoa(), cod: E.codigos, mod: E.modulos, vivo, mf: cils.length ? { ses: mfSes, total: mfTotal, min: (x.ms - mfIni) / 60000 } : null });
  E.parecerEm = x.ms; const cara = E.parecer.map(y => y.n + y.t).join(); if (cara !== caraSalva || x.ms - salvoEm > 5000) { caraSalva = cara; salvoEm = x.ms; guarda('parecer', JSON.stringify(E.parecer)); guarda('parecerEm', x.ms); }
  muda();
}
async function falhas() {
  const q = { em: Date.now() };
  for (const [c, resp, k] of [['03', '43', 'conf'], ['07', '47', 'pend'], ['0A', '4A', 'perm']]) { const r = await cmd(c, 6000); log(c + ' → ' + r.replace(/[\r\n]+/g, ' | ')); q[k] = codigosDe(r, resp); }
  E.codigos = q; guarda('codigos', JSON.stringify(q)); muda();
}
const G_TEMP = ['1282', '128A', '11BD'], CARGA = [['10E2', '10E3', '10E4'], ['10E5', '11DD', '10EB'], ['120E', '120F', '1210'], ['1211', '11D5', '128C']], G_PI = [['1722', '1725'], ['1723', '1724'], ['1715', '1718'], ['1716', '1717']], G_FC = [['171A', '171D'], ['171B', '171C']];
async function laco() {
  let i = 0, err = 0;
  while (on) {
    try {
      const quente = forteEm({ borb: val.borb, map: val.map });
      await le(RAPIDO); await le(quente ? MEDIO.filter(p => p !== '49') : MEDIO);
      if (quente) { // Com o pé embaixo só entram combustível, ignição e turbo.
        await leVW(['11D7', '11CE', '11A4']); if (i % 2) await leVW(['11C8', '2025', '1AB8']); await leVW(CARGA[i % 4]); await le(['0D', '11']); if (cils.length && forteEm({ borb: val.borb, map: val.map })) await leIgnicao(cils[i % cils.length]);
      } else {
        if (i % 2 === 0) await leVW(['11D7', '11CE', '11A4']); else await leVW(['11DD', '11C8', '2025', '1AB8']);
        if (i % 4 === 1) await leVW(CARGA[(i - 1) / 4 % 4]); if (i % 12 === 3) { await leVW(['13F2', '13F5', '13F3']); await leVW(['13F4', '14CB', '1219']); } if (i % 6 === 2) await leVW(['136E', '1373']); if (i % 12 === 9) await leVW(G_TEMP); if (i % 24 === 15) await leVW(['14B4']);
        if (i % 24 === 5) for (const g of G_PI) await leVW(g); if (i % 24 === 17) for (const g of G_FC) await leVW(g);
        if (cils.length && i % 3 === 1) await leIgnicao(cils[(i - 1) / 3 % cils.length]);
        if (i % 12 === 0) await le(LENTO); else if (i % 12 === 6) { await le(LENTO2); const m = (await cmd('ATRV')).match(/\d+\.\d+/); if (m) poe('bat', +m[0]); }
        if (querFalhas) { querFalhas = false; await falhas(); }
        if (querMod) { querMod = false; await leModulos(); }
        if (i % 2) await estuda(); await atende(); await mapeia();
      }
      // Relê os códigos quando a contagem do carro muda e, por garantia, de vez em quando.
      if (val.nf !== undefined && val.nf !== nfAnt) { if (nfAnt !== null) querFalhas = true; nfAnt = val.nf; }
      if (i && i % 400 === 0) querFalhas = true;
      i++; err = 0; if (!on) return;
      const x = anota(); somaMapa(x); viagem(x); await puxada(x); pensa(x);
    } catch (e) {
      if (!on) return; log('Erro: ' + e.message); await pausa(300);
      if (++err > 4) { on = false; try { dev.gatt.disconnect(); } catch { /* já caiu */ } return; }
    }
  }
}
// ===== Módulos e mapeamento: carro parado e motor desligado =====
const parado = () => fresco('kmh') === 0 && fresco('rpm') === 0;
const PRECISA = 'Pare o carro, desligue o motor e deixe só a ignição ligada.';
async function leModulos() {
  await le(['0C', '0D']); if (!parado()) return st(PRECISA, true);
  const o = [];
  try {
    for (const [tx, rx, nome] of MODULOS) {
      if (!on) return; E.lendo = `Lendo ${nome.toLowerCase()} (${o.length + 1} de ${MODULOS.length})`; muda(); let x = { nome, l: null, cru: '' };
      // Uma falha do leitor não é «sem códigos»: tenta até três vezes.
      for (let t = 0; t < 3 && !x.l; t++) try {
        for (const c of ['ATSH' + tx, 'ATCRA' + rx, 'ATFCSH' + tx, 'ATFCSD300000', 'ATFCSM1']) await cmd(c);
        const r = await cmd('19020D', 7000); x.l = leDtc(r); x.cru = x.l ? undefined : r.replace(/\s+/g, ' ').slice(0, 60); if (/NO DATA/.test(r) && t) break;
      } catch (e) { x.cru = e.message; await pausa(400); }
      if (x.l) for (const [k, c] of [['cod', '0600'], ['peca', 'F187'], ['soft', 'F189'], ['nome2', 'F197']]) { try { const b = bytes(await cmd('22' + c, 5000)); if (b && b[0] === 0x62) x[k] = k === 'cod' ? b.slice(3).map(hx).join('') : String.fromCharCode(...b.slice(3).filter(q => q > 31 && q < 127)).replace(/U+$/, '').trim(); } catch { /* segue */ } }
      o.push(x);
    }
  } finally { E.lendo = ''; if (on) for (const c of ['ATFCSM0', 'ATAR', 'ATSH7E0']) for (let t = 0; t < 3; t++) try { await cmd(c); break; } catch { await pausa(300); } }
  E.modulos = { em: Date.now(), o }; guarda('modulos', JSON.stringify(E.modulos)); junta1('modulos', E.modulos); st('Módulos lidos');
}
const VOLTA = ['ATFCSM0', 'ATH0', 'ATAR', 'ATST32', 'ATSH7E0'];
async function volta() { if (on) { for (const c of VOLTA) await cmd(c).catch(() => {}); st('Ao vivo'); } }
const par = tx => tx >= 0x7E0 ? tx + 8 : tx + 0x6A, h3 = n => n.toString(16).toUpperCase().padStart(3, '0');
async function mira(tx) { for (const c of ['ATSH' + h3(tx), 'ATCRA' + h3(par(tx)), 'ATFCSH' + h3(tx), 'ATFCSD300000', 'ATFCSM1']) await cmd(c); }
async function ident(l) { const x = {}; for (const c of l) { try { const b = bytes(await cmd('22' + c, 5000)); x[c] = b && b[0] === 0x62 ? (/^F1/.test(c) ? String.fromCharCode(...b.slice(3).filter(q => q > 31 && q < 127)).replace(/U+$/, '').trim() : b.slice(3).map(hx).join('')) : null; } catch (e) { x[c] = null; } } return x; }
// Lê códigos de um módulo pelo endereço dele. Só leitura, com o carro parado.
async function leDe(c) { const [m, ...l] = c.slice(1).split(' '); try { await mira(parseInt(m, 16)); const x = await ident(l); x.falhas = leDtc(await cmd('19020D', 7000).catch(() => '')); return x; } finally { await volta(); } }
// Descobre quais módulos existem: chama todos de uma vez e anota quem responde. Se quase ninguém responder, tenta um por um.
async function busca() {
  const o = { cru: '', achou: {} }, fim = Date.now() + 60000; let l = [];
  try {
    st('Procurando os módulos'); for (const c of ['ATFCSM0', 'ATH1', 'ATCF700', 'ATCM700', 'ATST64', 'ATSH700']) await cmd(c);
    o.cru = (await cmd('3E00', 7000)).replace(/\s+/g, ' ').slice(0, 600);
    l = [...new Set([...o.cru.matchAll(/(?:^| )(7[0-9A-F]{2})027E/g)].map(m => parseInt(m[1], 16) - 0x6A))].filter(n => n >= 0x700 && n < 0x796);
    await cmd('ATH0'); await cmd('ATAR'); await cmd('ATST19');
    if (l.length < 4) { l = []; o.varreu = true; for (let n = 0x700; n < 0x796 && on && Date.now() < fim; n++) { try { await cmd('ATSH' + h3(n)); await cmd('ATCRA' + h3(par(n))); const b = await cmd('3E00', 2000); if (/7E00|7F3E/.test(b.replace(/\s/g, ''))) l.push(n); } catch { /* segue */ } o.ate = h3(n); } }
    await cmd('ATST32');
    for (const n of l) { if (!on) break; try { await mira(n); o.achou[h3(n)] = await ident(['F197', 'F187', '0600']); } catch (e) { o.achou[h3(n)] = e.message; } }
  } finally { await volta(); }
  return o;
}
const FAIXAS = [[0x1000, 0x17FF], [0x1A00, 0x1AFF], [0x2000, 0x20FF], [0x2900, 0x29FF], [0x3900, 0x39FF]];
const FILA = (() => { const v = new Set([...MAPA, '111A', '11BF', '121E', '406B', '4E4B']); for (const [a, b] of FAIXAS) for (let i = a; i <= b; i++) v.add(i.toString(16).toUpperCase().padStart(4, '0')); return [...v]; })();
// A ordem da lista não muda: a posição guardada pela versão 14 continua valendo.
const gm = lembra('mapPos', null); let mapPos = Array.isArray(gm) && gm[0] === 14 ? gm[1] : 0, mapO = {}, mapN = 0;
async function cru22(c) { const r = await cmd('22' + c), b = bytes(r); return b && b[0] === 0x62 && hx(b[1]) + hx(b[2]) === c ? b.slice(3).map(hx).join('') : null; }
function fechaParte() { if (!mapN) return; junta1('mapa', { ate: mapPos, de: mapPos - mapN, n: FILA.length, rpm: 0, o: mapO }); mapO = {}; mapN = 0; guarda('mapPos', JSON.stringify([14, mapPos])); }
async function mapeia() {
  if (mapPos >= FILA.length) { E.mapa = 'Completo'; return; } E.mapa = Math.floor(mapPos / FILA.length * 100) + '%';
  if (!parado()) return fechaParte();
  for (let q = 0; q < 8 && mapPos < FILA.length && on; q++) { const c = FILA[mapPos]; let v = null; try { v = await cru22(c); } catch { if (!on) return; } mapPos++; mapN++; if (v !== null) mapO[c] = v; }
  if (Object.keys(mapO).length >= 100 || mapN >= 300 || mapPos >= FILA.length) fechaParte();
}
// Identificação do programa do motor e uma prova: o módulo mostra a própria memória? Só leitura, na sessão comum, sem pedir senha.
async function programa() {
  const o = {}, pede = async c => { try { o[c] = (await cmd(c, 7000)).replace(/\s+/g, ' ').slice(0, 400); } catch (e) { o[c] = e.message; } };
  for (const c of ['0904', '0906', '22F187', '22F189', '22F191', '22F197', '22F19E', '22F1A2', '22F1AA', '220405', '220407', '220408', '22F15B', '22F1DF', '23148002000010', '2314A002000010']) { if (!on) break; await pede(c); }
  return o;
}
// Pedidos do Claude: ele manda códigos de leitura, a página pergunta ao carro e devolve. Nada além de leitura passa.
let pedido = null, pedPos = 0, pedUlt = 0;
async function atende() {
  if (!pedido) return;
  if (pedido.c === 'MODULOS') { if (!parado()) return; const id = pedido.id; pedido = null; await leModulos(); return junta1('resp', { id, o: { modulos: 'lido' } }); }
  if (pedido.c === 'PROGRAMA') { if (!parado()) return; const id = pedido.id; pedido = null; return junta1('resp', { id, o: await programa() }); }
  if (pedido.c === 'BUSCA' || pedido.c[0] === '@') { if (!parado()) return; const p = pedido; pedido = null; let o; try { o = p.c === 'BUSCA' ? await busca() : await leDe(p.c); } catch (e) { o = { erro: e.message }; } return junta1('resp', { id: p.id, o }); }
  const l = pedido.c.split(' '), o = pedido.o ??= {};
  for (let q = 0; q < 4 && pedPos < l.length && on; q++, pedPos++) { try { o[l[pedPos]] = (await cru22(l[pedPos])) ?? '-'; } catch (e) { o[l[pedPos]] = e.message; } }
  if (pedPos >= l.length) { junta1('resp', { id: pedido.id, em: Date.now(), rpm: val.rpm, kmh: val.kmh, trilho: val.trilho, o }); pedido = null; pedPos = 0; }
}
// ===== Códigos em estudo: responderam no mapeamento, mas o nome falta ou não foi provado =====
// Lê poucos por vez, com o pé leve, e mede com o que cada um anda junto. É assim que um código ganha nome.
const ESTUDAR = ['1219', '1216', '1210', '159F', '11F0', '11DC', '10EC', '1139', '1474', '14F9', '121C', '16EC', '16ED', '16EE', '1717', '103F', '107A', '105C', '1145', '1199', '1270', '1295', '10D3', '10D6', '115C', '11C2', '11CA', '11E6', '11F1', '120B', '120D', '126F', '12A0', '12A1', '12A2', '12A4', '12B7', '12B8', '12C0', '12D0', '1307', '1317', '1428', '12E2', '12EC', '150C', '150D', '1578', '161E', '1708', '1709', '16AE', '16AF', '16B0', '16B1', '16B3'], REFS = ['rpm', 'map', 'kmh', 'altap', 'baixap', 'agua', 'ponto', 'lamb'];
let estPos = 0, estMudo = {};
function somaEstudo(c, b, x) {
  const n = Math.min(2, b.length), v = n === 2 ? W(b) : A(b), s = v > 32767 ? v - 65536 : v, e = E.estudo[c] ??= { n: 0, min: s, max: s, r: {} };
  e.n++; e.min = Math.min(e.min, s); e.max = Math.max(e.max, s);
  for (const k of REFS) { const y = x[k]; if (y === undefined) continue; const q = e.r[k] ??= [0, 0, 0, 0, 0, 0]; q[0]++; const dx = s - q[1], dy = y - q[2]; q[1] += dx / q[0]; q[2] += dy / q[0]; q[3] += dx * (s - q[1]); q[4] += dy * (y - q[2]); q[5] += dx * (y - q[2]); }
}
// Com quem o código anda junto: de −1 a 1. Só fala a partir de 40 leituras.
const parecido = e => Object.entries(e.r).filter(([, q]) => q[0] >= 40 && q[3] > 0 && q[4] > 0).map(([k, q]) => [k, q[5] / Math.sqrt(q[3] * q[4])]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
async function estuda() {
  const l = ESTUDAR.filter(c => !(estMudo[c] >= 3)); if (!l.length || !(fresco('rpm') > 400)) return; const c = l[estPos++ % l.length], h = await cru22(c); if (h === null) { estMudo[c] = (estMudo[c] ?? 0) + 1; return; }
  somaEstudo(c, h.match(/../g).map(x => parseInt(x, 16)), agora()); if (estPos % 60 === 0) guarda('estudo', JSON.stringify(E.estudo));
}
// ===== Ligar, cair, voltar =====
function limpa() { on = false; E.ligado = false; E.lendo = ''; E.perigo = null; fechaAm(); if (wait) { clearTimeout(wait.t); wait.no(Error('Conexão caiu')); wait = null; } for (const k in val) { delete val[k]; delete visto[k]; } hist = []; px = null; cgIni = null; guarda('parecer', JSON.stringify(E.parecer)); guarda('parecerEm', E.parecerEm); }
async function tenta() {
  if (E.ocupado) return; E.ocupado = true; muda();
  try { await liga(); } catch (e) { closing = true; limpa(); log('Falha: ' + e.message); try { dev.gatt.disconnect(); } catch { /* já caiu */ } st(e.message, true); }
  E.ocupado = false; muda();
}
async function caiu() {
  const ativo = on || E.ligado; limpa(); log('Leitor desconectou'); if (closing || E.ocupado || voltando || !ativo) return muda();
  voltando = E.voltando = true;
  for (let n = 0; n < 6 && voltando; n++) { st('A conexão caiu. Voltando…'); await pausa(1500 + n * 1000); if (!voltando) break; await tenta(); if (E.ligado) { voltando = E.voltando = closing = false; return muda(); } }
  const parou = !voltando; voltando = E.voltando = false; st(parou ? 'Parado' : 'A conexão caiu. Toque em Conectar.', !parou);
}
async function conecta() {
  if (voltando) { voltando = E.voltando = false; return st('Parado'); }
  if (E.ligado) { closing = true; fechaViagem(); limpa(); try { dev.gatt.disconnect(); } catch { /* já caiu */ } return st('Parado'); }
  if (!navigator.bluetooth) return st('Este navegador não tem Bluetooth. Abra no Bluefy.', true);
  try { const d = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERV }); if (d !== dev) d.addEventListener('gattserverdisconnected', caiu); dev = d; log('Leitor: ' + (d.name || 'sem nome')); }
  catch (e) { log('Escolha: ' + e.message); return st('Nenhum leitor escolhido', true); }
  closing = false; tenta();
}
// ===== Envio. O endereço e a chave chegam pelo link pessoal (#…), nunca pelo código. =====
let cfg = null, manda = true, pediuHist = false, enviando = false, okEm = 0, fila = [], seq = 0;
function leCfg() {
  const h = location.hash.slice(1), t = h || guarda('cfg'); if (!t) return;
  try {
    const c = JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/')));
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.u) || !c.k || !c.c) throw 0;
    cfg = c; manda = h ? true : guarda('manda') !== '0';
    if (h && guarda('cfg', t)) { guarda('manda', '1'); history.replaceState(null, '', location.pathname + location.search); }
  } catch { if (h) st('Link de envio inválido', true); }
}
// Tudo o que não pode se perder entra na fila e só sai quando o servidor confirma. A fila sobrevive a fechar a página.
function junta1(tipo, dado) { if (!cfg || !manda) return; const id = Date.now() * 1000 + seq++ % 1000, x = { id, tipo, dado, erros: 0 }; fila.push(x); cofre.poe('fila', id, x); if (fila.length > 12000) { const v = fila.filter(y => y.tipo === 'am').slice(0, 500).map(y => y.id); fila = fila.filter(y => !v.includes(y.id)); cofre.tira('fila', v); } }
function fechaAm() { if (!am.length) return; const us = COL.map((_, i) => i).filter(i => am.some(x => x[i + 1] !== null)), t0 = am[0][0]; junta1('am', { c: us.map(i => COL[i]), t0, l: am.map(x => [x[0] - t0, ...us.map(i => x[i + 1])]) }); am = []; }
let laudoEm = 0;
function montaEnvio() {
  const d = {}, leva = []; let tam = 6000;
  if (on) {
    const v = agora(); for (const k in v) d[k] = red(v[k]);
    if (E.codigos) d.falhas = { conf: E.codigos.conf, pend: E.codigos.pend, perm: E.codigos.perm }; if (vg) d.viagem = limpaViagem(vg); d.dids = dids.join(' ');
    // O parecer curto vai sempre; o completo, com a prova, a cada 10 segundos.
    if (E.parecer.length) { d.parecer = E.parecer.map(({ s, n, t }) => ({ s, n, t })); d.frase = E.perigo?.t ?? manchete(E.parecer).t; if (Date.now() - laudoEm > 10000) { laudoEm = Date.now(); d.laudo = E.parecer.map(({ s, n, t, prova, cert, acao, falta }) => ({ s, n, t, prova, cert, acao, falta })); } }
  }
  for (const x of fila) {
    const n = JSON.stringify(x.dado).length; if (tam + n > 36000 && leva.length) continue;
    if (x.tipo === 'am' && d.am) { if (d.am.c.join() !== x.dado.c.join() || d.am.l.length > 200) continue; d.am.l.push(...x.dado.l.map(y => [y[0] + x.dado.t0 - d.am.t0, ...y.slice(1)])); }
    else if (x.tipo in d) continue; else d[x.tipo] = x.tipo === 'am' ? { ...x.dado, l: [...x.dado.l] } : x.dado;
    leva.push(x); tam += n; if (leva.length > 60) break;
  }
  if (!on && leva.length) d.atrasado = 1;
  return { d, leva };
}
// Só o servidor novo (v: 2) sabe devolver o histórico. No antigo a página nem pergunta.
async function pedeHistorico() {
  try {
    const r = await fetch(cfg.u + '/rest/v1/rpc/carro_envia', { method: 'POST', headers: { apikey: cfg.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ chave: cfg.c, dados: { historico: 1 } }) }), h = r.ok ? (await r.json()).h : null; if (!h) return;
    for (const [s, l] of [['puxadas', h.puxadas], ['viagens', h.viagens]]) for (const o of l ?? []) if (o?.em && !E[s].some(y => y.em === o.em) && (s === 'viagens' ? Array.isArray(o.mf) : Array.isArray(o.l) && Array.isArray(o.c))) { E[s].push(o); cofre.poe(s, o.em, o); }
    E.puxadas.sort((a, b) => a.em - b.em); muda();
  } catch { pediuHist = false; }
}
async function envia() {
  if (!cfg || !manda || enviando || (!on && !fila.length)) return;
  const { d, leva } = montaEnvio(); if (!Object.keys(d).length) return; enviando = true;
  const ab = new AbortController(), t = setTimeout(() => ab.abort(), 6000), tira = l => { const s = new Set(l.map(x => x.id)); fila = fila.filter(x => !s.has(x.id)); if (s.size) cofre.tira('fila', [...s]); };
  try {
    const r = await fetch(cfg.u + '/rest/v1/rpc/carro_envia', { method: 'POST', signal: ab.signal, headers: { apikey: cfg.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ chave: cfg.c, dados: d }) });
    if (r.status === 400 || r.status === 413) { for (const x of leva) x.erros++; const f = leva.filter(x => x.erros > 3); if (f.length) { log('Envio recusado: ' + f.map(x => x.tipo).join(', ')); tira(f); } }
    if (!r.ok) throw Error(r.status === 401 || r.status === 403 ? 'chave recusada' : 'servidor ' + r.status);
    const j = await r.json().catch(() => null), p = j?.p; tira(leva); if (j?.v >= 2 && !pediuHist) { pediuHist = true; setTimeout(pedeHistorico, 1500); }
    if (p && !pedido && p.id > pedUlt && /^(MODULOS|BUSCA|PROGRAMA|@7[0-9A-F]{2}( [0-9A-F]{4}){1,20}|[0-9A-F]{4}( [0-9A-F]{4}){0,39})$/.test(p.c)) { pedido = { id: p.id, c: p.c }; pedPos = 0; pedUlt = p.id; }
    okEm = Date.now(); E.envio = 'Enviando';
  } catch (e) { if (!/429/.test(e.message) && Date.now() - okEm > 8000) E.envio = 'Sem internet: guardando no celular'; if (/chave/.test(e.message)) E.envio = 'Link pessoal recusado'; }
  clearTimeout(t); enviando = false; E.fila = fila.length;
}
setInterval(envia, 1200);
addEventListener('hashchange', leCfg); addEventListener('pagehide', fechaAm); leCfg();
cofre.pronto.then(async () => { E.puxadas = [...await cofre.tudo('puxadas'), ...E.puxadas].sort((a, b) => a.em - b.em); E.viagens = [...await cofre.tudo('viagens'), ...E.viagens]; const f = await cofre.tudo('fila'), s = new Set(fila.map(x => x.id)); fila = [...f.filter(x => !s.has(x.id)), ...fila].sort((a, b) => a.id - b.id); muda(); });
