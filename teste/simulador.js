// Carro de mentira: responde como o leitor ELM327, a partir de amostras gravadas. Roda dentro da página (addInitScript).
// op: { linhas: [{ms, rpm, ...}], fixo: {}, mod: {tx: hex}, cod: {'03':'43010444'}, estraga: 0..1, mudo: [ini, fim] em ms desde o início }
module.exports = function instala(op) {
  const W = n => { n = Math.max(0, Math.min(65535, Math.round(n))); return n.toString(16).toUpperCase().padStart(4, '0'); }, B = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).toUpperCase().padStart(2, '0');
  const L = op.linhas, C01 = { '0C': x => W(x.rpm * 4), '0B': x => B(x.map), '0D': x => B(x.kmh), '0E': x => B((x.ponto + 64) * 2), '11': x => B(x.borb * 2.55), '04': x => B(x.carga * 2.55), '34': x => W(x.lamr * 32768) + '8000', '44': x => W(x.lamb * 32768), '23': x => W(x.trilho * 10), '42': x => W(x.ecu * 1000), '06': x => B((x.stft + 100) * 1.28), '07': x => B((x.ltft + 100) * 1.28), '05': x => B(x.agua + 40), '0F': x => B(x.ar + 40), '46': x => B(x.fora + 40), '49': x => B(x.pedal * 2.55), '52': x => B(x.eta * 2.55), '33': x => B(x.baro), '01': x => B(x.nf ?? 0) + '000000', '3C': x => W((x.cat + 40) * 10), '43': x => W(x.cabs * 2.55) };
  const F = { '11D7': ['altap', x => W(x.altap * 200)], '11CE': ['baixap', x => W(x.baixap * 1000)], '11A4': ['bduty', x => W(x.bduty * 655.35)], '11C8': ['baixad', x => W(x.baixad * 1000)], '13F4': ['kn4', x => B((x.kn4 + 48) / .375) + '72'], '11DD': ['mapp', x => W(x.mapp * 128)], '1219': ['c1219', x => W(x.c1219)], '1282': ['egt', x => W((x.egt + 193.93) * 50)], '128A': ['tcomb', x => B((x.tcomb + 48) / .75)], '1722': ['pi1', x => W(x.pi1)], '1723': ['pi3', x => W(x.pi3)], '1724': ['pi4', x => W(x.pi4)], '1725': ['pi2', x => W(x.pi2)], '171A': ['fc1', x => W(x.fc1 * 8192)], '171D': ['fc2', x => W(x.fc2 * 8192)], '171B': ['fc3', x => W(x.fc3 * 8192)], '171C': ['fc4', x => W(x.fc4 * 8192)], '136E': ['came', x => W(x.came * 125 + 65536 & 65535)], '1373': ['camp', x => W(x.camp * 125 + 65536 & 65535)], '10E2': ['kr1', x => B(x.kr1 / .75 & 255)], '10E3': ['kr2', x => B(x.kr2 / .75 & 255)], '10E4': ['kr3', x => B(x.kr3 / .75 & 255)], '10E5': ['kr4', x => B(x.kr4 / .75 & 255)], '1219': ['c1219', x => W(x.c1219)], '10EB': ['altaf', x => W(x.altaf * 10)], '128C': ['tinj', x => '0000' + W(x.tinj * 2500)], '120E': ['kv1', x => W(x.kv1)], '120F': ['kv3', x => W(x.kv3)], '1210': ['kv4', x => W(x.kv4)], '1211': ['kv2', x => W(x.kv2)], '1717': ['pt4', x => W(x.pt4)], '11BD': ['oleo', x => W((x.oleo + 273.1) * 10)] };
  let i = 0, tx = '7E0'; const pedidos = window.__cmds = [], t0 = Date.now(), log = window.__sim = { estragadas: 0, cmds: pedidos };
  const x = () => { const t = Date.now(); while (i + 1 < L.length && L[i + 1].ms <= t) i++; return { ...op.fixo, ...L[i] }; };
  const quadro = h => { if (h.length <= 14) return h; const n = h.length / 2; let o = n.toString(16).toUpperCase().padStart(3, '0') + '\r0:' + h.slice(0, 12), p = 12, k = 1; while (p < h.length) { o += '\r' + (k++ % 16).toString(16).toUpperCase() + ':' + h.slice(p, p + 14).padEnd(14, '5'); p += 14; } return o; };
  const sup = Object.keys(C01).map(p => parseInt(p, 16));
  function responde(c) {
    if (c.startsWith('AT')) { if (c.startsWith('ATSH')) tx = c.slice(4); return c === 'ATI' || c === 'ATZ' ? 'ELM327 v2.3' : c === 'ATDPN' ? 'A6' : c === 'ATRV' ? '13.4V' : 'OK'; }
    if (c === '19020D') return op.mod?.[tx] ? quadro(op.mod[tx]) : 'NO DATA';
    if (tx !== '7E0') return 'NO DATA';
    if (/^01(00|20|40|60|80)$/.test(c)) { const b = parseInt(c.slice(2), 16); let v = 0n; for (let k = 1; k <= 32; k++) if (sup.includes(b + k) || k === 32 && b < 64) v |= 1n << BigInt(32 - k); return '41' + c.slice(2) + v.toString(16).toUpperCase().padStart(8, '0'); }
    if (/^0[37A]$/.test(c)) return op.cod?.[c] ?? { '03': '4300', '07': '4700', '0A': '4A00' }[c];
    const s = x();
    if (c.startsWith('06A')) { const n = +c[3] - 1; return `013\r0:46${c.slice(2)}0B240001\r1:0000FFFF${c.slice(2)}0C24\r2:${W(s['mf' + n] ?? 0)}0000FFFF55`; }
    if (c.startsWith('01')) { let l = c.slice(2); if (l.length % 2) l = l.slice(0, -1); let h = '41'; for (const p of l.match(/../g)) h += p + C01[p](s); return quadro(h); }
    if (c.startsWith('22')) { let h = '62'; for (const p of c.slice(2).match(/.{4}/g)) { const f = F[p]; if (op.extra?.[p]) h += p + op.extra[p]; else if (f && s[f[0]] !== undefined && s[f[0]] !== null) h += p + f[1](s); } return h === '62' ? '7F2278\r7F2231' : quadro(h); }
    return '?';
  }
  const ouve = []; let conta = 0, caido = false;
  const solta = async (c) => {
    if (caido) return; if (op.falhaUma === c && !log.falhou) { log.falhou = true; return; } const dt = Date.now() - t0; if (op.mudo && dt > op.mudo[0] && dt < op.mudo[1]) return;
    let r = responde(c) + '\r\r>'; const e = op.estraga && ++conta > 60 && Math.random() < op.estraga ? conta % 4 : -1; if (e >= 0) log.estragadas++;
    if (e === 0) r = r.replace(/[0-9A-F]{3}/, 'Z#'); if (e === 1) r = r.slice(0, r.length >> 1) + '>'; if (e === 2) r = 'BUFFER FULL\r>'; 
    await new Promise(k => setTimeout(k, e === 3 ? 3300 : 28));
    for (let p = 0; p < r.length; p += 20) { const v = new DataView(new TextEncoder().encode(r.slice(p, p + 20)).buffer); ouve.forEach(f => f({ target: { value: v } })); }
  };
  const ch = { uuid: '0000fff1', properties: { notify: true, writeWithoutResponse: true }, addEventListener: (_, f) => ouve.push(f), removeEventListener: (_, f) => ouve.splice(ouve.indexOf(f), 1), async startNotifications() {}, async stopNotifications() {}, async writeValueWithoutResponse(b) { const c = new TextDecoder().decode(b).trim(); pedidos.push(c); solta(c); } };
  const dv = new EventTarget(); dv.name = 'IOS-Vlink'; dv.gatt = { async connect() { caido = false; return { async getPrimaryService(u) { if (!u.includes('fff0')) throw Error('não'); return { uuid: u, getCharacteristics: async () => [ch] }; } }; }, disconnect() { if (!caido) { caido = true; dv.dispatchEvent(new Event('gattserverdisconnected')); } } };
  window.__derruba = () => dv.gatt.disconnect();
  Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dv }, configurable: true });
};
