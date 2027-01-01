'use strict';
const VERSAO = 14.1;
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
  '3C': ['cat', 'Escape (cálculo do módulo)', '°C', d => W(d) / 10 - 40, 0, 2],
  '49': ['pedal', 'Acelerador', '%', d => A(d) / 2.55, 0, 1],
  '43': ['cabs', 'Carga absoluta', '%', d => W(d) / 2.55, 0, 2],
  '5C': ['oleo', 'Óleo do motor', '°C', d => A(d) - 40, 0, 1],
  '52': ['eta', 'Etanol no tanque', '%', d => A(d) / 2.55, 0, 1],
  '33': ['baro', 'Pressão do ar', 'kPa', d => A(d), 0, 1],
};
// Leitura própria da VW (serviço 22, só leitura). Fonte: base aberta OBDb, Jetta 2019 e 2020.
// A página pergunta cada um a este carro e só usa o que responder com valor possível.
// código: [chave, nome, unidade, conta, casas, bytes, mínimo, máximo]
const DID = {
  '11D7': ['altap', 'Alta: pressão pedida', 'bar', d => W(d) / 200, 0, 2, 20, 400],
  '293B': ['altap', 'Alta: pressão pedida', 'bar', d => W(d) / 10, 0, 2, 20, 400],
  '11C8': ['baixad', 'Baixa: pressão medida', 'bar', d => W(d) / 1000, 1, 2, .3, 15],
  '2025': ['baixad', 'Baixa: pressão medida', 'bar', d => W(d) / 1000, 1, 2, .3, 15],
  '1AB8': ['baixad', 'Baixa: pressão medida', 'bar', d => S(d) / 1000, 1, 2, .3, 15],
  '11CE': ['baixap', 'Baixa: pressão pedida', 'bar', d => W(d) / 1000, 1, 2, 1, 15],
  '2932': ['baixap', 'Baixa: pressão pedida', 'bar', d => W(d) / 1000, 1, 2, 1, 15],
  '11A4': ['bduty', 'Baixa: comando da bomba', '%', d => W(d) / 655.35, 0, 2, 0, 100],
  '2028': ['bduty', 'Baixa: comando da bomba', '%', d => W(d) / 100, 0, 2, 0, 100],
  '13F2': ['kn1', 'Detonação cil. 1', '°', d => A(d) * .375 - 48, 1, 1, -20, 5],
  '13F5': ['kn2', 'Detonação cil. 2', '°', d => A(d) * .375 - 48, 1, 1, -20, 5],
  '13F3': ['kn3', 'Detonação cil. 3', '°', d => A(d) * .375 - 48, 1, 1, -20, 5],
  '13F4': ['kn4', 'Detonação cil. 4', '°', d => A(d) * .375 - 48, 1, 1, -20, 5],
  '11DD': ['mapp', 'Coletor: pressão pedida', 'kPa', d => W(d) / 128, 0, 2, 10, 400],
  '1219': ['wg', 'Comando do turbo', '%', d => W(d) * .0234384, 0, 2, 0, 100],
  '1282': ['egt', 'Escape na saída do motor', '°C', d => W(d) / 50 - 193.93, 0, 2, -40, 1110],
  '128A': ['tcomb', 'Combustível', '°C', d => A(d) * .75 - 48, 0, 1, -40, 140],
  '1722': ['pi1', 'Pré-ignição cil. 1', 'x', d => W(d), 0, 2, 0, 60000],
  '1725': ['pi2', 'Pré-ignição cil. 2', 'x', d => W(d), 0, 2, 0, 60000],
  '1723': ['pi3', 'Pré-ignição cil. 3', 'x', d => W(d), 0, 2, 0, 60000],
  '1724': ['pi4', 'Pré-ignição cil. 4', 'x', d => W(d), 0, 2, 0, 60000],
  '171A': ['fc1', 'Mistura cil. 1', '×', d => W(d) / 8192, 2, 2, .5, 1.5],
  '171D': ['fc2', 'Mistura cil. 2', '×', d => W(d) / 8192, 2, 2, .5, 1.5],
  '171B': ['fc3', 'Mistura cil. 3', '×', d => W(d) / 8192, 2, 2, .5, 1.5],
  '171C': ['fc4', 'Mistura cil. 4', '×', d => W(d) / 8192, 2, 2, .5, 1.5],
  '136E': ['came', 'Comando de admissão', '°', d => S(d) / 125, 0, 2, -90, 90],
  '1373': ['camp', 'Comando de admissão pedido', '°', d => S(d) / 125, 0, 2, -90, 90],
  '11BD': ['oleo', 'Óleo do motor', '°C', d => W(d) / 10 - 273.1, 0, 2, -40, 170],
};
// Lista completa para o mapeamento com o carro parado. Só leitura.
const MAPA = '028D 1000 1001 1002 1008 100B 100D 1010 1017 1018 101A 101B 101C 1023 1024 1026 1028 1029 102A 102B 102C 102E 1033 103C 1048 104B 1056 1057 1059 105A 105D 1063 1064 1065 1069 106B 107D 108C 108F 1092 1093 1097 109B 109C 109E 10A0 10A2 10A4 10A5 10A6 10A7 10A8 10BE 10C2 10CA 10D0 10D1 10D5 10D8 10DC 10DD 10DF 10E0 10E2 10E3 10E4 10E5 10E6 10E9 10EA 10EB 10EC 10F2 10F4 10F5 10F6 10F7 10F8 10FA 10FB 1100 1102 1104 1105 1108 1109 110A 110E 1111 1114 1116 1117 1118 111B 111C 111E 1123 1124 1125 1126 1127 1128 1129 112A 112B 112C 112D 112E 112F 1130 1132 1133 1134 1135 1136 1137 1138 1139 113A 113B 113E 1140 1141 1146 1147 1148 1149 114A 114C 114F 1150 1151 1152 1160 1161 1169 116A 1175 1177 117D 117E 1181 1184 1185 1186 1187 1189 118A 118B 118C 118E 118F 119D 11A0 11A3 11A4 11A6 11A9 11AB 11AC 11AD 11B5 11B8 11B9 11BA 11BB 11BC 11BD 11C8 11C9 11CC 11CD 11CE 11CF 11D0 11D1 11D2 11D4 11D5 11D7 11DA 11DC 11DD 11DF 11E0 11EE 11EF 11F0 11F2 11FF 1200 1201 1202 120E 120F 1210 1211 1212 1213 1216 1219 121A 121C 121D 121F 1221 1222 1223 1224 1225 1230 1231 1272 127B 127D 1282 128A 128C 1290 1291 1298 1299 12B0 12C7 12C8 12FC 130D 1312 1313 1314 1334 133B 133F 1340 1341 1356 136C 136D 136E 1371 1372 1373 137A 1385 138A 138B 138C 138D 139C 13A0 13A1 13A2 13A3 13A4 13A5 13A6 13A7 13A8 13A9 13AA 13AB 13AC 13AD 13AE 13AF 13B8 13CD 13F2 13F3 13F4 13F5 13F6 13F7 13F8 13F9 13FA 13FC 13FD 1421 146E 1473 1474 1479 147A 147D 147F 1480 1482 1483 1486 1488 1489 148B 148D 148E 148F 1490 149E 14A1 14B4 14C7 14C8 14CB 14CF 14D0 14D1 14F7 14F8 14F9 1503 1504 1507 1509 1511 1512 1513 1519 155A 155B 155C 159F 15A4 15AA 15B7 15B9 15BD 15C0 15C1 15C7 15CA 15CB 15CC 15CD 15CF 15D0 15D1 15D4 15E7 1610 1626 1631 1632 1633 1644 166D 166E 167E 167F 16BA 16BB 16BE 16C5 16EC 16ED 16EE 16F3 16F4 1710 1711 1712 1713 1715 1716 1717 1718 171A 171B 171C 171D 1722 1723 1724 1725 173A 1740 1743 174A 174B 1755 1779 177B 177D 177E 1780 1798 179C 179E 17F4 1800 180A 1813 1814 181A 18CC 195D 197C 1A6C 1AB8 1AD7 1AF9 1AFA 1AFB 1B02 1B04 1B0E 1B11 2000 2002 2003 2004 2006 2007 200A 200B 200C 200D 2017 2019 201D 201E 2021 2023 2025 2027 2028 2029 202A 202B 202C 202E 202F 2032 2037 203E 203F 2046 2047 2048 2049 204A 204B 204C 2050 2055 2056 2065 2069 206A 206E 207B 2097 209A 209B 209C 20A0 20A1 20A2 20A3 20BB 20C2 20DA 2100 2101 2122 21C1 24FC 25CD 25CF 25D0 2682 276D 2904 291D 291E 291F 2920 2926 2927 2929 292B 2930 2932 2935 293B 293E 293F 2949 294A 295B 295C 295D 2966 2967 2968 2969 296F 2976 2998 2999 299B 299C 299D 299E 29B1 29C7 29D1 29D4 2AE1 2AE2 2AE3 2AE9 2BC0 2CD8 3804 381D 392A 393C 394F 395E 3960 3961 3962 3963 3996 3997 3999 399F 39A2 39A3 39A4 39A5 39A6 39A9 39BC 39E9 39FB 39FC 39FD 39FE 39FF 3D01 3D73 3D74 3D77 3D7E 3E70 3EA6 3EA7 3EA8 3EA9 3EAB 3EAC 3EDE 3F41 3F42 3F43 3F44 3F45 3F46 3F47 3F48 3F4F 3F68 3FE4 4056 40CE 40D5 40E2 40E4 412A 414E 414F 417B 417D 417F 4181 4183 4185 4187 4189 4267 4268 426B 426C 426D 426E 4270 4286 430E 432B 432F 4336 4367 437C 437E 437F 4380 4381 4384 4417 4418 4419 441A 441C 441D 445A 4460 4490 44BB 4649 46B1 46D4 46E1 4E48 4E49 4E4A 4E51 4E52 4E53 4E70 4F3F 4F70 4F97 4FBE 4FF5 5149 516C 51A0 51D4 51D6 51D8 523B 5847 5849 584B 584D 5851 58D1 F406 F407 F40C F40D F41F F421 F42F F430 F431 F433 F43C F442 F446 F449 F44A FE47'.split(' ');
const RAPIDO = ['0C', '0B', '0D', '0E', '11', '04'], MEDIO = ['34', '24', '44', '23', '59', '42', '06', '49'];
const LENTO = ['05', '0F', '46', '07', '52', '33'], LENTO2 = ['01', '3C', '43', '5C', '0A'];
const IDENT = ['F187', 'F189', 'F19E', 'F197']; // peça, versão e nome do módulo do motor
// Trava: só comandos de leitura e de configuração do próprio leitor saem daqui.
const PODE = /^(ATZ|ATI|ATE0|ATL0|ATS0|ATH0|ATAT1|ATSP0|ATDPN|ATRV|ATSH7E0|01([0-9A-F]{2}){1,6}[1-9A-F]?|22([0-9A-F]{4}){1,3}|06A[0-5]|03|07|0A|1902(0D|FF)|ATSH7[0-9A-F]{2}|3E00|ATH1|ATCF700|ATCM700|ATST[0-9A-F]{2}|ATCRA7[0-9A-F]{2}|ATFCSH7[0-9A-F]{2}|ATFCSD300000|ATFCSM[01]|ATAR)$/;
const SIGNIF = { P0300: 'falha de ignição em vários cilindros', P0301: 'falha de ignição no cilindro 1', P0302: 'falha de ignição no cilindro 2', P0303: 'falha de ignição no cilindro 3', P0304: 'falha de ignição no cilindro 4', P0087: 'pressão de combustível baixa', P0088: 'pressão de combustível alta', P0171: 'mistura pobre', P0172: 'mistura rica', P0234: 'pressão do turbo acima do pedido', P0299: 'pressão do turbo abaixo do pedido', P0568: 'sinal do botão do piloto automático', P1647: 'codificação do piloto automático não bate entre os módulos', P190D: 'bomba de água do intercooler', P0444: 'circuito da válvula de purga aberto', P0420: 'catalisador com baixa eficiência' };

