'use strict';
const $ = id => document.getElementById(id);
const u16 = h => `0000${h}-0000-1000-8000-00805f9b34fb`;
// Serviços usados por leitores ELM327 BLE. O leitor não segue padrão: tentamos cada um.
const SERV = [u16('18f0'), 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', u16('fff0'), u16('ffe0'), u16('ffe5'), '49535343-fe7d-4ae5-8fa9-9fafd205e455'];

const A = (d, i = 0) => d[i], W = d => d[0] * 256 + d[1];
const PID = {
  '0C': ['rpm', 'Rotação', 'rpm', d => W(d) / 4, 0, 2],
  '0B': ['map', 'Pressão no coletor', 'kPa', d => A(d), 0, 1],
  '0D': ['kmh', 'Velocidade', 'km/h', d => A(d), 0, 1],
  '05': ['agua', 'Água do motor', '°C', d => A(d) - 40, 0, 1],
  '42': ['ecu', 'Tensão no módulo', 'V', d => W(d) / 1000, 1, 2],
  '0F': ['ar', 'Ar na admissão', '°C', d => A(d) - 40, 0, 1],
  '5C': ['oleo', 'Óleo do motor', '°C', d => A(d) - 40, 0, 1],
  '04': ['carga', 'Carga do motor', '%', d => A(d) / 2.55, 0, 1],
  '11': ['borb', 'Borboleta', '%', d => A(d) / 2.55, 0, 1],
  '0E': ['ponto', 'Avanço de ignição', '°', d => A(d) / 2 - 64, 1, 1],
  '44': ['lamb', 'Lambda pedido', 'λ', d => W(d) / 32768, 2, 2],
  '06': ['stft', 'Correção curta', '%', d => A(d) / 1.28 - 100, 1, 1],
  '07': ['ltft', 'Correção longa', '%', d => A(d) / 1.28 - 100, 1, 1],
  '52': ['eta', 'Etanol no tanque', '%', d => A(d) / 2.55, 0, 1],
  '33': ['baro', 'Pressão do ar', 'kPa', d => A(d), 0, 1],
};
const FAST = ['0C', '0B', '0D'];
// Trava: só comandos de leitura e de configuração do próprio leitor saem daqui.
const PODE = /^(ATZ|ATI|ATE0|ATL0|ATS0|ATH0|ATAT1|ATSP0|ATDPN|ATRV|ATSH7E0|01[0-9A-F]{2}|03)$/;

let dev, wr, buf = '', wait = null, on = false, closing = false, sup = new Set(), lines = [], tries = 0, faults = false;
const val = {};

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
// Bytes depois do eco "41 XX", ou null quando o carro não tem o dado.
function dados(r, pid) {
  for (const l of r.split(/[\r\n]+/)) {
    const h = l.replace(/\s/g, '').toUpperCase(), i = h.indexOf('41' + pid);
    if (i === 0 && /^[0-9A-F]+$/.test(h)) return h.slice(4).match(/../g)?.map(x => parseInt(x, 16)) ?? null;
  }
  return null;
}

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
  for (const b of ['00', '20', '40']) {
    if (b !== '00' && !sup.has(b)) break;
    const d = dados(await cmd('01' + b), b); if (!d) break;
    for (let i = 0; i < 32; i++) if (d[i >> 3] >> (7 - i % 8) & 1) sup.add((parseInt(b, 16) + i + 1).toString(16).toUpperCase().padStart(2, '0'));
  }
  log('Dados que o carro oferece: ' + [...sup].join(' '));
  monta(); tries = 0; on = true; st('Ao vivo', 'ok'); $('fa').disabled = false;
  try { await navigator.wakeLock?.request('screen'); } catch { /* opcional */ }
  laco();
}

function monta() {
  const c = Object.keys(PID).filter(p => sup.has(p) && p !== '0C' && p !== '33').map(p => PID[p]);
  if (sup.has('0B') && sup.has('33')) c.unshift(['turbo', 'Pressão do turbo', 'bar']);
  c.splice(3, 0, ['bat', 'Tensão no leitor', 'V']);
  $('g').replaceChildren(...c.map(([k, n, u]) => { const d = document.createElement('div'), s = document.createElement('small'), b = document.createElement('b'), e = document.createElement('em'); s.textContent = n; b.textContent = '–'; b.id = 'v_' + k; e.textContent = u; d.append(s, b, e); return d; }));
}
const mostra = (k, v, c = 0) => { val[k] = v; const e = $('v_' + k); if (e) e.textContent = v.toFixed(c).replace('.', ','); };

