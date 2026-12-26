// Busca sempre o código mais novo: basta atualizar a página, o link não muda.
const s = document.createElement('script'); s.src = 'obd.js?t=' + Date.now(); document.body.append(s);
