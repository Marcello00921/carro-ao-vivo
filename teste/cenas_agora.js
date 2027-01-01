module.exports = {
  async puxada31(t) {
    const d = t.trecho('2026-12-31T08:01:10', '2026-12-31T08:02:30'), p = await t.abre(t.ctx, { linhas: d.l, fixo: t.FIXO, cod: t.COD }, { inicio: d.a });
    t.ok('o link pessoal some do endereço e fica guardado', await p.evaluate(() => location.hash === '' && !!localStorage.getItem('cfg')));
    await t.foto(p, 'agora_0_desconectado'); const t0 = Date.now(); await p.click('#go'); await p.waitForFunction(() => E.ligado, null, { timeout: 30000 }); console.log('      conectou em', Date.now() - t0, 'ms');
    await p.waitForFunction(() => manchete(E.parecer).n >= 0, null, { timeout: 15000 }); console.log('      primeiro parecer em', Date.now() - t0, 'ms:', await t.frase(p));
    await p.waitForFunction(() => E.perigo, null, { timeout: 40000 }).then(() => t.ok('avisa na hora, com o pé embaixo', true)).catch(() => t.ok('avisa na hora, com o pé embaixo', false));
    await p.waitForTimeout(150); await t.foto(p, 'agora_1_alivie');
    await p.waitForFunction(() => E.puxadas.length > 0, null, { timeout: 20000 }); await p.waitForFunction(() => !E.perigo, null, { timeout: 12000 }); await t.espera(2500);
    const o = await p.evaluate(() => { const x = E.puxadas.at(-1); return { r: x.razao, n: x.nivel, l: x.l.length, dur: x.dur, q: qualBomba(x)?.t, t: E.parecer }; }); console.log('     ', JSON.stringify(o).slice(0, 200));
    t.ok('frase do topo', /Falta combustível/.test(await t.frase(p)), await t.frase(p)); t.ok('nível grave e pressão abaixo de 88%', o.n === 2 && o.r < .88);
    t.ok('detonação aparece como não vista', o.t.find(x => x.s === 'Detonação').n === -1);
    t.ok('as 2 falhas do cilindro 4 contam nesta puxada', await p.evaluate(() => E.puxadas.at(-1).mf[3] === 2) && o.t.find(x => x.s === 'Ignição').n === 1);
    t.ok('rolagem lateral não existe', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await t.foto(p, 'agora_2_depois'); await t.foto(p, 'agora_2_inteira', true); await p.click('.card button'); await t.espera(700); await p.evaluate(() => scrollTo(0, 330)); await t.espera(200); await t.foto(p, 'agora_3_aberto');
    const cm = await p.evaluate(() => __cmds.filter(c => !PODE.test(c)).length); t.ok('nenhum comando fora da lista de leitura', cm === 0);
    t.ok('sem varredura com o motor ligado', await p.evaluate(() => mapPos === 0)); const pux = p.envios.find(e => e.d.puxada); t.ok('puxada enviada', !!pux); t.ok('envio cabe no servidor', Math.max(...p.envios.map(e => e.tam)) < 40000, Math.max(...p.envios.map(e => e.tam))); t.ok('sem erro na página', !p.erros.length, p.erros.join(' | '));
    await p.reload(); await p.waitForSelector('#go'); await t.espera(800); t.ok('fechou e abriu: ainda diz o problema', /Falta combustível/.test(await t.frase(p))); await t.foto(p, 'agora_4_reaberto');
  },
  async calmo(t) {
    const d = t.trecho('2026-12-31T08:11:20', '2026-12-31T08:13:33'), p = await t.abre(t.ctx, { linhas: d.l, fixo: t.FIXO }, { inicio: d.a }); await p.click('#go'); await p.waitForFunction(() => E.ligado, null, { timeout: 30000 }); await t.espera(22000);
    t.ok('sem código e sem puxada: Tudo certo', await t.frase(p) === 'Tudo certo', await t.frase(p)); await t.foto(p, 'agora_5_certo'); t.ok('sem erro na página', !p.erros.length, p.erros.join(' | '));
  },
  async internet(t) {
    const rede = { ligada: true }, d = t.trecho('2026-12-31T08:11:20', '2026-12-31T08:13:33'), p = await t.abre(t.ctx, { linhas: d.l, fixo: t.FIXO }, { inicio: d.a, rede }); await p.click('#go'); await p.waitForFunction(() => E.ligado, null, { timeout: 30000 }); await t.espera(6000);
    rede.ligada = false; await t.espera(15000); const g = await p.evaluate(() => fila.length); t.ok('sem internet, a fila cresce', g >= 4, g); await t.espera(500);
    await p.evaluate(() => { fechaAm(); }); await t.espera(400); const antes = await p.evaluate(() => fila.filter(x => x.tipo === 'am').flatMap(x => x.dado.l.map(y => y[0] + x.dado.t0))); await p.reload(); await p.waitForSelector('#go'); await t.espera(1500); t.ok('fechou a página sem internet e a fila ficou', await p.evaluate(() => fila.length) >= g);
    rede.ligada = true; await p.waitForFunction(() => fila.length === 0, null, { timeout: 30000 }).catch(() => {}); const ch = new Set(p.envios.flatMap(e => (e.d.am?.l ?? []).map(y => y[0] + e.d.am.t0))), perdeu = antes.filter(x => !ch.has(x)).length; t.ok('voltou a internet: nada se perdeu', perdeu === 0 && antes.length > 20, `${antes.length} amostras, ${perdeu} perdidas`);
  },
  async estragado(t) {
    const d = t.trecho('2026-12-31T08:11:20', '2026-12-31T08:13:33'), p = await t.abre(t.ctx, { linhas: d.l, fixo: t.FIXO, estraga: .08 }, { inicio: d.a }); await p.click('#go'); await p.waitForFunction(() => E.ligado, null, { timeout: 60000 }); await t.espera(45000);
    const o = await p.evaluate(() => ({ e: __sim.estragadas, l: E.ligado, n: hist.length, t: manchete(E.parecer), m: Math.max(...hist.map(x => x.rpm ?? 0)) })); t.ok('8% de respostas estragadas: segue ligado, sem alarme falso', o.l && o.n > 20 && o.t.n < 1 && o.e > 10, JSON.stringify(o)); t.ok('sem erro na página', !p.erros.length, p.erros.join(' | '));
  },
  async queda(t) {
    const d = t.trecho('2026-12-31T08:11:20', '2026-12-31T08:13:33'), p = await t.abre(t.ctx, { linhas: d.l, fixo: t.FIXO, mudo: [14000, 19000] }, { inicio: d.a }); await p.click('#go'); await p.waitForFunction(() => E.ligado, null, { timeout: 30000 }); await p.waitForFunction(() => document.querySelector('#frase b').textContent === 'Sem leitura do carro', null, { timeout: 20000 }).then(() => t.ok('leitor mudo: a tela diz, não mostra número velho', true)).catch(() => t.ok('leitor mudo: a tela diz, não mostra número velho', false));
    await t.espera(9000); t.ok('voltou sozinho do silêncio', await p.evaluate(() => E.ligado && Date.now() - ultimoBom < 2000)); await p.evaluate(() => __derruba()); await p.waitForFunction(() => !E.ligado, null, { timeout: 5000 }); await p.waitForFunction(() => E.ligado, null, { timeout: 30000 }).then(() => t.ok('Bluetooth caiu e religou sozinho', true)).catch(() => t.ok('Bluetooth caiu e religou sozinho', false)); await p.click('#topo button'); await t.espera(500); t.ok('Parar para mesmo', !(await p.evaluate(() => E.ligado)));
  },
};