async function le(p) {
  const d = dados(await cmd('01' + p), p), [k, , , f, c, n] = PID[p];
  if (!d || d.length < n) return;
  const v = f(d); mostra(k, v, c);
  if (k === 'rpm') { $('rpm').textContent = Math.round(v); $('rb').style.transform = `scaleX(${Math.min(1, v / 7000)})`; }
  if (k === 'map' && val.baro) mostra('turbo', (v - val.baro) / 100, 2);
  if (k === 'agua') $('v_agua')?.parentNode.classList.toggle('hot', v >= 110);
}
async function falhas() {
  const r = await cmd('03', 6000);
  log('03 → ' + r.replace(/[\r\n]+/g, ' | '));
  if (/NO DATA/.test(r)) { codigos = null; return $('dtc').textContent = 'O carro não informou falhas do motor.'; };
  // CAN: junta os quadros ("0:43…", "1:…"); a contagem vem logo depois do 43.
  const ls = r.split(/[\r\n]+/).map(l => l.replace(/\s/g, '').toUpperCase());
  const h = ls.some(l => /^\d:/.test(l)) ? ls.filter(l => /^[0-9A-F]:/.test(l)).map(l => l.slice(2)).join('') : ls.find(l => l.startsWith('43')) || '';
  if (!h.startsWith('43')) return $('dtc').textContent = 'Não entendi a resposta de falhas. Copie o diagnóstico.';
  const n = parseInt(h.slice(2, 4), 16), c = [];
  for (let i = 0; i < n; i++) { const x = h.slice(4 + i * 4, 8 + i * 4); if (x.length < 4) break; const a = parseInt(x[0], 16); c.push('PCBU'[a >> 2] + (a & 3) + x.slice(1)); }
  codigos = c; $('dtc').textContent = n ? `Falhas do motor (${n}): ${c.join(', ')}` : 'Nenhuma falha confirmada no motor.';
}
async function laco() {
  const fast = FAST.filter(p => sup.has(p)), slow = Object.keys(PID).filter(p => sup.has(p) && !FAST.includes(p)).concat('RV');
  if (sup.has('33')) slow.unshift('33');
  let i = 0, err = 0;
  while (on) {
    try {
      if (faults) { faults = false; await falhas(); $('fa').disabled = false; }
      for (const p of fast) await le(p);
      const p = slow[i++ % slow.length];
      if (p === 'RV') { const m = (await cmd('ATRV')).match(/\d+\.\d+/); if (m) mostra('bat', +m[0], 1); } else await le(p);
      err = 0;
    } catch (e) {
      if (!on) return;
      log('Erro: ' + e.message); await pausa(300);
      if (++err > 4) { on = false; try { dev.gatt.disconnect(); } catch { /* já caiu */ } return; }
    }
  }
}

function limpa() { on = false; $('fa').disabled = true; if (wait) { clearTimeout(wait.t); wait.no(Error('Conexão caiu')); wait = null; } $('rpm').textContent = '–'; $('rb').style.transform = 'scaleX(0)'; document.querySelectorAll('#g b').forEach(b => b.textContent = '–'); for (const k in val) delete val[k]; codigos = null; }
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
  const d = {}; for (const k in val) d[k] = Math.round(val[k] * 100) / 100;
  if (codigos) d.falhas = codigos;
  const ab = new AbortController(), t = setTimeout(() => ab.abort(), 5000);
  try {
    const r = await fetch(cfg.u + '/rest/v1/rpc/carro_envia', { method: 'POST', signal: ab.signal, headers: { apikey: cfg.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ chave: cfg.c, dados: d }) });
    if (!r.ok) throw Error('servidor ' + r.status);
    okEm = Date.now(); if (manda) pinta('Enviando ao vivo');
  } catch (e) { if (manda) pinta(Date.now() - okEm > 8000 ? 'Sem envio: ' + (e.name === 'AbortError' ? 'internet lenta' : e.message) : undefined); }
  clearTimeout(t); enviando = false;
}, 2000);
addEventListener('hashchange', leCfg); leCfg();
$('fa').onclick = () => { faults = true; $('fa').disabled = true; $('dtc').textContent = 'Lendo falhas…'; };
$('cp').onclick = async () => { const t = lines.join('\n'); $('log').textContent = t; try { await navigator.clipboard.writeText(t); $('cp').textContent = 'Copiado'; } catch { document.querySelector('details').open = true; $('cp').textContent = 'Copie o texto abaixo'; } setTimeout(() => $('cp').textContent = 'Copiar diagnóstico', 2500); };
if (!navigator.bluetooth) st('Este navegador não tem Bluetooth. Abra esta página no Bluefy.', 'er');
