'use strict';
const VERSAO = 8;
const $ = id => document.getElementById(id);
const u16 = h => `0000${h}-0000-1000-8000-00805f9b34fb`;
// Serviços usados por leitores ELM327 BLE. O leitor não segue padrão: tentamos cada um.
const SERV = [u16('18f0'), 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', u16('fff0'), u16('ffe0'), u16('ffe5'), '49535343-fe7d-4ae5-8fa9-9fafd205e455'];

const A = (d, i = 0) => d[i], W = (d, i = 0) => d[i] * 256 + d[i + 1], S = d => W(d) > 32767 ? W(d) - 65536 : W(d);
// código: [chave, nome, unidade, conta, casas, bytes]
const PID = {
  '0C': ['rpm', 'Rotação', 'rpm', d => W(d) / 4, 0, 2],
  '0B': ['map', 'Pressão no coletor', 'kPa', d => A(d), 0, 1],
  '0D': ['kmh', 'Velocidade', 'km/h', d => A(d), 0, 1],
  '0E': ['ponto', 'Avanço de ignição', '°', d => A(d) / 2 - 64, 1, 1],
  '11': ['borb', 'Borboleta', '%', d => A(d) / 2.55, 0, 1],
  '04': ['carga', 'Carga do motor', '%', d => A(d) / 2.55, 0, 1],
  '34': ['lamr', 'Lambda real', 'λ', d => W(d) / 32768, 2, 4],
  '24': ['lamr', 'Lambda real', 'λ', d => W(d) / 32768, 2, 4],
  '44': ['lamb', 'Lambda pedido', 'λ', d => W(d) / 32768, 2, 2],
  '23': ['trilho', 'Pressão da injeção', 'bar', d => W(d) / 10, 0, 2],
  '59': ['trilho', 'Pressão da injeção', 'bar', d => W(d) / 10, 0, 2],
  '0A': ['baixa', 'Bomba de baixa', 'bar', d => A(d) * 3 / 100, 1, 1],
  '42': ['ecu', 'Tensão no módulo', 'V', d => W(d) / 1000, 1, 2],
  '06': ['stft', 'Correção curta', '%', d => A(d) / 1.28 - 100, 1, 1],
  '07': ['ltft', 'Correção longa', '%', d => A(d) / 1.28 - 100, 1, 1],
  '05': ['agua', 'Água do motor', '°C', d => A(d) - 40, 0, 1],
  '0F': ['ar', 'Ar na admissão', '°C', d => A(d) - 40, 0, 1],
  '01': ['nf', 'Códigos no motor', '', d => A(d) & 127, 0, 4],
  '46': ['fora', 'Ar de fora', '°C', d => A(d) - 40, 0, 1],
  '3C': ['cat', 'Catalisador', '°C', d => W(d) / 10 - 40, 0, 2],
  '49': ['pedal', 'Acelerador', '%', d => A(d) / 2.55, 0, 1],
  '43': ['cabs', 'Carga absoluta', '%', d => W(d) / 2.55, 0, 2],
  '5C': ['oleo', 'Óleo do motor', '°C', d => A(d) - 40, 0, 1],
  '52': ['eta', 'Etanol no tanque', '%', d => A(d) / 2.55, 0, 1],
  '33': ['baro', 'Pressão do ar', 'kPa', d => A(d), 0, 1],
};
// Leitura própria da VW (serviço 22, só leitura). Códigos vistos em outros motores do grupo:
// a página testa cada um neste carro e marca "a confirmar" enquanto não bater com o dado padrão.
const DID = {
  '200A': ['ret1', 'Retardo cil. 1', '°', d => S(d) / 100, 1, 2],
  '200B': ['ret2', 'Retardo cil. 2', '°', d => S(d) / 100, 1, 2],
  '200C': ['ret3', 'Retardo cil. 3', '°', d => S(d) / 100, 1, 2],
  '200D': ['ret4', 'Retardo cil. 4', '°', d => S(d) / 100, 1, 2],
  '202A': ['pturbo', 'Turbo medido (abs.)', 'kPa', d => W(d) / 10, 0, 2],
  '2029': ['palvo', 'Turbo pedido (abs.)', 'kPa', d => W(d) / 10, 0, 2],
  '2004': ['ponto1', 'Avanço cil. 1', '°', d => S(d) / 100, 1, 2],
};
const RAPIDO = ['0C', '0B', '0D', '0E', '11', '04'], MEDIO = ['34', '24', '44', '23', '59', '42', '06', '49'];
const LENTO = ['05', '0F', '46', '07', '52', '33'], LENTO2 = ['01', '3C', '43', '5C', '0A'];
const IDENT = ['F187', 'F189', 'F19E', 'F197']; // peça, versão e nome do módulo do motor
// Trava: só comandos de leitura e de configuração do próprio leitor saem daqui.
const PODE = /^(ATZ|ATI|ATE0|ATL0|ATS0|ATH0|ATAT1|ATSP0|ATDPN|ATRV|ATSH7E0|01([0-9A-F]{2}){1,6}[1-9A-F]?|22F1(87|89|9E|97)|22(20(0[ABCD4]|2A|29)){1,3}|06A[0-5]|03|07|0A)$/;
const SIGNIF = { P0300: 'falha de ignição em vários cilindros', P0301: 'falha de ignição no cilindro 1', P0302: 'falha de ignição no cilindro 2', P0303: 'falha de ignição no cilindro 3', P0304: 'falha de ignição no cilindro 4', P0087: 'pressão de combustível baixa', P0088: 'pressão de combustível alta', P0171: 'mistura pobre', P0172: 'mistura rica', P0234: 'pressão do turbo acima do pedido', P0299: 'pressão do turbo abaixo do pedido', P0420: 'catalisador com baixa eficiência' };

let dev, wr, buf = '', wait = null, on = false, closing = false, sup = new Set(), lines = [], tries = 0, faults = false, junta = true, erroJunta = 0, dids = [], certo = false, info = null, som, cils = [], mfAnt = {}, mfs = [], mfEm = 0, novo = '', novoEm = 0, nfAnt = null, curto = false, erroCurto = 0;
const val = {}; let am = [];

const log = s => { lines.push(new Date().toLocaleTimeString('pt-BR') + ' ' + s); if (lines.length > 400) lines.splice(0, 100); if (!on || lines.length % 20 === 0) $('log').textContent = lines.slice(-120).join('\n'); };
const st = (t, c = '') => { $('st').textContent = t; $('st').className = c; };
const pausa = ms => new Promise(r => setTimeout(r, ms));

function onData(e) {
  buf += new TextDecoder().decode(e.target.value).replace(/\0/g, '');
  const i = buf.indexOf('>');
  if (i < 0) return;
  const r = buf.slice(0, i); buf = buf.slice(i + 1);
  if (wait) { const w = wait; wait = null; clearTimeout(w.t); w.ok(r); }
}
async function put(bytes) {
  if (wr.properties.write && wr.writeValueWithResponse) return wr.writeValueWithResponse(bytes);
  if (wr.properties.writeWithoutResponse && wr.writeValueWithoutResponse) return wr.writeValueWithoutResponse(bytes);
  return wr.writeValue(bytes);
}
async function cmd(c, ms = 3000) {
  if (!PODE.test(c)) throw Error('Comando bloqueado: ' + c);
  if (wait) throw Error('Leitor ocupado');
  buf = '';
  const p = new Promise((ok, no) => { wait = { ok, no, t: setTimeout(() => { wait = null; no(Error('Sem resposta a ' + c)); }, ms) }; });
  p.catch(() => {});
  try { await put(new TextEncoder().encode(c + '\r')); }
  catch (e) { if (wait) { clearTimeout(wait.t); wait = null; } throw e; }
  const r = (await p).replace(/SEARCHING\.*/g, '').trim();
  if (!on) log(c + ' → ' + r.replace(/[\r\n]+/g, ' | '));
  return r;
}
// Junta a resposta em bytes, com uma linha ou com vários quadros ("00E", "0:…", "1:…").
function bytes(r) {
  const ls = r.split(/[\r\n]+/).map(l => l.replace(/\s/g, '').toUpperCase()).filter(Boolean);
  let h;
  if (ls.some(l => /^[0-9A-F]:/.test(l))) {
    h = ls.filter(l => /^[0-9A-F]:/.test(l)).map(l => l.slice(2)).join('');
    const n = ls.find(l => /^[0-9A-F]{3}$/.test(l)); if (n) { if (h.length < parseInt(n, 16) * 2) return null; h = h.slice(0, parseInt(n, 16) * 2); }
  } else h = ls.find(l => /^(41|46|62)[0-9A-F]+$/.test(l)) ?? '';
  return /^([0-9A-F]{2})+$/.test(h) ? h.match(/../g).map(x => parseInt(x, 16)) : null;
}
const dados = (r, pid) => { const b = bytes(r); return b && b[0] === 0x41 && b[1] === parseInt(pid, 16) ? b.slice(2) : null; };
// Cada teste vem em 9 bytes: monitor, teste, unidade, valor(2), mínimo(2), máximo(2). 0C = ciclo atual.
function ignicao(r, n) {
  const b = bytes(r); if (!b || b[0] !== 0x46) return null;
  for (let i = 1; i + 9 <= b.length; i += 9) if (b[i] === 0xA1 + n && b[i + 1] === 0x0C) return W(b, i + 3);
  return null;
}
async function leIgnicao(n) {
  const v = ignicao(await cmd('06A' + (n + 1), 5000), n); if (v === null) return;
  // Uma falha solta em carga leve é comum. Apita com carga, ou com 4 ou mais em 30 s.
  if (v > mfAnt[n]) {
    const ag = Date.now(); mfs = mfs.filter(x => ag - x[0] < 30000); mfs.push([ag, v - mfAnt[n]]);
    if (val.map > 100 || mfs.reduce((a, x) => a + x[1], 0) >= 4) mfEm = ag;
  }
  mfAnt[n] = v; mostra('mf' + n, v);
}
const hx = n => n.toString(16).toUpperCase().padStart(2, '0');

async function canal(srv) {
  const list = [];
  for (const u of SERV) { try { list.push(await srv.getPrimaryService(u)); } catch { /* este leitor não tem */ } }
  log('Serviços: ' + (list.map(s => s.uuid).join(', ') || 'nenhum conhecido'));
  for (const s of list) {
    const cs = await s.getCharacteristics();
    log(s.uuid.slice(0, 8) + ': ' + cs.map(c => c.uuid.slice(0, 8) + (c.properties.notify || c.properties.indicate ? 'N' : '') + (c.properties.write || c.properties.writeWithoutResponse ? 'W' : '')).join(' '));
    const ns = cs.filter(c => c.properties.notify || c.properties.indicate);
    const ws = cs.filter(c => c.properties.write || c.properties.writeWithoutResponse);
    for (const n of ns) for (const w of ws) {
      try {
        n.addEventListener('characteristicvaluechanged', onData);
        await n.startNotifications(); wr = w;
        const r = await cmd('ATI', 2500);
        if (/ELM|\d/.test(r)) { log('Canal ' + n.uuid.slice(0, 8) + ' / ' + w.uuid.slice(0, 8)); return; }
        throw Error('resposta estranha');
      } catch (e) { log('Canal recusado: ' + e.message); n.removeEventListener('characteristicvaluechanged', onData); try { await n.stopNotifications(); } catch { /* segue */ } }
    }
  }
  throw Error('Conectei, mas não achei o canal de dados deste leitor. Copie o diagnóstico e me mande.');
}

async function liga() {
  st('Conectando ao leitor…');
  await canal(await dev.gatt.connect());
  st('Falando com o carro…');
  await cmd('ATZ', 6000).catch(() => {}); await pausa(300);
  for (const c of ['ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATAT1', 'ATSP0']) await cmd(c);
  const r = await cmd('0100', 12000);
  if (!dados(r, '00')) throw Error(/UNABLE|NO DATA|ERROR/.test(r) ? 'O leitor respondeu, mas o carro não. Ligue a ignição e tente de novo.' : 'Resposta inesperada do carro: ' + r.slice(0, 60));
  // Em CAN de 11 bits, pergunta só ao módulo do motor.
  if (/6$/.test(await cmd('ATDPN'))) { await cmd('ATSH7E0'); if (!dados(await cmd('0100', 5000), '00')) throw Error('O módulo do motor não respondeu.'); }
  sup = new Set();
  for (const b of ['00', '20', '40', '60', '80']) {
    if (b !== '00' && !sup.has(b)) break;
    const d = dados(await cmd('01' + b), b); if (!d) break;
    for (let i = 0; i < 32; i++) if (d[i >> 3] >> (7 - i % 8) & 1) sup.add((parseInt(b, 16) + i + 1).toString(16).toUpperCase().padStart(2, '0'));
  }
  log('Dados que o carro oferece: ' + [...sup].join(' '));
  // Escolhe um sensor quando há dois códigos para o mesmo dado, e testa os códigos da VW.
  if (sup.has('34')) sup.delete('24'); if (sup.has('23')) sup.delete('59');
  dids = []; const cru = {};
  for (const c in DID) { try { const r = await cmd('22' + c), b = bytes(r); cru[c] = r.replace(/\s+/g, ' ').slice(0, 40); if (b && b[0] === 0x62 && hx(b[1]) + hx(b[2]) === c && b.length === 5) { dids.push(c); val[DID[c][0]] = DID[c][3](b.slice(3)); } } catch (e) { cru[c] = e.message; } }
  for (const c of IDENT) { try { cru[c] = (await cmd('22' + c)).replace(/\s+/g, ' ').slice(0, 160); } catch (e) { cru[c] = e.message; } }
  // Serviço 06: contagem de falhas de ignição por cilindro (A2 a A5 = cilindros 1 a 4).
  cils = []; mfAnt = {};
  for (const n of [1, 2, 3, 4]) { const c = '06A' + (n + 1); try { const r = await cmd(c, 5000); cru[c] = r.replace(/\s+/g, ' ').slice(0, 160); const v = ignicao(r, n); if (v !== null) { cils.push(n); mfAnt[n] = v; val['mf' + n] = v; } } catch (e) { cru[c] = e.message; } }
  nfAnt = null; faults = true;
  let vel = null; try { vel = await calibra(); } catch (e) { vel = e.message; }
  const pt = dados(await cmd('010E'), '0E'); certo = dids.includes('2004') && !!pt && Math.abs(PID['0E'][3](pt) - val.ponto1) < 8;
  info = { versao: VERSAO, vel, sup: [...sup].join(' '), vw: cru, certo }; junta = true; erroJunta = 0; am = [];
  monta(); tries = 0; on = true; st('Ao vivo', 'ok'); $('fa').disabled = false;
  try { await navigator.wakeLock?.request('screen'); } catch { /* opcional */ }
  laco();
}

function monta() {
  const ped = cils.map(n => ['mf' + n, 'Falha de ignição cil. ' + n, 'x']);
  const p = (o, l) => l.filter(c => o === DID ? dids.includes(c) : sup.has(c)).forEach(c => ped.push(o[c]));
  if (sup.has('0B') && sup.has('33')) ped.push(['turbo', 'Pressão do turbo', 'bar']);
  p(PID, ['34', '24', '44', '23', '59', '0A', '0E']); p(DID, ['200A', '200B', '200C', '200D', '202A', '2029']);
  ped.push(['bat', 'Tensão no leitor', 'V']); p(PID, ['42', '05', '0F', '46', '3C', '5C', '0D', '49', '11', '0B', '04', '43', '06', '07', '52']);
  $('g').replaceChildren(...ped.map(([k, n, u]) => { const d = document.createElement('div'), s = document.createElement('small'), b = document.createElement('b'), e = document.createElement('em'); s.textContent = n + (!certo && /^(ret|pturbo|palvo)/.test(k) ? ' (a confirmar)' : ''); b.textContent = '–'; b.id = 'v_' + k; e.textContent = u; d.append(s, b, e); return d; }));
}
const mostra = (k, v, c = 0) => { val[k] = v; const e = $('v_' + k); if (e) e.textContent = v.toFixed(c).replace('.', ',').replace(/^-(0(,0+)?)$/, '$1'); };
function usa(d, tab, cod) {
  const [k, , , f, c] = tab[cod], v = f(d); mostra(k, v, c);
  if (k === 'rpm') { $('rpm').textContent = Math.round(v); $('rb').style.transform = `scaleX(${Math.min(1, v / 7000)})`; }
  if (k === 'map' && val.baro) mostra('turbo', (v - val.baro) / 100, 2);
}
// Quantos quadros a resposta ocupa. Dizer isso ao leitor evita que ele fique esperando mais dados.
const quadros = l => { const n = 1 + l.reduce((s, p) => s + 1 + PID[p][5], 0); return n <= 7 ? 1 : 1 + Math.ceil((n - 6) / 7); };
const completo = (r, l) => { const b = bytes(r); let i = 1; if (!b || b[0] !== 0x41) return false; for (const p of l) { if (hx(b[i] ?? 0) !== p) return false; i += 1 + PID[p][5]; } return b.length >= i; };
// Mede os dois jeitos neste carro e só usa o curto se vier completo e for mais rápido.
async function calibra() {
  const l = RAPIDO.filter(p => sup.has(p)), base = '01' + l.join(''), n = quadros(l); curto = false; erroCurto = 0;
  if (l.length < 2 || n > 15) return null;
  const mede = async c => { let ok = 0; const t = performance.now(); for (let i = 0; i < 5; i++) if (completo(await cmd(c), l)) ok++; return [ok, Math.round((performance.now() - t) / 5)]; };
  const a = await mede(base), b = await mede(base + n.toString(16).toUpperCase());
  curto = b[0] === 5 && b[1] < a[1] * .95;
  return { normal: a, curto: b, usa: curto };
}
// Lê vários dados num pedido só; se o carro não aceitar, volta a pedir um por um.
async function le(l) {
  l = l.filter(p => sup.has(p)); if (!l.length) return;
  if (junta && l.length > 1) {
    const q = quadros(l), b = bytes(await cmd('01' + l.join('') + (curto && q < 16 ? q.toString(16).toUpperCase() : ''))); let i = 1, n = 0;
    if (b && b[0] === 0x41) while (i < b.length) { const p = hx(b[i]), t = PID[p]; if (!t || i + t[5] >= b.length) break; usa(b.slice(i + 1, i + 1 + t[5]), PID, p); i += 1 + t[5]; n++; }
    if (n >= l.length) { erroJunta = 0; return; }
    if (curto) { if (++erroCurto >= 3) { curto = false; log('Pedido curto falhou: voltando ao normal'); } return; }
    if (++erroJunta < 3) return;
    junta = false; info.junta = false; log('O carro não aceita pedidos juntos: lendo um por um');
  }
  for (const p of l) { const d = dados(await cmd('01' + p), p); if (d && d.length >= PID[p][5]) usa(d, PID, p); }
}
async function leVW(l) {
  l = l.filter(c => dids.includes(c)); if (!l.length) return;
  if (junta) {
    const b = bytes(await cmd('22' + l.join('')));
    if (b && b[0] === 0x62 && b.length === 1 + 4 * l.length) { for (let i = 1; i < b.length; i += 4) { const c = hx(b[i]) + hx(b[i + 1]); if (l.includes(c)) usa(b.slice(i + 2, i + 4), DID, c); } return; }
  }
  for (const c of l) { const b = bytes(await cmd('22' + c)); if (b && b[0] === 0x62 && b.length === 5) usa(b.slice(3), DID, c); }
}
// Avisos na hora. Limites conservadores nossos, não do preparador.
const conta = {}; let mudo = 0;
function vigia() {
  const forte = val.borb > 60 && val.map > 140, r = [];
  if (val.agua >= 110) r.push('Água a ' + Math.round(val.agua) + ' °C');
  if (forte && val.lamr > (val.lamb ?? 1) + .08) r.push('Mistura pobre na carga');
  if (forte && certo && Math.min(val.ret1 ?? 0, val.ret2 ?? 0, val.ret3 ?? 0, val.ret4 ?? 0) <= -6) r.push('Retardo alto por detonação');
  if (forte && val.trilho < 120) r.push('Combustível: pressão de injeção baixa');
  if (forte && (val.stft ?? 0) + (val.ltft ?? 0) > 18) r.push('Correção de combustível alta');
  if (Date.now() - mfEm < 5000) r.push('Ignição falhando no motor');
  if (Date.now() - novoEm < 8000) r.push('Código novo: ' + novo);
  for (const k of ['Água', 'Mistura', 'Retardo', 'Combustível:', 'Correção', 'Ignição', 'Código']) conta[k] = r.some(x => x.startsWith(k)) ? (conta[k] ?? 0) + 1 : 0;
  const v = r.filter(x => conta[x.split(' ')[0]] >= 3);
  $('v_agua')?.parentNode.classList.toggle('hot', val.agua >= 110);
  if (v.length) { val.aviso = 1; $('av').textContent = v.join(' · ') + '. Alivie o pé.'; $('av').hidden = false; if (Date.now() > mudo) { mudo = Date.now() + 4000; bipe(); } } else { delete val.aviso; $('av').hidden = Date.now() > mudo + 4000; }
}
// Teste de puxada: a página mede sozinha, compara com a puxada de 27/12 e fala o resultado.
// Referência de 27/12 (~96% de etanol): injeção caiu a 165 bar e a correção travou em +25%.
let px = null, puxada = null, voz = true;
const meio = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
function medePuxada(ag, x) {
  const forte = x.borb > 60 && x.map > 140;
  if (forte) { px ??= { ini: ag, am: [] }; px.fim = ag; px.am.push([ag, x.rpm, x.map, x.ponto, x.trilho, x.stft, x.lamr, x.lamb]); return null; }
  // Uma troca de marcha derruba a pressão por um instante: só fecha depois de 1,2 s sem carga.
  if (!px || ag - px.fim < 1200) return null;
  const l = px.am, dur = (px.fim - px.ini) / 1000; px = null;
  if (dur < 1.5 || l.length < 6) return null;
  const col = (i, f = l) => f.map(a => a[i]).filter(Number.isFinite), alta = l.filter(a => a[1] >= 4000);
  const c = col(5), t = col(4), o = { em: ag, dur, giro: Math.max(...col(1)), turbo: Math.max(...col(2)), trilho: t.length ? Math.min(...t) : null, corr: c.length ? Math.max(...c) : null, ponto: meio(col(3, alta)) };
  o.vale = o.giro >= 4500 && alta.length >= 5 && t.length > 0 && c.length > 0;
  o.res = !o.vale ? (o.giro >= 4500 && alta.length >= 5 ? 'sem' : 'curta') : o.trilho >= 200 && o.corr < 15 ? 'boa' : o.trilho < 180 || o.corr >= 24 ? 'ruim' : 'media';
  return o;
}
function frase(o) {
  if (o.res === 'curta') return 'Puxada curta. Precisa passar de 4500 giros para comparar.';
  if (o.res === 'sem') return 'Não recebi a pressão da injeção nessa puxada.';
  const n = `Injeção mínima ${Math.round(o.trilho)} bar. Correção máxima ${Math.round(o.corr)} por cento.` + (o.ponto === null ? '' : ` Ponto ${Math.round(o.ponto)} graus.`);
  return { boa: 'Puxada boa. O combustível segurou. ', media: 'Melhor que dia 27, mas ainda no limite. ', ruim: 'Faltou combustível, como no dia 27. Não repita. ' }[o.res] + n;
}
function fala(t) { try { if (!voz || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* sem voz: fica na tela */ } }
function fechaPuxada(o) {
  if (!o) return; const t = frase(o); o.txt = t; puxada = o;
  $('px').textContent = t; $('px').className = o.res; $('px').hidden = false; if (o.res !== 'curta' || o.giro >= 3800) fala(t);
}
function bipe() { try { for (let i = 0; i < 3; i++) { const o = som.createOscillator(), g = som.createGain(); o.frequency.value = 1100; g.gain.value = .5; o.connect(g).connect(som.destination); o.start(som.currentTime + i * .25); o.stop(som.currentTime + i * .25 + .15); } } catch { /* sem som */ } }
const COL = ['rpm', 'kmh', 'map', 'borb', 'carga', 'ponto', 'lamr', 'lamb', 'trilho', 'ecu', 'stft', 'pedal', 'cat', 'ret1', 'ret2', 'ret3', 'ret4', 'pturbo', 'palvo'];
const red = v => v === undefined ? null : Math.round(v * 100) / 100;
function codigosDe(r, resp) {
  if (/NO DATA/.test(r)) return [];
  const ls = r.split(/[\r\n]+/).map(l => l.replace(/\s/g, '').toUpperCase());
  const h = ls.some(l => /^\d:/.test(l)) ? ls.filter(l => /^[0-9A-F]:/.test(l)).map(l => l.slice(2)).join('') : ls.find(l => l.startsWith(resp)) || '';
  if (!h.startsWith(resp)) return null;
  const n = parseInt(h.slice(2, 4), 16), c = [];
  for (let i = 0; i < n; i++) { const x = h.slice(4 + i * 4, 8 + i * 4); if (x.length < 4) break; const a = parseInt(x[0], 16); c.push('PCBU'[a >> 2] + (a & 3) + x.slice(1)); }
  return c;
}
async function falhas() {
  const q = {};
  for (const [c, resp, k] of [['03', '43', 'conf'], ['07', '47', 'pend'], ['0A', '4A', 'perm']]) { const r = await cmd(c, 6000); log(c + ' → ' + r.replace(/[\r\n]+/g, ' | ')); q[k] = codigosDe(r, resp); }
  const antes = codigos && [...(codigos.conf ?? []), ...(codigos.pend ?? [])], n = [...(q.conf ?? []), ...(q.pend ?? [])].filter(c => antes && !antes.includes(c));
  if (n.length) { novo = n.join(', '); novoEm = Date.now(); }
  codigos = q;
  const t = (nome, l) => l === null ? nome + ': o carro não informou' : l.length ? nome + ': ' + l.map(c => c + (SIGNIF[c] ? ` (${SIGNIF[c]})` : '')).join(', ') : '';
  $('dtc').textContent = [t('Confirmados', q.conf), t('Pendentes', q.pend), t('Permanentes', q.perm)].filter(Boolean).join(' · ') || 'Nenhum código no motor: confirmado, pendente ou permanente.';
}
async function laco() {
  let i = 0, err = 0;
  while (on) {
    try {
      if (faults) { faults = false; await falhas(); $('fa').disabled = false; }
      await le(RAPIDO);
      await le(MEDIO);
      await leVW(['200A', '200B', '200C']); await leVW(['200D', '202A', '2029']);
      if (cils.length && i % 3 === 1) await leIgnicao(cils[(i - 1) / 3 % cils.length]);
      if (i % 12 === 0) await le(LENTO); else if (i % 12 === 6) { await le(LENTO2); const m = (await cmd('ATRV')).match(/\d+\.\d+/); if (m) mostra('bat', +m[0], 1); }
      // Relê os códigos quando a contagem do carro muda e, por garantia, a cada minuto.
      if (val.nf !== undefined && val.nf !== nfAnt) { if (nfAnt !== null) faults = true; nfAnt = val.nf; }
      if (i && i % 300 === 0) faults = true;
      i++; err = 0;
      if (!on) return;
      vigia(); fechaPuxada(medePuxada(Date.now(), val));
      if (cfg && manda) { am.push([Date.now(), ...COL.map(k => red(val[k]))]); if (am.length > 400) am.splice(0, 100); }
    } catch (e) {
      if (!on) return;
      log('Erro: ' + e.message); await pausa(300);
      if (++err > 4) { on = false; try { dev.gatt.disconnect(); } catch { /* já caiu */ } return; }
    }
  }
}

function limpa() { on = false; $('fa').disabled = true; if (wait) { clearTimeout(wait.t); wait.no(Error('Conexão caiu')); wait = null; } $('rpm').textContent = '–'; $('rb').style.transform = 'scaleX(0)'; document.querySelectorAll('#g b').forEach(b => b.textContent = '–'); for (const k in val) delete val[k]; codigos = null; px = null; mfEm = novoEm = 0; $('av').hidden = true; }
let ocupado = false;
async function tenta() {
  if (ocupado) return; ocupado = true;
  $('go').disabled = true;
  try { await liga(); $('go').textContent = 'Parar'; }
  catch (e) { closing = true; limpa(); log('Falha: ' + e.message); st(e.message, 'er'); try { dev.gatt.disconnect(); } catch { /* já caiu */ } $('go').textContent = 'Conectar'; }
  $('go').disabled = false; ocupado = false;
}
async function caiu() {
  const ativo = on || $('go').textContent === 'Parar'; limpa(); log('Leitor desconectou');
  if (closing || ocupado || !ativo) return;
  if (tries++ < 3) { st('A conexão caiu. Tentando de novo…'); await pausa(1500); if (!closing) tenta(); }
  else { $('go').textContent = 'Conectar'; st('A conexão caiu. Toque em Conectar.', 'er'); }
}
$('go').onclick = async () => {
  if ($('go').textContent === 'Parar') { closing = true; limpa(); try { dev.gatt.disconnect(); } catch { /* já caiu */ } $('go').textContent = 'Conectar'; return st('Parado'); }
  if (!navigator.bluetooth) return st('Este navegador não tem Bluetooth. Abra esta página no Bluefy.', 'er');
  try { som ??= new (window.AudioContext || window.webkitAudioContext)(); som.resume(); } catch { /* sem som */ }
  fala('Voz ligada.');
  try {
    const d = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERV });
    if (d !== dev) d.addEventListener('gattserverdisconnected', caiu);
    dev = d; log('Leitor: ' + (d.name || 'sem nome'));
  } catch (e) { log('Escolha: ' + e.message); return st('Nenhum leitor escolhido', 'er'); }
  closing = false; tries = 0; tenta();
};
// Envio opcional. O endereço e a chave chegam pelo link pessoal (#…), nunca pelo código.
let cfg = null, manda = true, enviando = false, okEm = 0, codigos = null;
function guarda(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return true; } catch { return null; } }
function leCfg() {
  const h = location.hash.slice(1); let t = h || guarda('cfg');
  if (!t) return;
  try {
    const c = JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/')));
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.u) || !c.k || !c.c) throw 0;
    cfg = c; if (h) manda = true; else manda = guarda('manda') !== '0';
    if (h && guarda('cfg', t)) { guarda('manda', '1'); history.replaceState(null, '', location.pathname + location.search); }
    pinta();
  } catch { if (h) st('Link de envio inválido', 'er'); }
}
function pinta(t) { $('envio').hidden = !cfg; $('en').textContent = manda ? 'Parar envio' : 'Enviar ao Claude'; $('es').textContent = t ?? (manda ? 'Envio ligado' : 'Envio desligado'); }
$('en').onclick = () => { manda = !manda; guarda('manda', manda ? '1' : '0'); pinta(); };
setInterval(async () => {
  if (!cfg || !manda || !on || enviando || !Object.keys(val).length) return;
  enviando = true;
  const d = {}; for (const k in val) d[k] = red(val[k]);
  if (codigos) d.falhas = codigos;
  if (puxada) d.puxada = puxada;
  // As amostras só saem da fila quando o servidor confirma: sem sinal, esperam (até ~1 min).
  const lote = am.slice(0, 150), ini = info;
  if (lote.length) { const us = COL.map((_, i) => i).filter(i => lote.some(x => x[i + 1] !== null)); d.am = { c: us.map(i => COL[i]), t0: lote[0][0], l: lote.map(x => [x[0] - lote[0][0], ...us.map(i => x[i + 1])]) }; }
  if (ini) d.info = ini;
  const ab = new AbortController(), t = setTimeout(() => ab.abort(), 5000);
  try {
    const r = await fetch(cfg.u + '/rest/v1/rpc/carro_envia', { method: 'POST', signal: ab.signal, headers: { apikey: cfg.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ chave: cfg.c, dados: d }) });
    if (!r.ok) throw Error('servidor ' + r.status);
    am = am.filter(x => !lote.includes(x)); if (puxada === d.puxada) puxada = null; if (info === ini) info = null;
    okEm = Date.now(); if (manda) pinta('Enviando ao vivo');
  } catch (e) { if (manda) pinta(Date.now() - okEm > 8000 ? 'Sem envio: ' + (e.name === 'AbortError' ? 'internet lenta' : e.message) : undefined); }
  clearTimeout(t); enviando = false;
}, 1200);
addEventListener('hashchange', leCfg); leCfg();
$('fa').onclick = () => { faults = true; $('fa').disabled = true; $('dtc').textContent = 'Lendo falhas…'; };
$('cp').onclick = async () => { const t = lines.join('\n'); $('log').textContent = t; try { await navigator.clipboard.writeText(t); $('cp').textContent = 'Copiado'; } catch { document.querySelector('details').open = true; $('cp').textContent = 'Copie o texto abaixo'; } setTimeout(() => $('cp').textContent = 'Copiar diagnóstico', 2500); };
if (!navigator.bluetooth) st('Este navegador não tem Bluetooth. Abra esta página no Bluefy.', 'er');
$('ver').textContent = 'Versão ' + VERSAO;
