'use strict';
// O preparador: cruza os sistemas e devolve o parecer. Sem tela e sem Bluetooth, para poder testar no Node.
// nível: -1 sem leitura, 0 certo, 1 atenção, 2 grave.
// Os limites são nossos e conservadores. Não são números da fábrica nem do preparador.
const LIM = {
  alta: [.94, .88],      // pressão da alta: parte do pedido entregue com o pé embaixo
  altaSem: [215, 190],   // a mesma coisa, em bar, quando o carro não informa o pedido
  baixa: [.92, .85],
  corr: [15, 22],        // correção de combustível com o pé embaixo (o módulo trava em 25)
  pobre: [.04, .08],     // mistura real acima da pedida com o pé embaixo
  leve: [12, 20],        // correção média em carga leve
  turboFalta: [.9, .82], turboSobra: [1.1, 1.18],
  agua: [105, 112], ar: [65, 80], oleo: [125, 135], egt: [880, 950],
};
const ORDEM = ['Combustível', 'Mistura', 'Detonação', 'Ignição', 'Temperaturas', 'Turbo', 'Bateria', 'Códigos e EPC', 'Câmbio'];
const nums = l => l.filter(Number.isFinite);
const meio = a => { const b = nums(a).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const N1 = v => v.toFixed(1).replace('.', ','), N2 = v => v.toFixed(2).replace('.', ','), R = Math.round;
const pct = v => R(v * 100) + '%';
const sinal = v => (R(v) > 0 ? '+' : R(v) < 0 ? '−' : '') + Math.abs(R(v)) + '%';
const MIL = v => String(R(v)).replace(/(\d)(\d{3})$/, '$1.$2');
const forteEm = x => x.borb > 60 && x.map > 140;
const pior = (v, [a, b], sobe = true) => v === null || v === undefined ? 0 : sobe ? (v >= b ? 2 : v >= a ? 1 : 0) : (v < b ? 2 : v < a ? 1 : 0);
// O pior valor que se repetiu em duas leituras seguidas. Uma leitura sozinha pode ser estragada.
function firme(l, baixo) { let p = null; for (let i = 1; i < l.length; i++) if (Number.isFinite(l[i]) && Number.isFinite(l[i - 1])) { const q = baixo ? Math.max(l[i], l[i - 1]) : Math.min(l[i], l[i - 1]); p = p === null ? q : baixo ? Math.min(p, q) : Math.max(p, q); } return p; }
const horaDe = ms => { const d = new Date(ms), z = n => String(n).padStart(2, '0'); return `${z(d.getDate())}/${z(d.getMonth() + 1)} às ${z(d.getHours())}:${z(d.getMinutes())}`; };

// Resume uma puxada. linhas: [{ ms, rpm, kmh, map, ... }] só do trecho com o pé embaixo.
function resumePuxada(l, extra = {}) {
  const t0 = l[0].ms, c = l.filter(x => x.ms - t0 >= 600), alto = l.filter(x => x.rpm >= 4000);
  const o = { em: t0, dur: (l.at(-1).ms - t0) / 1000, giro: Math.max(...nums(l.map(x => x.rpm))), kmh0: l[0].kmh, kmh1: l.at(-1).kmh, turbo: Math.max(...nums(l.map(x => x.map))), ...extra };
  const raz = c.map(x => x.trilho > 0 && x.altap > 0 ? x.trilho / x.altap : NaN);
  o.razao = firme(raz, true); o.trilho = firme(c.map(x => x.trilho), true); o.pedido = Math.max(0, ...nums(c.map(x => x.altap))) || null;
  o.corr = firme(c.map(x => x.stft)); o.pobre = firme(c.map(x => x.lamb < .97 ? x.lamr - x.lamb : NaN));
  o.ponto = meio(alto.map(x => x.ponto)); o.volts = firme(c.map(x => x.ecu), true);
  const rt = c.map(x => x.map > 0 && x.mapp > 0 ? x.map / x.mapp : NaN); o.turboRazao = meio(rt);
  // Onde a alta começou a cair e o que a bomba de baixa fazia antes e depois.
  const ruim = i => o.razao !== null ? raz[i] < LIM.alta[0] && (raz[i + 1] ?? raz[i - 1]) < LIM.alta[0] : c[i].trilho < LIM.altaSem[0] && c[i].rpm > 4000;
  const k = c.findIndex((x, i) => ruim(i));
  if (k >= 0) {
    const q = c[k]; o.queda = { rpm: q.rpm, map: q.map, trilho: q.trilho, altap: q.altap ?? null, lamb: q.lamb ?? null };
    const seg = c.slice(k), m = seg.reduce((a, x) => (x.trilho ?? 999) < (a.trilho ?? 999) ? x : a, seg[0]); o.fundo = { rpm: m.rpm, trilho: m.trilho, altap: m.altap ?? null };
    const d0 = c.slice(0, k).map(x => x.bduty).filter(Number.isFinite), d1 = l.slice(l.indexOf(q)).map(x => x.bduty).filter(Number.isFinite);
    o.cmd0 = d0.length ? d0.at(-1) : null; o.cmd1 = d1.length ? Math.max(...d1) : null;
    o.bped0 = meio(c.slice(Math.max(0, k - 4), k).map(x => x.baixap)); o.bped1 = meio(seg.map(x => x.baixap));
  }
  const rb = c.map(x => x.baixad > 0 && x.baixap > 0 ? x.baixad / x.baixap : NaN); o.baixa = firme(rb, true);
  if (o.baixa !== null) { const kb = rb.findIndex((v, i) => v < LIM.baixa[0] && (rb[i + 1] ?? rb[i - 1]) < LIM.baixa[0]); o.baixaAntes = kb >= 0 && (k < 0 || kb <= k); }
  const kn = c.map(x => Math.min(...nums([x.kn1, x.kn2, x.kn3, x.kn4, x.kr1, x.kr2, x.kr3, x.kr4]))); o.kn = firme(kn.map(v => Number.isFinite(v) ? v : NaN), true);
  o.vale = o.giro >= 4500 && alto.length >= 5 && o.trilho !== null;
  o.nivel = !o.vale ? -1 : Math.max(o.razao !== null ? pior(o.razao, LIM.alta, false) : pior(o.trilho, LIM.altaSem, false), pior(o.corr, LIM.corr), pior(o.pobre, LIM.pobre));
  return o;
}
// Qual das bombas limita. Só afirma com a pressão real da baixa; sem ela, no máximo aponta uma suspeita.
function qualBomba(p) {
  if (!p?.queda) return null;
  if (p.baixa !== null && p.baixa !== undefined) {
    if (p.baixaAntes) return { t: 'A bomba de baixa caiu primeiro', cert: 'média', prova: `A baixa entregou ${pct(p.baixa)} do pedido antes de a alta cair.`, falta: 'Repetir a medida para confirmar.' };
    if (p.baixa >= LIM.baixa[0]) return { t: 'O limite está na bomba de alta', cert: 'média', prova: `A baixa manteve ${pct(p.baixa)} do pedido enquanto a alta caía.`, falta: 'Repetir a medida para confirmar.' };
  }
  const falta = 'Pressão real da bomba de baixa. O módulo do motor não oferece essa leitura: 3.219 códigos perguntados. Só manômetro ou sensor à parte resolve.';
  if (p.cmd1 >= 80 && p.cmd0 !== null && p.cmd1 - p.cmd0 >= 10 && !(p.bped1 > p.bped0 * 1.1)) return { t: 'Suspeita na bomba de baixa', cert: 'baixa', prova: `O comando dela foi de ${R(p.cmd0)}% para ${R(p.cmd1)}% sem o pedido subir.`, falta };
  if (p.cmd1 !== null && p.cmd1 !== undefined && p.cmd1 < 75) return { t: 'Sinal fraco contra a bomba de alta', cert: 'baixa', prova: `A baixa ainda tinha folga: comando em ${R(p.cmd1)}%.`, falta };
  return { t: 'Não sei qual das duas limita', cert: 'baixa', prova: 'Sem leitura que separe as duas.', falta };
}

// c: { h: últimas leituras, v: valores frescos, ult: última puxada que vale, cod, mod, mf: { ses, min, total }, vivo: { kn, pi, knValor, knLidas }, cambio }
function analisa(c) {
  const { h, v, ult, cod, mod, mf, vivo = {} } = c, o = [];
  const poe = (s, n, t, x = {}) => o.push({ s, n, t, ...x });
  const L = h.filter(x => x.rpm > 600 && x.map <= 120 && x.lamb > .95 && x.lamb < 1.05), rodando = v.rpm > 400;
  const raz = (a, b) => meio(L.map(x => x[a] > 0 && x[b] > 0 ? x[a] / x[b] : NaN));
  const quando = ult ? horaDe(ult.em) : '', eta = ult?.eta ? `, etanol ${R(ult.eta)}%` : '';

  // Combustível: a baixa alimenta a alta, então as duas são julgadas juntas.
  const leveAlta = L.length > 20 ? raz('trilho', 'altap') : null, leveBaixa = L.length > 20 ? raz('baixad', 'baixap') : null;
  const nAlta = !ult ? 0 : ult.razao !== null ? pior(ult.razao, LIM.alta, false) : pior(ult.trilho, LIM.altaSem, false);
  const oqComb = 'Duas bombas em fila: a de baixa, no tanque, alimenta a de alta, no motor.';
  if (leveAlta !== null && leveAlta < .8 || leveBaixa !== null && leveBaixa < LIM.baixa[1]) {
    const b = leveBaixa !== null && leveBaixa < LIM.baixa[1];
    poe('Combustível', 2, 'Pressão baixa até com o pé leve', { grande: pct(b ? leveBaixa : leveAlta), oque: oqComb, prova: `A bomba de ${b ? 'baixa' : 'alta'} entrega ${pct(b ? leveBaixa : leveAlta)} do pedido em carga leve.`, cert: 'alta', acao: 'Não force o motor. Leve para medir a pressão com manômetro.' });
  } else if (nAlta > 0) {
    const q = qualBomba(ult), f = ult.fundo ?? {};
    poe('Combustível', nAlta, nAlta === 2 ? 'Falta combustível com o pé embaixo' : 'Combustível no limite com o pé embaixo', {
      linha: f.altap ? `Recebeu ${R(f.trilho)} de ${R(f.altap)} bar` : `Caiu até ${R(f.trilho ?? ult.trilho)} bar`, grande: f.altap ? pct(f.trilho / f.altap) : R(f.trilho ?? ult.trilho) + ' bar', oque: oqComb,
      prova: `${quando}${eta}: ` + (f.altap ? `a ${MIL(f.rpm)} giros o motor pediu ${R(f.altap)} bar e recebeu ${R(f.trilho)}.` : `a pressão caiu até ${R(f.trilho ?? ult.trilho)} bar a ${MIL(f.rpm ?? ult.giro)} giros. O pedido não foi lido.`) + (ult.corr >= LIM.corr[1] ? ` A correção chegou a ${sinal(ult.corr)}, o teto do módulo.` : ''),
      cert: 'alta na queda, ' + (q?.cert ?? 'baixa') + ' na causa', bomba: q,
      acao: 'Não use o pé embaixo até o fim. Peça à oficina para medir a pressão da bomba de baixa com manômetro, em carga, no dinamômetro.', falta: q?.falta });
  } else if (ult) poe('Combustível', 0, 'A pressão segurou com o pé embaixo', { grande: ult.razao !== null ? pct(ult.razao) : R(ult.trilho) + ' bar', oque: oqComb, prova: `${quando}${eta}: mínimo de ${R(ult.trilho)} bar até ${MIL(ult.giro)} giros.`, cert: 'média, é uma medida só', acao: 'Nada a fazer.' });
  else if (L.length > 8) poe('Combustível', 0, 'Certo com o pé leve', { grande: leveAlta !== null ? pct(leveAlta) : R(meio(L.map(x => x.trilho)) ?? 0) + ' bar', oque: oqComb, prova: leveAlta !== null ? `A bomba de alta entrega ${pct(leveAlta)} do pedido em carga leve.` : `Bomba de alta em ${R(meio(L.map(x => x.trilho)) ?? 0)} bar.`, cert: 'alta em carga leve', acao: 'Nada a fazer.', falta: 'Medida com o pé embaixo acima de 4.500 giros.' });
  else poe('Combustível', -1, 'Juntando leituras', { oque: oqComb, falta: 'Alguns segundos com o motor ligado.' });

  // Mistura
  const cl = L.length > 20 ? meio(L.map(x => x.stft + (x.ltft ?? 0))) : null, nCorr = ult ? pior(ult.corr, LIM.corr) : 0, nPobre = ult ? pior(ult.pobre, LIM.pobre) : 0, nCl = v.agua < 70 || cl === null ? 0 : pior(Math.abs(cl), LIM.leve);
  const oqMis = 'Quanto ar e quanto combustível. Mistura pobre com o pé embaixo esquenta e pode quebrar o motor.';
  if (nPobre || nCorr) poe('Mistura', Math.max(nPobre, nCorr), nPobre ? 'Ficou pobre com o pé embaixo' : 'O módulo compensou demais', { grande: ult.corr !== null ? sinal(ult.corr) : N2(ult.pobre), oque: oqMis, prova: `${quando}${eta}: ` + [ult.corr !== null ? `correção de ${sinal(ult.corr)}` : '', ult.pobre > 0 ? `mistura real ${N2(ult.pobre)} acima da pedida` : ''].filter(Boolean).join(' e ') + '.', cert: 'alta', acao: 'Não use o pé embaixo até o fim. Resolva o combustível primeiro.' });
  else if (nCl) poe('Mistura', nCl, cl > 0 ? 'Módulo pondo combustível demais' : 'Módulo tirando combustível demais', { grande: sinal(cl), oque: oqMis, prova: `Correção média de ${sinal(cl)} em carga leve nos últimos 2 minutos.`, cert: 'média', acao: cl > 0 ? 'Procurar entrada de ar falsa e pressão baixa. Abasteceu agora? O módulo pode estar se adaptando.' : 'Conferir a válvula de purga e se há bico vazando. Abasteceu agora? O módulo pode estar se adaptando.' });
  else if (ult || cl !== null) poe('Mistura', 0, 'No alvo', { grande: cl !== null ? sinal(cl) : sinal(ult.corr ?? 0), oque: oqMis, prova: [cl !== null ? `Correção de ${sinal(cl)} em carga leve.` : '', ult ? `Com o pé embaixo, ${quando}: correção máxima de ${sinal(ult.corr ?? 0)}.` : ''].filter(Boolean).join(' '), cert: ult ? 'alta' : 'alta em carga leve', acao: 'Nada a fazer.', falta: ult ? undefined : 'Medida com o pé embaixo.' });
  else poe('Mistura', -1, v.agua < 70 ? 'Motor frio, ainda não dá' : 'Juntando leituras', { oque: oqMis, falta: 'Cerca de 10 segundos com o motor quente em carga leve.' });

  // Detonação: um código que nunca muda não prova nada.
  const oqDet = 'Explosão fora de hora dentro do cilindro. O módulo atrasa o ponto para se proteger.';
  const pnov = [1, 2, 3, 4].filter(n => vivo.piIni && (v['pi' + n] > vivo.piIni[n - 1] || v['pt' + n] > vivo.ptIni?.[n - 1])), pt = [1, 2, 3, 4].filter(n => v['pt' + n] > 0).map(n => `${v['pt' + n]} no cil. ${n}`);
  if (pnov.length) poe('Detonação', 2, 'Pré-ignição registrada', { grande: 'cil. ' + pnov.join(' e '), oque: oqDet, prova: `O contador do módulo subiu no cilindro ${pnov.join(' e ')}.`, cert: 'média', acao: 'Tire o pé e não force mais o motor. Fale com o preparador antes de voltar a usar.' });
  else if (vivo.kn && ult && ult.kn !== null) { const n = ult.kn <= -6 ? 2 : ult.kn <= -3 ? 1 : 0; poe('Detonação', n, n ? 'O módulo atrasou o ponto' : 'Sem atraso importante', { grande: N1(ult.kn) + '°', oque: oqDet, prova: `${quando}${eta}: até ${N1(-ult.kn)}° tirados, no código que se mexeu.`, cert: 'baixa, o nome do código ainda não está provado', acao: n ? 'Não use o pé embaixo até o fim. Leve esta leitura ao preparador.' : 'Nada a fazer.' }); }
  else poe('Detonação', -1, 'Não consigo ver', { oque: oqDet, prova: vivo.knLidas > 20 ? `O único código que respondeu (13F4) ficou parado em ${N1(vivo.knValor)}° em ${vivo.knLidas} leituras. Valor que nunca muda não serve de prova.` + (pt.length ? ` Pré-ignição antiga no contador do módulo: ${pt.join(', ')}.` : '') : 'Nenhum código de detonação deste módulo foi confirmado.', cert: '', acao: 'Trate como desconhecido. Não use etanol mais baixo contando com esta leitura.', falta: 'Ver se os quatro códigos candidatos (10E2 a 10E5) se mexem com o pé embaixo. Com o pé leve estão em zero, como se espera.' });

  // Ignição
  const oqIgn = 'Falha de ignição: o cilindro não queimou a mistura naquela volta.';
  if (mf && v.mf1 !== undefined) {
    const s = mf.ses.reduce((a, b) => a + b, 0), tot = mf.total.reduce((a, b) => a + b, 0), k = mf.total.indexOf(Math.max(...mf.total)), parte = tot ? mf.total[k] / tot : 0, carga = ult?.mfPe ? ult.mfPe.reduce((a, b) => a + b, 0) : 0, solto = ult?.mf ? ult.mf.reduce((a, b) => a + b, 0) - carga : 0, taxa = mf.min > 2 ? s / mf.min : 0;
    const lista = l => l.map((x, i) => `cil. ${i + 1}: ${x}`).join(', '), dados = `Desde que conectou: ${s} em ${R(mf.min)} min (${lista(mf.ses)}).`;
    if (carga >= 2) poe('Ignição', carga >= 4 ? 2 : 1, 'Falhou com o pé embaixo', { grande: carga + '×', oque: oqIgn, prova: `${quando}: ${lista(ult.mfPe)}, com o pé embaixo. ${dados}`, cert: 'média', acao: 'Conferir vela e folga do cilindro que mais falhou, com o motor frio.' });
    else if (solto >= 2 && ult.mfPe) poe('Ignição', 0, 'Falhas só ao soltar o pé', { grande: solto + '×', oque: oqIgn, prova: `${quando}: nenhuma ou uma com o pé embaixo. Ao soltar: ${solto}. Este carro tem pops and bangs, que queima fora de hora de propósito. ${dados}`, cert: 'média', acao: 'Nada a fazer.' });
    else if (solto >= 2) poe('Ignição', 1, 'Falhou na puxada ou ao soltar', { grande: solto + '×', oque: oqIgn, prova: `${quando}: ${lista(ult.mf)}. Essa puxada não separa falha com carga de pops and bangs. ${dados}`, cert: 'baixa', acao: 'Repetir a puxada: agora a página separa as duas.' });
    else if (s >= 5 && taxa > 2 && !(v.agua < 70)) poe('Ignição', 1, 'Falhando mais que o normal dele', { grande: s + '×', oque: oqIgn, prova: `${dados} O normal deste carro é perto de 1 por minuto.`, cert: 'média', acao: 'Conferir vela e bobina do cilindro que mais falhou.' });
    else if (tot >= 20 && parte >= .45) poe('Ignição', 1, `Cilindro ${k + 1} falha mais que os outros`, { grande: pct(parte), oque: oqIgn, prova: `${mf.total[k]} das ${tot} falhas já registradas (${lista(mf.total)}).`, cert: 'média', acao: `Conferir vela e bobina do cilindro ${k + 1}. Trocar a bobina de lugar mostra se a falha vai junto.` });
    else poe('Ignição', 0, s ? 'Dentro do normal dele' : 'Sem falhas', { grande: s + '×', oque: oqIgn, prova: dados, cert: 'alta', acao: 'Nada a fazer.' });
  } else poe('Ignição', -1, 'Sem leitura', { oque: oqIgn, falta: 'Contador de falhas por cilindro.' });

  // Turbo
  const oqTur = 'A pressão que o motor pede e a que o turbo entrega.', lt = L.length > 20 ? raz('map', 'mapp') : null;
  if (ult && ult.turboRazao) { const x = ult.turboRazao, n = x < 1 ? pior(x, LIM.turboFalta, false) : pior(x, LIM.turboSobra); poe('Turbo', n, n ? (x < 1 ? 'Turbo abaixo do pedido' : 'Turbo acima do pedido') : 'Entrega o pedido', { grande: pct(x), oque: oqTur, prova: `${quando}: máximo de ${N2((ult.turbo - (v.baro ?? 94)) / 100)} bar, ${pct(x)} do pedido.`, cert: 'média', acao: n ? (x < 1 ? 'Procurar vazamento nas mangueiras do turbo.' : 'Não use o pé embaixo. Conferir a válvula de alívio do turbo.') : 'Nada a fazer.' }); }
  else if (lt !== null) poe('Turbo', 0, 'Certo com o pé leve', { grande: pct(lt), oque: oqTur, prova: `Pressão no coletor em ${pct(lt)} do pedido, em carga leve.`, cert: 'alta em carga leve', acao: 'Nada a fazer.', falta: 'Medida com o pé embaixo.' });
  else poe('Turbo', -1, 'Juntando leituras', { oque: oqTur, falta: 'Pressão pedida e real por alguns segundos.' });

  // Temperaturas
  if (v.agua !== undefined) {
    const l = [['Água', v.agua, LIM.agua], ['Ar', v.ar, LIM.ar], ['Óleo', v.oleo, LIM.oleo], ['Escape', v.egt, LIM.egt]].filter(x => Number.isFinite(x[1])), p = l.map(x => [pior(x[1], x[2]), ...x]).sort((a, b) => b[0] - a[0])[0];
    poe('Temperaturas', p[0], p[0] ? `${p[1]} quente demais` : v.agua < 70 ? 'Motor frio' : 'Tudo na faixa', { grande: R(p[0] ? p[2] : v.agua) + '°', oque: 'Água, ar que entra, óleo e escape.', prova: l.map(x => `${x[0]} ${R(x[1])}°`).join(', ') + '.', cert: p[1] === 'Óleo' || p[1] === 'Escape' ? 'média' : 'alta', acao: p[0] === 2 ? (p[1] === 'Água' ? 'Pare em lugar seguro e desligue o motor.' : 'Tire o pé e deixe esfriar andando leve.') : p[0] ? 'Alivie até baixar.' : v.agua < 70 ? 'Ande leve até esquentar.' : 'Nada a fazer.' });
  } else poe('Temperaturas', -1, 'Sem leitura', { falta: 'Temperatura da água.' });

  // Bateria
  const e = meio(h.slice(-60).map(x => x.ecu)) ?? v.ecu ?? null;
  if (e !== null) { const n = rodando ? (e < 11.8 || e > 15.5 ? 2 : e < 12.4 || e > 15.1 ? 1 : 0) : (e < 11.5 ? 2 : e < 12 ? 1 : 0); poe('Bateria', n, n ? (e > 15 ? 'Tensão alta demais' : 'Tensão baixa') : 'Tensão boa', { grande: N1(e) + ' V', oque: 'Bateria e alternador. Tensão baixa enfraquece bobina e bomba de combustível.', prova: `${N1(e)} volts no módulo, motor ${rodando ? 'ligado' : 'desligado'}.`, cert: 'alta', acao: n ? 'Testar bateria e alternador.' : 'Nada a fazer.' }); }
  else poe('Bateria', -1, 'Sem leitura', { falta: 'Tensão do módulo.' });

  // Códigos e EPC
  const cs = cod ? [...new Set([...(cod.conf ?? []), ...(cod.pend ?? [])])] : null, oqEpc = 'Os códigos que o motor guardou. A luz EPC é aviso do controle do motor.';
  const mm = mod?.o?.find(x => x.nome === 'Motor'), extras = mm?.l?.filter(x => !cs?.includes(x.c) && !cs?.includes(NUM(x))) ?? [], volante = mm?.l?.some(x => ['P1647', 'P0568'].includes(NUM(x)));
  const faltaEpc = !mod ? 'Os módulos ainda não foram lidos. Leia parado, com a ignição ligada e o motor desligado.' : !mm?.l ? 'O módulo do motor não respondeu à leitura completa. Leia de novo com o motor desligado.' : mod.o.find(x => x.nome === 'Coluna de direção')?.l ? undefined : 'A coluna de direção não respondeu neste endereço.';
  if (cs === null) poe('Códigos e EPC', -1, 'Ainda não lidos', { oque: oqEpc, falta: faltaEpc });
  else if (volante) poe('Códigos e EPC', 1, 'EPC: o volante não bate com a codificação', { linha: cs.includes('P0444') ? 'Volante e válvula de purga' : 'Codificação do volante', grande: String(cs.length + extras.length), oque: oqEpc, prova: [...cs.map(x => x + ': ' + NOMEDTC(x)), ...extras.map(x => DIZ(x, 'Motor') + (x.agora ? ' (ativo)' : ' (gravado)'))].join('. ') + '.', cert: 'alta: com o volante original a luz não acende', acao: 'Levar a quem faz codificação para acertar volante e piloto automático. Esta página não grava nada.' + (cs.includes('P0444') ? ' Com o motor desligado, conferir também o conector da válvula de purga.' : ''), falta: faltaEpc });
  else { const t = cs.length + extras.length; poe('Códigos e EPC', t ? 1 : 0, t ? (cs.length === 1 && !extras.length ? (SIGLA[cs[0]] ?? `Código ${cs[0]} gravado`) : `${t} códigos no motor`) : 'Nenhum código no motor', { grande: cs[0] ?? extras[0]?.c ?? '0', oque: oqEpc, prova: [...cs.map(x => x + (NOMEDTC(x) ? ': ' + NOMEDTC(x) : '')), ...extras.map(x => DIZ(x, 'Motor'))].join('. ') || 'O motor não tem código confirmado nem pendente.', cert: 'alta no código, a causa não está provada', acao: cs.includes('P0444') ? 'Com o motor desligado, conferir o conector e a válvula de purga do tanque.' : t ? 'Ver a tela Códigos.' : 'Nada a fazer.', falta: faltaEpc }); }

  // Câmbio
  const cb = mod?.o?.find(x => x.nome === 'Câmbio');
  if (cb?.l) poe('Câmbio', cb.l.length ? 1 : 0, cb.l.length ? 'Há código gravado' : 'Sem código gravado', { grande: String(cb.l.length), oque: 'Câmbio automático Aisin de 6 marchas.', prova: `Lido em ${horaDe(mod.em)}` + (cb.l.length ? ': ' + cb.l.map(x => DIZ(x, 'Câmbio')).join('. ') : ', nenhum código.'), cert: 'alta nos códigos', acao: cb.l.length ? 'Ver a tela Módulos.' : 'Nada a fazer.', falta: 'Temperatura do óleo do câmbio: ainda sem código conhecido para este modelo.' });
  else poe('Câmbio', -1, 'Ainda não lido', { oque: 'Câmbio automático.', falta: 'Ler os módulos, parado e com o motor desligado.' });
  return o.sort((a, b) => ORDEM.indexOf(a.s) - ORDEM.indexOf(b.s));
}
const SIGLA = { P0444: 'Válvula de purga do tanque' };
let NOMEDTC = () => '', DIZ = x => x.c, NUM = x => x.c;
if (typeof module !== 'undefined') { const d = require('./dados.js'); NOMEDTC = c => d.SIGNIF[c]; DIZ = d.dizDtc; NUM = x => d.NUMVW[x.cru]; }
else { NOMEDTC = c => SIGNIF[c]; DIZ = dizDtc; NUM = x => NUMVW[x.cru]; }

// A frase do topo: um problema só, o pior.
function manchete(o) {
  const r = o.filter(x => x.n > 0).sort((a, b) => b.n - a.n || ORDEM.indexOf(a.s) - ORDEM.indexOf(b.s)), cego = o.filter(x => x.n < 0).map(x => x.s.toLowerCase());
  const nv = cego.length ? 'Sem leitura: ' + cego.join(', ') + '.' : '';
  if (!r.length) { const bons = o.filter(x => x.n === 0).length; return bons < 3 ? { n: -1, t: 'Lendo o carro', sub: 'O parecer sai em alguns segundos.' } : { n: 0, t: 'Tudo certo', sub: (o.some(x => /pé leve/.test(x.t)) ? 'Com o pé leve. ' : '') + nv || 'Nenhum aviso agora.' }; }
  const p = r[0]; return { n: p.n, t: p.t, sub: p.acao.split('. ')[0].replace(/\.$/, '') + '.', mais: r.length - 1, s: p.s };
}
// Perigo na hora, com o pé embaixo. Pede duas leituras seguidas.
function perigo(h) {
  const u = h.slice(-3), dois = f => u.length >= 2 && u.slice(-2).every(f), a = u.at(-1);
  if (dois(x => x.agua >= LIM.agua[1])) return { t: 'Água a ' + R(a.agua) + '°', sub: 'Pare em lugar seguro e desligue o motor.' };
  if (!dois(x => forteEm(x) && x.cg >= 600)) return null;
  if (dois(x => x.trilho > 0 && x.altap > 0 && x.trilho < x.altap * LIM.alta[1]) ) return { t: 'Alivie o pé', sub: `Falta combustível: ${R(a.trilho)} de ${R(a.altap)} bar.` };
  if (dois(x => x.trilho > 0 && !(x.altap > 0) && x.rpm > 3500 && x.trilho < LIM.altaSem[1])) return { t: 'Alivie o pé', sub: `Falta combustível: ${R(a.trilho)} bar.` };
  if (dois(x => x.stft >= LIM.corr[1])) return { t: 'Alivie o pé', sub: `Correção de combustível em ${sinal(a.stft)}.` };
  if (dois(x => x.lamb < .97 && x.lamr - x.lamb >= LIM.pobre[1])) return { t: 'Alivie o pé', sub: 'Mistura pobre com o pé embaixo.' };
  return null;
}
if (typeof module !== 'undefined') module.exports = { analisa, manchete, perigo, resumePuxada, qualBomba, forteEm, LIM, horaDe, meio, firme };