let juntaVW = true, erroVW = 0, mapa = null, dev, wr, buf = '', wait = null, on = false, closing = false, sup = new Set(), lines = [], tries = 0, faults = false, junta = true, erroJunta = 0, dids = [], info = null, cils = [], mfAnt = {}, novo = '', novoEm = 0, nfAnt = null, curto = false, erroCurto = 0;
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
  if (v > mfAnt[n]) { const ag = Date.now(); faltas.push([ag, n, v - mfAnt[n], Math.max(val.map ?? 0, ...hist.filter(x => ag - x.ag < 3000).map(x => x.map ?? 0)), meio(hist.filter(x => ag - x.ag < 3000 && Number.isFinite(x.map)).map(x => x.map)) ?? val.map ?? 0]); somaViagem(n, v - mfAnt[n]); }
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
  dids = []; const cru = {}, tem = new Set(); juntaVW = true; erroVW = 0;
  for (const c in DID) { if (tem.has(DID[c][0])) continue; try { const r = await cmd('22' + c), v = umDid(bytes(r), c); cru[c] = r.replace(/\s+/g, ' ').slice(0, 40); if (v !== null) { dids.push(c); tem.add(DID[c][0]); val[DID[c][0]] = v; } } catch (e) { cru[c] = e.message; } }
  for (const c of IDENT) { try { cru[c] = (await cmd('22' + c)).replace(/\s+/g, ' ').slice(0, 160); } catch (e) { cru[c] = e.message; } }
  // Serviço 06: contagem de falhas de ignição por cilindro (A2 a A5 = cilindros 1 a 4).
  cils = []; mfAnt = {};
  for (const n of [1, 2, 3, 4]) { const c = '06A' + (n + 1); try { const r = await cmd(c, 5000); cru[c] = r.replace(/\s+/g, ' ').slice(0, 160); const v = ignicao(r, n); if (v !== null) { cils.push(n); mfAnt[n] = v; val['mf' + n] = v; } } catch (e) { cru[c] = e.message; } }
  nfAnt = null; faults = true;
  let vel = null; try { vel = await calibra(); } catch (e) { vel = e.message; }
  info = { versao: VERSAO, vel, sup: [...sup].join(' '), vw: cru, usa: dids.join(' ') }; junta = true; erroJunta = 0; am = [];
  monta(); tries = 0; on = true; st('Ao vivo', 'ok'); $('fa').disabled = false;
  try { await navigator.wakeLock?.request('screen'); } catch { /* opcional */ }
  laco();
}

