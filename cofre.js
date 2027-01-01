'use strict';
// Guarda no aparelho o que não pode se perder: fila de envio, puxadas e viagens. Se o navegador não deixar, fica na memória.
const cofre = (() => {
  const mem = { fila: new Map(), puxadas: new Map(), viagens: new Map() }; let db = null;
  const pronto = new Promise(r => { try { const q = indexedDB.open('carro', 1); q.onupgradeneeded = () => { for (const s in mem) q.result.createObjectStore(s); }; q.onsuccess = () => { db = q.result; db.onclose = () => { db = null; }; r(); }; q.onerror = q.onblocked = () => r(); setTimeout(r, 3000); } catch { r(); } });
  const faz = (s, modo, f) => new Promise(r => { if (!db) return r(null); try { const t = db.transaction(s, modo), q = f(t.objectStore(s)); t.oncomplete = () => r(q?.result ?? true); t.onerror = t.onabort = () => r(null); } catch { r(null); } });
  return {
    pronto, naMemoria: () => !db,
    async poe(s, k, v) { mem[s].set(k, v); return faz(s, 'readwrite', o => o.put(v, k)); },
    async tira(s, ks) { ks = [].concat(ks); for (const k of ks) mem[s].delete(k); return faz(s, 'readwrite', o => { let q; for (const k of ks) q = o.delete(k); return q; }); },
    async tudo(s) { await pronto; const l = await faz(s, 'readonly', o => o.getAll()); if (Array.isArray(l)) return l; return [...mem[s].values()]; },
  };
})();
function guarda(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return true; } catch { return null; } }
const lembra = (k, padrao) => { try { return JSON.parse(guarda(k)) ?? padrao; } catch { return padrao; } };
