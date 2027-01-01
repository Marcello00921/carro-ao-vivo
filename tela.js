'use strict';
// Desenha. Monta tudo aqui para funcionar mesmo se o celular guardou o HTML antigo.
const CSS = `
:root{color-scheme:dark;--bg:#0c0d0f;--c1:#17191d;--c2:#23262c;--ink:#fff;--dim:#b4bac4;--g:#3ddc84;--y:#ffc933;--r:#ff5747;--z:#8d96a3}
*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}
body{margin:0;padding:0;background:var(--bg);color:var(--ink);font:18px/1.4 -apple-system,system-ui,"Segoe UI",sans-serif;-webkit-text-size-adjust:100%}
main{max-width:640px;margin:auto;padding:max(10px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) calc(92px + env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left))}
h2{font-size:28px;line-height:1.1;margin:14px 0 12px;letter-spacing:-.02em}h3{font-size:20px;margin:22px 0 8px}p{margin:0}[hidden]{display:none!important}
button{font-family:inherit;font-size:18px;font-weight:700;line-height:1.1;color:inherit;border:0;background:none;min-height:48px;padding:0;text-align:left}button:focus-visible{outline:3px solid #fff;outline-offset:2px}button:disabled{opacity:.5}
.bt{display:block;width:100%;min-height:62px;border-radius:16px;background:#fff;color:#0c0d0f;font-size:21px;text-align:center;padding:0 16px;margin:12px 0}.bt.b2{background:var(--c2);color:#fff;font-size:18px;min-height:54px}
#topo{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;color:var(--dim);font-size:17px}#topo i{display:inline-block;width:11px;height:11px;border-radius:50%;background:var(--z);margin-right:9px}#topo.on i{background:var(--g)}#topo.er{color:var(--y)}#topo button{padding:0 14px;color:#fff;font-size:17px}
#frase{border-radius:22px;padding:20px 20px 18px;color:#0c0d0f;background:var(--z);min-height:168px;display:flex;flex-direction:column;justify-content:center}
#frase b{font-size:40px;line-height:1.02;letter-spacing:-.03em;font-weight:800;text-wrap:balance}#frase span{font-size:20px;line-height:1.25;font-weight:600;margin-top:10px}#frase small{font-size:16px;font-weight:600;margin-top:8px;opacity:.8}
#frase.n0{background:var(--g)}#frase.n1{background:var(--y)}#frase.n2{background:var(--r)}#frase.perigo{min-height:52vh}#frase.perigo b{font-size:68px}#frase.perigo span{font-size:28px}
#nums{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0}#nums div{background:var(--c1);border-radius:14px;padding:10px 8px}#nums b{display:block;font-size:24px;line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.02em}#nums span{color:var(--dim);font-size:15px}
.card{background:var(--c1);border-radius:16px;margin:8px 0;overflow:hidden}.card>button{display:grid;grid-template-columns:40px 1fr auto;gap:12px;align-items:center;width:100%;padding:12px 14px 12px 12px;min-height:68px}
.sel{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--c2);color:var(--dim);font-size:25px;font-weight:800;line-height:1}.n0>button .sel,.sel.n0{background:var(--g);color:#0c0d0f}.n1>button .sel,.sel.n1{background:var(--y);color:#0c0d0f}.n2>button .sel,.sel.n2{background:var(--r);color:#0c0d0f}
.sel svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:3.6;stroke-linecap:round;stroke-linejoin:round}.card strong{display:block;font-size:20px;line-height:1.15}.card em{display:block;font-style:normal;font-weight:500;font-size:17px;line-height:1.25;color:var(--dim);margin-top:2px}.card .gr{font-size:21px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.det{margin:0;padding:0 16px 16px;font-size:18px}.det dt{color:var(--dim);font-size:15px;margin-top:10px}.det dd{margin:1px 0 0}
.nota{color:var(--dim);font-size:16px;margin:10px 0}.vazio{background:var(--c1);border-radius:16px;padding:18px;color:var(--dim)}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;background:var(--c1);padding:12px;border-radius:12px;max-height:300px;overflow:auto}
nav{position:fixed;left:0;right:0;bottom:0;background:var(--bg);border-top:1px solid var(--c2);padding:4px max(6px,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(6px,env(safe-area-inset-left));display:flex;justify-content:center}nav button{flex:1;max-width:128px;text-align:center;font-size:15px;font-weight:600;color:var(--dim);min-height:62px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}nav button[aria-current=page]{color:#fff}nav svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.faixa{border-radius:18px;padding:16px 18px;background:var(--c2);display:flex;flex-direction:column;gap:6px}.faixa b{font-size:25px;line-height:1.12;letter-spacing:-.01em}.faixa span{font-size:17px;color:#dfe3e9}.faixa.n1{background:var(--y)}.faixa.n2{background:var(--r)}.faixa.n1,.faixa.n2,.faixa.n1 span,.faixa.n2 span{color:#0c0d0f}
.abas{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 8px}.abas button{flex:1 1 30%;background:var(--c1);border-radius:12px;padding:0 8px;text-align:center;font-size:17px;font-weight:600;color:var(--dim)}.abas button[aria-pressed=true]{background:#fff;color:#0c0d0f}
.quadro{background:var(--c1);border-radius:16px;padding:12px}.quadro .nota{margin:6px 4px}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{padding:9px 6px;text-align:right;border-top:1px solid var(--c2);font-size:18px}thead th{border:0;font-size:15px;line-height:1.2}th:first-child,td:first-child{text-align:left}tbody th{font-weight:500;color:var(--dim)}
.cods td{vertical-align:top;padding:12px 4px}.cods b{display:block;font-size:18px;line-height:1.2}.cods small{display:block;color:var(--dim);font-size:15px;margin-top:2px}.cods .num{font-size:21px;font-weight:700;white-space:nowrap}.cods .sim{color:var(--g)}.cods .talvez{color:var(--y)}.linha{display:grid;grid-template-columns:40px 1fr auto;gap:12px;align-items:center;padding:12px}.n0 .linha .sel{background:var(--g);color:#0c0d0f}.n1 .linha .sel{background:var(--y);color:#0c0d0f}.n2 .linha .sel{background:var(--r);color:#0c0d0f}
@media (prefers-reduced-motion:no-preference){#frase{transition:background-color .2s}}
`;
const $ = id => document.getElementById(id);
// Cria elemento sem usar HTML em texto: nada do que o carro responde vira código na página.
function el(t, p = {}, ...f) { const e = document.createElement(t); for (const k in p) { if (k === 'class') e.className = p[k]; else if (k.startsWith('on')) e[k] = p[k]; else if (p[k] !== undefined && p[k] !== null && p[k] !== false) e.setAttribute(k, p[k]); } e.append(...f.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; }
const texto = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const RISCO = { '-1': 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18h.01', 0: 'M5 12.5l5 5L19 7', 1: 'M12 5v9M12 19h.01', 2: 'M6 6l12 12M18 6L6 18' }, FALA = { '-1': 'sem leitura', 0: 'certo', 1: 'atenção', 2: 'grave' };
const NS = 'http://www.w3.org/2000/svg';
function selo(e, n) { if (e.dataset.n === String(n)) return e; e.dataset.n = n; const g = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('aria-hidden', 'true'); p.setAttribute('d', RISCO[n]); g.append(p); e.replaceChildren(g); e.setAttribute('role', 'img'); e.setAttribute('aria-label', FALA[n]); return e; }
let telaAtual = 'agora';
const ICONE = { agora: 'M4 15a8 8 0 1 1 16 0M12 15l4-5', puxadas: 'M4 19V5M4 19h16M7 15l4-5 3 3 5-7', viagens: 'M5 20c6 0 0-8 7-8s1-8 7-8M5 20h.01M19 4h.01', codigos: 'M8 6l-5 6 5 6M16 6l5 6-5 6', modulos: 'M7 7h10v10H7zM10 7V3M14 7V3M10 21v-4M14 21v-4M7 10H3M7 14H3M21 10h-4M21 14h-4' };

// ===== Agora =====
const cartoes = {}; let aberto = null;
function cartao(x) {
  let c = cartoes[x.s]; if (!c) {
    const sel = el('span', { class: 'sel' }), nome = el('strong', {}, x.s), t = el('em'), gr = el('span', { class: 'gr' }), det = el('dl', { class: 'det', hidden: '' }), b = el('button', { 'aria-expanded': 'false', onclick: () => { aberto = aberto === x.s ? null : x.s; desenha(); } }, sel, el('span', {}, nome, t), gr);
    c = cartoes[x.s] = { e: el('section', {}, b, det), sel, t, gr, det, b, chave: '' };
  }
  c.e.className = 'card n' + x.n; selo(c.sel, x.n); texto(c.t, x.linha ?? x.t); texto(c.gr, x.grande ?? '');
  const ab = aberto === x.s; c.det.hidden = !ab; c.b.setAttribute('aria-expanded', ab);
  const l = [['Prova', x.prova], ['Certeza', x.cert], ['Qual bomba', x.bomba ? `${x.bomba.t}. Certeza ${x.bomba.cert}. ${x.bomba.prova}` : null], ['O que fazer', x.acao], ['Dado que falta', x.falta], ['O que é', x.oque]].filter(y => y[1]), k = JSON.stringify(l);
  if (ab && k !== c.chave) { c.chave = k; c.det.replaceChildren(...l.flatMap(([a, b]) => [el('dt', {}, a), el('dd', {}, b)])); }
  return c.e;
}
TELAS.push({ id: 'agora', nome: 'Agora', monta(r) {
  r.append(el('div', { id: 'frase', role: 'status' }, el('b'), el('span'), el('small')), el('button', { class: 'bt', id: 'go', onclick: conecta }, 'Conectar'), el('div', { id: 'nums' }, ...[['n1', 'giros'], ['n2', 'turbo'], ['n3', 'etanol'], ['n4', 'tanque']].map(([i, t]) => el('div', {}, el('b', { id: i }, '–'), el('span', {}, t)))), el('div', { id: 'cards' }));
}, pinta() {
  const f = $('frase'), [b, s, p] = f.children, m = manchete(E.parecer), velho = !E.ligado, mudo = E.ligado && !E.lendo && Date.now() - ultimoBom > 4000, zero = velho && !E.parecer.length;
  const q = E.perigo ? { n: 2, t: E.perigo.t, sub: E.perigo.sub, mais: '' } : E.lendo ? { n: -1, t: 'Lendo os módulos', sub: E.lendo + '. Não ligue o motor.', mais: '' } : mudo ? { n: -1, t: 'Sem leitura do carro', sub: 'Os números pararam de chegar. Confira o leitor.', mais: '' } : zero ? { n: -1, t: 'Pronto para ler', sub: 'Ligue a ignição e toque em Conectar.', mais: '' } : { ...m, mais: [velho ? 'Última leitura: ' + horaDe(E.parecerEm) : '', m.mais ? `E mais ${m.mais} ${m.mais > 1 ? 'pontos' : 'ponto'} abaixo` : ''].filter(Boolean).join(' · ') };
  f.className = 'n' + q.n + (E.perigo ? ' perigo' : ''); texto(b, q.t); texto(s, q.sub ?? ''); texto(p, String(q.mais || '')); p.hidden = !q.mais;
  $('go').hidden = E.ligado; $('go').disabled = E.ocupado && !E.voltando; texto($('go'), E.voltando ? 'Parar de tentar' : E.ocupado ? 'Conectando…' : 'Conectar');
  const v = E.ligado ? agora() : {}; $('nums').hidden = !E.ligado; $('cards').hidden = !!E.perigo; texto($('n1'), v.rpm === undefined ? '–' : MIL(v.rpm)); texto($('n2'), v.turbo === undefined ? '–' : N1(Math.max(-1, v.turbo)).replace('-0,0', '0,0').replace('-', '−')); texto($('n3'), v.eta === undefined ? '–' : R(v.eta) + '%'); texto($('n4'), v.litros === undefined ? '–' : R(v.litros) + ' L');
  const c = $('cards'), l = E.parecer.map(cartao); if (l.length !== c.children.length || l.some((e, i) => e !== c.children[i])) c.replaceChildren(...l);
} });

// ===== Mais: leituras e ferramentas =====
const lista = (t, l) => l === null || l === undefined ? `${t}: o carro não informou` : l.length ? `${t}: ` + l.map(c => c + (SIGNIF[c] ? ` (${SIGNIF[c]})` : '')).join(', ') : `${t}: nenhum`;
async function copia(e) { const b = e.currentTarget, t = lines.join('\n'); try { await navigator.clipboard.writeText(t); texto(b, 'Copiado'); } catch { $('diag').textContent = t; $('diag').hidden = false; texto(b, 'Copie o texto abaixo'); } setTimeout(() => texto(b, 'Copiar diagnóstico'), 2500); }
function ferramentas() {
  return [el('h3', {}, 'Envio'), el('p', { class: 'nota', id: 'envioTxt' }), el('button', { class: 'bt b2', id: 'envioBt', onclick: () => { if (manda) fechaAm(); manda = !manda; guarda('manda', manda ? '1' : '0'); E.envio = ''; desenha(); } }), el('button', { class: 'bt b2', onclick: copia }, 'Copiar diagnóstico'), el('pre', { id: 'diag', hidden: '' }), el('p', { class: 'nota' }, `Só leitura: esta página não apaga códigos nem grava nada no carro. Feche o Car Scanner antes de conectar. Versão ${VERSAO}.`)];
}
function pintaFerramentas() { const b = $('envioBt'); if (!b) return; b.hidden = !cfg; texto(b, manda ? 'Parar envio' : 'Ligar envio'); texto($('envioTxt'), !cfg ? 'Desligado. Para ligar, abra aqui uma vez o seu link pessoal.' : !manda ? 'Desligado por você.' : (E.envio || 'Ligado') + (fila.length > 5 ? `. ${fila.length} blocos esperando` : '') + '.'); }
const botaoModulos = () => el('button', { class: 'bt', id: 'lerMod', onclick: () => { if (!E.ligado) return st('Conecte primeiro', true); if (!parado()) return st(PRECISA, true); querMod = true; st('Vou ler os módulos'); } }, 'Ler todos os módulos');
const linhaModulo = m => { const n = m.l?.length ?? 0, c = m.l ? (n ? 1 : 0) : -1; return el('section', { class: 'card n' + c }, el('button', { onclick: e => { const d = e.currentTarget.nextSibling; d.hidden = !d.hidden; } }, selo(el('span', { class: 'sel' }), c), el('span', {}, el('strong', {}, m.nome), el('em', {}, m.l ? (n ? `${n} ${n > 1 ? 'códigos' : 'código'}` + (m.l.some(x => x.agora) ? `, ${m.l.filter(x => x.agora).length} ativo agora` : n > 1 ? ', gravados' : ', gravado') : 'Nenhum código') : 'Não respondeu')), el('span', { class: 'gr' })), el('dl', { class: 'det', hidden: '' }, ...(m.l ?? []).flatMap(x => [el('dt', {}, x.agora ? 'Ativo agora' : 'Gravado'), el('dd', {}, dizDtc(x, m.nome))]), ...[['Peça', m.peca], ['Nome', m.nome2], ['Programa', m.soft], ['Codificação (cópia)', m.cod], ['Resposta', m.cru]].filter(x => x[1]).flatMap(([a, b]) => [el('dt', {}, a), el('dd', { style: 'overflow-wrap:anywhere' }, b)]))); };
TELAS.push({ id: 'modulos', nome: 'Módulos', monta(r) { r.append(el('h2', {}, 'Módulos'), el('p', { class: 'nota' }, PRECISA), botaoModulos(), el('div', { id: 'mods' }), el('h3', {}, 'Mapeamento do motor'), el('p', { class: 'nota', id: 'mapaTxt' }), ...ferramentas()); }, chave: null, pinta() {
  texto($('lerMod'), E.lendo || 'Ler todos os módulos'); $('lerMod').disabled = !!E.lendo; texto($('mapaTxt'), `${E.mapa || Math.floor(mapPos / FILA.length * 100) + '%'}. Anda sozinho com o carro parado, a ignição ligada e o motor desligado.`); pintaFerramentas();
  const k = E.modulos?.em ?? 0; if (this.chave === k) return; this.chave = k;
  $('mods').replaceChildren(...(E.modulos ? [el('p', { class: 'nota' }, 'Lidos em ' + horaDe(E.modulos.em) + '.'), ...E.modulos.o.map(linhaModulo)] : [el('p', { class: 'vazio' }, 'Ainda não lidos.')]));
} });

// ===== Moldura =====
function troca(id) { telaAtual = id; for (const t of TELAS) $('t_' + t.id).hidden = t.id !== id; for (const b of document.querySelectorAll('nav button')) b.dataset.id === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); scrollTo(0, 0); desenha(); }
let marcado = false;
function desenha() { if (marcado) return; marcado = true; requestAnimationFrame(() => { marcado = false; if (E.perigo && telaAtual !== 'agora') return troca('agora');
  const t = $('topo'); t.className = E.ligado ? 'on' : E.erro ? 'er' : ''; texto(t.children[0].lastChild, E.erro || !E.ligado ? E.msg || 'Desconectado' : 'Ao vivo'); if (E.erro && E.ligado) t.className = 'er'; t.children[1].hidden = !E.ligado;
  TELAS.find(x => x.id === telaAtual).pinta(); }); }
function inicia() {
  document.querySelectorAll('style').forEach(s => s.remove()); document.head.append(el('style', {}, CSS));
  const m = document.querySelector('main'); m.replaceChildren(el('div', { id: 'topo' }, el('span', { role: 'status' }, el('i'), document.createTextNode('')), el('button', { onclick: conecta }, 'Parar')));
  const nav = el('nav', { 'aria-label': 'Telas' }), ordem = ['agora', 'puxadas', 'viagens', 'codigos', 'modulos']; TELAS.sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id));
  for (const t of TELAS) { const s = el('div', { id: 't_' + t.id, hidden: '' }); t.monta(s); m.append(s); const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICONE[t.id]); g.append(p); const b = el('button', { onclick: () => troca(t.id) }, g, t.nome); b.dataset.id = t.id; nav.append(b); }
  document.body.append(nav); muda = desenha; troca('agora'); setInterval(desenha, 500);
  if (!navigator.bluetooth) st('Sem Bluetooth aqui. Abra no Bluefy.', true);
}
inicia();