function monta() {
  const ped = cils.map(n => ['mf' + n, 'Falha de ignição cil. ' + n, 'x']);
  const p = (o, l) => l.filter(c => o === DID ? dids.includes(c) : sup.has(c)).forEach(c => ped.push(o[c]));
  if (sup.has('0B') && sup.has('33')) ped.push(['turbo', 'Pressão do turbo', 'bar']);
  p(PID, ['34', '24', '44', '23', '59', '0A', '0E']); p(DID, [...G_COMB, ...G_DET, ...G_DET2, ...G_TURBO, ...G_CAM, ...G_PRE.flat(), ...G_FC.flat(), ...G_TEMP]);
  ped.push(['bat', 'Tensão no leitor', 'V']); p(PID, ['42', '05', '0F', '46', '3C', '5C', '0D', '49', '11', '0B', '04', '43', '06', '07', '52']);
  $('g').replaceChildren(...ped.map(([k, n, u]) => { const d = document.createElement('div'), s = document.createElement('small'), b = document.createElement('b'), e = document.createElement('em'); s.textContent = n; b.textContent = '–'; b.id = 'v_' + k; e.textContent = u; d.append(s, b, e); return d; }));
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
// Um código da VW: confere o código, o tamanho e se o valor é possível.
function umDid(b, c) { if (!b || b[0] !== 0x62 || hx(b[1]) + hx(b[2]) !== c || b.length < 3 + DID[c][5]) return null; const v = DID[c][3](b.slice(3)); return v >= DID[c][6] && v <= DID[c][7] ? v : null; }
async function leVW(l) {
  l = l.filter(c => dids.includes(c)); if (!l.length) return;
  const poe = (c, d) => { const v = umDid([0x62, parseInt(c.slice(0, 2), 16), parseInt(c.slice(2), 16), ...d], c); if (v !== null) mostra(DID[c][0], v, DID[c][4]); };
  if (juntaVW && l.length > 1) {
    const b = bytes(await cmd('22' + l.join(''))); let i = 1, n = 0;
    if (b && b[0] === 0x62) while (i + 2 < b.length) { const c = hx(b[i]) + hx(b[i + 1]), t = DID[c]; if (!t || i + 2 + t[5] > b.length) break; poe(c, b.slice(i + 2, i + 2 + t[5])); i += 2 + t[5]; n++; }
    if (n === l.length) { erroVW = 0; return; }
    if (++erroVW >= 2) { juntaVW = false; log('Códigos VW: lendo um por um'); } return;
  }
  for (const c of l) { const b = bytes(await cmd('22' + c)); if (b && b[0] === 0x62 && hx(b[1]) + hx(b[2]) === c && b.length >= 3 + DID[c][5]) poe(c, b.slice(3, 3 + DID[c][5])); }
}
const G_COMB = ['11D7', '293B', '11C8', '2025', '1AB8', '11CE', '2932'], G_DET = ['13F2', '13F5'], G_DET2 = ['13F3', '13F4'], G_TURBO = ['11DD', '1219', '11A4', '2028'], G_TEMP = ['1282', '128A', '11BD'], G_CAM = ['136E', '1373'], G_PRE = [['1722', '1725'], ['1723', '1724']], G_FC = [['171A', '171D'], ['171B', '171C']];
// Mapeia o módulo sozinho, aos poucos: primeiro os códigos conhecidos, depois as faixas vizinhas. Só leitura.
// Com o pé embaixo ele espera, para não atrasar a medição da puxada. Guarda onde parou.
const FAIXAS = [[0x1000, 0x17FF], [0x1A00, 0x1AFF], [0x2000, 0x20FF], [0x2900, 0x29FF], [0x3900, 0x39FF]];
const FILA = (() => { const v = new Set([...MAPA, '111A', '11BF', '121E', '406B', '4E4B']); for (const [a, b] of FAIXAS) for (let n = a; n <= b; n++) v.add(hx(n >> 8) + hx(n & 255)); return [...v]; })();
let mapPos = 0, mapSalvo = 0, mapO = {}, partes = [], pedido = null, pedPos = 0, resp = null, pedUlt = 0;
async function cru22(c) { const b = bytes(await cmd('22' + c)); return b && b[0] === 0x62 && hx(b[1]) + hx(b[2]) === c ? b.slice(3, 23).map(hx).join('') : null; }
function fechaParte() { partes.push({ em: Date.now(), versao: VERSAO, de: mapSalvo, ate: mapPos, fim: mapPos >= FILA.length, o: mapO }); mapO = {}; mapSalvo = mapPos; }
async function mapeia() {
  if (!cfg || !manda || mapPos >= FILA.length || val.borb > 60 || val.map > 130 || partes.length > 3) return;
  const n = val.kmh === 0 ? 10 : 3;
  for (let q = 0; q < n && mapPos < FILA.length && on; q++) { const c = FILA[mapPos]; let v = null; try { v = await cru22(c); } catch (e) { if (!on) return; } mapPos++; if (v !== null) mapO[c] = v; }
  if (Object.keys(mapO).length >= 120 || mapPos >= FILA.length || mapPos - mapSalvo >= 400) fechaParte();
  if ($('mapear')) $('mapear').textContent = mapPos >= FILA.length ? 'Módulo mapeado' : 'Mapeando sozinho: ' + Math.floor(mapPos / FILA.length * 100) + '%';
}
// Pedidos do Claude: ele manda códigos de leitura, a página pergunta ao carro e devolve. Nada além de leitura passa.
async function atende() {
  if (!pedido || resp) return;
  if (pedido.c === 'MODULOS') { if (val.kmh !== 0) return; const id = pedido.id; pedido = null; await leModulos(); resp = { id, o: { modulos: modulos ? 'lido' : 'falhou' } }; return; }
  if (pedido.c === 'BUSCA' || pedido.c[0] === '@') { if (val.kmh !== 0) return; const p = pedido; pedido = null; try { resp = { id: p.id, o: p.c === 'BUSCA' ? await busca() : await leDe(p.c) }; } catch (e) { resp = { id: p.id, o: { erro: e.message } }; } return; }
  if (val.borb > 60 || val.map > 130) return;
  const l = pedido.c.split(' '), o = pedido.o ??= {};
  for (let q = 0; q < 6 && pedPos < l.length && on; q++, pedPos++) { try { o[l[pedPos]] = (await cru22(l[pedPos])) ?? '-'; } catch (e) { o[l[pedPos]] = e.message; } }
  if (pedPos >= l.length) { resp = { id: pedido.id, em: Date.now(), rpm: val.rpm, kmh: val.kmh, trilho: val.trilho, o }; pedido = null; pedPos = 0; }
}
// Avisos na hora. Limites conservadores nossos, não do preparador.
const conta = {}; let mudo = 0;
function vigia() {
  const forte = val.borb > 60 && val.map > 140, r = [];
  if (val.agua >= 110) r.push('Água a ' + Math.round(val.agua) + ' °C');
  if (forte && val.lamr > (val.lamb ?? 1) + .08) r.push('Mistura pobre na carga');
  if (forte && val.trilho < 120) r.push('Combustível: pressão de injeção baixa');
  if (forte && (val.stft ?? 0) + (val.ltft ?? 0) > 18) r.push('Correção de combustível alta');
  if (Date.now() - novoEm < 8000) r.push('Código novo: ' + novo);
  for (const k of ['Água', 'Mistura', 'Combustível:', 'Correção', 'Código']) conta[k] = r.some(x => x.startsWith(k)) ? (conta[k] ?? 0) + 1 : 0;
  const v = r.filter(x => conta[x.split(' ')[0]] >= 3);
  $('v_agua')?.parentNode.classList.toggle('hot', val.agua >= 110);
  if (v.length) { val.aviso = 1; $('av').textContent = v.join(' · ') + '. Alivie o pé.'; $('av').hidden = false; if (Date.now() > mudo) { mudo = Date.now() + 4000; bipe(); fala(v[0] + '. Alivie o pé.'); } } else { delete val.aviso; $('av').hidden = Date.now() > mudo + 4000; }
}
// Teste de puxada: a página mede sozinha, compara com a puxada de 27/12 e fala o resultado.
// Referência de 27/12 (~96% de etanol): injeção caiu a 165 bar e a correção travou em +25%.
let px = null, puxada = null;
const meio = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
function medePuxada(ag, x) {
  const forte = x.borb > 60 && x.map > 140;
  if (forte) { px ??= { ini: ag, am: [] }; px.fim = ag; px.am.push([ag, x.rpm, x.map, x.ponto, x.trilho, x.stft, x.baixad > 0 && x.baixap > 0 ? x.baixad / x.baixap : undefined, Math.min(...[x.kn1, x.kn2, x.kn3, x.kn4].filter(Number.isFinite)), x.trilho > 0 && x.altap > 0 ? x.trilho / x.altap : undefined]); return null; }
  // Uma troca de marcha derruba a pressão por um instante: só fecha depois de 1,2 s sem carga.
  if (!px || ag - px.fim < 1200) return null;
  const l = px.am, dur = (px.fim - px.ini) / 1000; px = null;
  if (dur < 1.5 || l.length < 6) return null;
  const col = (i, f = l) => f.map(a => a[i]).filter(Number.isFinite), alta = l.filter(a => a[1] >= 4000);
  const firme = l.slice(0, -1).filter(a => a[0] - l[0][0] >= 700), c = col(5, firme), t = col(4, firme), o = { em: ag, dur, giro: Math.max(...col(1)), turbo: Math.max(...col(2)), trilho: t.length ? Math.min(...t) : null, corr: c.length ? Math.max(...c) : null, ponto: meio(col(3, alta)), bx: meio(col(6)), kn: col(7).length ? Math.min(...col(7)) : null };
  // Duas leituras seguidas abaixo do pedido já contam, mesmo que a pressão ainda pareça alta.
  const ra = firme.map(a => a[8]); o.ra = null; for (let i = 1; i < ra.length; i++) if (ra[i] > 0 && ra[i - 1] > 0) o.ra = Math.min(o.ra ?? 9, Math.max(ra[i], ra[i - 1]));
  o.vale = o.giro >= 4500 && alta.length >= 5 && t.length > 0 && c.length > 0;
  o.res = !o.vale ? (o.giro >= 4500 && alta.length >= 5 ? 'sem' : 'curta') : o.trilho < 180 || o.corr >= 24 || (o.ra !== null && o.ra < .8) ? 'ruim' : o.trilho >= 200 && o.corr < 15 && (o.ra === null || o.ra >= .92) ? 'boa' : 'media';
  return o;
}
function frase(o) {
  if (o.res === 'curta') return 'Puxada curta. Precisa passar de 4500 giros para comparar.';
  if (o.res === 'sem') return 'Não recebi a pressão da injeção nessa puxada.';
  const n = `Injeção mínima ${Math.round(o.trilho)} bar` + (o.ra !== null && o.ra < .92 ? `, ${Math.round(o.ra * 100)}% do pedido` : '') + `. Correção máxima ${Math.round(o.corr)} por cento.` + (o.ponto === null ? '' : ` Ponto ${Math.round(o.ponto)} graus.`);
  return { boa: 'Puxada boa. O combustível segurou. ', media: 'No limite: a pressão começou a cair. ', ruim: 'Faltou combustível, como no dia 27. Não repita. ' }[o.res] + n + (o.res === 'boa' ? '' : o.bx === null ? ' Sem a leitura da bomba de baixa, não separo as duas.' : o.bx < .85 ? ' A bomba de baixa caiu junto.' : ' A bomba de baixa segurou.') + (o.kn !== null && o.kn <= -3 ? ` Detonação: o módulo tirou ${Math.round(-o.kn)} graus.` : '');
}
// Sem som nenhum: a página não abre alto-falante nem microfone, para não cortar a chamada de voz. Tudo vai para a tela.
function fala(t) { const e = $('dz'); if (e) { e.textContent = t; e.hidden = false; } }
function fechaPuxada(o) {
  if (!o) return; const t = frase(o); o.txt = t; puxada = o;
  $('px').textContent = t; $('px').className = o.res; $('px').hidden = false; 
}
function bipe() { const b = document.body; if (!b) return; b.style.boxShadow = 'inset 0 0 0 14px #ff5a4d'; setTimeout(() => { b.style.boxShadow = ''; }, 1500); }
// ===== Preparador: cruza os sistemas em vez de avisar por um número só =====
let hist = [], faltas = [], res = [], resEm = 0, piIni = null, cgIni = null; const dito = {}, visto = {};
const NB = v => v.toFixed(1).replace('.', ',');
function anota() {
  const ag = Date.now(), kn = [1, 2, 3, 4].map(n => val['kn' + n]).filter(Number.isFinite);
  const forte = val.borb > 60 && val.map > 140; cgIni = forte ? cgIni ?? ag : null;
  hist.push({ ag, cg: forte ? ag - cgIni : -1, rpm: val.rpm, map: val.map, borb: val.borb, trilho: val.trilho, altap: val.altap, bx: val.baixad, bxp: val.baixap, st: val.stft, lt: val.ltft, lamr: val.lamr, lamb: val.lamb, ecu: val.ecu, mapp: val.mapp, ca: val.came, cp: val.camp, kn: kn.length ? Math.min(...kn) : undefined });
  while (hist.length && ag - hist[0].ag > 120000) hist.shift();
  faltas = faltas.filter(x => ag - x[0] < 120000);
}
// Recebe os últimos 2 minutos e devolve um parecer por sistema. nivel: -1 sem dado, 0 certo, 1 atenção, 2 grave.
function analisa(h, ft, v, cod, tem) {
  const o = [], poe = (s, n, t) => o.push({ s, n, t }), num = (l, k) => l.map(x => x[k]).filter(Number.isFinite), min = l => l.length ? Math.min(...l) : null;
  const C = h.filter((x, i) => x.cg >= 700 && h[i + 1]?.cg > 0), L = h.filter(x => x.rpm > 600 && x.map <= 120 && x.lamb > .95 && x.lamb < 1.05);
  // Combustível: a baixa alimenta a alta, então as duas são julgadas juntas.
  const raz = (l, a, b) => meio(l.filter(x => x[a] > 0 && x[b] > 0).map(x => x[a] / x[b]));
  const rb = raz(C.length > 5 ? C : L, 'bx', 'bxp'), ra = raz(L, 'trilho', 'altap'), tr = num(C, 'trilho');
  const abaixo = C.filter(x => x.trilho > 0 && x.altap > 0 && x.trilho < x.altap * .85).length, tMin = min(tr);
  const falta = tr.length > 5 && (tMin < 180 || abaixo >= 4), limite = tr.length > 5 && !falta && (tMin < 200 || C.some((x, i) => i && x.altap > 0 && x.trilho < x.altap * .92 && C[i - 1].altap > 0 && C[i - 1].trilho < C[i - 1].altap * .92)), solta = L.length > 20 && ra !== null && ra < .8, bFraca = rb !== null && rb < .85;
  if (falta || solta) {
    const q = falta ? `Pressão da alta caiu para ${Math.round(tMin)} bar na carga` : 'Pressão da alta abaixo do pedido mesmo em carga leve';
    poe('Bomba de alta', 2, q + (rb === null ? '. Sem a leitura da baixa, não dá para dizer qual das duas é' : bFraca ? '. A de baixa caiu junto: comece por ela' : '. A de baixa segurou: o limite está na alta'));
  } else if (limite) poe('Bomba de alta', 1, `Alta no limite: mínimo de ${Math.round(tMin)} bar na carga`);
  else if (tr.length > 5) poe('Bomba de alta', 0, `Alta segurou ${Math.round(tMin)} bar na carga`);
  else if (v.trilho > 0) poe('Bomba de alta', 0, `Alta em ${Math.round(v.trilho)} bar` + (v.altap ? `, pedido ${Math.round(v.altap)}` : '') + '. Ainda sem teste em carga');
  if (rb !== null) poe('Bomba de baixa', bFraca ? 2 : 0, bFraca ? `Baixa entregando ${Math.round(rb * 100)}% do pedido` + (C.length > 5 ? ' na carga' : '') : `Baixa em ${NB(v.baixad)} bar, dentro do pedido`);
  else poe('Bomba de baixa', -1, (v.baixap ? `Pedido de ${NB(v.baixap)} bar` + (v.bduty !== undefined ? `, comando em ${Math.round(v.bduty)}%` : '') + '. ' : '') + 'O módulo não informou a pressão medida');
  // Mistura
  const cl = meio(L.filter(x => Number.isFinite(x.st)).map(x => x.st + (x.lt ?? 0))), cc = num(C, 'st'), cMax = cc.length ? Math.max(...cc) : null;
  const magra = (cl !== null && cl > 12) || (cMax !== null && cMax >= 20);
  if (cMax !== null && cMax >= 20) poe('Mistura', 2, `Correção chegou a ${Math.round(cMax)}% na carga: falta combustível`);
  else if (v.agua < 70) poe('Mistura', 0, 'Motor frio, ainda não dá para julgar');
  else if (L.length > 20 && cl !== null) poe('Mistura', Math.abs(cl) > 20 ? 2 : Math.abs(cl) > 12 ? 1 : 0, Math.abs(cl) > 12 ? `Módulo ${cl > 0 ? 'somando' : 'tirando'} ${Math.round(Math.abs(cl))}% de combustível em carga leve. Pode ser a adaptação à mistura nova` : `Correção de ${Math.round(cl)}% em carga leve`);
  // Detonação
  const kn = min(num(C, 'kn'));
  if (!tem.kn) poe('Detonação', -1, 'O módulo não informou o retardo por cilindro');
  else if (kn !== null) poe('Detonação', kn <= -6 ? 2 : kn <= -3 ? 1 : 0, kn <= -3 ? `Módulo tirou ${NB(-kn)}° de ponto por detonação na carga` : 'Sem retardo importante na carga');
  // Ignição: falhas por explosão, por cilindro e pela carga em que aconteceram.
  if (tem.mf) {
    let voltas = 0; for (let i = 1; i < h.length; i++) { const dt = h[i].ag - h[i - 1].ag; if (dt < 3000 && h[i].rpm > 0) voltas += h[i].rpm / 60000 * dt; }
    const soma = l => l.reduce((a, x) => a + x[2], 0), peso = x => x[3] > 120, alivio = x => !peso(x) && x[4] < 45;
    // Referência deste carro em 27/12: 5 falhas em 9 min, espalhadas, com 24 a 35 kPa no coletor (pé aliviado).
    const tot = soma(ft), carga = soma(ft.filter(peso)), solto = soma(ft.filter(alivio)), leve = tot - carga - solto;
    const alvo = ft.filter(x => !alivio(x)), nAlvo = carga + leve, pct = voltas > 300 ? leve / (voltas * 2) * 100 : null, pSolto = voltas > 300 ? solto / (voltas * 2) * 100 : 0;
    const base = nAlvo >= 4 ? alvo : ft, tb = soma(base), por = [1, 2, 3, 4].map(n => soma(base.filter(x => x[1] === n))), pior = por.indexOf(Math.max(...por)) + 1, so = tb >= 4 && por[pior - 1] / tb >= .7;
    const onde = so ? `quase tudo no cilindro ${pior}. Vela e bobina são novas: confira a folga da vela e o conector da bobina, depois o bico` : magra ? 'espalhadas, com o módulo somando combustível: olhe a mistura primeiro' : falta || bFraca ? 'espalhadas, junto com queda de pressão: olhe o combustível primeiro' : 'espalhadas nos cilindros: olhe a folga das velas e o mapa';
    const frio = v.agua < 70;
    if (carga >= 3) poe('Ignição', 2, `${carga} falhas com o motor em carga, ${onde}`);
    else if (!frio && pct !== null && pct >= 1 && leve >= 8) poe('Ignição', pct >= 3 ? 2 : 1, `${leve} falhas em 2 minutos com o pé no acelerador, ${NB(pct)}% das explosões, ${onde}`);
    else if (!frio && pSolto >= 3 && solto >= 15) poe('Ignição', 1, `${solto} falhas em 2 minutos com o pé aliviado, bem acima do seu normal, ${onde}`);
    else if (!frio && so && tb >= 8) poe('Ignição', 1, `${tb} falhas em 2 minutos, ${onde}`);
    else poe('Ignição', 0, !tot ? 'Sem falha de ignição nos últimos 2 minutos' : frio ? `${tot} ${tot > 1 ? 'falhas' : 'falha'} de ignição com o motor frio, ainda não conta` : `${tot} ${tot > 1 ? 'falhas' : 'falha'} de ignição em 2 minutos, ` + (solto >= tot * .6 ? 'com o pé aliviado' : 'sem carga') + ': dentro do esperado para o seu carro');
  }
  // Pré-ignição, equilíbrio entre cilindros e comando de válvulas
  if (tem.pi) { const nov = [1, 2, 3, 4].filter(n => v['pi' + n] > tem.pi[n - 1]), ant = [1, 2, 3, 4].reduce((a, n) => a + (v['pi' + n] ?? 0), 0);
    poe('Pré-ignição', nov.length ? 2 : 0, nov.length ? `Pré-ignição nova no cilindro ${nov.join(' e ')}. Pare de forçar o motor` : ant ? `Nenhuma nova. Contador do módulo em ${ant}` : 'Nenhuma registrada pelo módulo'); }
  const fc = [1, 2, 3, 4].map(n => v['fc' + n]);
  if (fc.every(Number.isFinite)) { const m = fc.reduce((a, x) => a + x, 0) / 4, df = fc.map(x => x / m - 1), i = df.reduce((a, x, k) => Math.abs(x) > Math.abs(df[a]) ? k : a, 0), q = Math.abs(df[i]);
    poe('Equilíbrio dos cilindros', q > .08 ? 1 : 0, q > .08 ? `Cilindro ${i + 1} recebe ${Math.round(q * 100)}% ${df[i] > 0 ? 'a mais' : 'a menos'} de correção que a média: pode ser bico` : 'Os quatro com correção parecida'); }
  const dc = meio(h.filter(x => Number.isFinite(x.ca) && Number.isFinite(x.cp)).map(x => Math.abs(x.ca - x.cp)));
  if (dc !== null && h.length > 60) poe('Comando de válvulas', dc > 6 ? 1 : 0, dc > 6 ? `Comando a ${Math.round(dc)}° do pedido` : 'Comando acompanhando o pedido');
  // Turbo
  const rt = C.length > 8 ? raz(C, 'map', 'mapp') : null;
  if (rt !== null) poe('Turbo', rt < .85 ? 1 : 0, rt < .85 ? 'Pressão do coletor abaixo do pedido na carga' : 'Pressão perto do pedido');
  // Elétrica e temperaturas
  const e = meio(num(h.filter(x => x.rpm > 700).slice(-60), 'ecu'));
  if (e !== null) poe('Elétrica', e < 12.4 ? 1 : 0, e < 12.4 ? `Só ${NB(e)} volts no módulo: enfraquece bobina e bomba` : `${NB(e)} volts no módulo`);
  if (v.agua !== undefined) { const q = v.agua >= 110 || v.egt >= 950 ? 2 : v.agua >= 105 || v.ar >= 65 ? 1 : 0; poe('Temperaturas', q, `Água ${Math.round(v.agua)}°` + (v.ar !== undefined ? `, ar ${Math.round(v.ar)}°` : '') + (v.oleo !== undefined ? `, óleo ${Math.round(v.oleo)}°` : '') + (v.egt !== undefined ? `, escape ${Math.round(v.egt)}°` : '')); }
  const cs = cod ? [...new Set([...(cod.conf ?? []), ...(cod.pend ?? [])])] : []; if (cs.length) poe('Códigos', 1, cs.map(c => c + (SIGNIF[c] ? ', ' + SIGNIF[c] : '')).join('; '));
  return o;
}
let vg = null;
function somaViagem(n, d) { if (vg) vg.mf[n - 1] += d; }
function viagem() {
  const ag = Date.now(); vg ??= { ini: ag, mf: [0, 0, 0, 0], trilho: null, corr: null, kn: 0, giro: 0, map: 0, bx: null, agua: 0, falou: false };
  const x = hist.at(-2), y = hist.at(-1); vg.fim = ag; vg.giro = Math.max(vg.giro, val.rpm ?? 0); vg.map = Math.max(vg.map, val.map ?? 0); vg.agua = Math.max(vg.agua, val.agua ?? 0);
  // Só conta leitura com carga firme antes e depois, para não pegar número velho.
  if (x?.cg >= 700 && y?.cg > 0) { const me = (a, b) => a === null ? b : Math.min(a, b); if (x.trilho > 0) vg.trilho = me(vg.trilho, x.trilho); if (Number.isFinite(x.st)) vg.corr = Math.max(vg.corr ?? -99, x.st); if (Number.isFinite(x.kn)) vg.kn = Math.min(vg.kn, x.kn); if (x.bx > 0 && x.bxp > 0) vg.bx = me(vg.bx, x.bx / x.bxp); }
  // Um parecer sozinho logo depois de conectar.
  if (!vg.falou && ag - vg.ini > 45000 && !px) { vg.falou = true; fala(resumo(res)); }
}
function fechaViagem() {
  if (!vg || vg.fim - vg.ini < 60000) { vg = null; return; }
  const m = Math.round((vg.fim - vg.ini) / 60000), t = vg.mf.reduce((a, b) => a + b, 0);
  const tx = `Viagem de ${m} min, até ${Math.round(vg.giro)} giros` + (vg.map - (baroUlt ?? 94) > 10 ? ` e ${NB((vg.map - (baroUlt ?? 94)) / 100)} bar de turbo` : ', sem pressão de turbo') + `. Falhas de ignição: ${t}, cilindros 1 a 4: ${vg.mf.join(', ')}.` + (vg.trilho === null ? ' Sem carga firme.' : ` Na carga: injeção mínima ${Math.round(vg.trilho)} bar, correção máxima ${Math.round(vg.corr)}%, ` + (vg.kn <= -3 ? `detonação tirou ${NB(-vg.kn)}°` : temKn() ? 'sem detonação importante' : 'detonação sem leitura') + (vg.bx === null ? '' : `, bomba de baixa no pior ponto em ${Math.round(vg.bx * 100)}% do pedido`) + '.');
  vg = null; try { const l = JSON.parse(guarda('viagens') || '[]'); l.push([Date.now(), tx]); guarda('viagens', JSON.stringify(l.slice(-20))); } catch { /* sem memória */ }
  $('px').className = ''; $('px').textContent = tx; $('px').hidden = false;
}
let baroUlt = null; const temKn = () => dids.some(c => /^13F/.test(c));
const falado = t => t.replace(/%/g, ' por cento').replace(/°/g, ' graus').replace(/\b([PCBU])([0-9A-F])([0-9A-F])([0-9A-F])([0-9A-F])\b/g, '$1 $2 $3 $4 $5').replace(/[()]/g, ',');
function resumo(o) {
  const cod = o.find(x => x.s === 'Códigos'), r = o.filter(x => x.n > 0 && x !== cod).sort((a, b) => b.n - a.n), bom = o.filter(x => x.n === 0 && /Bomba|Mistura|Ignição/.test(x.s));
  return falado(r.length ? `${r.length > 1 ? r.length + ' pontos' : 'Um ponto'}. ` + r.slice(0, 3).map(x => x.s + ': ' + x.t).join('. ') + '.' : 'Nada fora do normal agora. ' + bom.slice(0, 4).map(x => x.t).join('. ') + '.' + (cod ? ' Código gravado: ' + cod.t + '.' : ''));
}
function preparador() {
  piIni ??= Number.isFinite(val.pi1) ? [val.pi1, val.pi2, val.pi3, val.pi4] : null;
  anota(); const ag = Date.now(); if (ag - resEm < 2000) return; resEm = ag;
  res = analisa(hist, faltas, val, codigos, { kn: temKn(), mf: cils.length > 0, pi: piIni });
  const p = $('prep'); p.replaceChildren(...[...res].sort((a, b) => b.n - a.n).map(x => { const d = document.createElement('div'), b = document.createElement('b'), t = document.createElement('span'); d.className = 'n' + x.n; b.textContent = x.s; t.textContent = x.t; d.append(b, t); return d; }));
  for (const x of res) {
    const k = x.s + x.n; visto[k] = visto[k] && ag - visto[k][1] < 6000 ? [visto[k][0] + 1, ag] : [1, ag];
    // Fala uma vez, quando o problema se repete, e só volta ao assunto depois de alguns minutos.
    if (x.n > 0 && x.s !== 'Códigos' && visto[k][0] >= 3 && ag - (dito[k] ?? 0) > (x.n === 2 ? 120000 : 600000) && !px) { dito[k] = ag; if (x.n === 2) bipe(); fala(falado(x.s + ': ' + x.t + '.')); break; }
  }
}
// Os blocos novos nascem aqui para funcionar mesmo se o celular guardou o HTML antigo.
function telas() {
  const c = document.createElement('style'); c.textContent = '#prep{display:grid;gap:8px;margin:14px 0}#prep div{background:var(--card);border-radius:14px;padding:12px 14px;border-left:6px solid var(--dim)}#prep b{display:block;font-size:15px}#prep span{color:var(--ink);font-size:16px}#prep .n0{border-color:var(--ok)}#prep .n1{border-color:#ffc24b}#prep .n2{border-color:var(--red)}#como{width:100%;min-height:64px;font-size:20px;background:var(--ink);color:var(--bg);margin-top:14px}#px{background:var(--card);font-weight:600;font-size:20px;border-radius:16px;padding:16px;margin:14px 0 0;border-left:6px solid var(--dim)}#px.boa{border-color:var(--ok)}#px.ruim{border-color:var(--red)}'; document.head.append(c);
  const h = document.querySelector('.hero'), novo = (t, i) => { const e = document.createElement(t); e.id = i; return e; };
  if (!$('px')) { const e = novo('p', 'px'); e.hidden = true; h.before(e); }
  const z = novo('p', 'dz'); z.hidden = true; z.setAttribute('role', 'status'); z.style.cssText = 'background:var(--card);border-radius:16px;padding:16px;margin:14px 0 0;font-size:18px'; h.before(z);
  const b = novo('button', 'como'); b.textContent = 'Como está?'; h.before(b); h.after(novo('div', 'prep'));
  b.onclick = () => fala(!on ? 'Ainda não estou conectado ao carro.' : hist.length < 5 ? 'Espere alguns segundos, ainda estou lendo.' : resumo(res));
  const p = novo('p', 'mods'); p.hidden = true; p.style.whiteSpace = 'pre-line'; $('dtc').after(p);
  const q = novo('button', 'modu'); q.textContent = 'Ler todos os módulos'; $('fa').before(q);
  q.onclick = () => { if (!on) return st('Conecte primeiro', 'er'); if (val.kmh > 0) return fala('Só com o carro parado.'); querMod = true; };
  const m = novo('button', 'mapear'); m.textContent = 'Mapeia sozinho'; $('cp').after(m);
  m.disabled = true;
}
const COL = ['rpm', 'kmh', 'map', 'borb', 'carga', 'ponto', 'lamr', 'lamb', 'trilho', 'ecu', 'stft', 'pedal', 'cat', 'altap', 'baixad', 'baixap', 'bduty', 'kn1', 'kn2', 'kn3', 'kn4', 'mapp', 'wg', 'egt', 'came', 'camp'];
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
// Códigos de todos os módulos, com o carro parado. Serviço 19: só lê, não apaga nada.
const MODULOS = [['7E0', '7E8', 'Motor'], ['7E1', '7E9', 'Câmbio'], ['712', '77C', 'Direção elétrica'], ['70C', '776', 'Coluna de direção'], ['713', '77D', 'Freios e estabilidade'], ['715', '77F', 'Airbag'], ['70E', '778', 'Elétrica da carroceria'], ['710', '77A', 'Central de comunicação'], ['714', '77E', 'Painel'], ['746', '7B0', 'Ar-condicionado'], ['74F', '7B9', 'Câmera dianteira'], ['767', '7D1', 'Conectividade'], ['70B', '775', 'Chave e acesso']];
const TIPO = { '00': '', '02': 'falha geral de sinal', '04': 'falha interna do módulo', '11': 'curto com o terra', '12': 'curto com o positivo', '13': 'circuito aberto', '14': 'curto com o terra ou circuito aberto', '15': 'curto com o positivo ou circuito aberto', '16': 'tensão baixa', '17': 'tensão alta', '1C': 'tensão fora da faixa', '29': 'sinal inválido', '2F': 'sinal falhando', '31': 'sem sinal', '49': 'falha eletrônica interna', '4B': 'superaquecimento', '54': 'falta de calibração', '55': 'não configurado', '62': 'sinais não batem', '64': 'sinal implausível', '81': 'dado inválido recebido', '82': 'mensagem travada', '83': 'mensagem com erro', '87': 'mensagem não chegou', '88': 'rede desligada', '92': 'funcionamento incorreto', '94': 'funcionou sem comando', '96': 'falha interna da peça', '98': 'superaquecimento' };
const NOMES = { U0100: 'sem comunicação com o motor', U0101: 'sem comunicação com o câmbio', U0121: 'sem comunicação com os freios', U0126: 'sem comunicação com o sensor de ângulo do volante', U0131: 'sem comunicação com a direção elétrica', U0140: 'sem comunicação com a elétrica da carroceria', U0151: 'sem comunicação com o airbag', U0155: 'sem comunicação com o painel', '0042FD': 'P1647, configuração do piloto automático não bate entre os módulos', '0049BB': 'P0568, sinal do botão Set do piloto automático', '00108C': 'P0444, circuito da válvula de purga aberto', U0212: 'sem comunicação com a coluna de direção', U0416: 'dado inválido do controle de estabilidade', U0420: 'dado inválido da direção elétrica', U0428: 'dado inválido do ângulo do volante' };
function leDtc(r) {
  const ls = r.split(/[\r\n]+/).map(l => l.replace(/\s/g, '').toUpperCase()).filter(Boolean); let h = '';
  if (ls.some(l => /^[0-9A-F]:/.test(l))) { h = ls.filter(l => /^[0-9A-F]:/.test(l)).map(l => l.slice(2)).join(''); const n = ls.find(l => /^[0-9A-F]{3}$/.test(l)); if (n) { if (h.length < parseInt(n, 16) * 2) return null; h = h.slice(0, parseInt(n, 16) * 2); } }
  else h = ls.find(l => l.startsWith('5902')) ?? '';
  if (!h.startsWith('5902')) return null;
  const o = []; for (let i = 6; i + 8 <= h.length; i += 8) { const c = h.slice(i, i + 6), e = parseInt(h.slice(i + 6, i + 8), 16), a = parseInt(c.slice(0, 2), 16); if (!parseInt(c, 16)) continue; o.push({ c: 'PCBU'[a >> 6] + (a >> 4 & 3) + c[1] + c.slice(2, 4), t: c.slice(4), cru: c, agora: !!(e & 1), conf: !!(e & 8) }); }
  return o;
}
let modulos = null, querMod = false;
const dizDtc = x => NOMES[x.cru] ? NOMES[x.cru] + (x.agora ? ' (ativo agora)' : ' (gravado)') : x.cru.startsWith('0') ? 'código VW ' + parseInt(x.cru, 16) + (x.agora ? ' (ativo agora)' : ' (gravado)') : x.c + ' ' + x.t + ((NOMES[x.c] ?? SIGNIF[x.c]) ? ', ' + (NOMES[x.c] ?? SIGNIF[x.c]) : '') + (TIPO[x.t] ? ', ' + TIPO[x.t] : '') + (x.agora ? ' (ativo agora)' : ' (gravado)');
const VOLTA = ['ATFCSM0', 'ATH0', 'ATAR', 'ATST32', 'ATSH7E0'];
async function volta() { if (on) { for (const c of VOLTA) await cmd(c).catch(() => {}); st('Ao vivo', 'ok'); } }
const par = tx => tx >= 0x7E0 ? tx + 8 : tx + 0x6A, h3 = n => n.toString(16).toUpperCase().padStart(3, '0');
async function mira(tx) { for (const c of ['ATSH' + h3(tx), 'ATCRA' + h3(par(tx)), 'ATFCSH' + h3(tx), 'ATFCSD300000', 'ATFCSM1']) await cmd(c); }
async function ident(l) { const x = {}; for (const c of l) { try { const b = bytes(await cmd('22' + c, 5000)); x[c] = b && b[0] === 0x62 ? (/^F1/.test(c) ? String.fromCharCode(...b.slice(3).filter(q => q > 31 && q < 127)).replace(/U+$/, '').trim() : b.slice(3).map(hx).join('')) : null; } catch (e) { x[c] = null; } } return x; }
// Lê códigos de um módulo pelo endereço dele. Só leitura, com o carro parado.
async function leDe(c) { const [m, ...l] = c.slice(1).split(' '); try { await mira(parseInt(m, 16)); const x = await ident(l); x.falhas = leDtc(await cmd('19020D', 7000).catch(() => '')); return x; } finally { await volta(); } }
// Descobre quais módulos existem: chama todos de uma vez e anota quem responde. Se quase ninguém responder, tenta um por um.
async function busca() {
  const o = { cru: '', achou: {} }, fim = Date.now() + 60000; let l = [];
  try {
    st('Procurando os módulos', 'ok'); for (const c of ['ATFCSM0', 'ATH1', 'ATCF700', 'ATCM700', 'ATST64', 'ATSH700']) await cmd(c);
    o.cru = (await cmd('3E00', 7000)).replace(/\s+/g, ' ').slice(0, 600);
    l = [...new Set([...o.cru.matchAll(/(?:^| )(7[0-9A-F]{2})027E/g)].map(m => parseInt(m[1], 16) - 0x6A))].filter(n => n >= 0x700 && n < 0x796);
    await cmd('ATH0'); await cmd('ATAR'); await cmd('ATST19');
    if (l.length < 4) { l = []; o.varreu = true; for (let n = 0x700; n < 0x796 && on && Date.now() < fim; n++) { try { await cmd('ATSH' + h3(n)); await cmd('ATCRA' + h3(par(n))); const b = await cmd('3E00', 2000); if (/7E00|7F3E/.test(b.replace(/\s/g, ''))) l.push(n); } catch { /* segue */ } o.ate = h3(n); } }
    await cmd('ATST32');
    for (const n of l) { if (!on) break; try { await mira(n); o.achou[h3(n)] = await ident(['F197', 'F187', '0600']); } catch (e) { o.achou[h3(n)] = e.message; } }
  } finally { await volta(); }
  return o;
}
async function leModulos() {
  await le(['0D']); if (val.kmh > 0) return fala('Só com o carro parado.');
  const o = []; $('mods').hidden = false; $('mods').textContent = 'Lendo os módulos…';
  try {
    for (const [tx, rx, nome] of MODULOS) {
      if (!on) return; st('Lendo módulo: ' + nome, 'ok');
      try {
        for (const c of ['ATSH' + tx, 'ATCRA' + rx, 'ATFCSH' + tx, 'ATFCSD300000', 'ATFCSM1']) await cmd(c).catch(() => cmd(c));
        const r = await cmd('19020D', 7000), l = leDtc(r), x = {};
        // Codificação longa e identificação: servem de cópia de segurança. Só leitura.
        if (l) for (const [k, c] of [['cod', '0600'], ['peca', 'F187'], ['soft', 'F189'], ['nome2', 'F197']]) { try { const b = bytes(await cmd('22' + c, 5000)); if (b && b[0] === 0x62) x[k] = k === 'cod' ? b.slice(3).map(hx).join('') : String.fromCharCode(...b.slice(3).filter(q => q > 31 && q < 127)).replace(/U+$/, '').trim(); } catch { /* segue */ } }
        o.push({ nome, l, ...x, cru: l === null ? r.replace(/\s+/g, ' ').slice(0, 60) : undefined });
      } catch (e) { o.push({ nome, l: null, cru: e.message }); await pausa(200); }
    }
  } finally { if (on) { for (const c of ['ATFCSM0', 'ATAR', 'ATSH7E0']) await cmd(c).catch(() => {}); st('Ao vivo', 'ok'); } }
  modulos = { em: Date.now(), o };
  const ok = o.filter(x => x.l), com = ok.filter(x => x.l.length), n = com.reduce((a, x) => a + x.l.length, 0), mudo = o.filter(x => !x.l).map(x => x.nome);
  $('mods').textContent = (com.length ? com.map(x => x.nome + ': ' + x.l.map(dizDtc).join('; ')).join('\n') : 'Nenhum código nos módulos que responderam.') + ok.filter(x => x.cod).map(x => '\nCodificação ' + x.nome + ': ' + x.cod).join('') + (mudo.length ? '\nSem resposta: ' + mudo.join(', ') + '.' : '');
  const pr = [...com].sort((a, b) => b.l.some(x => x.agora) - a.l.some(x => x.agora)).slice(0, 3).map(x => x.nome + ': ' + x.l.slice(0, 2).map(y => dizDtc(y)).join('. ')).join('. ');
  fala(falado(`${ok.length} módulos responderam. ` + (n ? `${n} ${n > 1 ? 'códigos' : 'código'}. ${pr}.` : 'Nenhum código.')));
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
      if (i % 4 === 0 || i % 4 === 2) await leVW(G_COMB); else if (i % 4 === 1) { await leVW(G_DET); await leVW(G_DET2); } else await leVW(G_TURBO);
      if (i % 12 === 9) await leVW(G_TEMP); if (i % 6 === 2) await leVW(G_CAM);
      if (i % 24 === 5) for (const g of G_PRE) await leVW(g); if (i % 24 === 17) for (const g of G_FC) await leVW(g);
      if (querMod) { querMod = false; await leModulos(); }
      await atende(); await mapeia();
      if (cils.length && i % 3 === 1) await leIgnicao(cils[(i - 1) / 3 % cils.length]);
      if (i % 12 === 0) await le(LENTO); else if (i % 12 === 6) { await le(LENTO2); const m = (await cmd('ATRV')).match(/\d+\.\d+/); if (m) mostra('bat', +m[0], 1); }
      // Relê os códigos quando a contagem do carro muda e, por garantia, a cada minuto.
      if (val.nf !== undefined && val.nf !== nfAnt) { if (nfAnt !== null) faults = true; nfAnt = val.nf; }
      if (i && i % 300 === 0) faults = true;
      i++; err = 0;
      if (!on) return;
      vigia(); preparador(); baroUlt = val.baro ?? baroUlt; viagem(); fechaPuxada(medePuxada(Date.now(), val));
      if (cfg && manda) { am.push([Date.now(), ...COL.map(k => red(val[k]))]); if (am.length > 400) am.splice(0, 100); }
    } catch (e) {
      if (!on) return;
      log('Erro: ' + e.message); await pausa(300);
      if (++err > 4) { on = false; try { dev.gatt.disconnect(); } catch { /* já caiu */ } return; }
    }
  }
}

