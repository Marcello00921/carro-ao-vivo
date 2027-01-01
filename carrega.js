// Busca sempre o código mais novo: basta atualizar a página, o link não muda.
for (const a of ['dados', 'analise', 'cofre', 'carro', 'puxadas', 'mistura', 'mapa', 'viagens', 'codigos', 'tela']) { const s = document.createElement('script'); s.src = a + '.js?t=' + Date.now(); s.async = false; document.body.append(s); }