function limpa() { on = false; $('fa').disabled = true; if (wait) { clearTimeout(wait.t); wait.no(Error('Conexão caiu')); wait = null; } $('rpm').textContent = '–'; $('rb').style.transform = 'scaleX(0)'; document.querySelectorAll('#g b').forEach(b => b.textContent = '–'); for (const k in val) delete val[k]; codigos = null; px = null; hist = []; faltas = []; res = []; piIni = null; novoEm = 0; $('av').hidden = true; }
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
  if ($('go').textContent === 'Parar') { closing = true; fechaViagem(); limpa(); try { dev.gatt.disconnect(); } catch { /* já caiu */ } $('go').textContent = 'Conectar'; return st('Parado'); }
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
function pinta(t) { $('envio').hidden = false; $('en').hidden = !cfg; if (!cfg) return void ($('es').textContent = 'O Claude não está recebendo. Para ligar, abra aqui uma vez o seu link pessoal.'); $('en').textContent = manda ? 'Parar envio' : 'Enviar ao Claude'; $('es').textContent = t ?? (manda ? 'Envio ligado' : 'Envio desligado'); }
$('en').onclick = () => { manda = !manda; guarda('manda', manda ? '1' : '0'); pinta(); };
setInterval(async () => {
  if (!cfg || !manda || !on || enviando || !Object.keys(val).length) return;
  enviando = true;
  const d = {}; for (const k in val) d[k] = red(val[k]);
  if (codigos) d.falhas = codigos; if (vg) d.viagem = vg;
  if (puxada) d.puxada = puxada;
  d.dids = dids.join(' '); if (res.length) d.parecer = res;
  mapa ??= partes.shift() ?? null; const mp = mapa; if (mp) d.mapa = mp; const rs = resp; if (rs) d.resp = rs; const md = modulos; if (md) d.modulos = md;
  // As amostras só saem da fila quando o servidor confirma: sem sinal, esperam (até ~1 min).
  const lote = mapa ? [] : am.slice(0, 150), ini = info;
  if (lote.length) { const us = COL.map((_, i) => i).filter(i => lote.some(x => x[i + 1] !== null)); d.am = { c: us.map(i => COL[i]), t0: lote[0][0], l: lote.map(x => [x[0] - lote[0][0], ...us.map(i => x[i + 1])]) }; }
  if (ini) d.info = ini;
  const ab = new AbortController(), t = setTimeout(() => ab.abort(), 5000);
  try {
    const r = await fetch(cfg.u + '/rest/v1/rpc/carro_envia', { method: 'POST', signal: ab.signal, headers: { apikey: cfg.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ chave: cfg.c, dados: d }) });
    if (!r.ok) throw Error('servidor ' + r.status);
    const p = (await r.json().catch(() => null))?.p;
    am = am.filter(x => !lote.includes(x)); if (puxada === d.puxada) puxada = null; if (md && modulos === md) modulos = null; if (mp && mapa === mp) { mapa = null; guarda('mapPos', JSON.stringify([14, mp.ate])); } if (rs && resp === rs) resp = null; if (info === ini) info = null;
    if (p && !pedido && !resp && p.id > pedUlt && /^(MODULOS|BUSCA|@7[0-9A-F]{2}( [0-9A-F]{4}){1,20}|[0-9A-F]{4}( [0-9A-F]{4}){0,39})$/.test(p.c)) { pedido = { id: p.id, c: p.c }; pedPos = 0; pedUlt = p.id; }
    okEm = Date.now(); if (manda) pinta('Enviando ao vivo');
  } catch (e) { if (manda) pinta(Date.now() - okEm > 8000 ? 'Sem envio: ' + (e.name === 'AbortError' ? 'internet lenta' : e.message) : undefined); }
  clearTimeout(t); enviando = false;
}, 1200);
telas(); try { const g = JSON.parse(guarda('mapPos') || 'null'); if (g && g[0] === 14) mapPos = mapSalvo = g[1]; } catch { /* nada guardado */ }
addEventListener('hashchange', leCfg); pinta(); leCfg();
$('fa').onclick = () => { faults = true; $('fa').disabled = true; $('dtc').textContent = 'Lendo falhas…'; };
$('cp').onclick = async () => { const t = lines.join('\n'); $('log').textContent = t; try { await navigator.clipboard.writeText(t); $('cp').textContent = 'Copiado'; } catch { document.querySelector('details').open = true; $('cp').textContent = 'Copie o texto abaixo'; } setTimeout(() => $('cp').textContent = 'Copiar diagnóstico', 2500); };
if (!navigator.bluetooth) st('Este navegador não tem Bluetooth. Abra esta página no Bluefy.', 'er');
$('ver').textContent = 'Versão ' + VERSAO;
